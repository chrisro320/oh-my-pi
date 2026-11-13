# R2 — accepted families 4–8

## Result and handoff

Families 4–8 are accepted, and work stopped immediately after family 8 (`family-image-display`). State: `/var/tmp/omp-18200/rebase/state.json`, `next = 8`, no pending family. No export, installation, full gate menu, real provider traffic, commit, or change to the live runtime/credentials/cache was performed. TASK.md was not edited.

- Accepted source snapshot: `/var/tmp/omp-18200/r2-through8-snapshot`.
- Positive-test runtime: `/home/chris/checkouts/r2-18200/node_modules` (an ovnfs checkout of the private R1 runtime, overlaid with the emitted through-8 snapshot).
- Stable test runtime: `/var/tmp/omp-18200/m0b/runtime/node_modules`.
- The separate `r2-mutants` ovnfs checkout was removed after controls; receipts/logs remain under `/var/tmp/omp-18200/`.

Final `check`, including the new retirement denylist, exited 0:

```text
{"through":"family-image-display","accepted":8,"replay_equals_work":true,"digest":"df536e2b6559246446a5a0442dce3b4ac62cadad96c41f8bd90d2514bca2face"}
```

## Families and hunk counts

Counts are real `diff -u` hunk headers from the accepted fragments, not estimates. The incoming seeds still had the same hunk counts as stable for these five families.

| Family | Accepted | Stable / incoming seed hunks | Accepted hunks | Accepted paths | Emitted patch SHA-256 |
|---|---|---:|---:|---:|---|
| family-persistent-prefix-resume | yes | 168 | 147 | 22 | `422f86087a867b78158cfd7e1f7d2a6e4319450f1a3bb12fe97d87272d924257` |
| 0046-omp-supersede-warm-prefix-guard | yes | 1 | 1 | 1 | `c6f28296ffec660e2103942321db4e6734cce0cad8b79a6653ea3057a48d44f2` |
| 0069-omp-codex-effort-history-resume | yes | 10 | 10 | 3 | `de6646f1a2be27b0be652e986d56bca7cbd8926668a82ef6d2fb582d8dd4bde8` |
| 0074-omp-anthropic-context-cache-boundaries | yes | 22 | 15 | 2 | `c3f17a38762c0bf6dd9ea9292ae6140467de54114d49665cfae6a0a58d1adc94` |
| family-image-display | yes | 25 | 25 | 4 | `7334a5f66cc63addf4fb5e7cc8243c0a3e72015f4d44a7dff55e48b805a66d9e` |
| **R2 total** | **5/5** | **226** | **198** | | |

### 4. Persistent prefix / resume

- Removed the complete local 0083 advertisement implementation: custom imports, duplicate callback/getter/declaration aliases, optional advertisement field, reader, current-advertisement helper, and advertisement persistence/signature/restore fields. No journal persistence of the per-call advertisement was retained or claimed to be upstream-owned.
- Kept upstream #18732's own nonoptional `PromptSurface.perCallModelAdvertisement`, `advertisedPerCallModel`, task/eval consumers, and model-role derivation. The emitted family has **no added or removed line mentioning `perCallModelAdvertisement` or `advertisedPerCallModel`**. The task/eval/tools callback files return to their pristine upstream bytes.
- The three mixed-hunk intents were separated: the agents/evalToolNames journal and its restore/publish behavior remain; the local advertisement fields do not. The task fallback is already present upstream, so it needs no local diff. Hunk coalescing/re-anchoring means the net count reduction is 21, not a count of capability IDs.
- `ADVERTISED_SESSION_AGENTS_ENTRY_TYPE` and `advertisedSurfaceSignature` remain only as the retained agents/evalToolNames journal helpers. Main explicitly approved keeping these mixed identifiers when adding the denylist.
- Resolved the actual `agent-session.ts` conflicts on upstream's memory-transition structure: writable adoption/relocation and `writableAdoption?.commit()` remain, without reintroducing obsolete Hindsight `readOnly`/recall-slot context. Kept upstream's already-removed promotion-tail code removed in `session-tools.ts`.
- **Brief hunk-map correction:** the actual supplied seed's `agent-session.ts` hunk 28 is `@@ -14505,6 +14584,7 @@`, adding `writableAdoption?.commit()`, not the side-request builder. `#buildEphemeralSnapshot` in the accepted snapshot is byte-identical to pristine 18.20.0. Consequently upstream #18869's normalized/reminder marking, detached keyed-history handling, volatile-image suffix, and `!conversationKey || volatileSuffix` side-prompt condition are preserved as-is, rather than manufacturing a redundant replacement hunk.
- The only non-seed resolution record is seven lines in `session-tools.ts`, documenting removal of advertisement persistence while preserving the retained journal. All other changed lines trace to the narrowed seed. The family passes the new retirement guard.

The retained eval gate now accepts the upstream template's unquoted `Session tool names: ... write.` as well as stable's backtick formatting. It still asserts the journal entry, complete eval description, provider tools bytes, and Codex head across two fresh-process resumed requests. The model-mention, tagged-effort, and advertisement-persistence legs remain capability-selected for stable only.

The model-selection gate now appends its post-navigation custom entry through upstream's public `SessionManager.appendCustomEntry`, not the later family-9 input-translation helper. This removes a false through-8 dependency without removing any navigation/fork/resume/model/effort assertions.

### 5. 0046

Unchanged semantic delta: `suffixTokenLimit: 0` defers stale/superseded warm-prefix rewrites for every model, while preserving idle-flush behavior. Upstream's `session.rewrite` phase labels wrap storage rewrites; they do not change the prune eligibility calculation or the retained warm-prefix guard. Its behavioral gate passed on both runtimes.

### 6. 0069

Unchanged semantic delta: successful Codex responses persist effort-control state, fresh processes restore the latest successful branch snapshot, side requests copy parent state, and failed/aborted/legacy latest responses do not revive older state. Upstream provider/type changes do not replace this mechanism. Its gate passed on both runtimes.

### 7. 0074: decision per leg

**Kept:** the all-count 2,000px image ceiling (including the Kimi shim), stricter host dimensions/byte budgets and existing decode concurrency; the `isCacheableAnthropicBlock` predicate and tool-control handling; credit-safe `rebuildParams(streamFailure)` on both retry rungs; and the wire-side breakpoint narrowing.

**Upstream-adopted portion:** #18869 fixes provenance for repeated in-place projections of existing history. It does **not** cover every byte-stable extension projection. The wire narrowing is therefore not redundant.

Concrete counterexample, now part of `verify-anthropic-cache-boundaries.ts`:

1. Load a real inline `context` extension through `loadExtensionFromFactory`, then call real `ExtensionRunner.emitContext` twice.
2. The hook returns replacement objects for history messages and appends the same stable text each pass. This is byte-stable on their shared prefix but loses the original-history provenance when the content differs.
3. Assert that the real upstream runner marks **every** projected message per-call, and assert equality of all previously sent message bytes.
4. Serialize through the actual Anthropic provider into an offline fetch sink.

With pristine 18.20.0 `anthropic.ts` and pristine upstream runner, the observed message breakpoints are:

```text
Replacement projection breakpoints: {"first":[],"second":[]}
AssertionError: replacement projection: the rolling breakpoint must advance despite upstream marking
```

With accepted 0074:

```text
Replacement projection breakpoints: {"first":[0],"second":[1,2]}
PASS replacement projection: real upstream runner marks byte-stable history; wire breakpoints advance
```

The pristine provider SHA-256 was independently matched to the pre-0074 snapshot (`f117a4876c0f117e9ebb737af1f3f03b4bc54ca8d50e96f3abe80622f16377d1`), and the candidate runner matches pristine (`0184a53dcbf9a5b543289bc84a8f32a8429b65c12489be17750c3256c7105b3a`). The final counterexample receipt is `/var/tmp/omp-18200/r2-mutations-pristine-wire-and-reanchor.json`; its provider file was replaced with pristine, not a reimplementation of the selector.

**Retired:** all raw request archival. Deleted `anthropic-request-audit.ts` and its declaration; removed its provider import, observer, fetch wrapper, logical-body hook, and unused wrapping option declarations. No in-memory replacement audit was necessary. The family now changes only `anthropic-images.ts` and `anthropic.ts`.

`verify-anthropic-request-audit.ts` selects by the companion plan, not a version literal. Stable retains its old raw archive/baseline/producer/opt-out legs and the M0b capability guards. The candidate exercises ten real-provider-builder captures: main, side, refresh, native-compaction, and compaction-replay, each plain and gzip. All reach the transport once and leave no `payloads` directory, with `OMP_PAYLOAD_ARCHIVE_OFF` unset.

`verify-anthropic-threads-cache-shape.ts` likewise keeps stable's raw archive legs, but candidate legs retain eligibility, creates, two appended-only continues, hook-vs-wire observations, changed-history re-anchoring, and disabled mode. Both modes assert absence of `payloads`. The changed-history request now appends a new user turn after editing history, so a broken comparator cannot pass merely because the request is no longer than the held thread. A child-process HOME omission in the new companion query was repaired.

**No request-body writer to `payloads/` remains in the accepted through-8 candidate.** In addition to the real runtime captures, a scoped source/snapshot search for quoted `payloads`, `OMP_PAYLOAD_ARCHIVE_OFF`, `createAnthropicRequestAudit`, `ANTHROPIC_WIRE_RECORD_MAX_BYTES`, and `.body.json`/`.thread.json`/`.history.json` returned no matches. This claim is about the accepted candidate, not the unexported incoming seed still on disk.

### 8. Image display

Unchanged semantic delta: shared content-addressed PNG conversion, bounded pending/settled cache, per-flight sanitized failures, safe finalization/repaint, and source-owned image-budget slots that survive display rebuilds/scrollback but release replaced content. Upstream's retired-card render-cache optimization does not implement this mechanism. Both the shared-cache and conversion-finalization gates passed on both runtimes.

## Retirement certification repair requested by Main

Files: `research/rebase-families-18.20.0.py` and `research/test-rebase-families-18.20.0.py`.

A frozen seed alone no longer certifies retired additions. `audit_family` rejects family-specific denied added lines **before** allowing seed provenance or explicit resolutions:

- Prefix: 0083-only advertisement getter/callback aliases, reader/current-advertisement helper, optional persisted field, persisted/surface advertisement accesses, and standalone persistence argument/property forms. Upstream's nonoptional advertisement field and `advertisedPerCallModel` are allowed; the retained agents/evalToolNames journal helpers are allowed.
- 0092: `runIdleEphemeralTurn`, `hasIdleEphemeralReservation`, `IdleEphemeralTurn*`, and `#idleEphemeralReservation`.
- 0074: the retired audit factory, archive bound/env flag, archive directory, and request-body archive filenames.

`accept`, `check`, and `export` all use this audit. New tests prove rejection even when the forbidden line came from the frozen seed; forced accepted snapshots still fail `check`/`export`. A positive test protects the retained journal and upstream surface from overbroad rejection. `line_key` was not changed.

```sh
python3 .tasks/stage/11-13-omp-18200-upgrade/research/test-rebase-families-18.20.0.py
python3 .tasks/stage/11-13-omp-18200-upgrade/research/rebase-families-18.20.0.py check
```

Both exited 0: **12/12 tests OK**, audit PASS for all eight accepted families, equal replay digest above.

## Scoped positive gate evidence

All runs used `patches/run-gates.py`: `bwrap --unshare-net`, private HOME/XDG/TMPDIR, protected source runtime, and before/after runtime hashing. Only scoped subsets were run.

Initial through-8 commands (same selectors on stable):

```sh
python3 patches/run-gates.py \
  --node-modules /home/chris/checkouts/r2-18200/node_modules \
  --families family-persistent-prefix-resume,0046-omp-supersede-warm-prefix-guard,0069-omp-codex-effort-history-resume,0074-omp-anthropic-context-cache-boundaries,family-image-display \
  --gates verify-resume-cache-breakpoint,verify-prompt-rebuild-inputs,verify-kitty-conversion-finalization \
  -j 2 --out /var/tmp/omp-18200/r2-candidate-through8 \
  --json /var/tmp/omp-18200/r2-candidate-through8.json
```

Stable substituted `--node-modules /var/tmp/omp-18200/m0b/runtime/node_modules`, `--out /var/tmp/omp-18200/r2-stable`, and its matching `.json` receipt.

The initial candidate batch exited 1 (13/15 PASS); stable exited 1 (14/15 PASS), solely because of the new thread companion-query HOME fixture and the preexisting date-mutation anchor. The earlier family-6 subset also exposed the eval Markdown assertion and late-family append-helper dependency; both were repaired before the through-8 batch.

Final result for **each** selected gate is PASS on both versions:

| Gates | Final evidence |
|---|---|
| interrupt-prune-symmetry; date-cwd-journal-prefix; session-transfer-authority; supersede-warm-prefix-guard; resume-cache-breakpoint; codex-effort-resume; reminder-persist; kitty-conversion-finalization; kitty-shared-png-cache; model-mention-surface-resume; model-effort-resume; anthropic-request-audit | `r2-candidate-through8.json` / `r2-stable.json` individual PASS rows |
| anthropic-cache-boundaries | `r2-boundary-candidate-final.json` / `r2-boundary-stable-final.json`, both exit 0 |
| anthropic-threads-cache-shape | `r2-threads-candidate-final.json` / `r2-threads-stable-final.json`, both exit 0 |
| prompt-rebuild-inputs | `r2-rebuild-candidate.json` / `r2-rebuild-stable.json`, both exit 0 |

Each repair run used the same runner with `--gates <one gate> -j 1`, the runtime above, and `--out /var/tmp/omp-18200/<receipt stem> --json /var/tmp/omp-18200/<receipt stem>.json`. Thread and boundary matrix reruns reflect the final gate contents.

Prompt rebuild: all nine behavioral scenarios and all eight built-in mutations pass their positive/red contracts on both versions. Only the date mutation anchor changed: the common `const systemPrompt = [rendered` prefix inserts the same changing date block for stable's string renderer and upstream's tracked `rendered.text` renderer. The date control is observed red on the candidate, not skipped.

Runtime SHA-256 before = after in every run:

- Candidate: `719fe90335b164edfc4397746cadc0e9f6b7e7b8a035a3c5409afa2c52791f14` (17,465 entries).
- Stable: `43915f3fc7a6ddd9d5a6b66438a4e9d59ea6cb0752d8e185ec9fc92a5aa33548` (17,421 entries).

`apply.sh` was not edited by R2. Its stable gate menu/registration bytes were therefore not changed by this slice; the retained eval leg was already selected by M0b's `0076|0083` guard.

## Mutation controls

All external controls ran on the separate ovnfs checkout with the same offline runner and unchanged mutant-runtime hashes. Every listed external receipt exited **1**, for an assertion about behavior rather than loading/fixture failure.

| Receipt | Mutation / gate | Observed red evidence |
|---|---|---|
| `r2-mutations-core.json` | Remove `evalToolNames` from the restored prompt surface; model-mention-surface gate | `eval-resumed-1: the eval description must keep the live tool-name list`; resumed list lacks `write` |
| `r2-mutations-core.json` | Remove navigation's `#persistModelSelection(selection)`; model-effort gate | `live: fresh-process resume retains selected model`; actual `astra`, expected `sol` |
| `r2-mutations-core.json` | Restore the per-call barrier in the selector; cache-boundary gate | replacement projection fails to populate cache |
| `r2-mutations-pristine-wire-and-reanchor.json` | Use pristine 18.20.0 wire selector; cache-boundary gate | first/second breakpoints both `[]`; `rolling breakpoint must advance despite upstream marking` |
| `r2-mutations-archive-enabled.json` | Reintroduce an actual request-body file writer for enabled/unset thread mode; request-audit gate | `main: retired archive must not write request bodies under payloads` |
| `r2-mutations-archive-enabled.json` | Same writer; thread gate | enabled child fails `retired raw archive must not write payloads in either thread mode` |
| `r2-mutations-archive-disabled.json` | Writer only when threads are disabled; thread gate | enabled child passes; disabled child fails the same no-payload assertion |
| `r2-mutations-pristine-wire-and-reanchor.json` | Thread comparator compares roles but ignores changed content | changed history wrongly continues: hooks see 11 messages, wire only 1; `request 4: a create's two observations agree on length` |

The model-effort gate additionally executes its existing append-after-emit mutation and observes `thinking.set must commit its receipt before notifying observers`. The prompt-rebuild gate executes eight meaningful built-in red controls, including the re-anchored date mutation (`u2-midnight-system-bytes`).

## Remaining integration boundary

No open R2 implementation issue remains. Main owns fixed-point review, final export/manifests, later chain families, full oracle, full two-version gate batches, background-thread matrix, and release smoke. The final candidate has not been installed. The new 0092 denylist intentionally requires its later worker to remove the still-unrewritten keepalive coupling before accepting that family.
