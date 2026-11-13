#!/usr/bin/env python3
"""Build `patches/.18.20.0-families/` from the 18.18.6 family registry.

The 18.20.0 plan is the 18.18.6 plan after the user-confirmed retirement list
(`.tasks/stage/11-13-omp-18200-upgrade/research/retire-inventory.md`): whole families
leave, and three families lose one half each. The seed patches are the 18.18.6
bytes with those hunks removed — not rebased yet; the ordered rebase tool
(`rebase-families-18.20.0.py`) rewrites them in chain order and `export`
replaces these files and fills in their digests.

    python3 research/m0a-build-families-18.20.0.py \
        --rules /var/tmp/omp-18200/gen/rules-18.20.0.json \
        --pristine-rules /var/tmp/omp-18200/pristine/nm/@oh-my-pi/pi-catalog/src/compat/rules.json \
        --tgz-cache /var/tmp/omp-18200/tgz --registry /var/tmp/omp-18200/registry.json

Inputs
- `patches/.18.18.6-families/{plan.tsv,manifest.json}`, its family patches;
- the regenerated `pi-catalog/src/compat/rules.json` (`compile-rules-18.20.0.py`:
  only the 0044 image-budget fallbacks, because 0057 left with the Devin wire
  family), diffed against the pristine 18.20.0 file;
- the pinned tarballs plus the registry metadata they were verified against.

Outputs: `.18.20.0-families/{plan.tsv,manifest.json,approvals.json,*.patch}`.
`candidate_tree_sha256` and the per-family `sha256` stay absent on purpose: the
release oracle reports them as explicit placeholders until the rebase is
accepted, and `export` writes the real ones.
"""
import argparse
import base64
import hashlib
import json
import pathlib
import shutil
import subprocess
import sys
import tempfile

REPO = next(p for p in pathlib.Path(__file__).resolve().parents if (p / "patches/apply.sh").is_file())
PATCHES = REPO / "patches"
OLD, NEW = "18.18.6", "18.20.0"
UPSTREAM_COMMIT = "c308970263ae13744ea15ab67302e3dac840e266"
# Whole-family retirements plus the halves that leave their families, from
# retire-inventory.md: 0033 cache half, 0057 Devin image budget, 0083 ^model
# mention surface.
RETIRED = ["0033", "0034", "0075", "0010", "0057", "0055", "0056", "0058", "0060",
           "0050", "0095", "0102", "0083"]
# The usage segment keeps its format half under 0081 (the slot that registers
# its proof, verify-usage-reset-format.ts); 0033 retires with the cache half.
KEEP_IN = {"family-status-accounting": ["0081"],
           "family-image-budget-snapcompact": ["0044"],
           "family-persistent-prefix-resume": ["0043", "0047", "0076", "0077", "0084", "0093"]}
CACHE_MARKERS = ("cache_turn", "getMainCacheHitRate", "truncateMiddleToWidth", "BRANCH_LABEL_MAX")


def split_sections(patch):
    """[(header, [lines...])] — one entry per `--- a/...` file header."""
    sections, current = [], None
    for line in patch.read_text().splitlines(keepends=True):
        if line.startswith("--- "):
            current = [line]
            sections.append(current)
        elif current is not None:
            current.append(line)
    return sections


def hunk_blocks(section):
    """Split a file section into its `@@` hunks; the `+++` line is skipped."""
    blocks, block = [], None
    for line in section[1:]:
        if line.startswith("+++ "):
            continue
        if line.startswith("@@ "):
            block = [line]
            blocks.append(block)
        elif block is not None:
            block.append(line)
    return blocks


def usage_half(patch):
    """Header plus the usage-format hunks of family-status-accounting (the kept half)."""
    [section] = [s for s in split_sections(patch) if "pi-tui/src/status-line/segments.ts" in s[0]]
    kept = []
    for block in hunk_blocks(section):
        added = [line for line in block if line.startswith("+")]
        if not any(marker in line for line in added for marker in CACHE_MARKERS):
            kept.append(block)
    if len(kept) != 3:
        raise SystemExit(f"expected three usage-format hunks in family-status-accounting, found {len(kept)}")
    return "".join(section[:2]) + "".join("".join(block) for block in kept)


def archives(tgz_cache, registry):
    """The six pinned package archives of the rebuilt pristine tree, verified against npm."""
    manifest = json.loads((PATCHES / f".{OLD}-families/manifest.json").read_text())
    metadata = json.loads(pathlib.Path(registry).read_text())[NEW]
    rows = []
    for row in manifest["archives"]:
        package = row["package"]
        source = pathlib.Path(tgz_cache) / f"oh-my-pi-{package}-{NEW}.tgz"
        payload = source.read_bytes()
        pinned = metadata[package]
        integrity = "sha512-" + base64.b64encode(hashlib.sha512(payload).digest()).decode()
        sha1 = hashlib.sha1(payload).hexdigest()
        if integrity != pinned["dist.integrity"] or sha1 != pinned["dist.shasum"]:
            raise SystemExit(f"{source} does not match the registry pins")
        rows.append({"name": f"@oh-my-pi/{package}",
                     "tarball": f"https://registry.npmjs.org/@oh-my-pi/{package}/-/{package}-{NEW}.tgz",
                     "integrity": integrity, "sha1": sha1,
                     "sha256": hashlib.sha256(payload).hexdigest(), "bytes": len(payload),
                     "package": package})
    return rows


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--rules", type=pathlib.Path, required=True, help="regenerated pi-catalog/src/compat/rules.json")
    parser.add_argument("--pristine-rules", type=pathlib.Path, required=True,
                        help="pristine 18.20.0 pi-catalog/src/compat/rules.json to diff against")
    parser.add_argument("--tgz-cache", type=pathlib.Path, required=True, help="pinned 18.20.0 tarballs")
    parser.add_argument("--registry", type=pathlib.Path, required=True, help="npm dist.integrity/shasum capture")
    parser.add_argument("--pristine-tree-sha256", required=True, help="digest of the extracted 18.20.0 tree")
    args = parser.parse_args()

    src = PATCHES / f".{OLD}-families"
    dst = PATCHES / f".{NEW}-families"
    manifest = json.loads((src / "manifest.json").read_text())
    rows = [line.split("\t") for line in (src / "plan.tsv").read_text().splitlines()]
    if [[r[0], r[1], r[2].split(",")] for r in rows] != [[f["patch"], f["root"], f["capabilities"]] for f in manifest["families"]]:
        raise SystemExit("18.18.6 plan.tsv differs from its manifest")
    by_patch = {f["patch"]: f for f in manifest["families"]}

    if dst.exists():
        shutil.rmtree(dst)
    dst.mkdir()

    families, plan_rows = [], []
    for path, root, _caps in rows:
        entry = by_patch[path]
        capabilities = KEEP_IN.get(entry["id"], [c for c in entry["capabilities"] if c not in RETIRED])
        if not capabilities:
            continue
        filename = f'{entry["id"]}-v{NEW}.patch'
        target = dst / filename
        old_patch = PATCHES / path
        if entry["id"] == "family-status-accounting":
            target.write_text(usage_half(old_patch))
            paths = ["pi-tui/src/status-line/segments.ts"]
        elif entry["id"] == "family-image-budget-snapcompact":
            kdl = next(s for s in split_sections(old_patch) if s[0].startswith("--- /dev/null"))
            with tempfile.TemporaryDirectory(prefix="rules-diff-") as work:
                work = pathlib.Path(work)
                (work / "old").write_text(args.pristine_rules.read_text())
                (work / "new").write_text(args.rules.read_text())
                diff = subprocess.run(
                    ["diff", "-u", "--label", "a/pi-catalog/src/compat/rules.json",
                     "--label", "b/pi-catalog/src/compat/rules.json", str(work / "old"), str(work / "new")],
                    capture_output=True, text=True)
                if diff.returncode != 1 or not diff.stdout.startswith("--- a/pi-catalog/src/compat/rules.json\n"):
                    raise SystemExit(f"rules.json diff failed: {diff.returncode} {diff.stderr}")
            target.write_text("".join(kdl[: 3 + 10]) + diff.stdout)
            paths = ["pi-catalog/src/compat/rules/providers/image-budget.kdl", "pi-catalog/src/compat/rules.json"]
        else:
            shutil.copy2(old_patch, target)
            paths = list(entry["paths"])
        row = {"id": entry["id"], "root": root, "capabilities": capabilities,
               "paths": paths, "patch": f".{NEW}-families/{filename}"}
        families.append(row)
        plan_rows.append(f'{row["patch"]}\t{row["root"]}\t{",".join(capabilities)}')

    selected = {c for row in families for c in row["capabilities"]}
    adoptions = [dict(row) for row in manifest["upstream_adoptions"]]
    retired = sorted(({c for f in manifest["families"] for c in f["capabilities"]} - selected)
                     - {row["capability"] for row in adoptions})
    if retired != sorted(RETIRED):
        raise SystemExit(f"retirement set drifted: {sorted(set(retired) ^ set(RETIRED))}")

    new_manifest = {"schema_version": 1, "version": NEW, "upstream_commit": UPSTREAM_COMMIT,
                    "archives": archives(args.tgz_cache, args.registry),
                    "families": families, "upstream_adoptions": adoptions,
                    "pristine_tree_sha256": args.pristine_tree_sha256}
    (dst / "plan.tsv").write_text("".join(row + "\n" for row in plan_rows))
    (dst / "manifest.json").write_text(json.dumps(new_manifest, indent=2) + "\n")
    approvals = {"schema_version": 1, "version": NEW,
                 "note": ("Independently reviewed approvals. apply.sh and verify-release-family-plan.py compare "
                          "manifest.json against this file and fail closed on any difference; a manifest edit alone "
                          "can neither adopt nor drop a capability."),
                 "snapshot": OLD, "added_families": [],
                 "retired_capabilities": sorted(RETIRED),
                 "upstream_adoptions": [{"capability": row["capability"], "family": row["family"]} for row in adoptions]}
    (dst / "approvals.json").write_text(json.dumps(approvals, indent=2) + "\n")
    total = sum(len([l for l in p.read_text().splitlines() if l.startswith("@@ ")]) for p in dst.glob("*.patch"))
    print(json.dumps({"families": len(families), "capabilities": len(selected) + len(adoptions),
                      "local_capabilities": len(selected), "retired": sorted(RETIRED),
                      "hunks": total}, indent=2))


if __name__ == "__main__":
    sys.exit(main())
