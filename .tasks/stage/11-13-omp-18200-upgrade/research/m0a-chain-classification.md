# M0a — 18.20.0 pinning, version rotation, retired family set, rebase state

Produced 2026-11-13 by `research/m0a-build-families-18.20.0.py` (registry) and
`research/rebase-families-18.20.0.py` (state + classification). Nothing here ran a
gate: M0a only assembles the plan, pins the inputs and measures the chain.

## 1. Pinning (18.20.0 and the 18.18.6 oracle inputs)

- Cache `/var/tmp/omp-18200/tgz/`, 26 tarballs: the 13 `@oh-my-pi/*` packages of
  18.20.0 and the same 13 of 18.18.6, as `oh-my-pi-<package>-<version>.tgz` (npm
  pack name) with a hardlinked `<package>-<version>.tgz` (the name the release
  oracle looks for).
- Registry check: every tarball's `sha512` base64 equals
  `npm view @oh-my-pi/<package>@<version> dist.integrity` and its `sha1` equals
  `dist.shasum` — **26/26 OK** (capture: `/var/tmp/omp-18200/registry.json`).
  `pi-natives-linux-x64@18.20.0` (104 391 114 bytes) was packed separately; the
  other 12 came from `/var/tmp/omp-1820-drift/tarballs/18.20.0/`.
- 18.18.6 sha256 values reproduce the archived M0 table byte for byte
  (`pi-coding-agent` 799c74d3…, `pi-ai` e1252ce8…, …), so the same bytes are pinned
  in both rounds.
- Tags (`git ls-remote https://github.com/can1357/oh-my-pi`, exit 0):
  `v18.18.6` = `9058ab9d229663e229e2867824ba6df6f21e9e59`,
  `v18.20.0` = `c308970263ae13744ea15ab67302e3dac840e266` (the manifest's
  `upstream_commit`).
- 18.20.0 pristine tree (6 pinned archives, `canonicalize_extracted`) digest
  `5b1e2cbf778bd662dff3d065246e6a63b816982f4ee0c0bf8265bc2523e76456`, 6425 files —
  written to the manifest and re-derived by the rebase tool's `pristine` command.

## 2. Version rotation

- `patches/versions.json` = `["18.18.6", "18.20.0"]`; `OMP_PATCH_VERSION=18.18.0`
  now exits 2 with the *retired* message (see §6).
- Moved to `patches/.retired/11-13-pre-18.20.0-plans/` (32 files, sha256 in
  `research/m0a-retire-moves.json`): the 27 files of `.18.18.0-families/`, the 2
  files of `native/18.18.0/`, and the three gates only 18.18.0 selected
  (`verify-antigravity-envelope.ts` for 0014|0054,
  `verify-snapcompact-model-billing.ts` for 0052,
  `verify-advisor-quota-rotation.ts` for 0048). Their `_omp_gate` registrations and
  the `_omp_no_gate 0071` declaration (0071 lived only in the 18.18.0 Devin family)
  are gone from `apply.sh`.
- `since()` terms that became constant were removed (checker notes 30 → 0) in
  `compaction-session-policy-probe.ts`, `verify-account-eligibility-retention.ts`,
  `verify-anthropic-thinking-drop-resume.ts`, `verify-auth-unlock-extension.ts`,
  `verify-model-effort-resume.ts`, `verify-model-mention-surface-resume.ts`,
  `verify-oauth-durable-refresh.ts`, `verify-provider-registry-lazy.ts`,
  `verify-rejected-prepared-draft-restore.ts`, `verify-retry-slow-schedule.ts`,
  `verify-session-history-preview.ts`, `verify-subagent-warm-revival-prompt.ts`,
  `verify-user-display-text-queue.ts`. Always-true `if (plan.since(…))` arms were
  unwrapped with a one-tab dedent, array/object spreads inlined, and the dead
  `!plan.since("18.18.6")` term at `verify-retry-slow-schedule.ts` dropped.
- **The five Antigravity-pause guards were re-pointed, not deleted.** They gate a
  provider that upstream restored in 18.18.7 (`!plan.since("18.18.4")` /
  `since("18.18.4")` around the 18.18.4 suspension), so the boundary became
  `18.18.7`: 18.18.6 keeps today's behaviour and 18.20.0 runs the legs against the
  restored provider (account eligibility retention, auth-unlock journal exclusion +
  its mutation control, registry lazy-dispatch session identity + its fault
  injection, the `paused provider is refused` OAuth scenario + its `pause` scope
  control). That is also what acceptance "Antigravity 照上游恢復" needs; the
  fixtures stay available for the 18.20.0 gates instead of being rebuilt.
- Live `since()` boundaries left: 7, all `18.18.7`. Comment literals: 158.

## 3. Family set for 18.20.0 (`patches/.18.20.0-families/`)

Built from `.18.18.6-families/` with the retirement table of
`research/brief-common.md`; patches renamed `-v18.20.0.patch`. Per-family `sha256`
and `candidate_tree_sha256` are deliberately absent until the rebase is accepted
(the release oracle reports them as explicit placeholders, §6).

| family | root | caps 18.18.6 → 18.20.0 | hunks 18.18.6 → 18.20.0 |
|---|---|---|---|
| family-status-accounting | NM | 0033,0081 → **0081** | 26 → 3 |
| family-usage-pipeline | NM | 0037,0026,0030,0031 | 75 → 75 |
| family-image-budget-snapcompact | NM | 0044,0057 → **0044** | 3 → 2 |
| family-persistent-prefix-resume | NM | 0043,0047,0076,0077,**0083**,0084,0093 → without 0083 | 168 → 168 |
| 0046-omp-supersede-warm-prefix-guard | AGENT | 0046 | 1 → 1 |
| 0069-omp-codex-effort-history-resume | AI | 0069 | 10 → 10 |
| 0074-omp-anthropic-context-cache-boundaries | AI | 0074 | 22 → 22 |
| family-image-display | NM | 0080 | 25 → 25 |
| family-input-translation | NM | 0082,0085 | 212 → 212 |
| family-compaction | NM | 0035,0063,0067,0068,0070,0088,0089,0096 | 185 → 185 |
| 0090-omp-oauth-durable-refresh | NM | 0090 | 154 → 154 |
| 0092-omp-cache-warming-idle-budget | AGENT | 0092 | 53 → 53 |
| 0094-omp-anthropic-thinking-drop-resume | AI | 0094 | 19 → 19 |
| 0098-omp-tls-verify-transient-retry | AI | 0098 | 2 → 2 |
| 0099-omp-retry-slow-schedule | AGENT | 0099 | 6 → 6 |
| 0101-omp-subagent-warm-revival-persisted-prompt | AGENT | 0101 | 5 → 5 |
| 0103-omp-advisor-tools-done-visible | NM | 0103 | 3 → 3 |
| 0104-omp-rollover-answered-request | NM | 0104 | 5 → 5 |

Dropped whole: `family-hindsight` (0034,0075, 50), `0010…` (71), `0050…` (26),
`family-devin-wire` (0055,0056,0058,0060, 27), `0095…` (33), `0102…` (2).
Partially retired: 0033 half (23), 0057 half (1). 0083 keeps its hunks for R2 and
only leaves the capability list.

Counts, before → after:

| | 18.18.6 | 18.20.0 |
|---|---|---|
| families | 24 | 18 |
| capabilities (local + adopted) | 54 (47+7) | 41 (34+7) |
| hunks | 1183 | **950** (−233) |
| `--print-gates` lines | 68 | 58 |
| companions (canonical, M0b applies) | 15 | 9 |
| native overlay | `patches/native/18.18.6` | none (upstream npm addons) |

`approvals.json` for 18.20.0: snapshot 18.18.6, `added_families: []`,
`retired_capabilities` = 0033, 0034, 0010, 0050, 0055, 0056, 0057, 0058, 0060,
0075, 0083, 0095, 0102; the 7 upstream adoptions unchanged (0017, 0078, 0066,
0072, 0079, 0062, 0038). 0014/0054 stay retired.

## 4. How the three partial retirements were split

### 4.1 0033／0081 — `family-status-accounting` (26 hunks → 3)

Kept capability id: **0081**, narrowed to the `usage` segment format. 0033
("cache turn status", the 0002/0003 rollup) retires with the cache half. Evidence:
`patches/.retired/11-07-PATCHES-history.md` §0033/§0081 registers
`verify-usage-reset-format.ts` at the **0081 slot** ("registered at the 0081 slot
for the 18.10.1 plan only"), and 0081 is the id whose own proof
(`verify-main-cache-hit.ts`) goes away with the cache half. This mirrors the 0047
precedent (id kept for the surviving half, description narrowed).

Removed (cache half, 23 hunks): every hunk of
`pi-coding-agent/dist/types/session/session-manager.d.ts` (1),
`.../src/cli/gallery-fixtures/preview-session.ts` (1),
`.../src/cli/gallery-fixtures/status-line.ts` (1),
`.../src/session/session-manager.ts` (5: `#mainInput/#mainCacheRead/#mainCacheWrite`,
their reset, the index accumulation, `mainCacheHitRate()`, `getMainCacheHitRate()`),
`pi-tui/dist/types/status-line/host.d.ts` (1),
`pi-tui/dist/types/status-line/schema.d.ts` (1, `cache_turn` id),
`pi-tui/src/status-line/host.ts` (1), `pi-tui/src/status-line/schema.ts` (1),
`pi-tui/src/status-line/startup.ts` (1),
`pi-coding-agent/src/thread/remote-agent-session.ts` (1),
`pi-coding-agent/src/session/agent-session-handle.ts` (1),
`.../dist/types/session/agent-session-handle.d.ts` (1), and in
`pi-tui/src/status-line/segments.ts` 7 hunks: the `truncateMiddleToWidth` import,
`BRANCH_LABEL_MAX` + the two branch mid-truncation sites, the `cache_hit` rewrite
to the main-session rate, the `lastTurnCacheRate`/`cacheTurnParts`/`cacheTurnSegment`
block, and the `cache_turn` registration.

Kept (usage half, 3 hunks, all in `pi-tui/src/status-line/segments.ts`):
`@@ -1217,18` `formatUsageReset` (one-decimal single unit, integer tenths),
`@@ -1264,24` rendered `usage` credits as bare `✦<count>`,
`@@ -1301,20` the same in `describe`. The 18.20.0 seed patch therefore touches one
file only.

### 4.2 0057 → 0044 — `family-image-budget-snapcompact` (3 → 2 hunks)

Removed: the `pi-catalog/src/compat/rules/providers/devin.kdl`
`image-count-budget 200` hunk (0057, Devin family retired).
Kept: the new `providers/image-budget.kdl` (0044, two `on-api` root rules 90/200,
priority −1) and its compiled `rules.json` rows. `rules.json` was regenerated the
documented way: `research/compile-rules-18.20.0.py` is the 18.18.6 script with
`EDITS_18200 = []`; `--prove` replays the 18.18.6 delta on the pristine 18.18.6
catalog and reproduces the 18.18.6 candidate `rules.json` byte for byte (504 503
bytes, one provider rule: `providers/devin.kdl:3`). On the 18.20.0 pristine the
transform adds exactly the two root rules (1168 → 1170) and the
`providers/image-budget.kdl` files entry, nothing else. The resulting hunk is a
diff against the pristine 18.20.0 file, so this family applies at fuzz 0 on the
new tree (drift measurement: clean, offset 0).

### 4.3 0083 — `family-persistent-prefix-resume` (capability dropped, hunks left)

0083 leaves the capability list only. Hunks that carry `PerCallModelAdvertisement`
/ `advertisedPerCallModel*` (20 of the family's 168):

| file | hunks | nature |
|---|---|---|
| `pi-coding-agent/dist/types/session/agent-session.d.ts` | `@@ -56,6`, `@@ -585,6` | pure (import, getter declaration) |
| `pi-coding-agent/src/sdk.ts` | `@@ -2661,6` | pure (callback wiring) |
| `pi-coding-agent/src/session/agent-session.ts` | `@@ -282,6`, `@@ -7575,6` | pure (import, delegating getter) |
| `pi-coding-agent/src/session/session-tools.ts` | `@@ -31,6` (import), `@@ -366,6` (type field), `@@ -796,6` (getter) | pure |
| `pi-coding-agent/src/session/session-tools.ts` | `@@ -317,6 +320,119`, `@@ -803,8 +934,97` | **mixed**: the persisted prompt surface (`#restorePromptSurface`, `readAdvertisedSurface`, restored agents) belongs to 0043/0076/0077; only the `perCallModelAdvertisement` field/advertisement inside them is 0083 |
| `pi-coding-agent/dist/types/session/session-tools.d.ts` | `@@ -9,6`, `@@ -277,6` | pure |
| `pi-coding-agent/src/tools/index.ts` + `dist/types/tools/index.d.ts` | 2 + 2 | pure (import, callback field) |
| `pi-coding-agent/src/task/index.ts` | `@@ -962,6`, `@@ -972,11` | second hunk is mixed (`?? getPerCallModelAdvertisement(…)` fallback) |
| `pi-coding-agent/src/tools/eval.ts` | `@@ -393,6`, `@@ -406,7` | pure |

R2 must delete the advertisement field/derivation, not the two large
`session-tools.ts` hunks, or the prefix surface would go with it.

### 4.4 0092 — keepalive interplay with the retired 0010

0010's reservation API (`hasIdleEphemeralReservation`, `runEphemeralTurn`, the
`/cron` `scheduledTurn` callback) is read by 0092 in 8 hunks:
`src/sdk.ts @@ -4811,7`, `src/session/agent-session.ts @@ -8002,6`,
`dist/types/session/agent-session.d.ts @@ -719,6`,
`src/session/idle-maintenance.ts @@ -45,6`, `@@ -177,11`, `@@ -189,7`,
`@@ -351,7`, `dist/types/session/idle-maintenance.d.ts @@ -10,7`.
Two further hunks extend 0010's reservation predicate with the warmer's settlement
(`src/session/agent-session.ts @@ -14048,7` and `@@ -14071,7`: `#cacheWarmer?.settling`
next to `#idleEphemeralReservation`/`isRecapRunning`). 0092 keeps its patch; R
removes the reservation/scheduled-turn half while keeping warm replay, idle recap
and idle compaction ownership.

## 5. Chain state and classification

`rebase-families-18.20.0.py init --pristine …` (state root
`/var/tmp/omp-18200/rebase`):

- 18.18.6 history rebuilt from the pinned archives (digest
  `5ebdf4f4…`), chain applied in its own plan order and required to equal the
  18.18.6 manifest candidate `cf759d13…` — equal, so the per-family before/after
  snapshots under `history/` are trustworthy;
- state `next: 0`, the 18 families in plan order, `completed: []`, nothing pending
  → ready at family 1 (`family-status-accounting`).

### 5.1 Three-way merge dry run (`classify`, writes nothing)

**11 families merge cleanly, 7 conflict** (17 conflicted paths of 67 family paths):

| # | family | verdict | conflicted paths |
|---|---|---|---|
| 1 | family-status-accounting | CLEAN | — |
| 2 | family-usage-pipeline | CONFLICT | `pi-ai/src/auth/usage.ts` |
| 3 | family-image-budget-snapcompact | CONFLICT (regenerated, not edited) | `pi-catalog/src/compat/rules.json` |
| 4 | family-persistent-prefix-resume | CONFLICT | `pi-coding-agent/src/session/agent-session.ts`, `.../session-tools.ts`, `.../dist/types/session/session-tools.d.ts`, `.../src/tools/index.ts`, `.../dist/types/tools/index.d.ts`, `.../src/task/index.ts`, `.../src/tools/eval.ts` |
| 5 | 0046-omp-supersede-warm-prefix-guard | CLEAN | — |
| 6 | 0069-omp-codex-effort-history-resume | CLEAN | — |
| 7 | 0074-omp-anthropic-context-cache-boundaries | CLEAN | — |
| 8 | family-image-display | CLEAN | — |
| 9 | family-input-translation | CONFLICT | `.../dist/types/extensibility/extensions/runner.d.ts`, `.../src/session/agent-session.ts` |
| 10 | family-compaction | CONFLICT | `.../src/session/agent-session.ts` |
| 11 | 0090-omp-oauth-durable-refresh | CONFLICT | `.../src/session/agent-session.ts` |
| 12 | 0092-omp-cache-warming-idle-budget | CONFLICT | `.../dist/types/extensibility/extensions/types.d.ts`, `.../src/session/agent-session.ts`, `.../src/session/idle-maintenance.ts`, `.../dist/types/session/idle-maintenance.d.ts` |
| 13 | 0094-omp-anthropic-thinking-drop-resume | CLEAN | — |
| 14 | 0098-omp-tls-verify-transient-retry | CLEAN | — |
| 15 | 0099-omp-retry-slow-schedule | CLEAN | — |
| 16 | 0101-omp-subagent-warm-revival-persisted-prompt | CLEAN | — |
| 17 | 0103-omp-advisor-tools-done-visible | CLEAN | — |
| 18 | 0104-omp-rollover-answered-request | CLEAN | — |

Raw report: `/var/tmp/omp-18200/m0-classify.json`.

### 5.2 Fuzz-0 replay of the 18.20.0 seeds (`replay`)

`patch -p1 --fuzz=0` in plan order on a fresh pristine 18.20.0 — the starting
measurement, before any family is rebased:

**12 families apply, 6 fail, 54 of 950 hunks.**

| family | failed hunks | worst offset | capabilities |
|---|---|---|---|
| family-usage-pipeline | 3 | 60 | 0037,0026,0030,0031 |
| family-persistent-prefix-resume | 20 | 159 | 0043,0047,0076,0077,0084,0093 (incl. 0083 hunks) |
| family-input-translation | 14 | 128 | 0082,0085 |
| family-compaction | 4 | 83 | 0035…0096 |
| 0090-omp-oauth-durable-refresh | 2 | 27 | 0090 |
| 0092-omp-cache-warming-idle-budget | 11 | 83 | 0092 |

Failed hunks by file (paths relative to the family's root):

| failed hunks | file | family |
|---|---|---|
| 10 | `pi-coding-agent/src/session/agent-session.ts` | family-input-translation |
| 6 | `pi-coding-agent/src/session/session-tools.ts` | family-persistent-prefix-resume |
| 5 | `pi-coding-agent/src/session/agent-session.ts` | family-persistent-prefix-resume |
| 4 | `src/session/idle-maintenance.ts` | 0092 |
| 3 | `pi-ai/src/auth/usage.ts` | family-usage-pipeline |
| 3 | `pi-coding-agent/src/session/agent-session.ts` | family-compaction |
| 3 | `dist/types/extensibility/extensions/types.d.ts` | 0092 |
| 2 | `pi-coding-agent/src/task/index.ts` | family-persistent-prefix-resume |
| 2 | `pi-coding-agent/src/tools/eval.ts` | family-persistent-prefix-resume |
| 2 | `pi-coding-agent/src/tools/index.ts` | family-persistent-prefix-resume |
| 2 | `pi-coding-agent/dist/types/tools/index.d.ts` | family-persistent-prefix-resume |
| 2 | `src/session/agent-session.ts` | 0092 |
| 1 | `pi-agent-core/src/compaction/compaction.ts` | family-compaction |
| 1 | `pi-coding-agent/dist/types/session/session-tools.d.ts` | family-persistent-prefix-resume |
| 1 | `pi-coding-agent/dist/types/extensibility/extensions/runner.d.ts` | family-input-translation |
| 1 | `pi-coding-agent/dist/types/modes/types.d.ts` | family-input-translation |
| 1 | `pi-coding-agent/src/modes/types.ts` | family-input-translation |
| 1 | `pi-coding-agent/src/session/session-listing.ts` | family-input-translation |
| 1 | `pi-ai/dist/types/auth/usage.d.ts` | 0090 |
| 1 | `pi-coding-agent/src/session/agent-session.ts` | 0090 |
| 1 | `dist/types/session/idle-maintenance.d.ts` | 0092 |
| 1 | `src/extensibility/extensions/types.ts` | 0092 |

Clean at offset 0: `family-status-accounting` (the kept usage half still matches
the 18.20.0 file exactly) and `family-image-budget-snapcompact` (regenerated
`rules.json`). `0101` applies but with offsets up to 73 (4 hunks over 50) — the
18.20.0 system/tool-prompt reshaping; it still needs its semantic check.

Reading the two tables together: the merge dry run is the *manual-work* triage
(7 families need a human merge, and `family-status-accounting`/`image-budget` are
already clean because their realised deltas are the retired-free halves), while the
replay is the *rewrite* triage (54 hunks). The replay number is higher than the
pre-retirement baseline (40/1183 on 18.18.6→18.20.0) because the retired families no
longer reshape `agent-session.ts`/`session-tools.ts` before the prefix and input
families run: fewer earlier deltas means more of those families' hunks miss their
context. The plan is 233 hunks smaller, so the rewrite is still cheaper.

## 6. Checks (command, exit code, what ran)

| check | command | exit | result |
|---|---|---|---|
| 18.18.6 menu unchanged | `OMP_PATCH_VERSION=18.18.6 bash patches/apply.sh --print-plan/--print-capabilities/--print-gates` + `cmp` against the pre-change captures | 0 | byte-identical (sha256 fde35e5a… / 30f0ea7f… / f65d3049…) |
| 18.20.0 menus | same three modes with `OMP_PATCH_VERSION=18.20.0` | 0 | 18 plan rows, 41 capabilities, 58 gates |
| 18.20.0 gate map + coverage | `OMP_PATCH_VERSION=18.20.0 bash patches/apply.sh --print-gate-map`, `--print-no-gate` | 0 | 58 rows; the only no-gate declaration is 0017 (the stale 0071 declaration is gone) |
| 18.18.6 rollups | `OMP_PATCH_TGZ_CACHE=/var/tmp/omp-18200/tgz OMP_PATCH_VERSION=18.18.6 bash patches/apply.sh --verify-rollups` | 0 | replay `zero_fuzz: true`, `reverse_to_pristine: true`, `second_replay_identical: true`, candidate `cf759d13…` equals the manifest, `controller_check_read_only: true` |
| 18.20.0 manifest contract | `python3 patches/verify-release-family-plan.py --version 18.20.0 --tgz-cache /var/tmp/omp-18200/tgz --contract-only` | 0 | ownership/retirement/adoptions/6 archive pins/pristine digest agree; reports the 18 family digests and `candidate_tree_sha256` as explicit placeholders (no rebase yet) |
| version literals | `python3 patches/verify-no-version-literals.py` | 0 | registry 18.18.6, 18.20.0; 0 violations, **0 notes**; 158 comment literals, 7 boundaries (all 18.18.7) |
| retired version refused | `OMP_PATCH_VERSION=18.18.0 bash patches/apply.sh --print-plan` | 2 | "18.18.0 is retired (older than the oldest supported release); supported: 18.18.6, 18.20.0" |
| gate coverage | `python3 patches/verify-gate-coverage.py` | 0 | PATCHES.md §2 still documents **18.18.6**: 54 rows, **0 differences** against `apply.sh`. No 18.20.0 table exists yet, so the new plan is not cross-checked by this tool until M0b/main rewrite PATCHES.md. |
| syntax of edited gates | `bun build patches/<13 files> --target=bun --external '*'` | 0 | all 13 edited files parse |

`--print-no-gate` for 18.18.6 intentionally differs from before by one row: the
`0071` declaration was stale for that plan already and is stale for every plan once
18.18.0 retires.

## 7. Left to the next slices

- **M0b**: re-guard `verify-main-cache-hit.ts` (today `_omp_gate 0081`; its
  capability is the retired cache half, so it would run for 18.20.0 and must be
  selected by 0033 instead); decide the 0057 legs of `verify-provider-image-budget.ts`
  (COVERS `0036|0044|0057`), the `/cron` legs of `verify-idle-warming-owners.ts`
  and `verify-session-cache-keepalive.ts`; companion canonical 15 → 9.
- **R1**: accept `family-status-accounting` (drop the 23 cache hunks while merging).
- **R2**: `family-persistent-prefix-resume`, 0083 field surgery (§4.3).
- **R5/0092**: drop the 0010 reservation half (§4.4).
