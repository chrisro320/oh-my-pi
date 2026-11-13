#!/usr/bin/env bash
# One-command omp upgrade: assemble a pristine runtime, apply the patch plan,
# check the patched tree, and optionally stage and publish it.
#
#   bash patches/upgrade.sh 18.20.0            # steps a-g, stops before install
#   bash patches/upgrade.sh 18.20.0 --install  # also prepare, smoke and publish
#
# Every step prints its elapsed seconds. All work stays under
# /var/tmp/omp-upgrade-<version>/ (pristine + runtime + private HOME/TMPDIR).
set -euo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)"
VERSION="${1:-}"
shift || true
INSTALL=0
for arg in "$@"; do
	case "$arg" in
		--install) INSTALL=1 ;;
		*) echo "usage: $0 <version> [--install]" >&2; exit 2 ;;
	esac
done
[[ "$VERSION" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]] || {
	echo "usage: $0 <N.N.N version> [--install]" >&2
	exit 2
}
umask 022

ROOT="/var/tmp/omp-upgrade-${VERSION}"
PRISTINE="${ROOT}/pristine"
RUNTIME="${ROOT}/runtime"
WORK="${ROOT}/work"
BUN="$(command -v bun)" || { echo "bun must be on PATH" >&2; exit 2; }
command -v bwrap >/dev/null 2>&1 || { echo "bwrap is required for the sandboxed smoke and checks" >&2; exit 2; }

STEP_LABEL=""
STEP_START=0
STEP_TIMES=()
step_start() {
	STEP_LABEL="$1"
	STEP_START=$SECONDS
	printf '\n== %s\n' "$1"
}
step_end() {
	local elapsed=$((SECONDS - STEP_START))
	STEP_TIMES+=("$(printf '%-28s %4ss' "$STEP_LABEL" "$elapsed")")
	printf '== %s: %ss\n' "$STEP_LABEL" "$elapsed"
}

# a. Retarget the family plan when the version differs from the registered one.
step_start "a. plan version"
CURRENT="$(python3 -B -c 'import json,sys; print(json.load(open(sys.argv[1]))["supported"][0])' "${HERE}/versions.json")"
if [[ "$VERSION" == "$CURRENT" ]]; then
	echo "registered plan is already ${VERSION}"
else
	OLD_DIR="${HERE}/.${CURRENT}-families"
	NEW_DIR="${HERE}/.${VERSION}-families"
	[[ -d "$OLD_DIR" ]] || { echo "family plan missing: ${OLD_DIR}" >&2; exit 2; }
	[[ ! -e "$NEW_DIR" ]] || { echo "target plan already exists: ${NEW_DIR}" >&2; exit 2; }
	cp -a "$OLD_DIR" "$NEW_DIR"
	for file in "$NEW_DIR"/*; do
		base="${file##*/}"
		[[ "$base" == *"-v${CURRENT}"* ]] && mv "$file" "${file//-v${CURRENT}/-v${VERSION}}"
	done
	python3 -B - "$NEW_DIR" "$CURRENT" "$VERSION" <<'PY'
import json, sys
from pathlib import Path
directory, old, new = Path(sys.argv[1]), sys.argv[2], sys.argv[3]
for name in ("plan.tsv", "manifest.json"):
    path = directory / name
    path.write_text(path.read_text().replace(f".{old}-families/", f".{new}-families/").replace(f"-v{old}.patch", f"-v{new}.patch"))
manifest = directory / "manifest.json"
data = json.loads(manifest.read_text())
data["version"] = new
manifest.write_text(json.dumps(data, indent=2) + "\n")
PY
	rm -rf "$OLD_DIR"
	echo "family plan: .${CURRENT}-families -> .${VERSION}-families"
	python3 -B - "${HERE}/versions.json" "$VERSION" <<'PY'
import json, sys
from pathlib import Path
Path(sys.argv[1]).write_text(json.dumps({"supported": [sys.argv[2]]}, indent=2) + "\n")
PY
fi
step_end

# b. Assemble the pristine runtime once; every run copies it afresh.
step_start "b. assemble runtime"
mkdir -p "$ROOT" "$ROOT/bun-cache" "$ROOT/assemble-home" "$ROOT/assemble-tmp"
PRISTINE_OK=1
if [[ ! -f "$PRISTINE/package.json" ]]; then
	PRISTINE_OK=0
else
	python3 -B - "$PRISTINE" "$VERSION" <<'PY' || PRISTINE_OK=0
import json, sys
from pathlib import Path
root, version = Path(sys.argv[1]), sys.argv[2]
if not (root / "node_modules/@oh-my-pi/pi-coding-agent/package.json").is_file():
    raise SystemExit(1)
if json.loads((root / "package.json").read_text())["dependencies"].get("@oh-my-pi/pi-coding-agent") != version:
    raise SystemExit(1)
PY
fi
if [[ "$PRISTINE_OK" != 1 ]]; then
	rm -rf "$PRISTINE"
	mkdir -p "$PRISTINE"
	cat >"$PRISTINE/package.json" <<JSON
{
  "name": "omp-upgrade-runtime",
  "private": true,
  "type": "module",
  "version": "0.0.0",
  "dependencies": {
    "@babel/parser": "^7.29.7",
    "@oh-my-pi/pi-coding-agent": "${VERSION}",
    "@opentelemetry/api": "^1.9.1",
    "@opentelemetry/api-logs": "^0.220.0",
    "@opentelemetry/context-async-hooks": "2.9.0",
    "@opentelemetry/exporter-logs-otlp-proto": "^0.220.0",
    "@opentelemetry/exporter-metrics-otlp-proto": "^0.220.0",
    "@opentelemetry/exporter-trace-otlp-proto": "^0.220.0",
    "@opentelemetry/resources": "2.9.0",
    "@opentelemetry/sdk-logs": "^0.220.0",
    "@opentelemetry/sdk-metrics": "2.9.0",
    "@opentelemetry/sdk-trace-base": "2.9.0",
    "@opentelemetry/sdk-trace-node": "2.9.0",
    "axe-core": "4.13.0",
    "puppeteer-core": "25.3.0",
    "lucide-react": "^1.24.0",
    "react": "19.2.7",
    "react-dom": "19.2.7"
  }
}
JSON
	(
		cd "$PRISTINE"
		env -i PATH="$PATH" HOME="$ROOT/assemble-home" TMPDIR="$ROOT/assemble-tmp" \
			BUN_INSTALL_CACHE_DIR="$ROOT/bun-cache" "$BUN" install --ignore-scripts
	)
fi
python3 -B - "$PRISTINE/node_modules" "$VERSION" <<'PY'
import json, sys
from pathlib import Path
nm, version = Path(sys.argv[1]), sys.argv[2]
wrong = []
for manifest in sorted(nm.glob("@oh-my-pi/*/package.json")):
    found = json.loads(manifest.read_text()).get("version")
    if found != version:
        wrong.append(f"{manifest.parent.name}={found}")
if wrong:
    raise SystemExit(f"mixed @oh-my-pi versions (want {version}): " + ", ".join(wrong))
PY
rm -rf "$RUNTIME"
cp -a --reflink=auto "$PRISTINE" "$RUNTIME"
echo "pristine: ${PRISTINE}"
echo "runtime:  ${RUNTIME}"
step_end

# c. Apply the plan to the fresh runtime with a private HOME.
step_start "c. apply patches"
rm -rf "$WORK"
mkdir -p "$WORK/home/.bun/install/global" "$WORK/home/.bun/bin" "$WORK/tmp"
ln -s "$RUNTIME/node_modules" "$WORK/home/.bun/install/global/node_modules"
APPLY_LOG="$WORK/apply.log"
if ! HOME="$WORK/home" OMP_PATCH_CANDIDATE=1 OMP_PATCH_VERSION="$VERSION" \
	bash "$HERE/apply.sh" >"$APPLY_LOG" 2>&1; then
	echo "patches did not apply; failing entries:" >&2
	grep -E '^(PLAN FAIL|CONFLICT|MISSING)' "$APPLY_LOG" >&2 || tail -20 "$APPLY_LOG" >&2
	echo "nothing was installed" >&2
	exit 1
fi
echo "applied: $(grep -c '^APPLIED ' "$APPLY_LOG" || true) patch file(s)"
step_end

# d. Refresh the manifest fields publish-release.py prepare reads.
step_start "d. manifest"
python3 -B "$HERE/publish-release.py" manifest --ledger "$HERE" --runtime "$RUNTIME" --version "$VERSION"
step_end

# e. The patched CLI must bundle. `omp-legacy-pi-modules` is a virtual module
# that only the official compiled build defines; source mode cannot resolve it,
# so it is the one external (the pristine tree fails the same way without it).
step_start "e. link check"
LINK_DIR="$WORK/link"
mkdir -p "$LINK_DIR"
if ! "$BUN" build "$RUNTIME/node_modules/@oh-my-pi/pi-coding-agent/src/cli.ts" --target=bun \
	--outdir "$LINK_DIR" --external omp-legacy-pi-modules >"$WORK/link.log" 2>&1; then
	tail -20 "$WORK/link.log" >&2
	echo "the patched CLI does not bundle" >&2
	exit 1
fi
rm -rf "$LINK_DIR"
echo "bun build ok"
step_end

# f. Sandboxed smoke of the patched runtime.
step_start "f. smoke"
rm -f "$ROOT/smoke.json" "$ROOT/smoke-release.json" "$ROOT/prepare.json"
TMPDIR="$WORK/tmp" python3 -B "$HERE/smoke/run-sandbox-smoke.py" \
	--runtime "$RUNTIME" --ledger "$HERE" --out "$ROOT/smoke.json"
step_end

# g. Every core check, offline, against the patched runtime.
step_start "g. checks"
mkdir -p "$WORK/checks-home" "$WORK/checks-tmp"
failed=()
shopt -s nullglob
checks=("$HERE"/checks/*.ts)
if (( ${#checks[@]} == 0 )); then
	echo "no core checks yet"
fi
for check in "${checks[@]}"; do
	if HOME="$WORK/checks-home" TMPDIR="$WORK/checks-tmp" timeout 600 \
		bwrap --die-with-parent --unshare-net --bind / / --dev /dev --proc /proc -- \
		"$BUN" "$check" "$RUNTIME/node_modules"; then
		:
	else
		failed+=("$(basename "$check")")
	fi
done
if (( ${#failed[@]} > 0 )); then
	echo "failed checks: ${failed[*]}" >&2
	exit 1
fi
echo "checks: ${#checks[@]} passed"
step_end

# h. Stop before publication unless --install was requested.
if [[ "$INSTALL" != 1 ]]; then
	printf '\nupgrade verified. To stage and publish:\n  bash %s %s --install\n' "$0" "$VERSION"
	printf '\nstep timings:\n'
	printf '  %s\n' "${STEP_TIMES[@]}"
	exit 0
fi

step_start "h. install"
python3 -B "$HERE/publish-release.py" prepare --home "${HOME:?}" --runtime "$RUNTIME" \
	--ledger "$HERE" --version "$VERSION" >"$ROOT/prepare.json"
RELEASE="$(python3 -B -c 'import json,sys; print(json.load(open(sys.argv[1]))["release"])' "$ROOT/prepare.json")"
echo "release: ${RELEASE}"
TMPDIR="$WORK/tmp" python3 -B "$HERE/smoke/run-sandbox-smoke.py" --release "$RELEASE" --out "$ROOT/smoke-release.json"
python3 -B "$HERE/publish-release.py" publish --release "$RELEASE" --smoke "$ROOT/smoke-release.json" >/dev/null
echo "published: ${RELEASE}"
step_end

printf '\nstep timings:\n'
printf '  %s\n' "${STEP_TIMES[@]}"
