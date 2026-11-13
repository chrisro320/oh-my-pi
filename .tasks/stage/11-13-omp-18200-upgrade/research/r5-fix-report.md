# R5 ownership review repairs

## Result and fixed artifacts

Both R5 P2 findings are repaired in the accepted through-18 rebase state. The candidate was assembled in a **new** ovnfs checkout; `/home/chris/checkouts/r5-through18` was not modified.

```text
state: /var/tmp/omp-18200/rebase
through: 0104-omp-rollover-answered-request
accepted: 18
audit: PASS
replay_equals_work: true
source-tree sha256: 346b3aba51ab410ee7af96e60ee3dd10f66f0e16f2298fc474b7bbc6d0e064f0
snapshot: /var/tmp/omp-18200/r5fix-accepted-through18-snapshot
runtime: /home/chris/checkouts/r5fix-through18/node_modules
runtime sha256: 5bd58d7ecb9f19dd96054701a583071a82b9b8ceb0f572c17c2541945cfd6957
runtime entries: 17471
```

The runtime hash is the production runner's SHA-256 over sorted `relative-path\0file-sha256\n` entries, relative to the directory holding `node_modules`. It is not the rebase oracle's six-package source-tree digest. The candidate and stable positive receipts, and all three negative controls, report unchanged input runtime hashes.

The five specifically requested candidate gate rows all passed: notebook cancellation/projection, warm revival, rollover, extension loading, and Anthropic thread isolation. The strengthened notebook gate also passed on stable, with the pre-existing pure-model-selection limitation explicitly skipped there. The extra slow-retry gate's first invocation had an insufficient 120-second outer timeout; its five positive session scenarios and settings mirror completed before the timeout, but its controls had not completed. That receipt is not represented as a successful batch.

The extra retry gate subsequently completed with its normal 900-second allowance: **exit 0 / PASS**, five positive public-session scenarios, settings mirror and five expected-red built-in controls. Receipt: `/var/tmp/omp-18200/r5fix-retry-final.json` (171.31 seconds; runtime unchanged).

## Ownership, implementation and provenance

### Family ownership

The accepted fragment diffs and `/var/tmp/omp-18200/rebase/audit.json` identify:

- **`family-persistent-prefix-resume` (chain 4)** owns the optional `admissionCurrent` restoration API and its retained `turn-recovery.ts` implementation. Its helper is also snapshotted by accepted `0099-omp-retry-slow-schedule`.
- **`family-compaction` (chain 10)** owns notebook delivery at both the IRC wake and prompt/continuation boundaries, including the previously added post-preflight notebook fence. Its `agent-session.ts` snapshot is followed by accepted `0090-omp-oauth-durable-refresh` and `0092-omp-cache-warming-idle-budget`.

The final repairs were captured in that plan order using `amend --family <owner> --path <path> --propagate`. No registry patch export or direct fragment editing was used.

### Fallback restoration

`#promptWithMessage` now captures one generation/session/cancellation/disposal/abort predicate and passes it into `maybeRestoreRetryFallbackPrimary`. It checks that predicate before and immediately after restoration and after awaited prewalk setup, retaining the notebook fence after usage preflight. Automatic continuations likewise pass the predicate, check ownership before setup and dispatch, and capture their prompt generation when scheduled. The latter generation field and capture are the stable implementation's existing contract, not an idle reservation.

A public `session.setModel()` does **not** abort or bump the prompt generation, in either reference tree. Consequently, merely restoring the stable predicate cannot protect a pure model selection. The candidate's existing restoration helper now also compares the captured fallback model with the live model immediately after `getApiKey(primaryModel)` returns and before any model/fallback/journal commit. Its callers stop further setup when restoration was skipped and the captured model changed. This model check deliberately lives **before** the commit: putting it into an admission callback that runs again after the helper's own successful model swap incorrectly invalidates a legitimate restore.

### IRC wake

Immediately after `whenWorkPoolYieldSettled()` resolves, the wake checks disposal and the captured session generation. Records belonging to a replaced transcript are dropped. If only the prompt generation changed, or a session transition is still in progress, they are parked with the existing `queueDeferredWake` mechanism. Notebook flush, turn observation and `agent.prompt(records)` remain downstream of this synchronous ownership check. There is no restored idle reservation or idle-ephemeral wait.

The stable reference parks superseded records even when a new/switch transition has already completed. The candidate drops records whose transcript identity has actually changed, while retaining stable parking for in-session supersession. This prevents parked old-session content from leaking on a later ordinary prompt or contract clear.

### Exact resolution records

The final accepted resolution records for changed paths account for every non-seed line:

| Family | Path | Recorded non-seed lines |
|---|---|---:|
| `family-persistent-prefix-resume` | `pi-coding-agent/src/session/turn-recovery.ts` | 2 |
| `family-compaction` | `pi-coding-agent/src/session/agent-session.ts` | 49 |
| `0090-omp-oauth-durable-refresh` | `pi-coding-agent/src/session/agent-session.ts` | 36 |

The propagated changes are present on both sides of the later 0092/0099 transitions, so those transitions introduce no new non-seed delta. A `record-resolution` attempt on 0092 explicitly returned `no non-seed changes to record`; final `check` then audited every accepted family successfully. The cross-family retired-symbol denylist remains enabled and accepted the entire chain. Neither retired 0010 identifiers nor the retired request-purpose marker was reintroduced.

## New public/session race legs

Only `patches/verify-context-notes-append-projection.ts` was changed in the repository, in addition to this report. Existing fixtures are reused. Each fallback fixture enters a **real configured retry fallback** by driving a session prompt through the offline provider, expires the primary selector suppression, and holds the public registry's primary credential lookup. It then uses public session APIs to supersede the pending admission before releasing that lookup.

All fallback legs assert:

1. the active model is unchanged by the stale restore;
2. the current journal's model-change entries are byte-identical to those immediately before release, so no ephemeral selection appears in the replacement transcript;
3. no additional provider call is made by the superseded admission.

Abort legs additionally prove the next admitted prompt still restores its primary, rather than silently losing the active fallback record. The automatic legs enter the production continuation scheduler through public `resumeAfterAskReanswer()`, not a private recovery method.

The IRC fixtures call public `deliverIrcMessage`, hold the public `whenWorkPoolYieldSettled` barrier, complete `newSession()` or `switchSession()`, leave a durable notebook revision pending in the replacement transcript, and release the barrier. They assert zero provider prompts, byte-identical live messages, and zero notebook delivery receipts. A macrotask boundary lets the wake's released promise chain settle before observation. Stable reports the records parked; the candidate reports them dropped.

| Leg | Fixed candidate | Stable |
|---|---|---|
| `fallback-prompt-abort` | PASS | PASS |
| `fallback-prompt-new-session` | PASS | PASS |
| `fallback-prompt-switch-session` | PASS | PASS |
| `fallback-prompt-model-change` | PASS | SKIP: stable only fences generations; explicit `setModel` does not supersede that generation |
| `fallback-automatic-abort` | PASS | PASS |
| `fallback-automatic-model-change` | PASS | Same explicit stable SKIP reason |
| `irc-pooled-rebuild-new-session` | PASS | PASS (parked) |
| `irc-pooled-rebuild-switch-session` | PASS | PASS (parked) |

No version branch was added to the source implementation. Only the two newly guaranteed pure-model-selection legs use `plan.since("18.20.0")`; abort/new/switch races run on both registered versions. Existing stable gate legs remain unchanged. A `--scenario=<name>` diagnostic selector was added to this gate and is forwarded through its existing private-HOME re-exec; mutation runs use it to fail exactly their affected assertions, while normal registered runs execute the full gate.

## Positive gate commands and receipts

All behavior runs use `bwrap --unshare-net --unshare-pid`, private HOME/XDG/TMPDIR and protected runtime inputs. `fetch` is forbidden inside the gate, and scripted providers are the only model transport. No real API request was made.

### Fixed candidate

```sh
python3 patches/run-gates.py \
  --node-modules /home/chris/checkouts/r5fix-through18/node_modules \
  --gates verify-subagent-warm-revival-prompt,verify-context-notes-append-projection,verify-rollover-answered-request,verify-extensions-load-18180,verify-anthropic-threads-warm-compaction-isolation,verify-retry-slow-schedule \
  --companions /var/tmp/omp-18200/r3-fixtures/companions-18200 \
  -j 1 --timeout 120 \
  --out /var/tmp/omp-18200/r5fix-candidate-final \
  --json /var/tmp/omp-18200/r5fix-candidate-final.json
```

Exit **1**, because the extra slow-retry gate was timed out by this invocation's 120-second limit. All **five required gate rows** exited **0 / PASS**:

| Gate | Executed evidence |
|---|---|
| `verify-context-notes-append-projection` | **23/23** scenarios, including existing cancelled-credentials notebook delivery and all eight new ownership legs |
| `verify-subagent-warm-revival-prompt` | **13/13** scenarios and **9/9** built-in mutation controls, including interrupted `task.steps` warm revival |
| `verify-rollover-answered-request` | **19/19** scenarios, including output answer boundaries, resume and second-rollover byte equality |
| `verify-extensions-load-18180` | **8/8** legs, all nine canonical companions bound, `prepare_user_input` and `cache_warming_result` hooks present |
| `verify-anthropic-threads-warm-compaction-isolation` | **9/9** legs, including warm replay, every Anthropic compaction lane and unchanged OpenAI chaining |

Logs are under `/var/tmp/omp-18200/r5fix-candidate-final/logs/`. Runtime SHA-256 before/after: `5bd58d7e…`, unchanged.

### Completed extra retry regression gate

```sh
python3 patches/run-gates.py \
  --node-modules /home/chris/checkouts/r5fix-through18/node_modules \
  --gates verify-retry-slow-schedule -j 1 --timeout 900 \
  --out /var/tmp/omp-18200/r5fix-retry-final \
  --json /var/tmp/omp-18200/r5fix-retry-final.json
```

Exit **0**, **PASS**. All five real session cases passed (`late-limit`, `late-limit-exhausted`, `role-routing`, `role-chain`, `full-ladder`), as did the worker settings mirror. All five built-in controls were rejected on their named behavioral assertions (`slow-ladder`, `role-routing`, `carry-backoff`, `stale-provider-limit`, `stale-budget`). Runtime SHA-256 before/after remained `5bd58d7e…`.

### Stable

```sh
python3 patches/run-gates.py \
  --node-modules /var/tmp/omp-18200/m0b/runtime/node_modules \
  --gates verify-context-notes-append-projection \
  -j 1 --timeout 120 \
  --out /var/tmp/omp-18200/r5fix-stable-final \
  --json /var/tmp/omp-18200/r5fix-stable-final.json
```

Exit **0**, gate **PASS**, **20/20** executed scenarios. Both pure-model legs explicitly SKIP for the stable limitation above; the existing candidate-only cancellation leg retains its original selection. Stable runtime SHA-256 before/after: `43915f3fc7a6ddd9d5a6b66438a4e9d59ea6cb0752d8e185ec9fc92a5aa33548`, unchanged (17,421 entries). No stable source, patch or companion was changed.

## Mutation controls: all eight new legs turn red

Controls were created as separate ovnfs forks of the fixed runtime. They never modified the positive runtime or rebase work. Each run used the production runner's sandbox command/environment builder, set the existing private-HOME bootstrap flag, supplied the gate's new `--scenario=` selectors and wrote per-scenario JSON.

Machine evidence:

- `/var/tmp/omp-18200/r5fix-evidence/commands.json`: exact commands, sandbox environments, exit codes and stdout, including amendments, resolution records, snapshots, runtime assembly and controls.
- `/var/tmp/omp-18200/r5fix-evidence/mutations.json`: expected/observed red scenario names, assertion text and before/after runtime hashes.
- `/var/tmp/omp-18200/r5fix-evidence/mutation-{admission,model,irc}/result.json` and corresponding `.log` files.

| Control | Removed fence | Own assertions observed red | Exit |
|---|---|---|---:|
| `admission` | Remove `isCurrent` argument at both primary-restoration calls; keep post-return fences intact | prompt abort/new/switch plus automatic abort: `superseded fallback restoration must not commit a model selection`, actual `primary`, expected `fallback` | 1 |
| `model` | Remove the helper's pre-commit captured-model comparison | prompt and automatic pure-model selection: same assertion, actual `primary`, expected `successor` | 1 |
| `irc` | Remove the post-yield disposal/session/generation/transition ownership block | new-session and switch-session: `superseded IRC wake must not prompt the replacement session`, `1 !== 0` | 1 |

Each control failed exactly its selected scenarios, not module loading or fixture setup. All three input hashes stayed unchanged. Control checkouts were removed with `ovnfs rm r5fix-{admission,model,irc}-control` after evidence collection; the fixed positive checkout and source snapshot remain available to Main.

## Tool/static verification and intermediate failures

Commands and full output are in `/var/tmp/omp-18200/r5fix-evidence/commands.json`.

```sh
python3 .tasks/stage/11-13-omp-18200-upgrade/research/rebase-families-18.20.0.py check
# exit 0: audit PASS, accepted 18, replay_equals_work true, digest 346b3aba…
python3 .tasks/stage/11-13-omp-18200-upgrade/research/test-rebase-families-18.20.0.py
# exit 0: 19 tests, OK
python3 patches/verify-no-version-literals.py
# exit 0: exactly two registry versions; 0 violations, 125 files scanned
```

Observed intermediate failures were not suppressed:

1. The first candidate batch (`r5fix-candidate.json`) timed out in notebook projection, with scratch artifacts stopping in the cancelled-credentials fixture. Inspection exposed the missing `request.generation` field needed by the restored automatic-continuation fence; stable generation capture was then restored at scheduling. A subsequent diagnostic completed and exposed the next issue rather than hanging.
2. That diagnostic reported failure of `the pending revision is delivered once on the next real prompt`. The temporary restoration admission callback checked the model after the helper's own successful swap, rejecting a legitimate restore. The final implementation moves model comparison to the helper's pre-commit point. The full notebook gate and automatic abort/model legs now pass.
3. A trial plain-abort IRC observation saw the stable-style **fresh monitored wake** after parking. That is not a replacement-transcript case and must not be asserted as permanent suppression. The retained regression legs use completed new/switch transitions and prove no old wake reaches the replacement transcript.
4. `r5fix-candidate-final.json` records the extra slow-retry timeout described above. Its five positive scenarios and mirror ran; it is not a PASS receipt for that full gate.

## Scope

No export, full gate menu, install, native build, real API request, live `~/.omp` write, commit, stash/reset or TASK.md edit was performed. No changes were made to the concurrent smoke runtime `/home/chris/checkouts/r5-through18`. Main retains ownership of export, final candidate acceptance, installation decisions and follow-up reviewer acceptance of these repairs.

## fix 2

### Accepted result and handoff

Both follow-up P2 findings are repaired. Main had exported the prior `346b3aba…` state; this worker did **not** export again. Main must re-export the accepted state below.

```text
check exit: 0
audit: PASS
accepted: 18
replay_equals_work: true
source-tree sha256: 639d9a479651df3d76a4074247895a8caeae478c218e32a1a6734b29daf3d811
snapshot: /var/tmp/omp-18200/r5fix2-accepted-through18-snapshot
new runtime: /home/chris/checkouts/r5fix2-through18/node_modules
runtime sha256: 2756d27591580edd9e3ef6216aa8e4caa29838d12ae3c790642d21e88a3f6be6
runtime entries: 17471
```

The new ovnfs runtime was forked from `r5fix-through18` and overlaid with the fresh, fuzz-0 through-18 snapshot. Neither the original smoke runtime `/home/chris/checkouts/r5-through18` nor stable was modified.

Commands, exit codes and full stdout are retained in `/var/tmp/omp-18200/r5fix2-evidence/commands.json`. Specific logs and hash/control receipts named below are in that same evidence directory unless an absolute path is given.

### Product repairs and provenance

1. **Pending transition hook:** the IRC wake's post-work-pool continuation is now asynchronous and waits for the existing public `waitForSessionTransition()` before checking disposal/session/prompt ownership. Records stay in the original wake closure during that wait. It no longer parks them merely because `isSessionTransitioning` is true. Consequently the wake's finalizer cannot feed the same records through `#endInFlight` → `#drainStrandedQueuedMessages` → `#resumeStrandedIrcAsides` repeatedly while a hook is still pending. A cancelled transition re-admits the held wake once; a committed replacement drops it by session generation.
2. **No selected model:** both direct-prompt and automatic-continuation comparisons now first test `this.model !== restorationModel`. Two absent values are therefore unchanged and reach the normal model validation, instead of being misclassified by `modelsAreEqual(undefined, undefined)`. Logical model equality still handles distinct catalog-row objects, and a successful primary restoration still bypasses the skipped-restoration comparison.

Both changes belong to the already accepted `family-compaction` source path. The exact commands were:

```sh
python3 .tasks/stage/11-13-omp-18200-upgrade/research/rebase-families-18.20.0.py \
  amend --family family-compaction \
  --path pi-coding-agent/src/session/agent-session.ts --propagate
python3 .tasks/stage/11-13-omp-18200-upgrade/research/rebase-families-18.20.0.py \
  record-resolution --family family-compaction \
  --path pi-coding-agent/src/session/agent-session.ts --reason 'R5 fix 2: retain the accepted notebook and prompt-admission repairs; an IRC wake keeps records in its closure while the public session transition settles, then rechecks ownership once instead of repeatedly queuing during a pending hook. Model restoration comparisons treat two absent model values as unchanged, preserving existing missing-model guidance in both direct prompts and automatic continuations. No retired idle reservation or request-purpose code is restored.'
python3 .tasks/stage/11-13-omp-18200-upgrade/research/rebase-families-18.20.0.py \
  record-resolution --family 0090-omp-oauth-durable-refresh \
  --path pi-coding-agent/src/session/agent-session.ts --reason 'R5 fix 2: retain the accepted notebook and prompt-admission repairs; an IRC wake keeps records in its closure while the public session transition settles, then rechecks ownership once instead of repeatedly queuing during a pending hook. Model restoration comparisons treat two absent model values as unchanged, preserving existing missing-model guidance in both direct prompts and automatic continuations. No retired idle reservation or request-purpose code is restored.'
python3 .tasks/stage/11-13-omp-18200-upgrade/research/rebase-families-18.20.0.py check
```

All exited **0**. Propagation updated accepted 0090 and 0092 snapshots. Final exact non-seed resolution counts on this path are **54** for family-compaction and **36** for 0090; 0092 introduces no new non-seed delta. The inherited two-line helper resolution in family-persistent-prefix-resume is unchanged. Final `check` audits all 18 families, retains the retirement denylist, and reports the digest above. No 0010 or retired request-purpose implementation was restored. There was no public signature change requiring a declaration update.

### Interleavings and the drain/resume paths

The following is the fence/await inventory, not an assertion that unrelated lifecycle code was comprehensively tested. All listed behavioral legs ran in **both main and actual forced-worker realms** on the fixed candidate. Stable ran every applicable leg.

| Fence / awaited boundary | Interleaving considered | Behavioral evidence |
|---|---|---|
| Direct prompt awaits `maybeRestoreRetryFallbackPrimary`, whose helper awaits primary `getApiKey` | Abort before credentials resolve; old admission must neither select a model nor journal it | `fallback-prompt-abort`; existing `cancelled-credential-resolution-does-not-deliver-notebook` additionally checks no notebook mutation/provider call and later delivery |
| Same credential boundary | `/new` or session switch commits before credentials resolve | `fallback-prompt-new-session`, `fallback-prompt-switch-session`: no model commit or model-change entry in the replacement transcript |
| Same credential boundary | Public explicit model selection completes without a generation bump | `fallback-prompt-model-change`: successor preserved; candidate-only because stable has the pre-existing limitation |
| Automatic continuation captures generation at scheduling, then awaits primary restoration | Abort or explicit model selection while primary credentials resolve | `fallback-automatic-abort`, `fallback-automatic-model-change`; no stale commit or provider dispatch |
| Direct/automatic skipped-restoration model comparison | No model at capture and still no model after the helper returns false | `model-less-prompt-surfaces-selection-guidance` exercises the direct public prompt and requires the existing missing-model error, `/login`, and `/model` guidance on both versions. The identical automatic comparison was corrected too; a separate model-less automatic-continuation error-routing leg was not claimed. |
| Same comparison after a legitimate restore | The helper's own primary-model commit changes the model, rather than a successor stealing ownership | Existing notebook cancellation/recovery plus both abort fallback legs require the next real admission to restore primary successfully; this guards against repeating the round-1 post-commit false-supersession mistake |
| IRC awaits `whenWorkPoolYieldSettled()` | `/new` or switch has already completed when the rebuild resolves | `irc-pooled-rebuild-new-session`, `irc-pooled-rebuild-switch-session`: no replacement-session prompt, notebook flush or live-message mutation |
| IRC then awaits `waitForSessionTransition()` | Rebuild resolves while a real `session_before_switch` hook is awaiting a 25-ms timer; hook cancels new/switch | `irc-pooled-rebuild-pending-hook-new-session`, `irc-pooled-rebuild-pending-hook-switch-session`: timer completes, zero prompts/receipts during hook, exactly **one** post-settlement prompt with the original records, no parked records left |
| Same transition wait | Hook instead commits new/switch and replaces the transcript | The corresponding `-commit` legs: timer completes, bounded wake count, zero old-wake prompts, no stale queued record after commit |
| Wake finalization enters `#endInFlight` and the stranded-IRC drain | Re-queueing before hook settlement would immediately drain and re-wake against the already-resolved rebuild promise | All four pending-hook legs observe exactly **one** work-pool barrier evaluation. The loop mutation observes **9** evaluations and fails that named assertion, in both realms, rather than starving a timeout forever. |

The new transition wait reuses upstream's existing all-active/all-requested transition barrier; it does not introduce another transition queue. After that awaited barrier, the session/generation checks and prompt dispatch have no additional asynchronous boundary. Plain in-session abort parking and the disposal check remain retained ownership policy, not new transition-hold behavior. No new independent plain-abort/disposal IRC leg is claimed in this round.

### New gate legs and worker-safe harness repairs

Only `patches/verify-context-notes-append-projection.ts` was changed among gates. Fix 2 adds:

- `model-less-prompt-surfaces-selection-guidance` — PASS on both versions;
- pending-hook new/switch cancellation legs — candidate PASS, explicit stable SKIP because stable predates the transition-hold/re-queue branch;
- pending-hook new/switch **commit** legs — candidate PASS, same stable SKIP reason.

The hook fixtures use real inline extensions, public `initializeExtensions`, `newSession`/`switchSession`, IRC delivery and the public work-pool barrier. SDK restricted children intentionally ignore newly supplied inline factories, so the harness only disables `restrictToolNames` when a scenario explicitly supplies such a factory. Existing scenarios retain their previous restriction. The initial fixture attempts with the restricted factory produced a missing-hook timeout and unexpected successful transition; those failed diagnostic receipts are retained, not counted as acceptance.

Two harness adjustments are required to test the real worker realm correctly:

1. A matrix worker already boots under private HOME. The gate stays in that acquired worker instead of synchronously re-executing another worker host from its RPC handler. Standalone main runs retain their original private-HOME re-exec. The matrix itself asserts that the gate ran on the acquired worker, so this is not a main-mode fallback.
2. Failure now uses explicit `process.exit(1)`, which the worker matrix's RPC entry intercepts. An initial negative experiment exposed that `process.exitCode = 1` printed failing assertions but the matrix RPC returned code 0. Final negative controls require both their named failing assertions **and outer exit 1**; all meet that requirement.

### Full-worker stall classification and approved recorder repair

Classification: **(c), gate/fixture serialization**, not a round-1/round-2 product regression. It is reproducible on both stable and the pre-fix candidate.

Before the recorder repair, full worker commands using the same gate and the matrix runner produced:

| Input runtime | Receipt log | Exit / observation |
|---|---|---|
| Fixed candidate | `matrix-candidate-worker-fixed.log` | 124 at 120 seconds; four original scenarios printed PASS before progress stopped |
| Stable `/tmp` copy of `/var/tmp/omp-18200/m0b/runtime` | `matrix-stable-full-worker-classification.log` | 124 at 60 seconds; two original scenarios printed PASS |
| Pre-fix `/tmp` copy of `/home/chris/checkouts/r5-through18` | `matrix-prefix-full-worker-classification.log` | 124 at 60 seconds; same two original scenarios printed PASS |

The stalled position varied with accumulated serialization work; it was not reliably limited to the identical-resave scenario. All three captured private logs repeatedly report:

```text
SessionPublisher failed to publish state
RangeError: Maximum call stack size exceeded.
```

Retained logs: `candidate-recursion.jsonl`, `stable-recursion.jsonl`, `prefix-recursion.jsonl`. Source review matches the M6 diagnosis: `MockModel.calls` is an enumerable field containing real request contexts/options; the worker's session mirror serializes the selected model via recursive own-property traversal.

A private repo-control checkout changed only the recorder's `calls` enumerability. Stable then completed the **entire worker gate, 21/21**, and the pre-fix candidate's identical-resave scenario completed **1/1**. Receipts: `matrix-stable-private-recorder-control.log`, `matrix-prefix-private-recorder-control.log`, both exit **0**. Main accepted classification (c), then explicitly authorized applying that same fixture repair in this file.

The permanent harness now uses `Object.defineProperty(model, "calls", { enumerable: false })`, retaining the real recorder and all its assertions while excluding its observation graph from catalog-model wire data. No product source or other gate was changed for this issue. Full final worker acceptance below supersedes all those exploratory timeouts.

### Final positive commands and evidence

The five production-selected gates were rerun on the new runtime and stable:

```sh
python3 patches/run-gates.py --node-modules /home/chris/checkouts/r5fix2-through18/node_modules \
  --gates verify-subagent-warm-revival-prompt,verify-context-notes-append-projection,verify-rollover-answered-request,verify-extensions-load-18180,verify-anthropic-threads-warm-compaction-isolation \
  --companions /var/tmp/omp-18200/r3-fixtures/companions-18200 -j 1 \
  --out /var/tmp/omp-18200/r5fix2-candidate-final \
  --json /var/tmp/omp-18200/r5fix2-candidate-final.json
# stable: same selection, stable node_modules, companions-18186, r5fix2-stable-final output
```

Both commands exited **0**, **5/5 PASS**, with unchanged runtime hashes. These receipts preceded the final recorder-only harness adjustment and the two additional pending-hook commit cases; the final matrix runs below execute the complete final notebook gate bytes, including those cases. The other four gate files did not change.

Final notebook/IRC matrix command form:

```sh
bash patches/worker-matrix.sh "$PRIVATE_TMP_RUNTIME" main patches/verify-context-notes-append-projection.ts
bash patches/worker-matrix.sh "$PRIVATE_TMP_RUNTIME" worker patches/verify-context-notes-append-projection.ts
```

Actual private input paths were `/tmp/omp-r5fix2-matrix-68oop5ka` and `/tmp/omp-r5fix2-stable-vxof4_ij`, each copied from its named input runtime. Every invocation creates its own further disposable copy, runs `bwrap --unshare-net --unshare-pid`, and supplies private HOME/XDG. The final four cells are **full gate runs, no scenario selector**:

| Runtime | Main | Forced worker | Final receipt log |
|---|---|---|---|
| Fixed candidate | exit 0, **28/28 PASS** | exit 0, **28/28 PASS** | `matrix-accepted-candidate-{main,worker}.log` |
| Stable | exit 0, **21/21 PASS** | exit 0, **21/21 PASS** | `matrix-accepted-stable-{main,worker}.log` |

Thus every new/changed ownership/cancellation leg runs in both realms, not just the originally requested selected 12-leg worker slice. Stable excludes the existing candidate-only cancellation leg by its unchanged `since()` boundary, and explicitly SKIPs the two candidate-only pure-model legs and four pending-hook legs; no retained stable scenario is removed.

`matrix-runtime-hashes.json` records source before/after hashes and equality of the `/tmp` inputs to the sources. Candidate is `2756d275…` (17,471 entries); stable remains `43915f3f…` (17,421 entries). Both sources are unchanged and both copies match their source.

### Final negative controls, both realms

Controls use separate ovnfs runtime forks, then private `/tmp` copies. They never mutate the positive runtime or rebase work. Exact commands and named assertions are in `commands.json`; `mutations.json` requires rejection in both modes.

| Mutation | Legs selected | Main | Worker |
|---|---|---|---|
| Replace the transition await with the reviewed park-and-return branch | All four pending-hook cancel/commit new/switch legs | exit 1, all four red | exit 1, all four red |
| Remove the explicit model-identity/absence comparison in both direct and automatic paths | Public model-less prompt leg | exit 1, red | exit 1, red |

Loop control assertion, in both realms:

```text
holding a wake during a transition must not spin a re-queue microtask loop
9 !== 1
```

The ninth wake is a fixture-only escape hatch: it rejects the public barrier so the timer can run and the gate fails on bounded wake count, rather than accepting a generic timeout. Positive runs observe exactly one barrier evaluation.

Absence control assertion, in both realms:

```text
a model-less prompt must surface the existing missing-model error, not be dropped as superseded
```

Final logs: `mutation-commit-loop-{main,worker}.log`, `mutation-final-absence-{main,worker}.log`. Worker output includes the matrix's subsequent `worker gate exited 1` assertion **after** the gate has printed its own named behavioral failures; it is not a loader-failure substitute.

### Static/tool checks, cleanup and limits

- Rebase `check`: exit **0**, audit PASS, accepted **18**, replay equals work, digest `639d9a47…` (`check.log`).
- Rebase tool tests: exit **0**, **19/19 OK** (`tool-tests.log`). The tool itself was not changed.
- `python3 patches/verify-no-version-literals.py`: exit **0**, **0 violations**, 125 files scanned, 26 legal `since()` boundaries (`version-literals-accepted.log`).
- Temporary diagnostic source, private fixture-control checkout, both mutation checkouts, all private matrix input copies and the four failed-run scratch directories were removed after retaining commands/logs. The accepted source snapshot and `/home/chris/checkouts/r5fix2-through18` remain available to Main.
- No export by this worker, full menu, install, real API request, live `~/.omp` write, native build, commit or TASK.md edit. No other gate file was edited. Main owns re-export of `639d9a47…` and reviewer acceptance of this final repair.


