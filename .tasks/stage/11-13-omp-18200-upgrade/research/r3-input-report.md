# R3 — chain 9: family-input-translation (0082, 0085)

## Result and handoff

`family-input-translation` is **accepted** (family 9 of 18). Work stopped immediately after it, as instructed: no family 10 was prepared, no `export`, no installation, no full gate menu, no real provider traffic, no commit/stash/reset, and no write to the live `~/.omp`, its DBs, credentials or caches. TASK.md was not edited.

State: `/var/tmp/omp-18200/rebase/state.json`, `next = 9`, `pending = null`, `completed` = 9 families. Rebase state, snapshots and receipts under `/var/tmp/omp-18200/`.

```text
$ python3 .tasks/stage/11-13-omp-18200-upgrade/research/rebase-families-18.20.0.py check
{"audit": "PASS", ... "through": "family-input-translation", "accepted": 9,
 "replay_equals_work": true,
 "digest": "9d4e4acdae1bcad188554bc0e2fda0c19c37eb90aa03b3411aceec3279cbf9b9"}
```

Fuzz-0 replay of the emitted patches on fresh pristine 18.20.0 reproduces the work tree byte for byte. Artifacts:

- Accepted family patch: `/var/tmp/omp-18200/r3-family9.patch` (212 hunks, 44 paths, sha256 `e1f5068a7834a8b99f0e70874f7fa23a0209054b2068f8f4fdb54acf048663a2`).
- Through-9 snapshot: `/var/tmp/omp-18200/r3-through9-snapshot` (digest `9d4e4acd…`, same as `work/`).
- Candidate runtime (18.20.0 + families 1–9): `/home/chris/checkouts/r3-through9/node_modules` (ovnfs checkout of the through-8 runtime, overlaid file-for-file with the snapshot; each of the six `@oh-my-pi` packages verified `diff -r` identical to the snapshot).

## 1. Family counts

Counts below are real `diff -u` hunk headers of the accepted fragments, not estimates.

| | stable 18.18.6 patch | incoming 18.20.0 seed | accepted |
|---|---:|---:|---:|
| hunks | 212 | 212 | **212** |
| paths | 44 | 44 | **44** |

Nothing was retired from this family (the retirement table names no 0082/0085 item), and no capability was adopted upstream, so the hunk count is unchanged: 212 → 212.

**Re-anchoring (per-hunk, measured against the seed's preimage):** 87 hunks applied at their seed offset, 109 at a shifted offset (upstream added lines above them), and 16 hunks could not be mapped at all — the 10 conflicted hunks in `agent-session.ts`, the two byte-identical `appendEntryPersisted` hunks in `extension-ui-controller.ts` (both preimages occur twice), and four whose contiguous preimage upstream edited: the `runner.d.ts` type-import line, the `dist/types/modes/types.d.ts` and `src/modes/types.ts` import blocks (upstream inserted `BlockedKind` between the seed's context lines), and `session-listing.ts:651`.

Seed provenance audit: `seed_lines 1568`, `resolution_lines 39` across 6 paths (`/var/tmp/omp-18200/rebase/audit.json`). Every resolution is recorded with a reason; no other line is non-seed.

## 2. Conflicts resolved

`prepare` produced 2 conflicted paths (`pi-coding-agent/src/session/agent-session.ts` with 10 blocks, `pi-coding-agent/dist/types/extensibility/extensions/runner.d.ts` with 1). `modes/types.ts` and `session-listing.ts` merged without markers but with edited context (see §1).

### agent-session.ts — 10 conflicts

Upstream 18.20.0 rewrote every outermost transcript transition; the seed's diff3 base still carried 18.18.6's `#idleEphemeralReservation` (0010) context. Each resolution keeps the seed's addition and drops that retired context line, so **no 0010 reservation code re-enters** (`grep -rn "idleEphemeralReservation\|runIdleEphemeralTurn"` over the whole work tree: 0 hits):

- Class fields: kept `#inputPreparationAbortController` and `#admittedExtensionAppends` with their comments; dropped the reservation field.
- `#beginSessionTransition`: kept the synchronous `inputPreparationAbortController.abort()` + fresh controller before the first await.
- `beginDispose`: kept the pre-dispose abort.
- `resetSessionContext`, `newSession`, `fork`, `switchSession`, `branch`, `branchFromBtw`, `navigateTree`: kept `await this.#drainAdmittedExtensionAppends();`.
  - In `navigateTree` upstream also removed the local `const branchSummaryAbortController` (it now uses the field), so only the drain line is kept there; the retired comment/const are not resurrected.
- `branch()`: kept the seed's `selectedEntry.message.displayText ?? this.#extractUserMessageText(...)`.

### runner.d.ts — 1 conflict

The seed's single-line type import could not apply (upstream reordered the list and added `SessionBeforeShutdownResult`). Merged by hand into the one line — there is no declaration generator in this tree; the result follows `src/extensibility/extensions/runner.ts` exactly: all upstream names plus `PrepareUserInputEvent`/`PrepareUserInputResult`, nothing dropped. The rest of the .d.ts merged from the seed unchanged: `PrepareUserInputEvent` excluded from `RunnerEmitEvent` (it has a dedicated emit) and `emitPrepareUserInput` declared.

## 3. Semantic changes and why

The mechanism is still absent upstream (pristine 18.20.0 has no `displayText`/`prepared` in `startPendingSubmission` and no `deferredDraftSnapshots`), so the family's intent is unchanged:

1. `displayText` on `UserMessage` (pi-ai types + `dist/types`): operator presentation text while `content` stays the only model text. Stripped at both LLM boundaries the family owns — `defaultConvertToLlm` in `pi-agent-core/src/agent.ts` and `convertMessageToLlm` in `compaction/messages.ts`. `export/share.ts` adds it to the redaction set.
2. `prepare_user_input` v1 boundary: event/result types, `ExtensionRunner.emitPrepareUserInput` (sequential handlers, no generic handler timeout, conflicting `modelText` fails visibly), `ExtensionAPI.userInputPreparationVersion = 1`, and the awaited `appendEntryPersisted` action backed by `AgentSession.appendExtensionEntryPersisted` (atomic native journal append + `#drainAdmittedExtensionAppends` in every transition).
3. Controller path: `#shouldPrepareInput` keeps commands/templates/bash/python native, `#prepareSnapshot` serializes preparation, cancel/failure restores the captured draft and never falls through to a raw send, and the canonical text never re-enters command parsing (`expandPromptTemplates: false`, `prepared` on the queued/chip structures, `LoopPrompt` preserving provenance across loop replay).
4. Draft recovery (0085): `retainRejectedDraft`/`restoreRejectedDraft` plus `deferredDraftSnapshots`, so a rejected prepared submission returns only when nothing newer lives in the editor.
5. Queue identity: `removeQueuedMessage` matches the operator submission (`displayText` first) before chip text, and now also handles a live claimed steer (`peekLiveSteeredMessages`/`withdrawUndeliveredQueuedMessages`) before aborting.
6. Listing: `session-listing.ts` prefers `displayText` within a record's bounds for both the bounded head and the recovered gap; `transcript-entry.ts`/`chat-transcript-builder.ts`/`copy-selector.ts` render the original; `useDisplayText` on the history formatter stays opt-in (default canonical) so model-facing projections are untouched.
7. Drain policy: the queue-drain predicate uses `#canContinueQueuedMessages()` (no `isStreaming` term) while `#canAutoContinueForFollowUp()` keeps the `isStreaming` gate for the five upstream call sites that rely on it — this is exactly the seed's structure, verified against upstream's remaining call sites.

**Upstream additions kept (drift §9):** `display?: boolean` on `startPendingSubmission`/`CompactionQueuedMessage`, `hasPendingSubmission`, `restoreCompactionQueueToEditor` (still called; now followed by `deferredDraftSnapshots = []` inside the same guard), `flushPendingBashComponents`, `maintenanceInterruptKey`, `syncRetryHintRow`, `session_before_shutdown`/`SessionBeforeShutdownResult`, and the ask-form per-option `notes` (untouched upstream files: `tools/ask.ts`, `pi-tui/src/overlays/ask-dialog.ts`). The accepted patch removes none of them.

## 4. Retired code

Nothing in this family's retirement set. Before/after hunk counts: 212 / 212. The only retired touch is context: five 18.18.6 `#idleEphemeralReservation` lines that the seed's diff3 base carried were **not** re-added (they are absent from 18.20.0's tree and belong to the 0010/0092 removal, which the 0092 worker completes).

## 5. Gates

Selection (`--families family-input-translation`, 18.20.0 plan): `verify-user-display-text-queue` (0082), `verify-rejected-prepared-draft-restore` (0085), `verify-extensions-load-18180` (0082, `companions` flag). All three run in `bwrap --unshare-net --unshare-pid` with private HOME/XDG/TMPDIR, protected read-only runtime, and before/after runtime hashing. No gate file was edited by this slice (`patches/*.ts` mtimes unchanged: 03:15 / 03:32, before this slice started).

### Candidate (18.20.0, through family 9)

```sh
python3 patches/run-gates.py \
  --node-modules /home/chris/checkouts/r3-through9/node_modules \
  --families family-input-translation \
  --companions /var/tmp/omp-18200/r3-fixtures/companions-18200 \
  -j 2 --out /var/tmp/omp-18200/r3-candidate-through9b \
  --json /var/tmp/omp-18200/r3-candidate-through9b.json
```

Exit **1** — 2 PASS, 1 FAIL: `verify-extensions-load-18180` fails **only** its `patch-hooks` leg, on the 0092 chain dependency (`cache_warming_result <- 0092 cache-warming-idle-budget`), i.e. a family that is later in the chain and has not been rebased yet. Its seven other legs pass, including all input-translation legs:

```text
PASS companion-set :: 9 staged modules (canonical 9); symlinks followed: ctx.ts; retired: spec-update-gate.ts, auto-continue.ts, context-persist-audit.ts, jev-memory-gate.ts, payload-archive.ts, cron.ts, turn-timer.ts absent
PASS staged-untouched :: all 9 staged files unchanged
FAIL patch-hooks :: patch-dependency hooks missing from 18.20.0: cache_warming_result <- 0092 cache-warming-idle-budget
PASS load-all :: 9 sources bound with zero errors
PASS module-scope :: no module-scope `pi.` access; modules imported with no `pi` global
PASS patch-hooks-runtime :: emitPrepareUserInput
PASS before-agent-start :: prompt="hello from the 18180 gate" revive=""
PASS shutdown :: session_shutdown delivered with no handler error
```

Legs actually executed:

- `verify-user-display-text-queue` (exit 0): leg 1 resume (live + rebuilt `content`/`displayText`, wire text never contains the original), leg 2 queue identity (prepared follow-up vs plain with equal model text), leg 3 abort-drain child (`QUEUE_ABORT_DRAIN_OK`), legs 4a/4b/4c listing `prefix-empty` / `recovered-original` / `recovered-empty`, each with its own source-mutation child. Summary line: `verify-user-display-text-queue: PASS (18.20.0, queue identity, abort drain)`.
- `verify-rejected-prepared-draft-restore` (exit 0): all 13 legs incl. leg 13's two isolated source controls. Summary: `verify-rejected-prepared-draft-restore: PASS (18.20.0)`, `PASS prepared follow-up batch`.
- `verify-extensions-load-18180` (exit 1, 7/8 legs — see above).

An earlier candidate batch (`/var/tmp/omp-18200/r3-candidate-through9.json`) reported `verify-extensions-load-18180` as NOT_RUN because `--companions` was not passed yet; the `companions-18200` fixture was then staged at `/var/tmp/omp-18200/r3-fixtures/companions-18200` (the nine canonical modules from `/var/tmp/omp-18200/m7/companions` plus the `ctx.ts -> ctx/ctx.ts` symlink the fixture needed) and the batch re-run above. The first batch's two other gates passed there as well.

Runtime digest unchanged in every run: candidate `5d0c9aca969dad14dbe53a9c9e5b187b2f66c1e069d087b580d0664c5ad046bb` (17,465 entries).

### Stable 18.18.6 (unchanged gates, same selectors)

```sh
python3 patches/run-gates.py \
  --node-modules /var/tmp/omp-18200/m0b/runtime/node_modules \
  --families family-input-translation \
  --companions /var/tmp/omp-18200/m0b/companions-18186 \
  -j 2 --out /var/tmp/omp-18200/r3-stable --json /var/tmp/omp-18200/r3-stable.json
```

Exit **0** — 3/3 PASS (68-gate menu), including `verify-extensions-load-18180` 8/8 legs (stable's chain carries 0092, so `patch-hooks` passes there). Runtime digest unchanged: `43915f3fc7a6ddd9d5a6b66438a4e9d59ea6cb0752d8e185ec9fc92a5aa33548` (17,421 entries).

### Mutation controls

No gate leg was added or changed by this slice, so every red control below is either a built-in control of a leg that this family's behaviour feeds, or an external family-absent mutation. All exited non-zero on a behavioural assertion, never on a loader/fixture error.

| Control | Receipt | Red evidence |
|---|---|---|
| Built-in: listing `prefix-empty` source mutation | `r3-candidate-through9b` | `AssertionError: displayText authority: prefix-empty` / actual `LATER-MODEL-TEXT`, expected `(no messages)`; `MUTATION RED exit 1` |
| Built-in: listing `recovered-original` (drops `userDisplayText`) | same | `actual 'LATER-MODEL-TEXT' - expected '原始提問'`; `MUTATION RED exit 1` |
| Built-in: listing `recovered-empty` (drops the `!firstPromptResolved` guard) | same | `actual 'PREFIX-FALLBACK' - expected '(no messages)'`; `MUTATION RED exit 1` |
| Built-in: leg 13 `omit-followups` (prepared batch follow-ups not forwarded) | same | `AssertionError: prepared batch follow-ups reach dispatch`; `MUTATION RED exit 1` |
| Built-in: leg 13 `drop-restored-followups` (restored list drops unsent follow-ups) | same | `actual 'original body' - expected '=>\n1. original body\n2. next original\n3. last original'`; `MUTATION RED exit 1` |
| External family-absent mutation: through-8 tree (families 1–8, no 9), both family gates | `/var/tmp/omp-18200/r3-family-absent-control.json` (exit 1) | `AssertionError: live displayText is the original`; `AssertionError: the operator's original text must return to the editor` |
| External pristine mutation: pristine 18.20.0, `verify-extensions-load-18180` with the same 9-module fixture | `/var/tmp/omp-18200/r3-extload-pristine.json` (exit 1) | `patch-hooks` missing `prepare_user_input <- 0082`; `load-all :: eager load errors: … "input-translator requires a core exposing prepare_user_input v1 (found undefined)"`; `patch-hooks-runtime :: prepare_user_input runtime hook missing` |

The pristine control's runtime digest was unchanged (`31728914269e7a69…`); the through-8 control's unchanged (`719fe90335b164ed…`).

## 6. Companion binding on the candidate

`input-translator-extension` fails closed without `prepare_user_input` v1, so binding is a direct measurement of the family. Probe = `/var/tmp/omp-18200/m7/load-companions.ts` re-run against the candidate runtime, offline, private HOME (`/var/tmp/omp-18200/r3-bind`), result `/var/tmp/omp-18200/r3-bind-companions.json` (exit 0):

```text
version 18.20.0, staged /var/tmp/omp-18200/r3-fixtures/companions-18200
pendingDeferredBeforeLoad True, extensionPathsBound 10, eagerLoadErrors 0,
secondPassDeferred 9, runtimeErrors [], notices []
input-translator-extension | loads=True | failureKind=none
  hooks=[prepare_user_input, session_branch, session_shutdown, session_start, session_switch, session_tree]
  commands=[translator] | errors=[]
```

All nine canonical companions load with zero errors; the translator is the only module with a `prepare_user_input` handler, and it also registers `session_shutdown` from upstream. Contrast, same fixture on pristine 18.20.0 (`/var/tmp/omp-18200/m7/evidence/m7-early-companions-18200.json` and the fresh `r3-extload-pristine` run above): `loads=false`, `Failed to load extension: input-translator requires a core exposing prepare_user_input v1 (found undefined)`.

By-product confirming the M0b companion set on this candidate: `companion-set :: 9 staged modules (canonical 9)`, with all seven retired modules reported absent.

## 7. What was not run

- Full gate batch, the two-version full menu, the oracle (fuzz-0 replay of fuzz cases, candidate summary, restore, second replay), release smoke/install path, plugin-load matrix beyond the three selected gates, native verification, background-thread matrix — all out of this slice (M8/R per TASK).
- `python3 research/test-rebase-families-18.20.0.py` — not run; the rebase tool was not modified by this slice (last tool change was the R2 retirement-denylist repair, 17/17 green then).
- `verify-no-version-literals.py` / `verify-gate-coverage.py` — not run here; no gate or plan file was edited by this slice.

## 8. Open risks

1. **`verify-extensions-load-18180` `patch-hooks` leg depends on 0092.** It is registered under 0082 but asserts the whole carried patch-hook surface including `cache_warming_result <- 0092`, so it cannot pass for this family until family 11 (`0092`) is accepted. Nothing to fix in the gate; the leg is a chain-integrity check by design (it is also the leg that proves `prepare_user_input <- 0082`). M8 must re-run it after 0092.
2. **Hand-merged single-line type import in `dist/types/extensibility/extensions/runner.d.ts`** (no declaration generator exists in the extracted tree). It was matched to `src/extensibility/extensions/runner.ts` name-for-name; a regeneration at export time should reproduce it.
3. **Seed preimage ambiguity.** Six of the sixteen unmappable hunks (the two identical `appendEntryPersisted` hunks and the four whose context upstream edited) were still applied by `patch --merge`; the other ten were real conflicts. All of them needed `record-resolution` because the tool cannot prove their origin mechanically; each recorded line was compared with the seed hunk by hand (see §2/§3). If the reviewer wants mechanical proof, the alternatives would be a regenerated seed for this family, which is out of scope here.
4. **`displayText` must never reach the wire.** Two boundaries strip it (`defaultConvertToLlm`, `convertMessageToLlm`) and gate leg 1 asserts the provider-side text excludes the original for the main prompt path. Compaction/side-request paths rely on `convertMessageToLlm`; the compaction family (R5) should keep that strip when it rewrites its own message projection.
