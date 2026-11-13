# M6 worker-mode gate repairs

## Outcome and scope

All four assigned gates pass in **both modes on the pinned 18.20.0 candidate**; the same four gates also pass in both modes on 18.18.6. These are 16 spot cells, not a full-menu batch. Every gate's mutation controls executed in each mode and were rejected at their behavioral assertions.

**The loader-control problem is not new in 18.20.0.** Before editing, all three loader-based gates reproduced the same worker failure on stable 18.18.6. The fourth failure was a **fixture serialization/timing problem**, not a `task.steps` warm-revival product bug. No product, family, rebase-state or worker-runner change was needed.

Changed only:

- `patches/verify-oauth-durable-refresh.ts`
- `patches/compaction-session-policy-probe.ts` (the helper used by `verify-remote-compaction-target-key.ts`; its entrypoint is unchanged)
- `patches/verify-anthropic-thinking-drop-resume.ts`
- `patches/verify-subagent-warm-revival-prompt.ts`

No changes to `apply.sh`, `run-worker-*.py`, runtime sources, family patches, rebase state or TASK.md. No real API request, install, live HOME, DB, credential or cache access. All executions used `bwrap --unshare-net` and private HOME/XDG; transports were synthetic or loopback fixtures.

## Receipts

All paths below are relative to this research directory unless absolute:

| Receipt | Contents |
|---|---|
| `m6-fix-accepted-cells.json` | The 16 accepted cells, with exact commands, exits, seconds, complete stdout/stderr |
| `m6-fix-cells.json` | All spot executions, including the three pre-edit stable failures and preliminary candidate runs |
| `m6-fix-pinned-digests.json` | Accepted candidate source/copy digests before and after; stable source/copy digests |
| `m6-fix-static.json` | Version-literal command, exit and output |
| `m6-fix-k-diagnostic.json` | Isolated k scenario with stage instrumentation, before the fixture repair; exit 1 |
| `m6-fix-k-dispatch.json` | Temporary bounded/cancelled dispatch experiment; diagnostic only, **not acceptance evidence** |
| `m6-fix-runtime-digests.json`, `m6-fix-copy-differences.json` | The first-copy native-byte anomaly; excluded from final candidate acceptance |

## 1. Stable comparison: old gate limitation, not an upstream regression

Prepared private copies (exit 0):

```sh
mkdir -p /var/tmp/omp-18200/m6-fix
cp -a --reflink=auto /home/chris/checkouts/r5-through18 /tmp/m6-fix-candidate
cp -a --reflink=auto /var/tmp/omp-18200/m0b/runtime /tmp/m6-fix-stable
```

Before changing the gates, ran:

```sh
bash patches/worker-matrix.sh /tmp/m6-fix-stable worker patches/verify-oauth-durable-refresh.ts
bash patches/worker-matrix.sh /tmp/m6-fix-stable worker patches/verify-remote-compaction-target-key.ts
bash patches/worker-matrix.sh /tmp/m6-fix-stable worker patches/verify-anthropic-thinking-drop-resume.ts
```

| Stable worker cell, before editing | Exit | Seconds | Observed failure |
|---|---:|---:|---|
| OAuth durable refresh | 1 | 16.645 | `the selected runtime mutation must load`, `0 !== 1`; positive scenarios passed |
| Remote compaction target key | 1 | 5.659 | `the selected mutation must be loaded`, `0 !== 1`, in the policy helper |
| Anthropic thinking-drop resume | 1 | 2.430 | `the selected thinking mutation must load`, `0 !== 1`; five positive legs passed |

These are the same failures as the supplied candidate matrix. Therefore they cannot be attributed to an 18.20.0-only extension/plugin binding change such as #18980.

### Bootstrap mechanism

The relevant selected-runtime bootstrap is eager:

1. `patches/worker-pool-for-tests.ts:70-79` imports the selected `subagent-worker.ts` before constructing the real pool.
2. The selected `src/thread/subagent-worker.ts:38` imports `THREAD_SERVICES`; `:103-108` constructs the actual Bun Worker.
3. `patches/worker-matrix-entry.ts:10-14` also imports that runtime's services before importing the requested gate at `:50`.
4. `src/thread/services/index.ts:7-19` imports auth and executor services. `services/auth.ts:26` imports `AuthStorage`; `services/executor.ts:8-9` imports the task executor and persisted reviver, pulling in the SDK/provider/compaction graph.

Consequently, when the gate installs its late `Bun.plugin(...onLoad...)`, the target module is already in that realm's module cache. Its onLoad callback is never invoked. Main mode had no corresponding eager runtime preload, explaining why those controls worked there.

### Repair

Reused the existing disk-control pattern in `verify-retry-slow-schedule.ts:52-72`: each negative control copies the selected runtime into disposable node_modules, validates the unique source anchor, applies the fault there, and only then starts the selected main/worker bootstrap. All selected roots are rebound to that copy. There is no mode skip or main-only fallback.

Removed the obsolete loader hooks and hook-invocation counters. Each changed fault module now emits a control-specific `*_CONTROL_LOADED` marker when it actually evaluates. The parent requires that marker, a nonzero child exit and the named behavioral assertion, so a missing fault or a bootstrap failure is not accepted as a successful negative control. Temporary copies are removed in `finally`.

The positive legs still run on the real worker in worker mode. `worker-matrix-spawn.ts` continues to preserve the selected execution mode across child probes.

## 2. k-interrupted-steps-warm-revival: fixture diagnosis and repair

The isolated, instrumented worker scenario entered the public task call at **110 ms**, then failed at its 90-second scenario deadline **before parking or restoring anything**. The complete process exited 1 after 110 seconds including teardown. This located the apparent hang in the fixture's initial three-step public spawn, not in warm revival.

Private diagnostic log:

`/var/tmp/omp-18200/m6-fix/home/.omp/logs/omp.2026-11-13.2.log`

Observed repeated warnings at lines 5-13 and onward:

```text
SessionPublisher failed to publish state
RangeError: Maximum call stack size exceeded.
```

The stack recorded at line 84 repeatedly enters `src/thread/session-mirror.ts:394,406-407` (`wire`) and reads the SDK's live `currentCostGate`. The model-state readers at `session-mirror.ts:340-341` call `toWireData(session.model)` and `toWireData(session.servingModel)`.

The fixture passed the `MockModel` recorder itself as the model. Its enumerable `calls` field retains the real request contexts/options, including live session/cost-gate graphs. SessionPublisher recursively serialized that test-only recorder on every update. This is not normal catalog-model wire data. The repeated traversal also blocked the worker event loop: in the bounded diagnostic, a 2-second observation timer did not execute until **34,140 ms**, with only one mock request recorded.

That temporary cancellation experiment eventually exited 0, but had deliberately interrupted the initial spawn and is **not** counted as a repaired positive. Its timeout/cancellation and verbose snapshot scaffolding were removed.

### Permanent gate-only fix

`makeEnv()` now makes only the test recorder's `calls` property non-enumerable. The recorder remains intact and accessible to every gate assertion; the actual model and public task/session/lifecycle paths are unchanged. It no longer leaks its observation graph into worker model-state serialization.

Added an explicit assertion that the initial public task delivered **all three requests** before the fixture truncates its genuine journal. This prevents a partially cancelled setup from passing as a successful setup. The restoration still must send exactly two requests: the interrupted second step, then the previously unsent third step, with the persisted prompt unchanged and final sent count 3.

The k mutation (`steps: options.steps,` → `steps: undefined,`) now requires its exact behavioral failure, not merely a failed scenario name. A timeout can no longer satisfy this control.

### Final timing on the pinned candidate

Milliseconds from k scenario start; no cancellation or longer timeout:

| Phase | Main | Worker |
|---|---:|---:|
| Parent created / public spawn starts | 8 / 8 | 8 / 8 |
| All three initial steps returned | 43 | 49 |
| Park complete | 43 | 49 |
| Restore starts | 44 | 50 |
| Interrupted step two + remaining step three complete | 74 | 78 |

Both modes passed all 13 scenarios and rejected all nine warm-revival controls. The steps fault failed in both modes with:

```text
threw: restore must finish step two and send step three exactly once, got 1 requests
ok   mutation rejected: drop remaining steps from the restored follow-up -> k-interrupted-steps-warm-revival
```

The full worker gate dropped from the supplied 322.888-second failure to **16.442 seconds including all mutation children**. No `task.steps`/0101 product change, rebase edit, race-fence edit or stop-for-product-bug escalation was required.

## 3. Accepted spot cells and red controls

A fresh, hash-verified candidate copy was used for every final candidate cell (see copy anomaly below):

```sh
cp -a --reflink=auto /home/chris/checkouts/r5-through18 /tmp/m6-fix-candidate-clean
```

Exit 0. Digest before any final cell equalled the assigned `18c2724134d75c09d0a2df260dafca69d750ada06c66ae1a83898321faf1d561`.

Each row is the exact command form below; the receipt records every expanded command and complete output:

```sh
bash patches/worker-matrix.sh RUNTIME MODE patches/GATE
```

| Gate | Candidate main | Candidate worker | Stable main | Stable worker |
|---|---:|---:|---:|---:|
| `verify-oauth-durable-refresh.ts` | 0 / 8.026 s | 0 / 28.929 s | 0 / 8.871 s | 0 / 29.350 s |
| `verify-remote-compaction-target-key.ts` | 0 / 14.660 s | 0 / 22.900 s | 0 / 13.131 s | 0 / 22.942 s |
| `verify-anthropic-thinking-drop-resume.ts` | 0 / 4.101 s | 0 / 12.828 s | 0 / 4.068 s | 0 / 12.511 s |
| `verify-subagent-warm-revival-prompt.ts` | 0 / 10.781 s | 0 / 16.442 s | 0 / 9.925 s | 0 / 14.440 s |

Candidate RUNTIME = `/tmp/m6-fix-candidate-clean`; stable RUNTIME = `/tmp/m6-fix-stable`. All 16 exits are 0.

Executed positive coverage and rejected negative children, **in each mode**:

| Gate | Candidate positives / red children | Stable positives / red children |
|---|---|---|
| OAuth | 68 scenarios / 8 | 69 scenarios / 9 |
| Remote key | 5 public-session policy cases + 7 key/transport/callsite legs / 8 policy controls | Same / 8 |
| Thinking | All 5 positive legs, 46 offline requests / 8 | Same / 8 |
| Warm revival | 13 scenarios / 9 | 12 scenarios / 8 |

The one stable-only OAuth control is the existing pre-warning Antigravity pause-policy control, selected by the existing `since()` boundary. The steps leg/control remains candidate-only by its existing `since("18.20.0")` boundary. No retained stable coverage was dropped.

All changed loader-control faults were red in all four runtime/mode combinations:

- OAuth: unlock-other-provider; journal-other-provider; drop-staged-adoption; adopt-stale-generation; publish-before-fence (w, x-row and x-lease); allow-unpublishable; plus stable-only unpause-provider. Parent output records `child exit 1` and the exact observable for each.
- Policy: reject-remote (compatible and override-compatible); ignore-override; ignore-provider; drop-host-hook; drop-summary-hook; drop-history-hook; drop-short-hook. Parent output records `child exit 1` and the exact observable for each.
- Thinking: forget-repair; missing-binding; ignore-binding-override; ignore-binding-error; missing-binding-beta; stale-binding-beta; mythos-force-binding; latest-user-suffix. Parent output records `child exit 1` and the exact observable for each.
- Warm revival: all existing controls still red; the new steps-control acceptance is the specific one-request/two-request failure quoted above, in both candidate modes.

There are 132 rejected mutation-child observations across the 16 accepted cells. The gate processes themselves all exit 0, because they require those negative children to fail as designed.

## 4. Hashes, copy anomaly and cleanup

`run-gates.py`'s `runtime_digest(node_modules, 4)` produced:

| Runtime | Digest / entries |
|---|---|
| Candidate source, after | `18c2724134d75c09d0a2df260dafca69d750ada06c66ae1a83898321faf1d561` / 17,471 |
| Accepted candidate copy, before | Same / 17,471 |
| Accepted candidate copy, after | Same / 17,471 |
| Stable source and copy, equal in both digest receipts | `43915f3fc7a6ddd9d5a6b66438a4e9d59ea6cb0752d8e185ec9fc92a5aa33548` / 17,421 |

The first candidate copy was found to differ from the source in **one native addon byte**: `pi_natives.linux-x64-modern.node`, 1-based offset 54,646,178, source `0xc7`, copy `0x47`. All other 17,470 runtime entries matched. The copy's ctime equalled its creation time; no cause was established. This was reported to `xd://report_issue`. Its preliminary candidate runs were excluded from acceptance. A fresh copy immediately matched the assigned hash, and **all eight final candidate cells were rerun on that verified copy** with the same hash afterward. No source-runtime repair or native-addon edit was performed.

Scratch runtime copies removed after completion (exit 0):

```sh
rm -rf /tmp/m6-fix-candidate /tmp/m6-fix-candidate-clean /tmp/m6-fix-stable
```

Diagnostic receipts and the private diagnostic log remain under the research directory and `/var/tmp/omp-18200/m6-fix/` respectively. Temporary cancellation/debug snapshot code was removed; only the useful k phase timings remain in the gate's evidence output.

## 5. Static check and limits

```sh
python3 patches/verify-no-version-literals.py
```

Exit **0**:

```text
registry: 18.18.6, 18.20.0 (exactly 2: ok)
TOTAL 0 version literals in 0 files (scanned 125; allowed: 157 in comments, 25 as since() boundaries)
```

No full matrix/menu, oracle, install smoke or release publication was run in this slice. The separately owned R5-fence runtime was not substituted for the assigned pinned candidate. Main can use the same four gates in both modes against the final integrated candidate during M8; there is no outstanding actionable finding from these four cells.
