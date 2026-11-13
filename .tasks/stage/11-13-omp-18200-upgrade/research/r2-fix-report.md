# R2 follow-up — pre-volatile anchor, global retirement denials, truthful gate scope

## Result and handoff

All three assigned review items are closed. The rebase state remains accepted through family 8 (`family-image-display`), with no later family prepared and no export run.

- Rebase state: `/var/tmp/omp-18200/rebase`.
- Source digest: `a76400583070128af2caae16090d31675d72f0ee43242b87d644d7051f838ff7`.
- Accepted through-8 snapshot: `/var/tmp/omp-18200/r2-fix-through8-snapshot`.
- Private positive runtime: `/home/chris/checkouts/r2-fix-18200/node_modules`, an ovnfs fork of the previous R1 state runtime, overlaid with that snapshot.
- Stable runtime: `/var/tmp/omp-18200/m0b/runtime/node_modules`.

Repository edits are limited to the rebase tool and its tests, `verify-anthropic-cache-boundaries.ts`, `verify-anthropic-request-audit.ts`, `verify-model-mention-surface-resume.ts`, and this report. The source amendment and its resolution record are in the assigned rebase state. TASK.md, exported patches/manifests, stable sources/plans, and the live installation were not edited.

## 1. Family 0074 — preserve the pre-volatile history anchor

**Accepted: yes, amended.** The existing selector hunk now reserves one message breakpoint for the newest cacheable message before the first per-call mark, before selecting the rolling tail, decimation checkpoints, and second tail candidate. Both the new anchor and all existing anchors consume the same `4 - headBreakpoints` budget.

Per-call provenance still does not prohibit rolling anchors. Therefore the previously tested byte-stable replacement projection continues to populate the first request's cache and advance on the next request. No extension output is frozen or replaced with old bytes. Server-cleared messages still truncate the eligible prefix; marks after that barrier are discarded during the backward walk, so the new anchor cannot escape the retained clear-at rule. There is no new provider-side array allocation.

| Family | Accepted hunks before follow-up | Accepted hunks after | Emitted paths |
|---|---:|---:|---:|
| `0074-omp-anthropic-context-cache-boundaries` | 15 | 15 | 2, unchanged |

The modified region is the existing prompt-cache selector, not a new path or an independently re-anchored family. The two emitted paths remain `anthropic-images.ts` and `anthropic.ts`. All retired request-archive removals remain intact.

- Before patch SHA-256: `c3f17a38762c0bf6dd9ea9292ae6140467de54114d49665cfae6a0a58d1adc94`.
- After patch SHA-256: `f82a4abb99ca40a5df650ec751c51282506a953020b8200ea2ab48a9c68417d3`.
- Count/hash receipt: `/var/tmp/omp-18200/r2-fix-amend-receipt.json`.

Commands, both exit **0**:

```sh
python3 .tasks/stage/11-13-omp-18200-upgrade/research/rebase-families-18.20.0.py amend \
  --family 0074-omp-anthropic-context-cache-boundaries --path pi-ai/src/providers/anthropic.ts
python3 .tasks/stage/11-13-omp-18200-upgrade/research/rebase-families-18.20.0.py record-resolution \
  --family 0074-omp-anthropic-context-cache-boundaries --path pi-ai/src/providers/anthropic.ts \
  --reason "Preserve one cacheable pre-volatile history anchor before the first per-call projection while retaining rolling anchors and the shared four-breakpoint budget; discard per-call marks after the first server-cleared barrier. Preserve the previously reviewed credit-safe retry rungs."
```

The resolution pins **21** non-seed changed-line occurrences, including the previously reviewed retry-rung occurrences. Other accepted families were not amended.

### Real changing-projection fixture

`verify-anthropic-cache-boundaries.ts` now loads another real inline context extension through `loadExtensionFromFactory` and drives `ExtensionRunner.emitContext`. Only history message 2 is rewritten; its text changes on every request. Stable messages 0–1 precede it; a 24-text-block assistant and later user turns follow it. Assertions require fewer than 15 wire user turns, more than 20 suffix content blocks, unchanged earlier history, changing projected bytes, a pre-volatile anchor, an advancing rolling anchor, and at most four total breakpoints. The fixture runs on both OAuth and API-key requests.

Upstream intentionally treats the first sighting of an in-place history projection as stable. The fixture therefore sends that initial pass before asserting the subsequent per-call marks. It checks that both repeated projections mark exactly message 2, including after appending history. Appended assistant messages are distinct objects; reusing the same object in two history positions was an invalid fixture alias for upstream's history-index tracking.

Final observed output, for **both OAuth and API key**:

```text
first: [1,4]
second: [1,6]
pre-volatile history anchored beyond 20-block lookback; rolling anchor retained; at most four breakpoints
```

The existing byte-stable replacement case remains **`[0]` then `[1,2]`**.

### Frozen stable boundary

The new regression exposed the same preexisting missing-anchor limitation in frozen 18.18.6; its selector has no per-call handling. Per the stable-plan immutability contract, the new regression uses `plan.since("18.20.0")`. Stable prints an explicit **SKIP** for this new repair, not a claimed pass, and all preexisting stable gate legs still run. Main was informed of this boundary. No claim is made that the stable selector gained this fix.

## 2. Retirement denials apply across every family

`audit_family` now tests each added line against **all** `RETIRED_ADDITIONS` patterns, rather than selecting the pattern by the current family ID. This check runs before any seed/resolution approval. Existing `accept`, `check`, and `export` entry points all use it. The location-bound hunk matching from R1 was left intact.

New regression: an unrelated `family-input-translation` seed targets `pi-coding-agent/src/session/agent-session.ts`, adds `session.hasIdleEphemeralReservation();` outside its seed, and records that exact change through `record-resolution`. `accept` rejects it as a retired addition. Even forcing a matching accepted snapshot does not bypass `check` or `export`. Existing positive coverage still allows the retained agents/eval journal and upstream nonoptional advertisement.

```sh
python3 .tasks/stage/11-13-omp-18200-upgrade/research/test-rebase-families-18.20.0.py
```

Exit **0**, **17/17 tests OK**, including all 16 previous provenance/retirement tests.

In-memory negative control: restored owner-only denial selection in the imported audit function and ran the new regression. The unittest result was **one failure, zero errors**, with:

```text
AssertionError: RuntimeError not raised
```

No tool file was changed by that control. Evidence: `/var/tmp/omp-18200/r2-fix-owner-only-denial-control.log`.

### All accepted-family check

```sh
python3 .tasks/stage/11-13-omp-18200-upgrade/research/rebase-families-18.20.0.py check
```

Exit **0**. Global retirement/provenance audit **PASS for all eight accepted families**, followed by:

```json
{"through":"family-image-display","accepted":8,"replay_equals_work":true,"digest":"a76400583070128af2caae16090d31675d72f0ee43242b87d644d7051f838ff7"}
```

Generated audit evidence remains at `/var/tmp/omp-18200/rebase/audit.json`; family 0074 has 158 seed-line occurrences and 21 explicit-resolution occurrences. This was the scoped zero-fuzz accepted-family check, not the final full oracle.

## 3. Decided retirements are reported accurately

No 0083 runtime persistence was restored. Candidate `verify-model-mention-surface-resume.ts` now prints:

```text
SKIP changed-role resume advertisement: 0083 persistence is retired; adopt upstream in-process freezing and accept one cache rebuild after modelRoles change on resume (DECISIONS: 退役與保留能力)
PASS model-mention surface resume: eval surface: the published eval tool names survive a fresh-process resume
```

Stable still executes and passes its changed-grants/model scenario, reporting preserved task and eval description bytes. The capability guard remains unchanged; only the missing explicit skip reason was added.

The candidate branch of `verify-anthropic-request-audit.ts` now states in its comments and PASS output that its no-write assertion covers **the retired per-request archive only**. Upstream `http-inspector` 400/413 error dumps and explicitly enabled `PI_REQ_DEBUG` diagnostics are out of scope. Neither upstream diagnostic behavior was changed.

## Scoped gate evidence

Every run below used `patches/run-gates.py`, hence `bwrap --unshare-net`, private HOME/XDG/TMPDIR, protected source runtimes, and before/after runtime hashing. No full gate batch was run.

Initial subset command (same arguments with the stable runtime and `r2-fix-stable` output stem):

```sh
python3 patches/run-gates.py \
  --node-modules /home/chris/checkouts/r2-fix-18200/node_modules \
  --gates verify-anthropic-cache-boundaries,verify-anthropic-request-audit,verify-model-mention-surface-resume,verify-anthropic-threads-cache-shape \
  -j 1 --out /var/tmp/omp-18200/r2-fix-candidate --json /var/tmp/omp-18200/r2-fix-candidate.json
```

Both initial commands exited **1**, with **3/4 gates PASS**. Only the new boundary fixture failed. Those failures and the intermediate boundary-only fixture failures are retained, not counted as passes. The first fixture wrongly expected upstream's first-seen projection to be marked; the later fixture reused one assistant object at two history positions. Both were repaired as described above. The initial stable failure additionally established its preexisting selector limitation.

Final boundary commands:

```sh
python3 patches/run-gates.py \
  --node-modules /home/chris/checkouts/r2-fix-18200/node_modules \
  --gates verify-anthropic-cache-boundaries -j 1 \
  --out /var/tmp/omp-18200/r2-fix-boundary-candidate-accepted \
  --json /var/tmp/omp-18200/r2-fix-boundary-candidate-accepted.json
python3 patches/run-gates.py \
  --node-modules /var/tmp/omp-18200/m0b/runtime/node_modules \
  --gates verify-anthropic-cache-boundaries -j 1 \
  --out /var/tmp/omp-18200/r2-fix-boundary-stable-accepted \
  --json /var/tmp/omp-18200/r2-fix-boundary-stable-accepted.json
```

Both exited **0**. Across the final result for each gate, **4/4 scoped gates pass on each runtime**, with the explicit stable skip boundary above:

| Gate | Candidate evidence | Stable evidence |
|---|---|---|
| Anthropic cache boundaries | `r2-fix-boundary-candidate-accepted.json`; 27 ordinary captures, new OAuth/API-key changing projection cases plus all existing image/concurrency/retry cases | `r2-fix-boundary-stable-accepted.json`; 21 existing ordinary captures, explicit new-regression SKIP |
| Anthropic request audit | `r2-fix-candidate.json`, individual PASS; 10 real plain/gzip main/side/refresh/native-compaction/replay requests, no retired archive | `r2-fix-stable.json`, individual PASS; existing final-wire archive/baseline/isolation/usage/warmer/I/O/opt-out legs |
| Model-mention surface resume | `r2-fix-candidate.json`, individual PASS; retained eval-name journal/resume, explicit changed-role SKIP | `r2-fix-stable.json`, individual PASS; model mention/control, eval journal, tagged effort, changed grants/model resume |
| Anthropic thread cache shape | `r2-fix-candidate.json`, individual PASS; enabled and disabled thread modes, create/continues, hooks vs wire, changed-history re-anchor, no retired archive | `r2-fix-stable.json`, individual PASS; existing stable thread/archive legs |

Runtime SHA-256 before = after in every positive run:

- Candidate: `c78f4f436481f3f1fd1c182ac6d8c7cb888b9167f240ba2ea51cb33dc3c39b4e` (17,465 entries).
- Stable: `43915f3fc7a6ddd9d5a6b66438a4e9d59ea6cb0752d8e185ec9fc92a5aa33548` (17,421 entries).

### New boundary mutation controls

A separate ovnfs fork of the positive runtime was used. Each command used the same offline runner with `--gates verify-anthropic-cache-boundaries -j 1` and exited **1** on the new assertion, not a loading/fixture error:

| Mutation | Receipt | Observed result |
|---|---|---|
| Remove only the new pre-volatile anchor loop | `/var/tmp/omp-18200/r2-fix-no-volatile-anchor-final.json` | Byte-stable replacement case still passes; OAuth changing case has `[3,4]` then `[5,6]` and fails `an explicit pre-volatile anchor must preserve the stable earlier history` |
| Restore that loop for OAuth but suppress it for API-key requests | `/var/tmp/omp-18200/r2-fix-no-volatile-anchor-apikey.json` | OAuth changing case passes `[1,4]` / `[1,6]`; API-key case has `[3,4]` / `[5,6]` and fails the same pre-volatile assertion |

Both mutation runtime digests were unchanged during their runs. The mutation checkout was removed with `ovnfs rm r2-fix-no-volatile-anchor` (exit **0**); logs/receipts remain. No new mutation is claimed for the output-only request-audit scope clarification or the capability-selected SKIP text.

## Remaining boundary

No open implementation issue remains in this slice. Frozen stable's preexisting selector limitation is explicitly unchanged, not silently accepted as a passed regression.

Main owns the fixed-point reviewer, R3 and subsequent families, export/manifests, static version/coverage checks, full oracle and full two-version acceptance batches, background-thread matrix, release smoke, and installation approval. Those broader checks were **not run** here. For handoff, the rebase tool tests and `check` can be reproduced with the commands above; the prepared positive runtime is retained for scoped gate reproduction.

No installation, commit, real provider/API request, or live omp/DB/credential/cache write occurred. All request-builder traffic terminated in the offline gate transports inside the private network-disabled sandboxes.
