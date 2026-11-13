# R4 — chain 10: family-compaction

## Result and handoff

**Accepted family 10, and stopped there.** No family 11 was prepared; no `export`, installation, full gate batch, real API request, commit/stash/reset, or write to the live omp installation, credentials, DBs or caches was performed. TASK.md was deliberately not edited.

- Rebase state: `/var/tmp/omp-18200/rebase/state.json`, `next = 10`, completed through `family-compaction`, no pending family.
- Accepted through-10 source snapshot: `/var/tmp/omp-18200/r4-through10-snapshot`.
- Runnable through-10 snapshot: `/home/chris/checkouts/r4-through10/node_modules` (ovnfs fork of the R3 runtime, overlaid with the rebase tool's through-10 snapshot).
- Accepted family patch: `/var/tmp/omp-18200/r4-family10.patch`, SHA-256 `8a43b87d0922afbd69c3fdceaa76003f6f0adaf47bc0c0090b06c7b5410585e4`.
- Hunk-position measurements: `/var/tmp/omp-18200/r4-hunk-map.json`.

The candidate has **11 complete gates PASS plus all eight R4/control legs of the twelfth gate PASS**. Do not describe the full twelfth gate as PASS on the through-10 tree: its `warm-replay` leg needs the later 0092 producer. The stable tree passes all 12 complete gates, including warm replay. See §5.

## 1. Acceptance, counts and provenance

| Family | Accepted | Stable hunks / paths | Narrowed seed hunks / paths | Accepted hunks / paths |
|---|---|---:|---:|---:|
| family-compaction (0035, 0063, 0067, 0068, 0070, 0088, 0089, 0096) | yes | 185 / 29 | 185 / 29 | 186 / 29 |

No capability in this family was retired. The extra hunk places the three retained Node filesystem/path imports at the top of the target import block instead of between catalog imports; it does not add another capability. The family adds no path beyond its existing 29 source/declaration/prompt paths.

Measured against the seed preimage: **126 hunks match their original offset, 55 match at a shifted offset, and four have no unique intact preimage**: `compaction.ts` old line 27 (imports), and `agent-session.ts` old lines 2618 (idle yield), 5603 (continue), 9730 (prompt admission). Measurement includes new-file hunks, and is not the earlier direct-`patch` conflict count.

`prepare`/`take` actually produced one conflicted path and one diff3 block: the idle-yield dispatch in `agent-session.ts`. The import and prompt-admission regions merged automatically but were reviewed against the target source, not assumed correct because the merge was clean.

Two `record-resolution` records explain every non-seed line:

- `pi-agent-core/src/compaction/compaction.ts`: 8 lines, target-native import placement while preserving upstream `withLoopPhase` and the preparation wrapper.
- `pi-coding-agent/src/session/agent-session.ts`: 3 lines, notebook flush in the target idle-yield bracket, retaining `#beginInFlight` and not bringing back the obsolete historical prompt-generation guard.

Audit: **2,837 seed lines + 11 resolution lines**; seed SHA-256 `2bce4e2a77311346bbdd06ba4b14e88efc0de5445564a120675912ed6d65df30`. All cross-family retired-addition matchers report zero hits in this family's additions (0083 journal advertisement, 0010 reservation/dispatch, 0074 request archive). The rebase tool itself was not modified.

Observed commands (all exit 0):

```sh
python3 .tasks/stage/11-13-omp-18200-upgrade/research/rebase-families-18.20.0.py prepare
python3 .tasks/stage/11-13-omp-18200-upgrade/research/rebase-families-18.20.0.py take
# Resolve source with edit; record-resolution for the two paths above.
python3 .tasks/stage/11-13-omp-18200-upgrade/research/rebase-families-18.20.0.py accept
python3 .tasks/stage/11-13-omp-18200-upgrade/research/rebase-families-18.20.0.py check
python3 .tasks/stage/11-13-omp-18200-upgrade/research/rebase-families-18.20.0.py snapshot \
  --through family-compaction --out /var/tmp/omp-18200/r4-through10-snapshot
```

`check` output:

```text
{"through":"family-compaction","accepted":10,"replay_equals_work":true,
 "digest":"4220813c73c49a8751cd174771507a9f5ef0593866f73dcb33496eb3fecc1d95"}
```

The preceding audit reports PASS. The snapshot prints the same digest. This is the through-10 fuzz-0 replay check, not the final full release oracle.

## 2. Upstream adoption: which hunks were dropped

**Zero seed hunks were deleted for these three upstream features.** The incoming stable family did not implement them: neither the seed nor the accepted family diff contains `compaction.prepare`, `compaction.snapcompact`, `session.rewrite`, `resolveShapeAndScan`, or `snapcompactPreflight`. The drift brief's warning about “preflight-related hunks” is therefore a preservation/revalidation requirement for this actual seed, not a reason to manufacture and then delete local replacements.

| Upstream-owned behavior adopted unchanged | Target source evidence | Exercised evidence |
|---|---|---|
| `prepareCompaction` signature/default tokenizer and thin `withLoopPhase("compaction.prepare", () => prepareCompactionUnlabeled(...))` wrapper | `pi-agent-core/src/compaction/compaction.ts:1894–1917`; imports retain upstream `withLoopPhase` | New public-input proxy leg observes only `compaction.prepare` while the entry array is walked, and no phase after return. Removing the wrapper turns it red. |
| Single-scan snapcompact preflight, shape passed to the renderer, yield between scan/render | `session-maintenance.ts:1495–1558,4165–4187,5828–5875`; pristine `snapcompact/src/snapcompact.ts` is byte-identical in the candidate, SHA-256 `f0e6e0a5c0d47c9e8dfcb5b5c6144282b97abce1b79007bb79c4fc5c9ff2942b` | Pass-through public scan/render spies observe one labeled scan, object-identical `shape` passed into the real renderer, and a microtask yield before render, for both fixed and **auto** shape. An auto-only omission of `shape` turns this red after the fixed-shape leg passes. |
| Full-session serialization/storage attribution as `session.rewrite` | `session-manager.ts:1692–1708`, `session-storage.ts:706–745`; neither file is changed by family 10 | Public `SessionManager.rewriteEntries()` serializes a message's `toJSON` probe under `session.rewrite`; the phase is balanced after completion. Renaming the serialization phase turns it red. |

No capability or companion was removed to adopt these structures; the existing local compaction capabilities stay local. No speculative native overlay or Rust build was added.

## 3. Retained semantics and the manually reviewed seams

- **0035 / 0088 / 0089:** cache-preserving summaries still use the host's actual live chain, system prompt and normalized tools; the whole-conversation request covers a split turn in one request, and the short summary consumes the resulting summary rather than independently re-summarizing the retained tail. The capacity-attestation/tokenizer gate stays removed: usage-less and oversized live chains go to the provider; provider rejection drives the existing explicit cold replan rather than a silent local verdict. Prefix/cache-liveness/native gates pass their usage-less, split-turn, fallback and overflow cases.
- **0063 / 0068 / 0070 / 0096:** Codex V2 keeps the live non-Lite session identity, `previous_response_id`, full recovery transcript, chain-only transport/fail-closed behavior, finite retry/error classification, collector-controlled metadata commit/rollback and next-response handshake. The chain, fail-closed, trace and target-key gates pass; the capacity cases send a 300,006-token transcript under the nominal 272,000-token model window and still preserve the provider's real overflow rejection.
- **0067:** lane trace retains Codex owner/session, actual chained/append diagnostics and attempt/error records; OpenAI V1 and Anthropic native remain separately attributed.
- **Import seam:** the target's `withLoopPhase` import is retained alongside the local Codex chain error, trace and Node diagnostic imports. The upstream preparation wrapper is not flattened or replaced.
- **Prompt admission / API-key seam:** `agent-session.ts` keeps the target's usage preflight and `#refuseOverCostCap()` refusal, then flushes durable pending notebook deliveries before pending bash/eval/IRC work. Later in the same method, the target's `#modelRegistry.getApiKey(model, this.sessionId)` result and `applyMissingCredentialFallback(setupAbort.signal)` path remain intact; the local flush does not replace or bypass this API-key-aware flow (`agent-session.ts`, approximately 9716–9750 after resolution).
- **Actual conflict:** the idle-yield callback keeps the target's in-flight epoch/try-finally bracket and adds `#flushPendingContextNotes()` immediately before `agent.prompt`. The historical `generation` guard was not copied into a scope that no longer defines that variable.
- **Notebook projection:** revisions stay chronological; identical text remains a newer saved revision without a duplicate delivered message; clear is a tombstone; compaction alone freezes the latest nonempty head. Persisted delivery entry IDs fix replay placement, pending notes wait until the complete tool-call group has settled, and native Anthropic summary/retained-assistant adjacency is preserved. Idle recovery flushes append rather than rewriting the head. Child overlays still pin experimental notebook context management off. Manual/no-mode rollover and `new_context` remain non-vetoed by notebook freshness. The 18-case manual consumer gate passes.
- **R3 displayText carry-over:** `defaultConvertToLlm` and `convertMessageToLlm` stripping were not changed. The new real-session leg submits canonical text plus an operator-only sentinel, observes that `convertMessagesToLlmWithSource().transformed` still carries the display metadata, verifies that its `llmMessages` do not, invokes actual soft compaction, and checks the main/summary provider message arrays. Both versions pass. Removing the core deletion turns the compaction projection assertion red.
- **0104 boundary:** the later answered-request rollover family was not prepared or edited. R4's `session-context.ts` output remains the input for that family in chain order; no answered-request replacement was pre-applied.

## 4. Gate changes

Only these four repository gates were edited:

1. `verify-prefix-cache-compaction.ts`: add the public preparation-phase/phase-balance leg, selected with `plan.since("18.20.0")` (the behavior's upstream introduction).
2. `verify-snapcompact-frame-reprice.ts`: retain all existing priced/ceiling/legacy/rejection legs; add pass-through scan/render observations for fixed and auto shape, and the public rewrite-phase/phase-balance probe. Only the new upstream-specific assertions use `since()`; real native rendering stays active.
3. `verify-compaction-live-chain-midnight.ts`: retain the midnight prefix and built-in old-slice mutation; add the displayText source/LLM/actual-summary projection leg on both versions. Capture only provider **message arrays**, not `MockCall.options`, which legitimately contains cyclic runtime state.
4. `verify-codex-compaction-chain-fail-closed.ts`: its unrelated published-type probe still unconditionally imported the retired 0074 raw request-archive module. Use the existing `apply.sh --print-companions` convention to compile that import/use only when `payload-archive.ts` is canonical. Stable prints `PASS retained request-archive declaration consumer`; candidate prints an explicit retired-leg SKIP. Codex runtime/type assertions are unchanged, and the retained stable branch has a red declaration mutation.

No gate was deleted, removed from a plan, or weakened to hide an upstream internal refactor. The thread-isolation gate was not edited or given an automatic partial-chain exception.

## 5. Gate runs and the cross-family warm-replay dependency

All runs below use `patches/run-gates.py` (or the thin scoped-leg driver described below): `bwrap --unshare-net --unshare-pid`, private HOME/XDG/TMPDIR, protected source runtime and before/after runtime hashes. Only targeted subsets were run.

### Initial candidate subset

```sh
python3 patches/run-gates.py \
  --node-modules /home/chris/checkouts/r4-through10/node_modules \
  --families family-compaction \
  --gates verify-remote-compaction-target-key,verify-compaction-length-stop,verify-manual-compaction-direct,verify-snapcompact-frame-reprice,verify-anthropic-native-compaction-live-context \
  -j 2 --out /var/tmp/omp-18200/r4-candidate-through10 \
  --json /var/tmp/omp-18200/r4-candidate-through10.json
```

Exit **1**, 9/12 complete gates PASS. Failures were: the retired archive declaration import (fixed); new display evidence trying to stringify cyclic call options (fixed); and the real warm-replay producer belonging to 0092 (not yet applied, intentionally left to its owner).

### Repaired/new candidate legs

```sh
python3 /var/tmp/omp-18200/r4-thread-compaction-legs.py \
  --node-modules /home/chris/checkouts/r4-through10/node_modules \
  --gates verify-prefix-cache-compaction,verify-snapcompact-frame-reprice,verify-codex-compaction-chain-fail-closed,verify-compaction-live-chain-midnight,verify-anthropic-threads-warm-compaction-isolation \
  -j 2 --out /var/tmp/omp-18200/r4-candidate-repaired \
  --json /var/tmp/omp-18200/r4-candidate-repaired.json
```

Exit **0**, 5/5 selected executables PASS. The scratch driver only adds the gate's existing `OMP_THREADS_ISOLATION_LEGS` selector to the sandbox environment. It selects `main-anchor,summary-history,summary-short,summary-split,summary-anchor,summary-retry,openai-chaining,summary-native`; it changes no runtime or gate implementation. The log's authoritative `SUMMARY threads-on:` line lists precisely those eight legs. Its pre-existing broad final prose mentions warm replay even on a subset; that prose is **not evidence that warm replay ran**.

After adding the auto-shape case, the final snapcompact gate was run separately on both versions and its auto-only mutant:

```sh
python3 patches/run-gates.py --node-modules /home/chris/checkouts/r4-through10/node_modules \
  --gates verify-snapcompact-frame-reprice -j 1 \
  --out /var/tmp/omp-18200/r4-candidate-auto --json /var/tmp/omp-18200/r4-candidate-auto.json
python3 patches/run-gates.py --node-modules /var/tmp/omp-18200/m0b/runtime/node_modules \
  --gates verify-snapcompact-frame-reprice -j 1 \
  --out /var/tmp/omp-18200/r4-stable-auto --json /var/tmp/omp-18200/r4-stable-auto.json
```

Both exit **0**. Candidate prints one real render for the fixed-shape pass, `PASS session.rewrite`, and one real render for the auto-shape pass.

### Stable subset

The same initial 12-gate command with `--node-modules /var/tmp/omp-18200/m0b/runtime/node_modules`, `--out /var/tmp/omp-18200/r4-stable`, and its matching JSON receipt exits **0**, **12/12 PASS**. This includes all four changed gates and all nine thread-isolation legs, including `warm-replay`. The final auto-shape gate's stable-compatible path also passes in the separate run above.

### Executed legs / outcomes

| Gate | Candidate through 10 | Stable | Actual sections/observations |
|---|---|---|---|
| prefix-cache-compaction | PASS | PASS | Structured/flat/iterative prefixes, 12 structured windows, split/live/refused/usage-less paths, prior-summary carrier, native replay; candidate preparation phase/balance. |
| compaction-live-chain-midnight | PASS after evidence fix | PASS | Journal rollover inside vs at cut, five byte-identical prefix messages, source/LLM/main+summary displayText separation, old-slice built-in mutation. |
| codex-compaction-chain | PASS | PASS | Live baseline reuse and built-in removed-metadata-strip red control. |
| codex-compaction-chain-fail-closed | PASS after archival-plan fix | PASS | Offline local WebSocket transport/retry/metadata/handshake checks; cold-user/cold-tool/live-user/provider-overflow capacity cases; published declarations. Archive-only type consumer is retired on candidate, retained on stable. |
| compaction-lane-trace | PASS | PASS | Codex V2 live tools/trace, OpenAI V1 trace, Anthropic native trace. |
| compaction-cache-liveness | PASS | PASS | 40-turn cache simulation: green cacheRead 43,350 vs red 50; namespace fault, mixed TTL, no-live-chain/prior-summary refusals, live split, usage-less 128,611-token chain, provider overflow replan from 539,011 tokens, non-Anthropic behavior. |
| anthropic-threads-warm-compaction-isolation | **8/9 legs PASS; full gate fails on later 0092 warm-replay** | **9/9 PASS** | Main anchor; history/short/split/native summaries unthreaded; summary anchor/retry isolation; OpenAI chaining intact. Candidate warm-replay was exercised and failed before the scoped rerun, not silently omitted. |
| remote-compaction-target-key | PASS | PASS | V2/V1 target key, omitted/explicit-undefined/reverse cases, manual/auto callsites; actual session reader/payload policy probe and built-in policy/hook mutants. |
| compaction-length-stop | PASS | PASS | Core and split-prefix length rejection; manual/auto/split-manual commit nothing, no persisted continuation reminder. |
| manual-compaction-direct | PASS | PASS | All 18 stale/fresh/absent notebook, manual/new_context/idle/classic, toggle, explicit mode/focus and child cases. |
| snapcompact-frame-reprice | PASS | PASS | Real native render; priced successor commits, ceiling twin rejects; legacy reduce/reject and pinned-no-fallback cases; candidate fixed+auto single-scan/shape/yield and rewrite phase probes. |
| anthropic-native-compaction-live-context | PASS | PASS | Live scope, original system/tools/message context, fallback attribution; recorded `scopes=live messages=4 tools=1 fallback=native-no-live-chain`. |

**Why the last dependency is real:** the untouched candidate `cache-warmer.ts` still threads its replay. The 0092 seed adds `requestPurpose: "side"` and `if (run.model.api === "anthropic-messages") replayOptions.statefulResponses = false` (`0092` patch approximately lines 610–620). Those producer changes belong to family 12 and are not in an honest through-10 snapshot. R4 did not pre-apply 0092 or weaken the full gate. Main was notified of this decision. R5/M8 must rerun the full thread gate after 0092.

### Runtime immutability

All positive and mutation runs report `runtime digest unchanged`.

- Candidate: 17,470 entries; before = after = `49f423d88cefaa7626d29da689c813e8665f5a8a8deb3a7106d598ca428bdcfa`.
- Stable: 17,421 entries; before = after = `43915f3fc7a6ddd9d5a6b66438a4e9d59ea6cb0752d8e185ec9fc92a5aa33548`.

## 6. Mutation controls

Each new/changed leg has an observed red control, run with the same offline runner against a separate ovnfs checkout. Every command exits **1** on the intended assertion/type-contract failure, not on a runtime loader failure. Mutation runtime digests remain unchanged during their gate run. The five disposable control checkouts were removed afterward; receipts/logs remain.

Commands use the common form:

```sh
python3 patches/run-gates.py --node-modules /home/chris/checkouts/r4-<name>-control/node_modules \
  --gates <gate> -j 1 --out /var/tmp/omp-18200/r4-control-<name> \
  --json /var/tmp/omp-18200/r4-control-<name>.json
```

Exact argv/exit/output values are also saved in `/var/tmp/omp-18200/r4-controls.json` and `r4-auto-runs.json`.

| Name / mutation | Gate | Red evidence |
|---|---|---|
| `prepare`: replace the preparation phase wrapper with its direct unlabeled call | prefix-cache-compaction | `preparation walk must be attributed to compaction.prepare`; observed `[undefined]` instead of `["compaction.prepare"]`. |
| `shape`: omit the manual renderer's `shape` field | snapcompact-frame-reprice | `snapcompact renderer must receive the preflight shape object`; observed `undefined` vs the actual resolved shape. |
| `control-auto-shape`: regress to `...(snapcompactShapeSetting === "auto" ? {} : { shape })` | snapcompact-frame-reprice | Fixed-shape and rewrite probes pass first; the **auto** run then fails `snapcompact renderer must receive the preflight shape object`. Receipt `/var/tmp/omp-18200/r4-control-auto-shape-auto.json`. |
| `rewrite`: rename only the manager serialization phase to `control.unlabeled-rewrite` | snapcompact-frame-reprice | `full-session serialization must be attributed to session.rewrite`. |
| `display`: remove `delete llmUser.displayText` in core compaction/messages | compaction-live-chain-midnight | `compaction LLM projection must strip displayText`; output exposes the sentinel in the LLM message while the midnight-prefix leg still passes. |
| `archive` (stable): rename only the published `createAnthropicRequestAudit` export | codex-compaction-chain-fail-closed | Published consumer fails TS2724, missing `createAnthropicRequestAudit`; all four capacity cases passed before the type-contract failure. This proves the stable retained leg was not accidentally skipped. |

Existing in-gate controls also ran: metadata stripping in the Codex chain gate, old prefix-length slicing in midnight, cache/namespace negative simulators, and reader/compaction-payload policy/hook controls in the target-key probe.

## 7. Scoped static check and not-run list

```sh
python3 patches/verify-no-version-literals.py \
  patches/verify-prefix-cache-compaction.ts \
  patches/verify-compaction-live-chain-midnight.ts \
  patches/verify-snapcompact-frame-reprice.ts \
  patches/verify-codex-compaction-chain-fail-closed.ts
```

Exit **0**: registry has exactly the two registered versions; **0 violations**, four files scanned, 17 comment literals and eight legal `since()` boundaries.

Not run by R4: full 57/68-gate menus, final release oracle (restore + second replay + full candidate manifest), export, native/release installation smoke, companion/background-thread matrices, rebase-tool unit tests (tool unchanged), gate-coverage check (menu/capability registration unchanged), and reviewer. Those remain Main/R5/M6/M7/M8 responsibilities. The targeted runs do not consume either full-batch allowance.

## 8. Open risks / next owner actions

1. **After family 0092, rerun the full thread-isolation gate.** Through-10 proves every compaction leg, not the later warm producer. Stable already proves all nine legs with its complete chain.
2. **After 0104, rerun its answered-request rollover gate.** R4 preserved notebook projection and the pre-0104 input; it did not pre-apply that family or claim the later rollover behavior was tested here.
3. Main should perform the scheduled R4 reviewer checkpoint against the accepted 186-hunk family/source snapshot and these four changed gates, then continue R5 from `next = 10`. No actionable source defect remains known within the R4 scope; the two later-family checks above are explicit chain dependencies, not suppressed failures.
