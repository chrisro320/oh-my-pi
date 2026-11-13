# R1 follow-up — location-bound provenance and provider-set base URLs

## Result and handoff

Review items 2 and 3 are closed. The rebase state still has eight accepted families, `next = 8`, and no pending family. Family 2 was amended; no later family was prepared and no export was run.

- Rebase state: `/var/tmp/omp-18200/rebase`.
- Accepted through-8 snapshot: `/var/tmp/omp-18200/r1-state-through8-snapshot`.
- Private candidate runtime: `/home/chris/checkouts/r1-state-18200/node_modules` (ovnfs fork of the R2 runtime, overlaid with the amended snapshot).
- Stable runtime: `/var/tmp/omp-18200/m0b/runtime/node_modules`.
- Final through-8 source digest: `5dbca7657ea9386a8bfc9629cb8f68810f13ff57a686ae4f65f2b9efc626224f`.

Repository edits are limited to the rebase tool, its tests, `patches/verify-usage-thread-providers.ts`, and this report. Runtime source/snapshot/resolution changes are inside the assigned rebase state. TASK.md, exported family patches/manifests, apply.sh, stable patches, and the live installation were not edited.

## Review item 2 — bind seed occurrences to mapped hunks

`patch_hunks` retains each hunk's complete old-side preimage and every change's old-side anchor. A seed hunk is eligible for automatic provenance only when its complete preimage has exactly one match in that family's frozen `before` file. Uniquely mapped upstream line offsets remain supported. New-file seeds map to their empty preimage; nonempty-file insertions without identifying context, conflicted preimages, and repeated preimages require an explicit resolution.

Seed-line matching now includes the mapped old-side location, not just path/side/text. Additions use their old-side insertion boundary, so changes earlier in the output cannot transfer a seed allowance to another block. Exact occurrence consumption and the existing hash-/line-bound resolution records remain intact. The retirement denylist added by R2 remains mandatory and unchanged.

Added regressions cover:

1. Leave `old` untouched in its seeded block, but make the same `old -> local` edit in a different block: acceptance rejects the misplaced edit until an explicit resolution is recorded.
2. Two identical old-side hunk preimages: numeric proximity alone does not certify either block; explicit resolution is required.
3. One unique hunk shifted by upstream lines: automatic provenance still works.
4. Two distinct source hunks cannot both borrow one surviving target block; overlapping mapped preimages require explicit resolution.

Command:

```sh
python3 .tasks/stage/11-13-omp-18200-upgrade/research/test-rebase-families-18.20.0.py
```

Exit **0**, **16/16 tests OK**. These include all 12 existing R1/R2 tests. Final output: `/var/tmp/omp-18200/r1-state-tool-tests-final.log`.

A separate in-memory negative control restored the old path/side/text-only key and ran only the misplaced-edit regression. It produced one assertion failure, no harness errors: `AssertionError: RuntimeError not raised`. The control did not edit the tool on disk. Evidence: `/var/tmp/omp-18200/r1-state-tool-old-text-key-control.log`.

### Existing accepted-family certification

The first stricter `check` exited 1, as expected: previously text-only allowances were no longer sufficient. An independent per-family audit identified these families:

| Family | Why an explicit location record was needed | Newly reviewed record contents |
|---|---|---:|
| usage-pipeline | Upstream request-key and broker restructuring changed the complete seed preimages around read-only collection and provider-set fan-out | 28 occurrences in `pi-ai/src/auth/usage.ts` |
| persistent-prefix-resume | Upstream-changed preimages around the model-selection interface, writable adoption, skip-restore handling, and journal restore/publish helpers | 38 in `agent-session.ts`; 76 in `session-tools.ts` (includes its 7 existing explicit occurrences) |
| 0074 | Both cache-control retry rungs have the same complete old-side preimage; neither may borrow the other's seed occurrence | 4 occurrences, explicitly locating `rebuildParams(streamFailure)` at accepted lines 3612 and 3676 |

These changes were inspected in their accepted contexts and recorded with `record-resolution --family <family> --path <path> --reason <specific explanation>`. Their source bytes were not changed by this recertification. Existing usage session/declaration records remain valid. The actual provider-URL amendment has its own 10-occurrence resolution record, described below.

Detailed pre-recertification audit, including each untraced line: `/var/tmp/omp-18200/r1-state-location-audit-before.json`.

Final command:

```sh
python3 .tasks/stage/11-13-omp-18200-upgrade/research/rebase-families-18.20.0.py check
```

Exit **0**, audit PASS for **all eight accepted families**, zero-fuzz replay equals work:

```text
through: family-image-display
accepted: 8
replay_equals_work: true
digest: 5dbca7657ea9386a8bfc9629cb8f68810f13ff57a686ae4f65f2b9efc626224f
```

Final line audit:

| Family | Location-bound seed occurrences | Explicit-resolution occurrences |
|---|---:|---:|
| status-accounting | 59 | 0 |
| usage-pipeline | 478 | 98 |
| image-budget-snapcompact | 12 | 0 |
| persistent-prefix-resume | 1713 | 114 |
| 0046 | 23 | 0 |
| 0069 | 85 | 0 |
| 0074 | 162 | 4 |
| image-display | 450 | 0 |

Full final check output: `/var/tmp/omp-18200/r1-state-check-final.log`. Detailed trace remains `/var/tmp/omp-18200/rebase/audit.json`.

## Review item 3 — family 2 amendment

**Accepted: yes, amended.** `pi-coding-agent/src/thread/services/auth-remote.ts` now adds every `options.providers` member to the resolver domain in addition to the singular provider, stored/previously requested providers, and built-in usage endpoints. The extra provider list is optional, so health/reset callers preserve their existing behavior. No new list is allocated by the runtime expansion.

Commands used:

```sh
python3 .tasks/stage/11-13-omp-18200-upgrade/research/rebase-families-18.20.0.py amend \
  --family family-usage-pipeline --path pi-coding-agent/src/thread/services/auth-remote.ts
python3 .tasks/stage/11-13-omp-18200-upgrade/research/rebase-families-18.20.0.py record-resolution \
  --family family-usage-pipeline --path pi-coding-agent/src/thread/services/auth-remote.ts \
  --reason '<include all requested cold aliases in the worker resolver domain; preserve singular/health/reset behavior>'
```

Both exited **0**; the record pins the 10 non-seed changed-line occurrences and exact accepted-file hash.

- Accepted family-2 hunks: **79 -> 81**, still 30 paths. The two additional helper hunks and the re-anchored existing reports hunk implement the domain expansion.
- Stable/narrowed incoming family-2 seed remains 75 hunks; retirement counts and capability ownership are unchanged. No retired hunk or capability was added.
- Amended family patch SHA-256 (not exported): `0c8856fb0ed3ae104fa01401603c9821fd86a41329cac8451562639e4908e1a1`.
- Families 1 and 3–8 retain their accepted source bytes. Their explicit provenance records changed only where the stricter tool demanded location certification.

### New gate leg

Main confirmed the other R1 gate worker had finished before this gate was edited. Its new reset-consent sweep and the pinned-consumer gate were preserved.

The cold-alias leg runs through the real existing worker pool/RPC links:

1. Create main-side AuthStorage with two custom alias adapters, runtime inference keys, and **no stored credentials** for either alias. Neither alias is a bundled provider.
2. In a fresh worker-side view of that storage, make the first `usage.reports` query using only `providers: [aliasA, aliasB]` and a worker-local synchronous URL resolver; no singular provider or prior availability lookup can supply the aliases.
3. Observe the actual requests passed by the main-side usage dispatcher to both adapters. Both carry their respective configured URLs.
4. Assert both reports return across the worker boundary.

The adapter fixtures never use transport; a denial is installed for their `usageFetch`. The small worker module is generated inside the gate's private scratch directory and removed by its existing cleanup.

The new regression uses `plan.since("18.20.0")`, the first plan with this fix. Frozen 18.18.6 has the same preexisting cold-alias limitation and cannot truthfully pass this regression without changing its locked plan. On stable the gate prints the explicit SKIP reason; all its existing stable legs still execute. This boundary was reported to Main. No claim is made that stable's cold-alias behavior was fixed.

## Scoped gate evidence

All commands below used `patches/run-gates.py`: `bwrap --unshare-net`, private HOME/XDG/TMPDIR, read-only/protected runtime, and unchanged before/after runtime digests. No full gate menu was run.

```sh
python3 patches/run-gates.py \
  --node-modules /home/chris/checkouts/r1-state-18200/node_modules \
  --families family-usage-pipeline -j 1 \
  --out /var/tmp/omp-18200/r1-state-family2-candidate-final \
  --json /var/tmp/omp-18200/r1-state-family2-candidate-final.json

python3 patches/run-gates.py \
  --node-modules /var/tmp/omp-18200/m0b/runtime/node_modules \
  --gates verify-usage-thread-providers -j 1 \
  --out /var/tmp/omp-18200/r1-state-thread-stable-final \
  --json /var/tmp/omp-18200/r1-state-thread-stable-final.json
```

Both exited **0**:

| Gate | 18.20.0 through family 8 | 18.18.6 |
|---|---|---|
| verify-usage-statusline-gate | PASS | not requested/run by this slice |
| verify-usage-thread-providers | PASS, including both cold aliases | PASS; cold-alias regression explicitly skipped |

Candidate executed the existing configured/runtime/resolver precedence, request-key/account-pinned consumer, broker filtering, seven-URL normalization, read-only collection, turn/in-flight gating, provider-set session/cache/salvage consumers, all nine per-window reset sweeps, real worker single/multiple/empty/unrestricted set matrix, and new cold-alias dispatch. Stable executed all its existing applicable thread-provider legs; newer reset-consent and cold-alias legs are version-selected out.

The final candidate log prints: `provider-set base URLs: both cold aliases reached main-side usage dispatch`.

The initial candidate run exited 1 because Bun did not expose the probe export from a percent-encoded data URL; the gate fixture now uses a normal scratch `.ts` module. This was a fixture failure, not a passing batch. Evidence is retained at `/var/tmp/omp-18200/r1-state-family2-candidate.json`. The final commands above passed after that repair.

Runtime SHA-256 before = after:

- Candidate: `54268a0a01abf5bd6670ec3429bfa2b366341add1a6922c09836baebfbb2d8f2` (17,465 entries).
- Stable: `43915f3fc7a6ddd9d5a6b66438a4e9d59ea6cb0752d8e185ec9fc92a5aa33548` (17,421 entries).

## Provider-URL mutation control

A separate ovnfs fork of the positive runtime reverted only the reports call to singular-provider `baseUrlTable(..., options?.provider)`. The helper still supported lists, but the worker stopped passing its set.

```sh
python3 patches/run-gates.py \
  --node-modules /home/chris/checkouts/r1-state-url-mutant/node_modules \
  --gates verify-usage-thread-providers -j 1 \
  --out /var/tmp/omp-18200/r1-state-thread-url-mutant \
  --json /var/tmp/omp-18200/r1-state-thread-url-mutant.json
```

Exit **1**, meaningful assertion failure:

```text
AssertionError: every cold alias in a worker provider set carries its base URL to main-side usage dispatch
alias A: actual baseUrl undefined, expected https://litellm-a.example.test/v1
alias B: actual baseUrl undefined, expected https://litellm-b.example.test/v1
```

The mutant runtime's own before/after SHA-256 remained `56b460e330b70c53aa037c0c746ce1716fddd1970918085ffc1051817cdc3826`. It was removed with `ovnfs rm r1-state-url-mutant` (exit 0); receipts/logs remain.

## Remaining boundary

No open implementation issue in this slice. Stable's preexisting cold-provider-set URL limitation is intentionally unchanged. The new provenance policy is deliberately conservative: future nonunique or upstream-changed complete hunk preimages require a reviewed `record-resolution`, not text-only certification.

Main owns the fixed-point reviewer, subsequent families, export/manifests, version-literal/coverage checks, final full batches/oracle, thread-mode matrix, release smoke and any installation. Those checks were not run by this slice. No real API request or live omp/DB/credential/cache write was performed; candidate creation and all gate traffic stayed in the scratch runtimes/private offline sandboxes.
