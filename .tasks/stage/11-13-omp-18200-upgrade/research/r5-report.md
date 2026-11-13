# R5 — accepted chain 11–18 and R4 source-review amendments

## Result / handoff

**All eight assigned tail families are accepted, through family 18.** The two additional family-10 source findings and the later `task.steps` requirement are also addressed. State: `/var/tmp/omp-18200/rebase/state.json`, `next = 18`, all 18 families completed, no pending family.

```text
check: audit PASS
through: 0104-omp-rollover-answered-request
accepted: 18
replay_equals_work: true
digest: ec3401974c478d84f67fd4c1260657714dcfd16d054075ea7db03cd5f559d0c6
```

- Accepted source snapshot: `/var/tmp/omp-18200/r5-through18-snapshot` (same digest).
- Candidate test runtime: `/home/chris/checkouts/r5-through18/node_modules` (private ovnfs checkout, assembled with the six snapshot packages and the other seven unchanged upstream packages).
- Stable test runtime: `/var/tmp/omp-18200/m0b/runtime/node_modules`.
- **17 distinct selected gates PASS on each runtime**, in scoped runs described below. No full menu was run.
- The final candidate runtime hash is `18c2724134d75c09d0a2df260dafca69d750ada06c66ae1a83898321faf1d561` (17,471 entries); stable is `43915f3fc7a6ddd9d5a6b66438a4e9d59ea6cb0752d8e185ec9fc92a5aa33548` (17,421 entries). Every positive and negative gate receipt reports its own runtime digest unchanged.
- No `export`, release installation, native build, full release oracle, real API request, commit/stash/reset, or write to the live omp installation/DB/credentials/cache. TASK.md was not edited.

Main owns export and the remaining M6/M7/M8/reviewer work. The third R4 finding, the snapcompact yield witness, was intentionally not edited here.

## 1. Families, re-anchoring and provenance

Counts are the frozen narrowed incoming seed versus the accepted target-native emitted diff, not the still-unexported registry patch files.

| Chain | Family | Accepted | Seed hunks → accepted | Accepted paths | Non-seed resolution lines |
|---|---|---|---:|---:|---:|
| 11 | 0090 OAuth durable refresh | yes | 154 → 154 | 36 | 38 |
| 12 | 0092 idle warming ownership | yes | 53 → 51 | 11 | 37 |
| 13 | 0094 thinking rejection memory | yes | 19 → 14 | 3 | 0 |
| 14 | 0098 TLS transient classification | yes | 2 → 2 | 1 | 0 |
| 15 | 0099 slow retry schedule | yes | 6 → 6 | 2 | 0 |
| 16 | 0101 warm revival prompt | yes | 5 → 4 | 1 | 2 |
| 17 | 0103 advisor Tools End | yes | 3 → 3 | 1 | 0 |
| 18 | 0104 answered rollover replay | yes | 5 → 5 | 2 | 31 |
| | **R5 tail total** | | **247 → 239** | | |

The R4 amendments additionally change family-compaction from 186 hunks / 29 paths to **185 hunks / 28 paths**. Removing the now-empty advisor marker delta accounts for the path reduction. The accepted entire 18-family work chain has **920 hunks**; Main must export before treating that as the registry's published count.

`prepare` / `take` encountered conflicts in 0090 (`agent-session.ts`), 0092 (extension declarations, `agent-session.ts`, idle-maintenance source/declaration), and 0094 (`anthropic.ts`, solely the previously retired audit seams). These were resolved on the target structure, never by reverting upstream. Other tail proposals were clean. All emitted hunks, including originally clean families, are re-derived against their actual target predecessor and `check` replays them at **fuzz 0** to exactly the work tree.

Every non-seed line was recorded with `record-resolution` before acceptance or after an explicit amendment. The 0104 additions are not seed-whitelisted: its new output-answer implementation is explicitly accounted for by its 31-line resolution. The final audit has zero forbidden additions in every family. A work-tree search also found zero occurrences of `requestPurpose`, `hasIdleEphemeralReservation`, `runIdleEphemeralTurn`, or `#idleEphemeralReservation`.

Machine evidence:

- `/var/tmp/omp-18200/rebase/audit.json`
- `/var/tmp/omp-18200/r5-amend-commands.json` (exact amendment/record/check argv and output)
- `/var/tmp/omp-18200/r5-family-measurements.json` (tail counts, patch hashes, forbidden-addition counts, auto-parallel comparison)
- `/var/tmp/omp-18200/r5-accepted-counts.json` (all accepted family counts)
- `/var/tmp/omp-18200/r5-<family-id>.patch` (emitted tail-family diffs)

## 2. Semantic decisions / upstream adoption

### 0090 — structured account keys, durable refresh and eligibility

The target's `OAuthAccessResolution.apiKey` is preserved end-to-end. `OAuthService.#resolveStoredOAuthAccess` returns `apiKey` from the selector separately from `accessToken`; worker protocol, main service and `RemoteOAuth.accessById/accessAll` carry the complete `OAuthAccessResolution`, not a hand-picked bearer-only shape. The upstream pinned consumers already use `apiKey`; no compatibility shim or new credential-resolution path was introduced.

The new `account-api-key` leg resolves a real unexpired Copilot account through **both main and worker**, using **both accessById and accessAll**. It checks the raw access token separately from the structured transport key, including account routing. It makes zero refresh POSTs. Independent mutations dropping `apiKey` from each worker method turn it red. Stable predates that upstream account-key contract and explicitly skips this new leg via `since("18.20.0")`.

The preflight conflict retains unresolved-refresh notices, fenced `/auth-unlock`, fallback warnings and durable ownership, without the retired idle-admission `isCurrent` guard. The usage declaration removal follows the source removal of `persistRefreshedCredential`; its target preimage had moved, so those two declaration lines are explicitly recorded rather than assumed seed-identical.

Upstream overlap:

- `claude_code_version_too_old` is an inference-client fingerprint retry, not the token exchange / optional bootstrap path modified by 0090. Its upstream `claude-code-fingerprint.ts` is byte-identical to pristine (both SHA-256 `adfbde642a364b26cd1ffb8f6d9a4addbec69b64f44df51aaf8c981501050a2d`). Its retry consumer remains in the provider; no duplicate workaround was added. The login-only identity hook still avoids optional bootstrap work after a refresh rotation. This overlap was source-reviewed, not claimed as a newly exercised live version-rejection request.
- Per-window Claude reset consent is retained. The existing `verify-usage-thread-providers` gate was rerun on the complete candidate and stable trees; its newer-plan block drives the real salvage sweep for 5h / weekly / Fable × own-yes / other-window-yes / unset. The stable historical setting path remains unchanged. `verify-usage-statusline-gate` also passes again on both, including the candidate's real pinned consumer → structured key → injected transport capture.
- All five original 0090 gates plus worker ownership pass: durable staging/late results, fence fault cases, unlock companion, eligibility retention and one refresh owner across worker callers.

### 0092 — remove 0010, keep the other idle owners

All keepalive / 0010 coupling was removed: the eight reservation-reading seams and the two reservation-predicate extensions identified in the brief are not carried forward. The two `agent-session.ts` conflicts were spurious attempts to attach old reservation code to unrelated `runEphemeralTurn` guards; the target's original no-model and max-context checks were retained instead.

Retained: warmer budget, park/resume/result event, recap ownership including post-abort settlement, idle compaction, pre/post-decision ownership checks, bounded 30-second deferral and independent 2-second maintenance retry deadlines. `IdleMaintenanceOptions.scheduledTurn` remains because upstream also uses it for scheduled goal continuation; it is not a resurrected `/cron` callback.

The target's cache-warm side-call usage record still includes `errorMessage: message.errorMessage` (upstream #18792). No old envelope replacement discards it. The functional Anthropic `statefulResponses = false` opt-out is retained. The dead audit-only `requestPurpose` producer is removed under review item 7.

`verify-idle-warming-owners` now queries the plan's capability menu. On the candidate it executes all budget/catalog/deferral/recap/compaction/warm ownership legs, and explicitly SKIPs only:

1. `/cron keep` companion policy;
2. reservation vs recap;
3. held reservation vs warm replay;
4. keepalive refused during replay;
5. keepalive from the warm-start subscriber.

Stable runs all five as before. Each selector has a red control below.

Both cross-family carry-overs are now fully closed:

- `verify-extensions-load-18180`: **8/8 legs**, including `patch-hooks :: prepare_user_input, cache_warming_result`, all nine retained modules bound with zero errors.
- `verify-anthropic-threads-warm-compaction-isolation`: **all nine legs**, explicitly including `warm-replay`; the real replay sends no thread and leaves the primed main anchor intact.

### 0094 / 0098 / 0099 / 0103

- **0094:** route-static `strip-thinking-history` rules do not remember that a particular provider rejected a particular thinking block. Stateful `providerPayload` rejection memory and its resume behavior remain local and pass their gate. The retired audit hunk and audit-only purpose type/producer are removed; this is why the diff shrinks 19 → 14 hunks / 4 → 3 paths. No request archive is restored.
- **0098:** retained model-turn-only heuristic for `unknown certificate verification error`. Upstream's existing transport/TLS classification stays intact; this was not expanded to all TLS failures or usage probes. Gate PASS.
- **0099:** fixed backoff is retained as one input to upstream's recovery timing, not as a replacement for Retry-After / usage waits / max-delay policy. The new real-session `full-ladder` leg observes `auto_retry_start.delayMs` exactly `[3000,3000,5000,5000,10000,10000,15000,15000]`, then success on request nine. Role-chain reset, stale-provider limit, exhausted stale-budget and settings-mirror legs also run. The new control caps the last two ladder steps at 10 seconds and fails the public event assertion, rather than a private helper assertion.
- **0103:** advisor Tools End remains visible and applies the draft. Native lifecycle gate Windows drive and UNC File-copy legs require 0050 in the plan; candidate reports both SKIP, stable executes and passes both. POSIX / In-memory and all other native input/MCP/BTW/advisor legs continue to run.

### 0101 — upstream roster reuse is not exact prompt restoration

Upstream already remembers the IRC roster. The remaining local behavior is still necessary: exact persisted default prompt bytes across live setting changes, and the persisted pooled yield contract. The family is reduced to four substantive hunks (removed its whitespace-only fifth hunk), and the comment now names only what upstream still drops.

Pristine counterexample: `/var/tmp/omp-18200/r5-pristine-revival.json`, exit **1**. The actual log executes all 13 scenarios (the gate's outer re-exec did not carry the requested diagnostic scenario selector). It reports:

- roster-only a1/a2 and unchanged control PASS;
- pooled b/b2 FAIL: `Workpool yield protocol` becomes ordinary `Yield protocol`;
- g FAIL: the persisted model line disappears after the parent setting changes;
- warm per-call i FAIL on the same prefix loss;
- new steps k FAIL on persisted prompt bytes after setting drift;
- cold per-call j PASS (upstream's separate cold path already restores the prompt).

The candidate's final gate passes **13/13 scenarios plus nine built-in mutation controls**. Stable passes its unchanged 12 scenarios and eight existing controls.

#### `task.steps: true` (late assignment item 9)

The new `since("18.20.0")` leg drives the **real public task tool**, with `task.steps: true`, batch and async disabled. It checks the normalized advertised wire schema has `steps`, not `task`, and dispatches three distinct steps.

It then parks the real child and cuts the actual generated journal immediately after step two's user message, reproducing a process exit before that response. Its real `task-steps` record says `sent = 2`, three prompts total. The normal warm reviver plus upstream `runSubagentFollowUpTurn({restore:true, steps: readStepProgress(...)})`:

- resumes step two, not the stale launch assignment;
- sends step three exactly once;
- produces exactly two restored provider requests;
- preserves the persisted system prompt even after a parent setting drift;
- records final `sent = 3`.

No source replacement of upstream step restoration was needed. Dropping the follow-up's `steps: options.steps` field turns this leg red: `restore must finish step two and send step three exactly once, got 1 requests`.

#### `task.autoParallel`

Not tested offline, as requested. Programmatic comparison of every emitted family's **changed** lines found no `autoParallel` / `auto-parallel` changes, and `session/auto-parallel.ts` is byte-identical to pristine. Families 9/10/11 share the surrounding prompt-setup method, but the upstream `#autoParallel.start/apply` blocks themselves are unchanged. The new family-10 fence is after preflight and before notebook delivery; it does not replace the planner or its apply block.

### 0104 — successful mid-turn output is an answer

The first qualifying journal reply wins: a terminal text answer, or a `write` call to an `out://` path whose matching `toolCallId` has a non-error result **before the compaction index**. The latter uses that call's `content`, not a tool-result status string. Failed, missing-result, wrong-result-id, non-output writes, bash redirects, and results arriving after rollover do not count.

Both reply forms use the existing markup escaping, post-escape 2,000-character cap and history pointer. The cache still derives replay content from the journal alone; no mutable sent/answered flag was added. The successful output leg also proves WeakMap identity reuse, resume byte equality and second-rollover byte equality. The terminal-text-before-output leg proves the first reply is not overwritten by later output.

Final candidate gate: **19/19 scenarios**. Stable: its original **11/11** scenarios; the eight new legs are entirely behind `since("18.20.0")`.

## 3. R4 review source amendments

Applied at the family boundary, **in plan order**, with `amend --family ... --path ... --propagate`, followed by resolution records and `check`:

1. family-compaction: remove audit-only marker from `pi-agent-core/src/telemetry.ts` and `session/session-advisors.ts`; add the notebook fence in `agent-session.ts`, propagating that repair through accepted 0090 and 0092 snapshots.
2. 0092: remove the cache-warmer audit marker, retaining the actual threading opt-out.
3. 0094: remove the audit-only type from source/declaration and its judgment producer. The retired provider audit seams had already been excluded during conflict resolution.

The fence captures both prompt and session generations and checks them, cancellation and disposal immediately before the notebook flush. **Usage preflight is upstream code**, including its signal-taking helper, so its call was intentionally left as upstream rather than rewriting its cancellation behavior under this assignment.

New notebook gate leg creates a real retry fallback, leaves a real durable revision pending, holds primary credential resolution, aborts the prompt, then releases the credentials. It observes **zero delivery receipts, no live notebook-context mutation and no provider call** for the cancelled admission. The next real prompt delivers the pending revision once. Removing the fence yields one premature receipt and turns exactly that new leg red.

`requestPurpose` is now part of the cross-family retirement denylist. Two new synthetic tests reject the producer in a non-owning family and the type declaration. Removing the denial makes both tests fail with `RuntimeError not raised`.

## 4. Positive runs (commands, exits, executed sections)

All gate commands use the production sandbox runner: `bwrap --unshare-net --unshare-pid`, private HOME/XDG/TMPDIR, protected input runtime and before/after runtime hashing. Paths below use the common `/var/tmp/omp-18200/` evidence root.

### Main candidate subset — exit 0, 14/14

```sh
python3 patches/run-gates.py \
  --node-modules /home/chris/checkouts/r5-through18/node_modules \
  --capabilities 0090,0092,0094,0098,0099,0101,0103,0104 \
  --gates verify-extensions-load-18180,verify-anthropic-threads-warm-compaction-isolation \
  --companions /var/tmp/omp-18200/r3-fixtures/companions-18200 \
  -j 2 --out /var/tmp/omp-18200/r5-candidate-runtime-fixed \
  --json /var/tmp/omp-18200/r5-candidate-runtime-fixed.json
```

| Gate | Candidate | Stable | Sections actually run |
|---|---|---|---|
| verify-native-dialog-lifecycle | PASS | PASS | input timers/editability, plan-selected File copy, MCP cancel/discovery, BTW copy, advisor Tools End |
| verify-anthropic-thinking-drop-resume | PASS | PASS | complete existing rejection-memory/resume gate |
| verify-oauth-durable-refresh | PASS | PASS | complete selected durability gate |
| verify-oauth-unlock-fence-faults | PASS | PASS | complete fence fault shell gate |
| verify-auth-unlock-extension | PASS | PASS | complete companion routing contract |
| verify-account-eligibility-retention | PASS | PASS | complete eligibility retention gate |
| verify-idle-warming-owners | PASS | PASS | budget plus all applicable owner/policy legs; five explicit candidate skips, no stable skips |
| verify-tls-verify-transient-retry | PASS | PASS | complete model-turn classification/retry gate |
| verify-retry-slow-schedule | PASS | PASS | five public session cases including full ladder; mirror; five red controls |
| verify-subagent-warm-revival-prompt | PASS | PASS | final candidate 13 scenarios + 9 controls; stable 12 + 8 |
| verify-rollover-answered-request | PASS | PASS | final candidate 19 scenarios; stable original 11 |
| verify-extensions-load-18180 | PASS | PASS | all 8 legs; candidate canonical 9 companions; result hook present |
| verify-oauth-worker-single-owner | PASS | PASS | worker fixture, bridge, 9-caller single owner, unlock, candidate structured account-key leg |
| verify-anthropic-threads-warm-compaction-isolation | PASS | PASS | all 9 legs, including warm-replay and every compaction lane |
| verify-context-notes-append-projection | PASS | PASS | candidate 15 scenarios including abort-in-credentials; stable original 14 |
| verify-usage-statusline-gate | PASS | PASS | complete overlap gate, including candidate pinned consumer/wire key contract |
| verify-usage-thread-providers | PASS | PASS | complete overlap gate, worker provider sets, candidate per-window reset consent sweep |

The steps and notebook additions arrived after the main candidate subset. Final receipts for these and the additional output-boundary leg:

```sh
python3 patches/run-gates.py --node-modules /home/chris/checkouts/r5-through18/node_modules \
  --gates verify-subagent-warm-revival-prompt,verify-context-notes-append-projection \
  -j 1 --out /var/tmp/omp-18200/r5-review-fixes --json /var/tmp/omp-18200/r5-review-fixes.json
# Notebook PASS; initial steps schema fixture failed (see §6).
python3 patches/run-gates.py --node-modules /home/chris/checkouts/r5-through18/node_modules \
  --gates verify-subagent-warm-revival-prompt -j 1 \
  --out /var/tmp/omp-18200/r5-steps-fixed --json /var/tmp/omp-18200/r5-steps-fixed.json
# exit 0, including the new steps mutation.
python3 patches/run-gates.py --node-modules /home/chris/checkouts/r5-through18/node_modules \
  --gates verify-rollover-answered-request -j 1 \
  --out /var/tmp/omp-18200/r5-rollover-final --json /var/tmp/omp-18200/r5-rollover-final.json
# exit 0, 19 scenarios.
```

Stable command is the main candidate command with:

```text
--node-modules /var/tmp/omp-18200/m0b/runtime/node_modules
--gates verify-extensions-load-18180,verify-anthropic-threads-warm-compaction-isolation,verify-context-notes-append-projection
--companions /var/tmp/omp-18200/m0b/companions-18186
--out /var/tmp/omp-18200/r5-stable --json /var/tmp/omp-18200/r5-stable.json
```

Exit **0**, **15/15**. The final rollover gate was rerun on stable after adding the boundary case: `r5-rollover-stable-final.json`, exit **0**.

The two overlap gates ran with `--gates verify-usage-thread-providers,verify-usage-statusline-gate -j 1`, on each runtime above. Receipts `r5-oauth-overlap-candidate.json` and `r5-oauth-overlap-stable.json`: each exit **0**, **2/2**.

Pristine command (exit **1**, expected behavioral failures described in §2):

```sh
env OMP_WARM_REVIVAL_SCENARIOS=b2-pooled-yield-items-roster-unchanged,g-default-prompt-setting-drift \
  OMP_WARM_REVIVAL_NO_MUTATIONS=1 \
  python3 .tasks/stage/11-13-omp-18200-upgrade/research/r5-scoped-gates.py \
  --node-modules /var/tmp/omp-18200/m7/runtime/node_modules \
  --gates verify-subagent-warm-revival-prompt -j 1 \
  --out /var/tmp/omp-18200/r5-pristine-revival --json /var/tmp/omp-18200/r5-pristine-revival.json
```

Actual log, not the requested selector, is authoritative: all 13 scenarios executed; five failed on real prompt/yield-contract differences, not loading errors. No internal mutation controls ran in this pristine experiment.

## 5. Mutation controls

External runtime controls used a separate ovnfs checkout; selector/tool controls used a separate repo ovnfs checkout. Both control checkouts were removed after collecting receipts. Positive runtime and rebase work were never mutated. Exact grouped commands/output are in `r5-controls-round{2,3,4,5,6}-commands.json`; the initial command is `r5-controls-core.json`. Each external runner command uses `--gates <named gates> -j 1` (initial core run `-j 2`), the runtime described in the row, and matching `--out /var/tmp/omp-18200/<stem> --json .../<stem>.json`. Every row below exited **1** on its intended failure and reported runtime hash unchanged.

| Receipt stem | Mutation | Observed red evidence |
|---|---|---|
| r5-controls-core | delete output-answer branch (b) | `midturn-write-output-is-first-answer`: successful midturn output became a fresh interjection |
| r5-controls-core | delete notebook ownership fence | `cancelled-credential-resolution-does-not-deliver-notebook`: receipt count 1 instead of 0 |
| r5-controls-core | worker accessById drops apiKey | `account resolution preserves apiKey through the worker bridge` |
| r5-controls-output-failure-list-key | accept an errored write result | `failed-write-output keeps original replay byte-identical` |
| r5-controls-output-failure-list-key | worker accessAll drops apiKey | same named account-key assertion, independent method |
| r5-control-non-output | remove out:// path predicate | `write-non-output-path keeps original replay byte-identical` |
| r5-control-missing-result | accept content when no matching result was found | both `resultless-write-output` and `mismatched-write-output-result` fail byte equality |
| r5-control-bash-output | count a bash redirect as an answer | `bash-output-redirect keeps original replay byte-identical` |
| r5-control-late-output-result | search matching results beyond the compaction index | `write-result-after-rollover-does-not-count` fails byte equality |
| r5-control-first-reply | scan replies newest-first | `text-answer-before-write-output-wins`: first terminal answer replaced by later output |
| r5-controls-native-policy | force both 0050-only File-copy legs on | final assertion names both `C:\\Users\\...` and `\\\\server\\share\\...`, actual copy action undefined |
| r5-controls-native-policy | force retired /cron policy on, with a sentinel companion | `retired cron policy must not load`; the normal plan selector avoids importing it |
| r5-control-reservation-recap | force reservation-vs-recap leg on | removed `session.runIdleEphemeralTurn` is undefined |
| r5-control-reservation-warm | force held-reservation-vs-warm leg on | removed `session.runIdleEphemeralTurn` is undefined |
| r5-control-warm-blocks-keepalive | force keepalive-refused-during-warm leg on | removed `session.runIdleEphemeralTurn` is undefined |
| r5-control-start-subscriber | force keepalive observer leg on | `a cache_warming_start subscriber must not dispatch a keepalive beside the replay` (`pending` instead of `refused`) |

Two tool-test controls (`r5-controls-purpose-deny.log`) remove the requestPurpose deny matcher and execute only the two new tests. Exit **1**, both fail with `RuntimeError not raised`.

Built-in controls, run and observed in the positive gate logs:

- Retry: new `slow-ladder` control exits 1 at `the public retry events must expose the full slow ladder`; four existing controls also rejected.
- Warm revival: new remaining-steps control exits 1 at `got 1 requests` instead of two; all eight existing controls also rejected.

Thus every new/changed leg has an observed red control, including each of the five idle selectors and both native path skips.

## 6. Intermediate failures, static checks and scope exclusions

Observed and repaired fixture failures, not hidden PASS claims:

1. `r5-candidate.json`: the initial runtime assembly deleted the seven untouched sibling packages while overlaying the six-package source snapshot. All 14 commands failed to load `pi-utils` / `omptype` / native dependencies. The positive runtime was repaired with the unchanged upstream packages; `r5-candidate-runtime-fixed.json` is the real 14/14 behavioral run. No family change was made to hide those loader failures.
2. `r5-review-fixes.json`: notebook gate passed; steps leg initially inspected the raw ArkType object as JSON Schema. It was fixed to use the provider's actual `toolWireSchema` normalizer. `r5-steps-fixed.json` then passes every scenario and every control.

Static/tool commands exercised:

```sh
python3 .tasks/stage/11-13-omp-18200-upgrade/research/test-rebase-families-18.20.0.py
# exit 0: 19 tests OK
python3 patches/verify-no-version-literals.py \
  patches/verify-idle-warming-owners.ts patches/verify-native-dialog-lifecycle.ts \
  patches/verify-retry-slow-schedule.ts patches/verify-subagent-warm-revival-prompt.ts \
  patches/verify-rollover-answered-request.ts patches/verify-oauth-worker-single-owner.ts \
  patches/verify-context-notes-append-projection.ts
# exit 0: exactly two registry versions; 0 violations, 7 files scanned,
# 6 allowed comment literals, 5 legal since() boundaries
```

Repository edits are limited to these seven gates, the rebase retirement matcher and its two tests, this report and its evidence driver. The runtime source changes are in the accepted rebase snapshots awaiting Main's export. No stable patch, registry/menu/capability/companion list or native recipe was changed.

**Not run here:** full 57/68 menus, final release oracle (full candidate manifest / reversal / second replay), export, native/release installation smoke, background-thread matrix beyond the selected worker gates, autoParallel's live judge, broad build/lint/format/typecheck, coverage/menu audit, or reviewer. No outstanding actionable implementation failure remains in this slice; those named acceptance activities remain with Main and their assigned owners.
