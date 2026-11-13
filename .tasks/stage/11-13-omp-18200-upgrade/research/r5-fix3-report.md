# R5 fix 3 — IRC wake ownership gate evidence

## Result and scope

**PASS.** The ten new/changed IRC legs pass on Main's fixed candidate in both main and actual forced-worker modes. The entire stable notebook gate passes in both modes. Both requested five-gate production batches pass. All five mutations fail on their own behavioral assertions in both modes; every new/changed leg has an expected-red control. Source runtime hashes are unchanged, and the version-literal guard is clean.

Repository implementation changes are confined to `patches/verify-context-notes-append-projection.ts`, plus this requested report. No product source, rebase state, accepted patch, companion, TASK.md, live installation, credential, DB or cache was edited. Mutation edits existed only in disposable ovnfs checkouts. No product defect was exposed by these fixtures.

Inputs:

- Fixed candidate: `/home/chris/checkouts/r5fix3-through18/node_modules` (Main's supplied `6208046b…` rebase state).
- Previous candidate: `/home/chris/checkouts/r5fix2-through18/node_modules` — hashed for immutability only; no behavioral result against it is claimed.
- Stable: `/var/tmp/omp-18200/m0b/runtime/node_modules`.

Evidence directory: `/var/tmp/omp-18200/r5fix3-legs-evidence/`.

- `commands.json`: exact executable commands, exit codes, matrix/control stdout, preparation and cleanup; production-batch entries reference their separate runner receipts.
- `mutations.json`: each selected leg, expected assertion, observed failure, mode and exit code.
- `runtime-hashes.json`: source, positive matrix-input and mutation-input hashes before/after.
- `matrix-*.log`, `mutation-*.log`, `version-literals.log`: retained individual receipts.

## Gate changes and interleavings

The existing four pending-hook legs now require **exactly two** evaluations of `whenWorkPoolYieldSettled()`: the first join and revalidation of the same promise after the transition. The ninth-evaluation fixture escape hatch remains, so the old re-queue loop fails its count assertion rather than starving the timer until timeout.

The parked-follow-up fixture starts with an empty transcript, calls public `followUp()`, crosses an event-loop boundary, and proves zero provider calls plus exactly one queued follow-up. Public `abort({ reason: USER_INTERRUPT_LABEL })` preserves that queue and ensures the follow-up stays blocked even after a cancelled transition's IRC turn leaves a provider-valid tail. At the held rebuild barrier the queue must be empty, proving that the wake actually parked it. The fixtures use real inline `session_before_switch` extension hooks held by 25-ms timers; all transcript changes use public `newSession()`/`switchSession()`.

| Await / interleaving | Leg(s) | Observed accepted behavior | Negative control |
|---|---|---|---|
| First yield join resolves while a new-session or switch hook is pending; hook cancels | `irc-pooled-rebuild-pending-hook-{new-session,switch-session}` | Timer settles; exactly two barrier evaluations; zero provider calls/notebook receipts during hook; one wake prompt afterward | Restore old park-and-return branch: all corresponding legs fail bounded count, `9 !== 2` |
| Same, hook commits replacement | Corresponding existing `-commit` legs | Exactly two evaluations; no old wake prompt or queued IRC record after commit | Same loop mutation, same named count assertion |
| Wake holds a blocked old-session follow-up; hook commits | `irc-pending-hook-parked-follow-up-{new-session,switch-session}-commit` | Replacement queue is empty; zero old wake/follow-up sends | Unconditional parked-follow-up restoration: old queue length `1 !== 0` |
| Same, hook cancels | `irc-pending-hook-parked-follow-up-{new-session,switch-session}-cancel` | Follow-up restored exactly once, byte-identically; only IRC wake dispatched; follow-up absent from every provider payload and not auto-sent | Drop restoration after releasing hold: queue `[]` differs from original one-message queue |
| A newer held yield promise becomes current while hook is pending; hook cancels | `irc-pending-hook-newer-yield-tail` | Re-reads/joins newer tail; zero provider calls and notebook receipts before release; exactly one IRC prompt and one notebook injection afterward | Break immediately after transition wait: premature notebook receipt, `1 !== 0` |
| A second new-session request is made synchronously after the real first transition wait settles but before the wake continuation resumes | `irc-transition-queued-after-wait` | Wrapper observes second transition requested; both real hooks cancel; zero calls/receipts during second hook; exactly one wake afterward | Drop post-wait `isSessionTransitioning` recheck: provider call during second pending hook, `1 !== 0` |

Only the public yield-barrier method is stubbed for controlled promises. The second-transition fixture wraps the public transition wait, calls its real implementation, then synchronously requests the second public `newSession()` before resolving to the wake. It does not alter private lifecycle state. Notebook evidence is the real journal's `custom_message` delivery receipt and the scripted provider payload.

All six new legs use `plan.since("18.20.0")`. Stable prints explicit SKIP reasons: it predates transcript-owned parked-follow-up restoration and atomic post-transition yield/transition revalidation. Existing stable scenarios remain enabled.

## Positive matrix commands

Private runtimes were ovnfs checkouts mounted under `/tmp`, opened without modifying either source:

```sh
ovnfs --state /var/tmp/omp-18200/r5fix3-legs-ovnfs \
  --mount /tmp/omp-r5fix3-legs-checkouts \
  new /home/chris/checkouts/r5fix3-through18 --name candidate
ovnfs --state /var/tmp/omp-18200/r5fix3-legs-ovnfs \
  --mount /tmp/omp-r5fix3-legs-checkouts \
  new /var/tmp/omp-18200/m0b/runtime --name stable
```

Both exited **0**. Both initial matrix-input hashes matched their source runtimes.

For each of `MODE=main` and `MODE=worker`, the candidate command was:

```sh
bash patches/worker-matrix.sh /tmp/omp-r5fix3-legs-checkouts/candidate "$MODE" \
  patches/verify-context-notes-append-projection.ts \
  --scenario=irc-pooled-rebuild-pending-hook-new-session \
  --scenario=irc-pooled-rebuild-pending-hook-new-session-commit \
  --scenario=irc-pooled-rebuild-pending-hook-switch-session \
  --scenario=irc-pooled-rebuild-pending-hook-switch-session-commit \
  --scenario=irc-pending-hook-parked-follow-up-new-session-commit \
  --scenario=irc-pending-hook-parked-follow-up-new-session-cancel \
  --scenario=irc-pending-hook-parked-follow-up-switch-session-commit \
  --scenario=irc-pending-hook-parked-follow-up-switch-session-cancel \
  --scenario=irc-pending-hook-newer-yield-tail \
  --scenario=irc-transition-queued-after-wait
```

Stable used the full gate, without selectors:

```sh
bash patches/worker-matrix.sh /tmp/omp-r5fix3-legs-checkouts/stable "$MODE" \
  patches/verify-context-notes-append-projection.ts
```

| Runtime / executed scope | Main | Forced worker | Receipts under evidence directory |
|---|---|---|---|
| Fixed candidate, all ten new/changed legs | exit **0**, **10/10 PASS** | exit **0**, **10/10 PASS** | `matrix-new-candidate-{main,worker}.log` |
| Stable, complete notebook gate | exit **0**, **21/21 PASS** | exit **0**, **21/21 PASS** | `matrix-full-stable-{main,worker}.log` |

The matrix worker launcher requires acquisition of a real worker, checks the returned worker identity and propagates the worker's gate exit code. A full candidate worker gate beyond the requested ten-leg slice was not run; the production batch below ran its full notebook gate in main mode.

## Requested production gate batches

```sh
python3 patches/run-gates.py \
  --node-modules /home/chris/checkouts/r5fix3-through18/node_modules \
  --gates verify-context-notes-append-projection,verify-subagent-warm-revival-prompt,verify-rollover-answered-request,verify-extensions-load-18180,verify-anthropic-threads-warm-compaction-isolation \
  --companions /var/tmp/omp-18200/r3-fixtures/companions-18200 -j 1 \
  --out /var/tmp/omp-18200/r5fix3-candidate-selected \
  --json /var/tmp/omp-18200/r5fix3-candidate-selected.json

python3 patches/run-gates.py \
  --node-modules /var/tmp/omp-18200/m0b/runtime/node_modules \
  --gates verify-context-notes-append-projection,verify-subagent-warm-revival-prompt,verify-rollover-answered-request,verify-extensions-load-18180,verify-anthropic-threads-warm-compaction-isolation \
  --companions /var/tmp/omp-18200/m0b/companions-18186 -j 1 \
  --out /var/tmp/omp-18200/r5fix3-stable-selected \
  --json /var/tmp/omp-18200/r5fix3-stable-selected.json
```

Both commands exited **0**, **5/5 PASS**, with unchanged runtime digests. Every gate row's recorded exit is **0**. Candidate notebook ran **34/34 PASS**; stable notebook ran **21/21 PASS**. The other four rows are warm revival, answered-request rollover, extension loading and Anthropic-thread warm-compaction isolation, exactly as requested. Per-gate logs are under each runner output's `logs/`; the JSON paths above contain the individual exits and runtime digests. These were scoped five-gate batches, not full-menu acceptance batches.

All behavioral commands ran under the existing `bwrap --unshare-net --unshare-pid` launchers with private HOME/XDG/TMPDIR and protected source inputs. The gate rejects `fetch`; its only model transport is the scripted mock. No real API request was made.

## Mutation commands and receipts

Each control was a separate ovnfs checkout of the fixed candidate at `/tmp/omp-r5fix3-legs-checkouts/control-NAME`. Each matrix invocation then made its own further disposable runtime copy. The command shape was:

```sh
bash patches/worker-matrix.sh /tmp/omp-r5fix3-legs-checkouts/control-NAME "$MODE" \
  patches/verify-context-notes-append-projection.ts --scenario=LEG [--scenario=LEG ...]
```

Exact selector arguments are retained in `commands.json`; `mutations.json` independently records the selected names and accepted assertions.

| NAME / mutation | Selected legs | Main | Worker | Log prefix |
|---|---|---|---|---|
| `loop`: transition wait → deferred re-queue and return | All four existing pending-hook legs | exit **1**, **4/4 own assertions red** | exit **1**, **4/4 own assertions red** | `mutation-loop-` |
| `restore`: remove parked restoration's disposed/session-generation fence | Both new parked-follow-up commit legs | exit **1**, **2/2 red** | exit **1**, **2/2 red** | `mutation-restore-` |
| `drop-restore`: release hold, return before restoring | Both new parked-follow-up cancel legs | exit **1**, **2/2 red** | exit **1**, **2/2 red** | `mutation-drop-restore-` |
| `tail`: break after transition wait, before re-reading current tail | Newer-yield-tail leg | exit **1**, own receipt assertion red | exit **1**, same assertion red | `mutation-tail-` |
| `recheck`: same-tail break no longer checks pending transition | Transition-queued-after-wait leg | exit **1**, own no-dispatch assertion red | exit **1**, same assertion red | `mutation-recheck-` |

This is **10 expected-red process runs / 20 named leg failures**, covering every new/changed leg in both modes. Worker logs print the gate's own named failure before the launcher's subsequent `worker gate exited 1` assertion; neither loader errors nor timeouts were counted.

One evidence-collector assertion initially expected the newer-tail mutation to fail its provider-call assertion. The gate instead caught the earlier forbidden notebook receipt (`1 !== 0`) before provider transport setup. Only the collector's expected-assertion metadata was corrected to that observed, equally targeted assertion. No product/gate edit or behavioral rerun was needed; the original logs remain retained.

## Immutability, static check and cleanup

The digest algorithm is the production runner's SHA-256 over sorted `relative-path\0file-sha256\n` entries, relative to the directory holding `node_modules`.

| Source | Entries | Before = after |
|---|---:|---|
| Fixed candidate | 17,471 | `7829885ce5965124b39013f32a9319f965afc637ae7ca53d9330f2031e774345` |
| Previous candidate, hash-only | 17,471 | `2756d27591580edd9e3ef6216aa8e4caa29838d12ae3c790642d21e88a3f6be6` |
| Stable | 17,421 | `43915f3fc7a6ddd9d5a6b66438a4e9d59ea6cb0752d8e185ec9fc92a5aa33548` |

Both positive matrix inputs also remained byte-identical to their sources. Each already-mutated control input had the same hash before and after its test runs. Evidence: `runtime-hashes.json` and both production JSON receipts.

```sh
python3 patches/verify-no-version-literals.py
```

Exit **0**:

```text
registry: 18.18.6, 18.20.0 (exactly 2: ok)
TOTAL 0 version literals in 0 files (scanned 125; allowed: 157 in comments, 27 as since() boundaries)
```

All seven private ovnfs checkouts (two positive inputs and five mutation controls) were removed with `ovnfs ... rm NAME`, each exit **0**. Their dedicated daemon was stopped with `ovnfs ... stop`, exit **0**. Evidence/logs remain under `/var/tmp/omp-18200/`. No export, rebase amendment/check, installation, native build, full gate menu, commit, stash/reset or unrelated validation was performed by this worker.
