#!/usr/bin/env bash
# Re-apply local omp source patches after an upgrade.
#
#   ~/.omp/patches/apply.sh          apply (idempotent)
#   ~/.omp/patches/apply.sh --revert undo, restore the stock bundle entrypoint
#   ~/.omp/patches/apply.sh --check  report state, change nothing
#   ~/.omp/patches/apply.sh --print-{plan,capabilities,families}  read-only menus
#   ~/.omp/patches/apply.sh --print-{companions,retired-companions}  companion plan
#
# omp ships its TypeScript sources, and bun can execute them directly, so these
# are ordinary source patches rather than surgery on the 19 MB dist/cli.js
# bundle. `bin/omp` is repointed at src/cli.ts to make them take effect; the
# stock bundle is left untouched at dist/cli.js.
#
# Every `bun update`/`bun add -g` wipes both the patches and the symlink. Re-run
# this script afterwards.
#
# OMP_PATCH_CANDIDATE=1 marks an isolated candidate tree (built by upgrade.sh):
# it has no live deployment state, so the live companion set is not staged.
set -euo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)"
# The one version registry (versions.json) and its shared helper.
# shellcheck source=version-registry.sh
source "${HERE}/version-registry.sh"
BOUND_RELEASE=0
NM="${HOME}/.bun/install/global/node_modules/@oh-my-pi"
BIN="${HOME}/.bun/bin/omp"
SRC_ENTRY="../install/global/node_modules/@oh-my-pi/pi-coding-agent/src/cli.ts"
BUNDLE_ENTRY="../install/global/node_modules/@oh-my-pi/pi-coding-agent/dist/cli.js"
if [[ -f "${HERE}/.runtime-root" ]]; then
	IFS= read -r RUNTIME_ROOT < "${HERE}/.runtime-root"
	if [[ "$RUNTIME_ROOT" != "${HERE%/ledger}/runtime" || ! -d "$RUNTIME_ROOT/node_modules/@oh-my-pi" ]]; then
		echo "Invalid immutable release binding; refusing global fallback" >&2
		exit 2
	fi
	BOUND_RELEASE=1
	NM="${RUNTIME_ROOT}/node_modules/@oh-my-pi"
	BIN="${HERE%/ledger}/bin/source-omp"
	SRC_ENTRY="${NM}/pi-coding-agent/src/cli.ts"
	BUNDLE_ENTRY="${NM}/pi-coding-agent/dist/cli.js"
elif [[ -f "${HERE%/ledger}/release.json" && "${HERE##*/}" == ledger ]]; then
	echo "Missing immutable release binding; refusing global fallback" >&2
	exit 2
fi
TUI="${NM}/pi-tui"
AGENT="${NM}/pi-coding-agent"
CORE="${NM}/pi-agent-core"
AI="${NM}/pi-ai"
SNAP="${NM}/snapcompact"

MODE="apply"
case "${1:-}" in
	--revert) MODE="revert" ;;
	--check) MODE="check" ;;
	--print-plan) MODE="print-plan" ;;
	--print-capabilities) MODE="print-capabilities" ;;
	--print-families) MODE="print-families" ;;
	--print-companions) MODE="print-companions" ;;
	--print-retired-companions) MODE="print-retired-companions" ;;
	"") ;;
	*)
		echo "usage: $0 [--revert|--check|--print-plan|--print-capabilities|--print-families|--print-companions|--print-retired-companions]" >&2
		exit 2
		;;
esac
if [[ "$BOUND_RELEASE" == 1 && ( "$MODE" == apply || "$MODE" == revert ) ]]; then
	echo "Immutable release: use the code-only publisher/rollback, not apply or revert" >&2
	exit 2
fi
READ_ONLY_QUERY=0
[[ "$MODE" == print-* ]] && READ_ONLY_QUERY=1

# A candidate tree is an isolated runtime assembled by patches/upgrade.sh: it has
# no live deployment state, so the live companion set is not staged. Anything
# else (the installed tree) validates its companions before the first patch lands.
CANDIDATE_TREE=0
case "${OMP_PATCH_CANDIDATE:-0}" in
	0) ;;
	1) CANDIDATE_TREE=1 ;;
	*)
		echo "OMP_PATCH_CANDIDATE must be 0 or 1" >&2
		exit 2
		;;
esac

# Resolved plan entries, "patch-file:package-root", in application order. They
# come only from the selected release's family registry (_omp_family_plan).
PATCHES=()
# Per registry row, in order: the family id (patch file name without its
# `-v<version>.patch` suffix) and its comma-joined capabilities.
FAMILY_IDS=()
FAMILY_CAPS=()

declare -A PLAN_CAPABILITIES=()

function _omp_family_plan {
	local registry="${HERE}/.${OMP_PATCH_VERSION}-families/plan.tsv"
	local file root_key members extra member
	local -a ids
	[[ -f "$registry" ]] || { echo "family registry missing: $registry" >&2; exit 2; }
	PATCHES=()
	FAMILY_IDS=()
	FAMILY_CAPS=()
	PLAN_CAPABILITIES=()
	while IFS=$'\t' read -r file root_key members extra || [[ -n "$file$root_key$members$extra" ]]; do
		[[ -n "$file" && -n "$members" && -z "$extra" && "$file" != /* && "$file" != *..* ]] || {
			echo "invalid family registry row" >&2; exit 2;
		}
		case "$root_key" in
			AGENT|CORE|AI|SNAP|TUI|NM) ;;
			*) echo "invalid family root: $root_key" >&2; exit 2 ;;
		esac
		[[ -f "${HERE}/${file}" ]] || { echo "family patch missing: $file" >&2; exit 2; }
		IFS=, read -r -a ids <<<"$members"
		for member in "${ids[@]}"; do
			[[ "$member" =~ ^[0-9]{4}$ && -z "${PLAN_CAPABILITIES[$member]:-}" ]] || {
				echo "invalid or duplicate family capability: $member" >&2; exit 2;
			}
			PLAN_CAPABILITIES[$member]=1
		done
		PATCHES+=("${file}:${!root_key}")
		file="${file##*/}"
		FAMILY_IDS+=("${file%-v${OMP_PATCH_VERSION}.patch}")
		FAMILY_CAPS+=("$members")
	done <"$registry"
	[[ ${#PATCHES[@]} -gt 0 ]] || { echo "empty family registry" >&2; exit 2; }
}

# Versioned plan selection. versions.json (version-registry.sh) is the only
# place a supported release is declared; each one is the family registry of
# .<version>-families/ (plan.tsv + manifest.json). Unset OMP_PATCH_VERSION
# auto-routes by the installed pi-coding-agent version (exact match only) so
# the documented one-key re-apply flow keeps working; an explicit value must
# be registered. Retired and unknown values exit 2 before anything is touched.
if [[ -z "${OMP_PATCH_VERSION+x}" ]]; then
	installed="$(omp_tree_version "${NM}/pi-coding-agent/package.json")"
	omp_require_registered "$installed" "installed pi-coding-agent (set OMP_PATCH_VERSION explicitly to select a plan)"
	OMP_PATCH_VERSION="$installed"
	echo "NOTE: OMP_PATCH_VERSION unset — routed to installed ${installed}" >&2
else
	omp_require_registered "$OMP_PATCH_VERSION" "OMP_PATCH_VERSION"
fi
export OMP_PATCH_VERSION

# One active revision per functional family. Historical bytes are archived.
case "${OMP_PATCH_PLAN:-deployed}" in
	deployed) ;;
	repository)
		# The undeployed computeruse candidate overlay is retired with its plan.
		echo "0097 repository overlay is not migrated for ${OMP_PATCH_VERSION}; use deployed" >&2
		exit 2
		;;
	*) echo "OMP_PATCH_PLAN must be deployed or repository" >&2; exit 2 ;;
esac
if [[ ! -f "${HERE}/.${OMP_PATCH_VERSION}-families/manifest.json" ]]; then
	echo "family manifest missing: ${HERE}/.${OMP_PATCH_VERSION}-families/manifest.json" >&2
	exit 2
fi
if [[ "$READ_ONLY_QUERY" != 1 ]]; then
	for package in pi-coding-agent pi-agent-core pi-ai pi-catalog snapcompact pi-tui; do
		package_version="$(omp_tree_version "${NM}/${package}/package.json")"
		[[ "$package_version" == "$OMP_PATCH_VERSION" ]] || {
			echo "${package} must be ${OMP_PATCH_VERSION}, found: ${package_version:-<missing>}" >&2
			exit 2
		}
	done
fi
_omp_family_plan
# Upstream-adopted capabilities carry no local patch, but they are still plan
# capabilities: the manifest records them and --print-capabilities lists them.
# The manifest is the single source; no separate approvals file is consulted.
command -v python3 >/dev/null 2>&1 || { echo "python3 is required to read the family manifest" >&2; exit 2; }
adopted="$(python3 -B -I -c '
import json, sys
for entry in json.load(open(sys.argv[1])).get("upstream_adoptions", []):
    print(entry["capability"])
' "${HERE}/.${OMP_PATCH_VERSION}-families/manifest.json")" || exit 2
for member in $adopted; do
	[[ "$member" =~ ^[0-9]{4}$ && -z "${PLAN_CAPABILITIES[$member]:-}" ]] || {
		echo "invalid or duplicate upstream adoption: $member" >&2
		exit 2
	}
	PLAN_CAPABILITIES[$member]=upstream
done

# Companion plan. The canonical modules a release ships and the modules it
# retires are plan data (`companions` / `retired_companions` in the family
# manifest), never a version literal here: rotating a release rewrites those
# lists, not this script. A plan whose lists are missing, malformed, overlapping
# or empty is refused before anything is staged or patched.
COMPANION_CANONICAL=()
COMPANION_RETIRED=()
_omp_manifest_companion_list() { # key
	python3 -B -I -c '
import json, sys
manifest = json.load(open(sys.argv[1]))
key = sys.argv[2]
value = manifest[key]
if not isinstance(value, list) or not value:
    raise SystemExit(f"manifest {key} must be a non-empty list of top-level *.ts companion names")
for item in value:
    if not isinstance(item, str) or not item.endswith(".ts") or "/" in item or item == ".ts":
        raise SystemExit(f"manifest {key} has an invalid companion name: {item!r}")
if len(set(value)) != len(value):
    raise SystemExit(f"manifest {key} lists a companion twice")
print("\n".join(value))
' "${HERE}/.${OMP_PATCH_VERSION}-families/manifest.json" "$1"
}
_omp_load_companion_plan() {
	local item other text
	local -a canonical=() retired=()
	text="$(_omp_manifest_companion_list companions)" || exit 2
	mapfile -t canonical <<<"$text"
	text="$(_omp_manifest_companion_list retired_companions)" || exit 2
	mapfile -t retired <<<"$text"
	(( ${#canonical[@]} > 0 )) || { echo "family manifest lists no canonical companion" >&2; exit 2; }
	for item in "${canonical[@]}"; do
		for other in "${retired[@]}"; do
			[[ "$item" != "$other" ]] || {
				echo "family manifest companion ${item} is both canonical and retired" >&2
				exit 2
			}
		done
	done
	COMPANION_CANONICAL=("${canonical[@]}")
	COMPANION_RETIRED=("${retired[@]}")
}
_omp_load_companion_plan
_omp_plan_has_companion() { # name.ts
	local item
	for item in "${COMPANION_CANONICAL[@]}"; do
		[[ "$item" == "$1" ]] && return 0
	done
	return 1
}

if [[ "$MODE" == "print-companions" ]]; then
	printf '%s\n' "${COMPANION_CANONICAL[@]}"
	exit 0
fi
if [[ "$MODE" == "print-retired-companions" ]]; then
	printf '%s\n' "${COMPANION_RETIRED[@]}"
	exit 0
fi

if [[ "$MODE" == "print-capabilities" ]]; then
	printf '%s\n' "${!PLAN_CAPABILITIES[@]}" | sort
	exit 0
fi
if [[ "$MODE" == "print-families" ]]; then
	for i in "${!FAMILY_IDS[@]}"; do
		printf '%s\t%s\n' "${FAMILY_IDS[i]}" "${FAMILY_CAPS[i]}"
	done
	exit 0
fi


# Apply prerequisites for the selected plan: the payload-archive companion is
# required only for plans whose canonical set contains it.
if [[ "$MODE" == "apply" ]]; then
	# The thread-safe payload-archive companion is an apply prerequisite only for
	# plans whose canonical set contains it (the 18.18.6 plan did; the current
	# plan retires it). Pin the source of record here; the LIVE copy is validated only
	# after it has been staged and its symlinks resolved (_omp_stage_companions),
	# so this preflight never opens a path under the live tree. The operator
	# deploys the companion, then re-runs; the message names the source.
	if _omp_plan_has_companion "payload-archive.ts"; then
		APPROVED_PAYLOAD="${HERE}/payload-archive-extension.ts"
		APPROVED_PAYLOAD_SHA256="4ca8e6dd31e34d0162fa2535b6e473a2239823d5636567ce97f129dd026fad93"
		if [[ ! -f "$APPROVED_PAYLOAD" ]]; then
			echo "${OMP_PATCH_VERSION} apply requires the approved companion source ${APPROVED_PAYLOAD}" >&2
			exit 2
		fi
		source_payload_sha="$(sha256sum -- "$APPROVED_PAYLOAD" | cut -d' ' -f1)"
		if [[ "$source_payload_sha" != "$APPROVED_PAYLOAD_SHA256" ]]; then
			echo "${OMP_PATCH_VERSION} apply: ${APPROVED_PAYLOAD} is not the approved thread-safe payload-archive companion (${source_payload_sha}); restore the approved source before applying" >&2
			exit 2
		fi
	fi
fi

# Transitive symlink walk for companion fixtures. Every link reachable from
# ROOT must resolve inside one of the allowed roots and never under a
# `.omp/agent` tree. A link whose target is a directory is followed: its
# interior links are link targets too, and the two-hop shape (a directory link
# that stays inside an allowed root, whose target holds a file link into live
# agent state) is exactly what a one-level `find -type l` misses. Directories
# are visited once by realpath, so a link cycle terminates.
_omp_assert_link_tree() { # label root allowed...
	local label="$1" root="$2"; shift 2
	local -a allowed=("$@")
	local -A visited=()
	local -a pending=()
	local node entry target allowed_root ok
	target="$(readlink -f -- "$root" 2>/dev/null)" || {
		echo "${label}: root is missing or unresolvable: ${root}" >&2
		exit 2
	}
	pending=("$target")
	while (( ${#pending[@]} > 0 )); do
		node="${pending[${#pending[@]}-1]}"
		unset 'pending[${#pending[@]}-1]'
		if [[ -n "${visited[$node]:-}" ]]; then
			continue
		fi
		visited[$node]=1
		for entry in "$node"/* "$node"/.[!.]* "$node"/..?*; do
			[[ -e "$entry" || -L "$entry" ]] || continue
			if [[ -L "$entry" ]]; then
				target="$(readlink -f -- "$entry" 2>/dev/null)" || {
					echo "${label}: broken symlink: ${entry}" >&2
					exit 2
				}
				case "$target" in
					*/.omp/agent | */.omp/agent/*)
						echo "${label}: symlink resolves into live agent state: ${entry} -> ${target}" >&2
						exit 2
						;;
				esac
				ok=0
				for allowed_root in "${allowed[@]}"; do
					case "$target" in
						"$allowed_root" | "$allowed_root"/*)
							ok=1
							break
							;;
					esac
				done
				if (( ok == 0 )); then
					echo "${label}: symlink resolves outside the allowed roots: ${entry} -> ${target}" >&2
					exit 2
				fi
				if [[ -d "$target" ]]; then
					pending+=("$target")
				fi
			elif [[ -d "$entry" ]]; then
				pending+=("$entry")
			fi
		done
	done
}

# Stage and validate the live companion set (every plan).
#
# Run before any patch is applied, so a bad companion tree fails closed without
# touching the install. The live directory is only read; nothing under it is
# opened directly.
#   - A symlinked root would resolve `${live}/<name>` wherever it points,
#     including `.omp/agent` state, so only a real directory is staged.
#   - A module the selected plan retired (`retired_companions` in its family
#     manifest) must not come back: a live copy refuses the apply instead of
#     being skipped, because a silently skipped entry could still be loaded by
#     native discovery from the live directory.
#   - Native discovery also loads top-level `.js`, `<dir>/index.ts|index.js` and
#     package-manifest entries; those forms are refused, never silently dropped.
#   - Every canonical module of the selected plan must be present; other enabled
#     `*.ts` modules are staged too (the canonical set must be a subset and the
#     extras are reported), and `*.bak-*` are not extensions.
#   - A symlinked entry is resolved FIRST: a target, or target directory, under
#     `.omp/agent` is refused before it is copied. The target directory is then
#     walked transitively and copied whole, so sibling imports travel with it.
#     The staged link keeps the canonical entry name and names the target by
#     its own basename, which may differ from the entry name.
COMPANION_STAGED=""
_omp_stage_companions() { # destination
	local dest="$1"
	local live="${HOME}/.omp/agent/extensions"
	local -a canonical=("${COMPANION_CANONICAL[@]}")
	local -a names=() missing=() extras=()
	local entry name target source_dir stem candidate retired
	[[ -d "$live" ]] || {
		echo "companions: live extensions directory not found: ${live}; ${OMP_PATCH_VERSION} apply stages the enabled companions from it" >&2
		exit 2
	}
	if [[ -L "$live" ]]; then
		echo "companions: ${live} is a symlink; ${OMP_PATCH_VERSION} apply stages a real extensions directory, not whatever a link resolves to" >&2
		exit 2
	fi
	# Native extension discovery also loads top-level `.js`, `<dir>/index.ts|
	# index.js` and package-manifest entries. Those have no faithful staged
	# representation here, so an install that would load them fails closed
	# instead of silently staging only the `*.ts` entries. `*.bak-*` are not
	# extensions and are ignored.
	for entry in "$live"/* "$live"/.[!.]* "$live"/..?*; do
		[[ -e "$entry" || -L "$entry" ]] || continue
		name="${entry##*/}"
		case "$name" in *.bak-*) continue ;; esac
		if [[ "$name" == *.ts ]]; then
			for retired in "${COMPANION_RETIRED[@]}"; do
				if [[ "$name" == "$retired" ]]; then
					echo "companions: ${live} still contains retired ${retired}; the ${OMP_PATCH_VERSION} plan does not ship it — remove it before applying" >&2
					exit 2
				fi
			done
			names+=("$name")
			continue
		fi
		case "$name" in
			*.js | *.mjs | *.cjs | package.json)
				echo "companions: ${live} contains ${name}, an extension entry native discovery loads; ${OMP_PATCH_VERSION} apply stages top-level *.ts companions only — remove it" >&2
				exit 2
				;;
		esac
		if [[ -L "$entry" ]]; then
			echo "companions: ${live} contains symlinked entry ${name}, an extension entry native discovery loads; ${OMP_PATCH_VERSION} apply stages top-level *.ts companions only — remove it" >&2
			exit 2
		fi
		if [[ -d "$entry" ]]; then
			for candidate in index.ts index.js index.mjs index.cjs package.json; do
				if [[ -e "${entry}/${candidate}" || -L "${entry}/${candidate}" ]]; then
					echo "companions: ${live} contains directory extension ${name}/ (${candidate}), which native discovery loads; ${OMP_PATCH_VERSION} apply stages top-level *.ts companions only — remove it" >&2
					exit 2
				fi
			done
		fi
	done
	for name in "${canonical[@]}"; do
		[[ -e "${live}/${name}" || -L "${live}/${name}" ]] || missing+=("$name")
	done
	if (( ${#missing[@]} > 0 )); then
		echo "companions: ${live} is missing canonical modules: ${missing[*]}; the plan requires all ${#canonical[@]}" >&2
		exit 2
	fi
	mkdir -p "$dest"
	for name in "${names[@]}"; do
		entry="${live}/${name}"
		if [[ -L "$entry" ]]; then
			target="$(readlink -f -- "$entry")" || {
				echo "companions: live ${name} is a broken symlink: ${entry}" >&2
				exit 2
			}
			case "$target" in
				*/.omp/agent | */.omp/agent/*)
					echo "companions: live ${name} resolves into live agent state: ${entry} -> ${target}" >&2
					exit 2
					;;
			esac
			source_dir="$(dirname "$target")"
			case "$source_dir" in
				*/.omp/agent | */.omp/agent/*)
					echo "companions: live ${name} target directory is live agent state: ${entry} -> ${source_dir}" >&2
					exit 2
					;;
			esac
			_omp_assert_link_tree "live ${name} source" "$source_dir" "$source_dir"
			stem="${name%.ts}"
			mkdir -p "${dest}/linked"
			cp -a --reflink=auto "$source_dir" "${dest}/linked/${stem}"
			ln -s "linked/${stem}/$(basename "$target")" "${dest}/${name}"
		elif [[ -f "$entry" ]]; then
			cp -a --reflink=auto "$entry" "${dest}/${name}"
		else
			echo "companions: live ${name} is neither a regular file nor a symlink" >&2
			exit 2
		fi
	done
	# Self-contained before staging completes, transitively: a directory link
	# must not smuggle a link into live agent state.
	_omp_assert_link_tree "staged companion fixture" "$dest" "$dest"
	for name in "${names[@]}"; do
		case " ${canonical[*]} " in
			*" ${name} "*) ;;
			*) extras+=("$name") ;;
		esac
	done
	echo "companions: staged ${#names[@]} modules from ${live} (canonical ${#canonical[@]}${extras[*]:+; extra enabled: ${extras[*]}})"
}

if [[ "$MODE" == "print-plan" ]]; then
	# Read-only plan dump for verifiers: one "file:ROOT" line per resolved
	# entry, in application order. This is the single resolver — anything that
	# needs the plan must read it from here, never re-implement the logic.
	for entry in "${PATCHES[@]}"; do
		name="${entry%%:*}"; root="${entry##*:}"
		case "$root" in
			"$AGENT") rn=AGENT ;; "$CORE") rn=CORE ;; "$AI") rn=AI ;;
			"$SNAP") rn=SNAP ;; "$TUI") rn=TUI ;; "$NM") rn=NM ;; *) rn="$root" ;;
		esac
		printf '%s:%s\n' "$name" "$rn"
	done
	exit 0
fi

# Patch state is a property of the whole stack, not of one entry in isolation.
# A later entry may rewrite lines an earlier one introduced (0041 over 0037);
# on the final tree that earlier patch no longer reverse-identifies, and a
# per-entry probe would report a bogus CONFLICT. Mirror every touched file into
# a sandbox, peel the stack there in reverse, and record what each layer says
# once the layers above it are gone. Only the sandbox is ever written.
SANDBOX=""
PLAN_SANDBOX=""
COMPANION_ROOT=""
cleanup_sandbox() {
	[[ -n "$SANDBOX" ]] && rm -rf "$SANDBOX"
	[[ -n "$PLAN_SANDBOX" ]] && rm -rf "$PLAN_SANDBOX"
	[[ -n "$COMPANION_ROOT" ]] && rm -rf "$COMPANION_ROOT"
	return 0
}
trap cleanup_sandbox EXIT

# Every plan stages its live companion set before the first patch lands, so a
# retired, missing or live-agent-linked companion refuses without touching the
# install. The payload-archive companion is hashed only after staging resolved
# it into the fixture, and only for plans that ship it: the check never opens a
# path under the live tree.
if [[ "$MODE" == "apply" && "$CANDIDATE_TREE" == 0 ]]; then
	COMPANION_ROOT="$(mktemp -d)"
	COMPANION_STAGED="${COMPANION_ROOT}/extensions"
	_omp_stage_companions "$COMPANION_STAGED"
	if _omp_plan_has_companion "payload-archive.ts"; then
		staged_payload="${COMPANION_STAGED}/payload-archive.ts"
		staged_payload_sha=""
		if [[ -f "$staged_payload" ]]; then
			staged_payload_sha="$(sha256sum -- "$staged_payload" | cut -d' ' -f1)"
		fi
		if [[ "$staged_payload_sha" != "$APPROVED_PAYLOAD_SHA256" ]]; then
			echo "${OMP_PATCH_VERSION} apply: live ${HOME}/.omp/agent/extensions/payload-archive.ts is not the approved thread-safe payload-archive companion (found ${staged_payload_sha:-missing}, expected ${APPROVED_PAYLOAD_SHA256}); deploy ${APPROVED_PAYLOAD} to the live companion first, then re-run" >&2
			exit 2
		fi
	fi
elif [[ "$MODE" == "apply" ]]; then
	echo "companions: candidate tree; no live companion set to stage" >&2
fi

patch_targets() { # patch file -> repo-relative paths it touches
	sed -n -e 's|^--- a/||p' -e 's|^+++ b/||p' "$1" | cut -f1 | sort -u
}

sandbox_root() { # sandbox base, absolute package root -> mirrored root
	local sb="$1" root="$2"
	if [[ "$root" == "$NM" ]]; then
		printf '%s/nm' "$sb"
	else
		printf '%s/nm/%s' "$sb" "${root#"$NM"/}"
	fi
}

mirror_touched() { # sandbox base -> copy every live file the chain declares
	local sb="$1"
	local i entry root file rel src dst sbr
	for i in "${!PATCHES[@]}"; do
		entry="${PATCHES[i]}"
		root="${entry##*:}"
		file="${HERE}/${entry%%:*}"
		[[ -f "$file" ]] || continue
		sbr="$(sandbox_root "$sb" "$root")"
		while IFS= read -r rel; do
			[[ -n "$rel" ]] || continue
			src="${root}/${rel}"
			dst="${sbr}/${rel}"
			[[ -e "$dst" ]] && continue
			[[ -f "$src" ]] || continue
			mkdir -p "${dst%/*}"
			cp "$src" "$dst"
		done < <(patch_targets "$file")
	done
}

# A patch that fails midway still rewrites the hunks it already matched, so
# every mutation is gated on a clean dry run first. A patch that clears its dry
# run and then still fails means the tree changed underneath us or `patch`
# misbehaved: the sandbox is now half-written and every later verdict is
# garbage, so abort rather than return a plain false the caller would read as
# "not applied".
probe_apply() { # dir, patch, direction-flag -> mutate only if the dry run is clean
	local dir="$1" file="$2" dir_flag="$3"
	local -a reverse_flags=()
	[[ "$dir_flag" == "-R" ]] && reverse_flags=(--remove-empty-files)
	patch -p1 --fuzz=0 "$dir_flag" "${reverse_flags[@]}" --force --silent --dry-run -d "$dir" <"$file" >/dev/null 2>&1 || return 1
	patch -p1 --fuzz=0 "$dir_flag" "${reverse_flags[@]}" --force --silent --no-backup-if-mismatch -d "$dir" <"$file" >/dev/null 2>&1 || {
		echo "internal: $(basename "$file") cleared its dry run but failed to apply — sandbox is inconsistent" >&2
		exit 1
	}
}

declare -a CHAIN_STATUS=()
compute_chain_status() { # fills CHAIN_STATUS with applied|pending|conflict|missing
	SANDBOX="$(mktemp -d)"
	local i entry root file sbr replay_broken=0
	for i in "${!PATCHES[@]}"; do
		if [[ -f "${HERE}/${PATCHES[i]%%:*}" ]]; then
			CHAIN_STATUS[i]=unknown
		else
			CHAIN_STATUS[i]=missing
		fi
	done
	mirror_touched "$SANDBOX"
	# Phase 1 — peel: walk the stack top-down and strip every layer that
	# reverse-identifies. Layers that are genuinely absent cover nothing, so
	# skipping them does not disturb the layers below. A self-consistent tree
	# ends this phase at pristine.
	for ((i = ${#PATCHES[@]} - 1; i >= 0; i--)); do
		[[ "${CHAIN_STATUS[i]}" == missing ]] && continue
		entry="${PATCHES[i]}"
		root="${entry##*:}"
		file="${HERE}/${entry%%:*}"
		sbr="$(sandbox_root "$SANDBOX" "$root")"
		if probe_apply "$sbr" "$file" -R; then
			CHAIN_STATUS[i]=applied
		fi
	done
	# Phase 2 — replay: rebuild the stack bottom-up. Only here can an absent
	# layer be classified, because its forward feasibility depends on every
	# layer below it already being on the tree — 0041's hunk context does not
	# exist until 0037 is laid down.
	#
	# If a layer peeled cleanly in phase 1 but will not replay here, the tree is
	# in a state this chain cannot produce. The sandbox has since diverged from
	# the live tree (which still carries that layer), so every verdict above it
	# would be guesswork — stop classifying and mark the rest conflict.
	for i in "${!PATCHES[@]}"; do
		[[ "${CHAIN_STATUS[i]}" == missing ]] && continue
		if [[ $replay_broken -eq 1 ]]; then
			CHAIN_STATUS[i]=conflict
			continue
		fi
		entry="${PATCHES[i]}"
		root="${entry##*:}"
		file="${HERE}/${entry%%:*}"
		sbr="$(sandbox_root "$SANDBOX" "$root")"
		if probe_apply "$sbr" "$file" --forward; then
			[[ "${CHAIN_STATUS[i]}" == applied ]] || CHAIN_STATUS[i]=pending
		else
			[[ "${CHAIN_STATUS[i]}" == applied ]] && replay_broken=1
			CHAIN_STATUS[i]=conflict
		fi
	done
}

fail=0
compute_chain_status

# Revert peels the stack in reverse; apply lays it down in order. Overlapping
# entries make the order load-bearing in both directions.
ORDER_IDX=("${!PATCHES[@]}")
if [[ "$MODE" == "revert" ]]; then
	ORDER_IDX=()
	for ((i = ${#PATCHES[@]} - 1; i >= 0; i--)); do
		ORDER_IDX+=("$i")
	done
fi
# Nothing may touch live node_modules until the whole chain is known good.
# Without this preflight check a conflict at entry N still lets entries 0..N-1 be written
# first, and the `exit 1` at the bottom then leaves the tree half-patched.
if [[ "$MODE" != "check" ]]; then
	blocked=0
	for i in "${!PATCHES[@]}"; do
		case "${CHAIN_STATUS[i]}" in
			conflict | missing)
				echo "${CHAIN_STATUS[i]^^}  ${PATCHES[i]%%:*}" >&2
				blocked=1
				;;
		esac
	done
	if [[ $blocked -ne 0 ]]; then
		echo "refusing to modify node_modules — resolve the entries above first" >&2
		exit 1
	fi
fi
# The verdicts above were computed on a peeled sandbox, which is not the tree we
# are about to write. In a non-prefix state (an upper layer applied while a
# lower one is absent) a lower entry can pass only *after* the upper layer is
# peeled off, yet the live tree still carries that upper layer — its per-entry
# dry-run would then fail partway through the run, after earlier pending
# entries were already written. So rehearse the exact plan, in execution order,
# on a mirror of the live tree, and refuse to write unless the whole plan lands.
if [[ "$MODE" != "check" ]]; then
	PLAN_SANDBOX="$(mktemp -d)"
	mirror_touched "$PLAN_SANDBOX"
	plan_steps=0
	plan_failed=()
	for i in "${ORDER_IDX[@]}"; do
		entry="${PATCHES[i]}"
		name="${entry%%:*}"
		root="${entry##*:}"
		file="${HERE}/${name}"
		sbr="$(sandbox_root "$PLAN_SANDBOX" "$root")"
		case "$MODE:${CHAIN_STATUS[i]}" in
			apply:pending)
				if probe_apply "$sbr" "$file" --forward; then
					plan_steps=$((plan_steps + 1))
				else
					plan_failed+=("$name")
				fi
				;;
			revert:applied)
				if probe_apply "$sbr" "$file" -R; then
					plan_steps=$((plan_steps + 1))
				else
					plan_failed+=("$name")
				fi
				;;
		esac
	done
	rm -rf "$PLAN_SANDBOX"
	PLAN_SANDBOX=""
	if (( ${#plan_failed[@]} > 0 )); then
		# List every entry that fails in the exact live sequence, not just the
		# first: a later failure is usually a cascade, and the operator needs the
		# whole set before deriving repairs.
		for name in "${plan_failed[@]}"; do
			echo "PLAN FAIL ${name} — would not ${MODE} at this point in the live sequence" >&2
		done
		echo "refusing to modify node_modules — nothing was written" >&2
		exit 1
	fi
	[[ $plan_steps -eq 0 ]] || echo "plan: ${plan_steps} step(s) rehearsed on a live mirror, all clean" >&2
fi
# This loop is not atomic and does not pretend to be. The plan rehearsal above
# makes a mid-run failure unlikely, not impossible (a concurrent edit or an I/O
# error still can), and `patch` writes hunk by hunk. So track what actually
# landed and say so plainly instead of claiming nothing was written.
written=0
report_written() { # $1 = "half" when the entry that just failed may be partly written
	local half="${1:-}"
	[[ "$half" == half ]] && echo "the entry above may be partially written." >&2
	if [[ $written -gt 0 ]]; then
		echo "${written} earlier entr$([[ $written -eq 1 ]] && echo y || echo ies) already landed — the tree is in an intermediate state." >&2
	elif [[ "$half" == half ]]; then
		echo "no earlier entries were written." >&2
	else
		echo "no entries were written." >&2
		return 0
	fi
	echo "run '$(basename "$0") --check' to see the current chain state before retrying." >&2
}
for i in "${ORDER_IDX[@]}"; do
	entry="${PATCHES[i]}"
	name="${entry%%:*}"
	root="${entry##*:}"
	file="${HERE}/${name}"
	st="${CHAIN_STATUS[i]}"
	if [[ "$st" == missing ]]; then
		echo "MISSING  ${name}"
		fail=1
		continue
	fi
	case "$MODE:$st" in
		check:conflict) echo "CONFLICT  ${name}"; fail=1 ;;
		check:*) echo "${st^^}  ${name}" ;;
		apply:applied) echo "SKIP     ${name} (already applied)" ;;
		apply:pending)
			patch -p1 --fuzz=0 --forward --force --silent --dry-run -d "$root" <"$file" >/dev/null 2>&1 || {
				echo "ABORT    ${name} — forward dry-run failed on the live tree" >&2
				report_written
				exit 1
			}
			patch -p1 --fuzz=0 --forward --silent --no-backup-if-mismatch -d "$root" <"$file" || {
				echo "ABORT    ${name} — cleared its dry run but failed to apply; THIS ENTRY MAY BE HALF-WRITTEN" >&2
				report_written half
				exit 1
			}
			written=$((written + 1))
			echo "APPLIED  ${name}"
			;;
		apply:conflict)
			echo "CONFLICT ${name} — upstream changed; re-derive this patch by hand" >&2
			fail=1
			;;
		revert:applied)
			patch -p1 --fuzz=0 -R --force --silent --dry-run -d "$root" <"$file" >/dev/null 2>&1 || {
				echo "ABORT    ${name} — reverse dry-run failed on the live tree" >&2
				report_written
				exit 1
			}
			patch -p1 --fuzz=0 -R --forward --silent --no-backup-if-mismatch --remove-empty-files -d "$root" <"$file" || {
				echo "ABORT    ${name} — cleared its dry run but failed to revert; THIS ENTRY MAY BE HALF-WRITTEN" >&2
				report_written half
				exit 1
			}
			written=$((written + 1))
			echo "REVERTED ${name}"
			;;
		revert:*) echo "SKIP     ${name} (not applied)" ;;
	esac
done

want="$SRC_ENTRY"
[[ "$MODE" == "revert" ]] && want="$BUNDLE_ENTRY"
have="$(readlink "$BIN" 2>/dev/null || true)"
if [[ "$MODE" == "check" ]]; then
	[[ "$have" == "$SRC_ENTRY" ]] && echo "APPLIED  bin/omp -> src/cli.ts" || echo "PENDING  bin/omp -> ${have:-<missing>}"
elif [[ "$have" == "$want" ]]; then
	echo "SKIP     bin/omp already -> $(basename "$want")"
else
	ln -sfn "$want" "$BIN"
	echo "LINKED   bin/omp -> $(basename "$want")"
fi

if [[ $fail -ne 0 ]]; then
	echo "incomplete — see CONFLICT/MISSING above" >&2
	exit 1
fi
