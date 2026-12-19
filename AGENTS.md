# Repository Guidelines

## Project Overview
Maintain patch families, companion extensions, core checks, and release tooling for `@oh-my-pi/omp`. This is not the upstream application checkout: application sources belong to external `node_modules/@oh-my-pi/*` packages.

## Architecture & Data Flow
`patches/versions.json` names the one supported plan → `patches/.<version>-families/` orders diffs and pins archives → `patches/upgrade.sh` assembles a pristine runtime, applies the plan, links the patched CLI, runs the sandboxed smoke and the core checks, and optionally publishes. `apply.sh` owns plan resolution, chain status and companion staging; `publish-release.py` owns the immutable release closure. Companion extensions are deployed separately from the patch chain.

## Key Directories
- `patches/.<version>-families/`: `plan.tsv` orders patches and package roots; `manifest.json` pins archives, families, companions and the candidate digest.
- `patches/checks/`: one file per core check, each ≤ 90 lines; run against a runtime's `node_modules` by `upgrade.sh`.
- `patches/smoke/`: four sandboxed acceptance checks (`version`, `cli-read`, `native-ipc`, `bound-controller`) and their JSON receipt.
- `patches/*-extension.ts`: companion sources, such as `cron-extension.ts` mirrored as `cron.ts` in the extension directory.
- `patches/.retired/`: historical evidence; not an active plan and excluded from release copies.

## Development Commands
Use the registered `VERSION`; `upgrade.sh` keeps everything under `/var/tmp/omp-upgrade-<version>/`.

| Purpose | Command |
|---|---|
| Upgrade end to end, stop before install | `bash patches/upgrade.sh "$VERSION"` |
| Upgrade and publish | `bash patches/upgrade.sh "$VERSION" --install` |
| Inspect the plan; no patch application | `OMP_PATCH_VERSION="$VERSION" bash patches/apply.sh --print-plan` |
| Report the installed release's chain state (the repo copy checks the retired global tree) | `OMP_PATCH_VERSION="$VERSION" bash ~/.omp/patches/apply.sh --check` |
| Run the four smoke checks on a candidate | `python3 patches/smoke/run-sandbox-smoke.py --runtime "$RUNTIME" --ledger patches --out /var/tmp/smoke.json` |
| Run the patched CLI | `bun "$RUNTIME/node_modules/@oh-my-pi/pi-coding-agent/src/cli.ts" --help` |

There is no repository-wide build, lint, or typecheck script. `upgrade.sh` performs the only build (`bun build src/cli.ts`) and every acceptance step. Deployment commands belong in the runbook, not routine verification.

## Code Conventions & Common Patterns
- Match the touched file: TypeScript generally uses tabs and double quotes; Python uses four-space indentation and `snake_case`; Bash drivers use `set -euo pipefail`. Patch capability IDs have four digits.
- A core check is `patches/checks/<name>.ts`: `bun <check> <node_modules-dir>`, exit 0 with `PASS <name>`, or exit 1 with `FAIL <name>: <reason>`. Import omp by absolute runtime path (dynamic `import()`), never through this repo or the global install.
- Extensions receive `ExtensionAPI` through an exported factory and register hooks, commands, or tools there. Keep mutable state factory-local; there is no dependency-injection container or shared application store.
- Async lifecycle work uses `AbortController`/composed signals plus generation checks to reject stale completions. Keep activation/protocol failures explicit; only best-effort diagnostic hooks suppress errors. Error classes are module-specific, not a global hierarchy.
- Rebase shared-file families in `plan.tsv` order: later hunks depend on earlier output. Use the language-specific version-registry helper instead of another supported-version list.
- When porting, accept only zero new `tsc` errors of the patched runtime over pristine, never "same as the previous version": `bun build` does not type-check, and errors carried over from 19.6.1 hid a broken broker usage call that smoke and every check missed.

## Important Files
- `patches/upgrade.sh`: one-command upgrade; `patches/apply.sh`: plan controller; `patches/publish-release.py`: release CLI.
- [PATCHES.md](patches/PATCHES.md): capability ownership and companions. [DEPLOYMENT-RUNBOOK.md](patches/DEPLOYMENT-RUNBOOK.md): upgrade, patch-failure, install, DB backup and rollback procedures.

## Runtime/Tooling Preferences
Use Bun for TypeScript runtime scripts, Python 3 for Python tools, and Bash with Linux utilities. There is no root package manifest or global install step; `upgrade.sh` writes its own runtime `package.json` under `/var/tmp` and installs exact `@oh-my-pi` versions there. Sandboxed runs require `bwrap`; checks and smoke run under `--unshare-net` with private HOME/TMPDIR.

## Testing & QA
- Acceptance is: the patches apply to a pristine runtime with zero fuzz, the patched CLI bundles and starts, and the core customizations still work. Upstream bugs and edge cases are out of scope.
- Core behavior lives in `patches/checks/*.ts` (≤ 90 lines each); `upgrade.sh` step g runs every one and fails the upgrade on any failure. A check must pass on the patched runtime and fail on the pristine target version.
- `patches/smoke/` proves version output, a real CLI read, native IPC/broker, and `apply.sh --check` (all `APPLIED`, source link last) inside private copies of runtime and ledger.
- Isolation is not optional: no network, no real credentials, no real `$HOME`, no live agent data. Write evidence outside `/tmp` (normally `/var/tmp`).
- The old per-gate verification suite was deleted (Git history keeps it); do not reintroduce a second verification convention.
