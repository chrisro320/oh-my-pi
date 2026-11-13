# M7-prep — plan-driven install smoke and the M6 dual-mode runner (no candidate yet)

Scope: `patches/smoke/harness.py`, `patches/smoke/run-sandbox-smoke.py`; evidence under this directory.
Not touched: `apply.sh`, gates, families, rebase state, `publish-release.py`, running omp, DB, credentials, cache.
No real API request was issued; both runs used synthetic model providers inside `bwrap --unshare-net` with a private HOME/XDG/TMPDIR.

## 1. Retired-item assumptions found and removed

Reviewed `patches/smoke/*` and `patches/publish-release.py` (`prepare`/`publish` paths) against the confirmed retirement list (`research/retire-inventory.md`, `research/brief-common.md`).

| Assumption | Where | Status |
|---|---|---|
| gallery must render the `cache_turn` status segment | `run-sandbox-smoke.py` gallery assertion | **Changed.** That segment is the retired 0033 cache half (`family-status-accounting`; verified: `cache_turn` exists only in the 18.18.6 patch, absent from pristine 18.20.0). The assertion now requires `cache_turn` only when the selected plan carries 0033 (`apply.sh --print-capabilities`), mirroring `verify-main-cache-hit.ts` selection. The 18.18.6 expectation text and result are byte-identical. |
| `OMP_PAYLOAD_ARCHIVE=0` always injected | `harness.environment()` | **Changed.** The kill switch is only set when the plan's canonical companions (`apply.sh --print-companions`) include `payload-archive.ts`; 18.18.6 env unchanged (15 companions), 18.20.0 env omits it (9 companions). |
| "including the rebuilt native addon" / implicit overlay recipe | module docstring | **Changed.** Native provenance is now read from the family manifest `native` block (`upstream npm addons` + pinned per-file SHA-256) or, when absent, from `native/<version>/overlay.json` (`rebuilt overlay recipe`). Evidence records provenance and actual addon digests. For an upstream-native plan the two addons are asserted equal to the pinned npm bytes (mutation control below); an overlay plan keeps its old behaviour (no new assertion). |
| 15-companion set | smoke | None found: the smoke never stages or counts companions; `bound-controller` calls the ledger's own `apply.sh --check`, which already reads the manifest. |
| Devin wire / `/cron` / `idle ephemeral turn` | smoke | None found (grep). |
| native overlay recipe in publish | `publish-release.py prepare` | None found: `prepare` validates only `manifest.archives`, the candidate tree digest and package versions; `publish` requires the same six smoke checks + `status:"PASS"`. No change needed. |

New plan evidence in every smoke receipt: `plan.capabilities`, `plan.companions`/`companion_count`, `plan.cache_turn`, `plan.payload_archive_companion`, `plan.native` (source/package/pin), `plan.native_addons` (observed digests, `matches_plan`). It is read through the ledger's own `apply.sh --print-capabilities/--print-companions` and `.<<version>>-families/manifest.json`; no version literal was added (`patches/verify-no-version-literals.py` exit 0).

## 2. Dry runs (private-runtime mode, no install)

Commands (repo root, private HOME/XDG/TMPDIR chosen by the harness):

```sh
python3 patches/smoke/run-sandbox-smoke.py --runtime /var/tmp/omp-18200/m0b/runtime  --ledger patches \
  --out .tasks/stage/11-13-omp-18200-upgrade/research/m7-smoke-18.18.6.json          # exit 0, status=PASS
python3 patches/smoke/run-sandbox-smoke.py --runtime /var/tmp/omp-18200/m7/runtime   --ledger patches \
  --out .tasks/stage/11-13-omp-18200-upgrade/research/m7-smoke-18.20.0-pristine.json # exit 1, status=FAIL (expected)
```

| check | 18.18.6 candidate (PASS) | pristine 18.20.0 |
|---|---|---|
| version | exit 0, `omp/18.18.6` | exit 0, `omp/18.20.0` |
| cli-read | exit 0 | exit 0 (upstream mock provider works) |
| native-ipc | exit 0 | exit 0 (upstream addon + broker) |
| gallery | exit 0, cache_turn present, no `trn `, git samples | exit 0, cache_turn not required (plan 0033 absent), git samples |
| bound-controller | exit 0, all `APPLIED`, final source link | **exit 1**: `apply.sh --check` reports PENDING/CONFLICT (patch-dependent by design) |
| native-dialog | exit 0, all `PASS` | **exit 1**: patch-dependent legs (below) |

18.18.6 is unchanged versus the accepted prior evidence: all six assertions and `environment.keys` are equal to `.tasks/stage/11-09-omp-18186-upgrade/research/m8-smoke-18.18.6-final.json`; four offline controls matched; all four freeze digests held; private trees removed (`private_tree_removed: true`).

Pristine-18.20.0 failures, exactly the checks that need our patches:

- `bound-controller` — nothing is applied to the pristine tree; its stdout is the plan's own PENDING/CONFLICT/MISSING list.
- `native-dialog` — failing legs: settled native input late timer, native File copy for `C:\...`/`\\server\...`, MCP pending cancellation (native/keyboard), MCP discovery continuation, advisor Tools End. Owners: 0085 input-translation, 0050, 0090 (mcp-add-wizard), 0103. Passing on pristine: refused submit retry, POSIX/In-memory File copy, MCP cancel `none`, discovery `cancelled=false`, BTW Copy action.

**Cross-scope finding (reported to Main):** the `verify-native-dialog-lifecycle.ts` script (registered 0103, kept in the 18.20.0 menu) also asserts the 0050 `session-info-overlay` copy action for Windows/UNC paths (`path.includes("/")` → `path !== "In-memory"`). 0050 is retired for 18.20.0 and no 18.20.0 family touches `session-info-overlay.ts`, so those two legs will fail on the candidate unless they are plan-gated by 0050. The smoke's `native-dialog` check cannot reach PASS until the gate owner fixes that leg; nothing was edited outside `patches/smoke/`.

## 3. Mutation controls of the changed smoke legs

`research/m7-smoke-controls.json`:

- gallery: stable plan+runtime → matched; plan with 0033 against a runtime without `cache_turn` → **matched=false (red)**; candidate plan without 0033 against the candidate-like output → matched. Presence of a retired segment is tolerated by design (the smoke does not forbid an upstream segment; retirement is enforced by the family/plan).
- native: pristine upstream addon bytes → `matches_plan=true`; one flipped addon byte in a disposable copy → **`matches_plan=false` (red)**.
- payload-archive env: plan with the companion → `OMP_PAYLOAD_ARCHIVE="0"`; plan without it → variable absent.

## 4. M6 dual-mode run for the candidate (exact commands)

Modes (from `patches/worker-matrix.sh` and the 18.18.0 M6 evidence): `main` = no production worker pool (the standalone launcher declares no CLI worker host); `worker` = forced pool `hostsOnMain:false`, `maxWorkers:()=>4`, the selected runtime's real worker entry. Shipped `task.workerThreads=4` is asserted by the `default` leg of `verify-worker-runtime.ts`, not changed.

Gate set is plan-driven: `run-worker-matrix.py` / `run-worker-placement-controls.py` intersect their `NAMES` with `apply.sh --print-gates` for the runtime's registered version. For 18.20.0 that is **29 gates × 2 modes = 58 cells** (18.18.6 select 38 today; the prior 18.18.0 receipt had 43). Dropped by the plan as retired: `verify-main-cache-hit.ts`, `verify-hindsight-recall-snapshot.ts`, `verify-hindsight-recall-promotion-slot.ts`, `verify-devin-wire.ts`, `verify-devin-metadata.ts`, `verify-devin-idle-cascade-pin.ts`, `verify-context-persist-audit.ts`, `verify-idle-ephemeral-reservation.ts`, `verify-session-cache-keepalive.ts`.

Selected for 18.20.0:
`verify-usage-reset-format.ts`, `verify-usage-statusline-gate.ts`, `verify-usage-thread-providers.ts`, `verify-session-transfer-authority.ts`, `verify-date-cwd-journal-prefix.ts`, `verify-interrupt-prune-symmetry.ts`, `verify-reminder-persist.ts`, `verify-model-mention-surface-resume.ts`, `verify-model-effort-resume.ts`, `verify-oauth-durable-refresh.ts`, `verify-auth-unlock-extension.ts`, `verify-account-eligibility-retention.ts`, `verify-oauth-worker-single-owner.ts`, `verify-subagent-warm-revival-prompt.ts`, `verify-retry-slow-schedule.ts`, `verify-resume-cache-breakpoint.ts`, `verify-prefix-cache-compaction.ts`, `verify-codex-compaction-chain.ts`, `verify-remote-compaction-target-key.ts`, `verify-compaction-cache-liveness.ts`, `verify-anthropic-native-compaction-live-context.ts`, `verify-compaction-length-stop.ts`, `verify-manual-compaction-direct.ts`, `verify-compaction-live-chain-midnight.ts`, `verify-anthropic-thinking-drop-resume.ts`, `verify-anthropic-request-audit.ts`, `verify-anthropic-cache-boundaries.ts`, `verify-anthropic-threads-cache-shape.ts`, `verify-anthropic-threads-warm-compaction-isolation.ts`.

```sh
# 0. worker-matrix.sh refuses any runtime outside /tmp; work on a /tmp copy.
cp -a --reflink=auto "$CANDIDATE_RUNTIME" /tmp/m6-18200-candidate

# 1. Dual-mode matrix (both modes by default), one bounded receipt:
python3 patches/run-worker-matrix.py /tmp/m6-18200-candidate \
  .tasks/stage/11-13-omp-18200-upgrade/research/m6-matrix-18.20.0.json --timeout 600

# 2. Forced-placement controls: every selected forced-worker leg must reject a
#    fixture mutated to hostsOnMain:true/maxWorkers:0:
python3 patches/run-worker-placement-controls.py /tmp/m6-18200-candidate \
  .tasks/stage/11-13-omp-18200-upgrade/research/m6-placement-18.20.0.json

# 3. Real worker-runtime experiments and production mutation controls:
python3 patches/run-worker-runtime-controls.py /tmp/m6-18200-candidate \
  .tasks/stage/11-13-omp-18200-upgrade/research/m6-runtime-controls-18.20.0.json

# Spot check one gate in one mode (g = verify-<name>.ts):
bash patches/worker-matrix.sh /tmp/m6-18200-candidate main   patches/verify-<name>.ts
bash patches/worker-matrix.sh /tmp/m6-18200-candidate worker patches/verify-<name>.ts
```

`run-gates.py` cannot express worker mode; its full-menu batch runs `verify-worker-runtime.ts` (slow) once on the default path and is not a dual-mode substitute. `run-worker-matrix.py` already filters by the plan menu, so no `--gates` list is needed.

Precondition for step 3 (not fixed here, M6 owner): `run-worker-runtime-controls.py` hardcodes mutation targets and asserts each source line exists exactly once. On 18.20.0 `pi-coding-agent/src/thread/remote-agent-session.ts` no longer contains the 0033 `getMainCacheHitRate` mirror line (1 match in the 18.18.6 candidate, 0 in pristine 18.20.0), the four Devin control targets have 0 matches in pristine 18.20.0, and the payload-archive control's leg is plan-skipped because the companion is retired. Those six of nineteen controls must be plan-gated (skip when the owning capability/companion is absent) before the runtime-controls receipt can pass; the matrix (step 1) and placement controls (step 2) are already plan-driven.

## 5. Not run

- Candidate smoke (`--runtime <18.20.0 candidate>` and `--release` installed-path mode): no 18.20.0 candidate/staged release exists yet.
- M6 matrix/placement/runtime controls: no candidate; worker-matrix needs the frozen candidate, and step 3 needs the plan-gating above.
- Pristine 18.20.0 patch application: out of scope; the R slices own the rewrites.

## 6. Commands for M8 on the candidate

```sh
# private-runtime smoke (repository/sandbox acceptance)
python3 patches/smoke/run-sandbox-smoke.py --runtime "$CANDIDATE_RUNTIME" --ledger "$REPO/patches" \
  --out .tasks/stage/11-13-omp-18200-upgrade/research/m8-smoke-18.20.0.json
# installed-path smoke against the staged release (after `publish-release.py prepare`)
python3 patches/smoke/run-sandbox-smoke.py --release "$RELEASE" \
  --out .tasks/stage/11-13-omp-18200-upgrade/research/m8-install-smoke-18.20.0.json
```

Expected candidate result: six checks at exit 0, `status:"PASS"`, four offline controls matched, `freeze_unchanged` all true, and `native-dialog` passing only after the 0050 leg issue above is resolved. `publish` requires the same six `checks.<name>.exit == 0` plus `status:"PASS"`, so an unresolved native-dialog leg blocks publication, not just this report.

<!-- item m7-prep#1 ab2aa58cf803e99b -->
## m7-prep#1 · success

# M7-prep item 1 — done (report: `.tasks/stage/11-13-omp-18200-upgrade/research/m7-prep.md`)

## Files changed (only `patches/smoke/`; nothing else touched)
- `patches/smoke/run-sandbox-smoke.py`: plan-driven smoke. Reads the ledger's own `apply.sh --print-capabilities/--print-companions` and `.<<version>>-families/manifest.json`; records `plan` (capabilities, companions, `cache_turn`, payload-archive companion, native provenance + observed addon digests) in every receipt. Gallery now requires `cache_turn` only when the plan carries 0033. Native addons are asserted equal to the manifest `native` pin for upstream-native plans (none for overlay plans). Docstring no longer claims a rebuilt addon.
- `patches/smoke/harness.py`: `environment(..., payload_archive=True)`; `OMP_PAYLOAD_ARCHIVE=0` only when the plan ships `payload-archive.ts`.
- No native-overlay/15-companion/Devin/`/cron` assumptions existed elsewhere in smoke; `publish-release.py prepare/publish` needs no change (archives + manifest digest only, same six checks required).
- `patches/verify-no-version-literals.py` exit 0 (0 violations); syntax compile OK; no `__pycache__` left.

## Runs (private-runtime mode, private HOME/XDG/TMPDIR, bwrap --unshare-net; no install, no provider request)
1. `python3 patches/smoke/run-sandbox-smoke.py --runtime /var/tmp/omp-18200/m0b/runtime --ledger patches --out .../m7-smoke-18.18.6.json` → **exit 0, PASS**, 6/6 checks, 4/4 offline controls, all freeze digests held, private tree removed. Assertions and `environment.keys` are byte-identical to the accepted `m8-smoke-18.18.6-final.json`.
2. `python3 ... --runtime /var/tmp/omp-18200/m7/runtime --ledger patches --out .../m7-smoke-18.20.0-pristine.json` → **exit 1 (expected)**: version/cli-read/native-ipc/gallery PASS; `bound-controller` exit 1 (pristine tree, PENDING/CONFLICT patch list) and `native-dialog` exit 1 (patch-dependent legs 0085/0090/0103, plus two 0050-only File-copy legs) — the only failures.
3. Controls (`research/m7-smoke-controls.json`): gallery plan-with-0033 vs runtime without cache_turn → red; stable and candidate branches green; native one-byte flip → `matches_plan=false` (red), pristine pin → true; payload env present/absent per plan.

## Cross-scope blocker reported to Main
`verify-native-dialog-lifecycle.ts` (registered 0103, kept for 18.20.0, used by the smoke's `native-dialog` check) still asserts 0050's `session-info-overlay` copy action for `C:\...`/UNC paths; 0050 is retired and no 18.20.0 family touches that file. Those two legs must be plan-gated by 0050 or the candidate smoke cannot PASS. No edit made outside `patches/smoke/`.

## M6 dual-mode commands prepared (in the report, not run: no candidate)
`cp -a --reflink=auto "$CANDIDATE_RUNTIME" /tmp/m6-18200-candidate`, then
`python3 patches/run-worker-matrix.py /tmp/m6-18200-candidate .../m6-matrix-18.20.0.json --timeout 600` (29 plan-selected gates × main/worker = 58 cells; list in report),
`python3 patches/run-worker-placement-controls.py ...`,
`python3 patches/run-worker-runtime-controls.py ...`. Matrix and placement controls auto-filter by `apply.sh --print-gates`; runtime controls are NOT plan-aware (hardcoded 0081/Devin/payload mutation targets absent or skipped on 18.20.0) and must be plan-gated by the M6 owner first — documented as a precondition.

## Not run
Candidate smoke and `--release` installed-path mode (no candidate), M6 matrix/placement/runtime controls (no candidate; runtime-controls precondition above).

<!-- pool-summary b9408726ef4d3f02 -->
## 池彙總（m7-prep）

Pool `m7-prep` completed (1 item(s), 1 batch(es)).

## m7-prep-1-b1 · agent `m7-prep-1` · completed
- [m7-prep#1] completed — # Target: M7-prep — make the install smoke and worker-thread checks ready for a…

{
  "m7-prep#1": "# M7-prep item 1 — done (report: `.tasks/stage/11-13-omp-18200-upgrade/research/m7-prep.md`)\n\n## Files changed (only `patches/smoke/`; nothing else touched)\n- `patches/smoke/run-sandbox-smoke.py`: plan-driven smoke. Reads the ledger's own `apply.sh --print-capabilities/--print-companions` and `.<<version>>-families/manifest.json`; records `plan` (capabilities, companions, `cache_turn`, payload-archive companion, native provenance + observed addon digests) in every receipt. Gallery now requires `cache_turn` only when the plan carries 0033. Native addons are asserted equal to the manifest `native` pin for upstream-native plans (none for overlay plans). Docstring no longer claims a rebuilt addon.\n- `patches/smoke/harness.py`: `environment(..., payload_archive=True)`; `OMP_PAYLOAD_ARCHIVE=0` only when the plan ships `payload-archive.ts`.\n- No native-overlay/15-companion/Devin/`/cron` assumptions existed elsewhere in smoke; `publish-release.py prepare/publish` needs no change (archives + manifest digest only, same six checks required).\n- `patches/verify-no-version-literals.py` exit 0 (0 violations); syntax compile OK; no `__pycache__` left.\n\n## Runs (private-runtime mode, private HOME/XDG/TMPDIR, bwrap --unshare-net; no install, no provider request)\n1. `python3 patches/smoke/run-sandbox-smoke.py --runtime /var/tmp/omp-18200/m0b/runtime --ledger patches --out .../m7-smoke-18.18.6.json` → **exit 0, PASS**, 6/6 checks, 4/4 offline controls, all freeze digests held, private tree removed. Assertions and `environment.keys` are byte-identical to the accepted `m8-smoke-18.18.6-final.json`.\n2. `python3 ... --runtime /var/tmp/omp-18200/m7/runtime --ledger patches --out .../m7-smoke-18.20.0-pristine.json` → **exit 1 (expected)**: version/cli-read/native-ipc/gallery PASS; `bound-controller` exit 1 (pristine tree, PENDING/CONFLICT patch list) and `native-dialog` exit 1 (patch-dependent legs 0085/0090/0103, plus two 0050-only File-copy legs) — the only failures.\n3. Controls (`research/m7-smoke-controls.json`): gallery plan-with-0033 vs runtime without cache_turn → red; stable and candidate branches green; native one-byte flip → `matches_plan=false` (red), pristine pin → true; payload env present/absent per plan.\n\n## Cross-scope blocker reported to Main\n`verify-native-dialog-lifecycle.ts` (registered 0103, kept for 18.20.0, used by the smoke's `native-dialog` check) still asserts 0050's `session-info-overlay` copy action for `C:\\...`/UNC paths; 0050 is retired and no 18.20.0 family touches that file. Those two legs must be plan-gated by 0050 or the candidate smoke cannot PASS. No edit made outside `patches/smoke/`.\n\n## M6 dual-mode commands prepared (in the report, not run: no candidate)\n`cp -a --reflink=auto \"$CANDIDATE_RUNTIME\" /tmp/m6-18200-candidate`, then\n`python3 patches/run-worker-matrix.py /tmp/m6-18200-candidate .../m6-matrix-18.20.0.json --timeout 600` (29 plan-selected gates × main/worker = 58 cells; list in report),\n`python3 patches/run-worker-placement-controls.py ...`,\n`python3 patches/run-worker-runtime-controls.py ...`. Matrix and placement controls auto-filter by `apply.sh --print-gates`; runtime controls are NOT plan-aware (hardcoded 0081/Devin/payload mutation targets absent or skipped on 18.20.0) and must be plan-gated by the M6 owner first — documented as a precondition.\n\n## Not run\nCandidate smoke and `--release` installed-path mode (no candidate), M6 matrix/placement/runtime controls (no candidate; runtime-controls precondition above)."
}
Transcript: history://m7-prep-1 · full output: agent://m7-prep-1

Pool queue drained.
