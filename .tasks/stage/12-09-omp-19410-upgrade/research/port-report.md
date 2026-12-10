# OMP 19.4.4 → 19.4.10 patch port

All 19 commits were ported in plan order in `/home/chris/checkouts/chain1944`, branch `port-19.4.10`, from pristine `69bbf18` to `473d17bcd959abaac23725dd6e18abf73a876d70`. All 19 patches were regenerated; no commit was made in `omp-move`.

| # | Family | Cherry-pick | Commit | Files | Hunks | `.ts` / `.tsx` transpiled |
|---:|---|---|---|---:|---:|---:|
| 1 | 0105 usage-scoped-polling | resolved | `f456746` | 30 | 66 | 30 / 0 |
| 2 | image-budget-snapcompact | resolved | `c738f55` | 2 | 2 | 0 / 0 |
| 3 | persistent-prefix-resume | resolved | `f3cd928` | 22 | 154 | 22 / 0 |
| 4 | 0046 supersede-warm-prefix-guard | clean | `7fe9b30` | 1 | 1 | 1 / 0 |
| 5 | 0069 codex-effort-history-resume | resolved | `1b36f26` | 3 | 10 | 3 / 0 |
| 6 | 0074 anthropic-context-cache-boundaries | clean | `f935a6c` | 2 | 16 | 2 / 0 |
| 7 | input-translation | resolved | `7084a1b` | 50 | 228 | 43 / 7 |
| 8 | compaction | resolved | `6b92d47` | 28 | 194 | 24 / 0 |
| 9 | 0090 oauth-durable-refresh | resolved | `a369013` | 39 | 164 | 38 / 0 |
| 10 | 0094 anthropic-thinking-drop-resume | clean | `ffa10c6` | 3 | 12 | 3 / 0 |
| 11 | 0098 tls-verify-transient-retry | clean | `506c6c6` | 1 | 2 | 1 / 0 |
| 12 | 0101 subagent-warm-revival-persisted-prompt | resolved | `f184707` | 1 | 4 | 1 / 0 |
| 13 | 0104 rollover-answered-request | clean | `a623905` | 2 | 5 | 1 / 0 |
| 14 | 0106 context-notes-same-branch-save | clean | `290d8cd` | 1 | 3 | 1 / 0 |
| 15 | 0107 eval-omit-mounted-tool-names | clean | `57b0a55` | 1 | 2 | 1 / 0 |
| 16 | 0108 mcp-tool-command-overflow-bound | clean | `e472d57` | 1 | 2 | 1 / 0 |
| 17 | 0109 history-current-query-view | resolved | `5117b15` | 1 | 5 | 1 / 0 |
| 18 | 0110 mcp-mount-scope-isolation | clean | `fb84623` | 5 | 17 | 5 / 0 |
| 19 | 0111 btw-collapsed-window-notes | clean | `473d17b` | 1 | 4 | 1 / 0 |
| | **Total** | **10 clean; 9 resolved** | | **194 file occurrences; 158 distinct** | **891** | **179 / 7** |

## Port decisions

Paths and line numbers refer to the commit in the table for that family, relative to `@oh-my-pi`. Each bullet describes a conflicted file. No unresolved stops or product decisions.

- **0105-omp-usage-scoped-polling:** `pi-ai/dist/types/auth/usage-cache.d.ts:48–54`: upstream added `SpentReset`; kept it beside the provider-set normalization declaration.
- **0105-omp-usage-scoped-polling:** `pi-coding-agent/dist/types/session/agent-session.d.ts:16–17`: upstream removed `ShakeConfig` from this import; added only `Provider` for the scoped fetch.
- **0105-omp-usage-scoped-polling:** `pi-coding-agent/src/modes/interactive/status-line.ts:242–247,1029–1036,1081–1090`: kept the native configurable idle signal and usage-cache interval while retaining the custom turn bypass and Anthropic 60s turn gate. Non-Anthropic local repaint reads keep the 50s limit unless configured to wake sooner. The native timer does not bypass the Anthropic gate.
- **family-image-budget-snapcompact:** `pi-catalog/src/compat/rules.json:1`: upstream refreshed the one-line compiled catalog; inserted only the two existing low-priority API-family count caps (90/200), next to the upstream image-tokenization rules.
- **family-persistent-prefix-resume:** `pi-coding-agent/dist/types/session/session-manager.d.ts:102–112`: upstream introduced a native `SessionClaimHandle`; kept it alongside reversible target `SessionAdoption`, dropping the now-redundant separate outgoing-claim API.
- **family-persistent-prefix-resume:** `pi-coding-agent/src/sdk.ts:2392–2397`: kept upstream’s per-agent-dir recap journal setup before strict writable startup admission.
- **family-persistent-prefix-resume:** `pi-coding-agent/src/session/agent-session.ts:3645,14565–14566,16373–16402,16626–16653`: kept native compaction snapshot projection and asynchronous bash/UI teardown, and used native outgoing claim handles around the patch’s reversible adoption and relocation. Eval snapshots and model selection still persist on the intended journal.
- **family-persistent-prefix-resume:** `pi-coding-agent/src/session/session-manager.ts:3016–3085,3148–3151,3861–3918,5449`: upstream detached switch claims are reference-counted; strict admission and rollback now use the same claim type, retain authority through reload and close, and keep native transfer-fork metadata.
- **family-persistent-prefix-resume:** `pi-coding-agent/src/session/session-transfer.ts:553–588,654–656`: exclusive staged import still serializes discovery/placement and copies all artifacts; both fork paths keep native `transfer` classification.
- **0069-omp-codex-effort-history-resume:** `pi-ai/src/providers/openai-codex-responses.ts:1488–1503,1504–1528`: native V2 compaction may run the effort planner on a throwaway fork; kept live fork/parent state when it exists, otherwise restored the latest successful history snapshot. V1 still skips planning.
- **family-input-translation:** `pi-coding-agent/{src/modes/types.ts,dist/types/modes/types.d.ts}:43–44,25–26`: kept upstream’s moved compaction types and imported the patch’s restored-queue metadata.
- **family-input-translation:** `pi-coding-agent/src/modes/controllers/input-controller.ts:1907–1908,2041–2050`: upstream only captures an unset loop prompt and protects already-captured loops; kept that guard and recorded prepared/canonical and original display input together.
- **family-input-translation:** `pi-coding-agent/src/modes/interactive-mode.ts:1627–1637,2983–2998`: upstream distinguishes view/reset and protects unsent drafts during loops; kept both and applied the patch’s deferred-draft clearing and structured loop submission.
- **family-input-translation:** `pi-coding-agent/src/session/session-listing.ts:335–338,725–736,769–777`: used upstream’s defensive record-text extraction for canonical fallback; selector text/recovery prefer the original user prompt, including an explicit empty original. The native last-prompt excerpt uses the same precedence.
- **family-compaction:** `pi-agent-core/dist/types/compaction/compaction-v2-streaming.d.ts:59–63`: kept the native effective-adapter declaration and the patch’s chain-only lane predicate.
- **family-compaction:** `pi-agent-core/src/compaction/compaction-v2-streaming.ts:467–474,516–551`: recovery uses upstream’s live-turn Responses Lite resolution; the Codex-only SSE headers are redundant under the patch’s refusal to send Codex V2 over SSE.
- **family-compaction:** `pi-agent-core/src/compaction/compaction.ts:2513–2550,2632–2682,2731–2756,2825–2856,3061–3079`: reused upstream’s adapted V2/V1 body construction and native retry tracking; retained full-chain Codex V2, isolated recovery, terminal chain loss, and request/failure traces.
- **family-compaction:** `pi-ai/src/providers/openai-codex-responses.ts:203–206,1918–1941`: kept native Lite opt-in and raw event observer; retained reservation-before-chain and non-generating WebSocket recovery. The old hard-coded full transport is replaced by upstream’s live-turn parity, including explicit Lite opt-in.
- **family-compaction:** `pi-coding-agent/src/session/agent-session.ts:12764–12772`: flush pending context notes before dispatch, without dropping upstream’s unowned-turn observation.
- **0090-omp-oauth-durable-refresh:** `pi-ai/dist/types/auth/store.d.ts:317–322`: upstream leases are per credential; made the journal-capability check use the same id.
- **0090-omp-oauth-durable-refresh:** `pi-ai/src/auth/refresh.ts:653–687,781–792,857–881,1414–1416`: kept upstream’s leased-row recheck and per-row mint routing; retained durable unlock outcomes and never recorded a recovered staged token as freshly minted. New sourced/hybrid wrappers forward the journal to local SQLite only (`pi-ai/src/auth/sources.ts:545–573,662–672`; `pi-ai/src/auth-broker/hybrid-store.ts:158–166,216–243,376–378`); broker mirrors still cannot auto-disable.
- **0090-omp-oauth-durable-refresh:** `pi-ai/src/auth/sqlite-credential-store.ts:928–996,1253–1272`: added sealed staged replacements to upstream’s two-phase vault/rekey scan and rollback; kept native named-secret support, client-column migrations, and old staged-row count semantics.
- **0090-omp-oauth-durable-refresh:** `pi-coding-agent/src/ui/overlays/panels/mcp-add-wizard-model.ts:711–717,959–972,1146–1167,1225–1262`: unified cancellation with native disposer, preserving the patch’s closed guard and upstream’s async attempt/health-spinner invalidation.
- **0101-omp-subagent-warm-revival-persisted-prompt:** `pi-coding-agent/src/task/executor.ts:113–114,5323–5375`: kept the new storage-type import and native warm-revival setup; restored the original patch’s persisted prompt contract and yield items.
- **0109-omp-history-current-query-view:** `pi-coding-agent/src/internal-urls/history-protocol.ts:53–54,538–573`: kept upstream’s session-storage type import alongside the patch’s custom-entry projection; caller-bound query slicing and thinking policy were unchanged.

**Behavior deltas:** Native Responses Lite opt-in now applies consistently to Codex turns, V2 compaction and chain recovery; the default remains full transport. The new native quota interval still governs provider-cache refresh and non-Anthropic idle wakes, but it does not bypass the custom Anthropic turn gate. Native outgoing claim handles replace the patch-only ownership API without dropping transactional target admission. No other custom capability was intentionally dropped.

## Export and verification actually run

- **19.4.4 baseline extension: 34.26s.** `base-19.4.4` appended `9160531`, `f00b009`, `444b767`, `4809974`, `b268541` to `port-19.4.4`. All five old patches applied without fuzz or rejects. The old 0110 patch located two exact-context `sdk.ts` hunks at offsets −22 and −25 on this reconstructed baseline; there were no offsets in the final 19.4.10 replay.
- **Pristine snapshot: 54.55s.** `69bbf18` is a direct child of `e93f9ea` and matches the supplied pristine source by itemized checksum comparison including deletions; 15,019 tracked paths.
- **Port and per-commit checks: 12m 13.58s.** 9 commits required conflict resolution across 26 conflicted-file occurrences. Zero conflict markers on touched paths after every pick. Every touched `.ts` (including `.d.ts`) and `.tsx` passed `Bun.Transpiler.transformSync` with the matching loader. This verifies syntax, not types or runtime behavior.
- **Patch/inventory generation: 0.51s.** Before overwriting, all 19 old SHA-256s and inventory paths matched. Exported root-relative `git diff -U3` with Git-only headers, modes and hunk titles stripped. Only family paths and hashes changed in the manifest. Four paths were added in 0090: `pi-ai/src/auth-broker/hybrid-store.ts`, `pi-ai/src/auth/sources.ts`, and their `pi-ai/dist/types/` declarations. No paths were dropped.
- **Replay checkout and pristine comparison: 7.64s.** Opened an isolated `ovnfs` copy of the supplied pristine packages; no file, symlink, or mode differences before application.
- **Replay application: 0.69s.** `patch -p1 --fuzz=0 --forward --no-backup-if-mismatch -d <plan root>`: **19/19 exit 0**, **891 hunks**, **0 fuzz / 0 offset / 0 reject**. Source: `/var/tmp/omp-chain-19.4.10-replay.log`.
- **Replay tree comparison: 1m 00.44s wall time, including the permission diagnostic.** An initial `rsync` found only POSIX permission differences (e.g. `0664` versus `0644`) outside Git's tree model. A checksum/symlink comparison ignoring those bits was empty. From a disposable index loaded with `473d17b`, `git -c core.fileMode=true diff --exit-code --name-status <HEAD> -- .` returned **0** with no output, and `git ls-files --others` found **0 extra paths** (15,027 tracked entries). **Replay cleanup: 0.09s**; the checkout no longer exists.
- No `upgrade.sh`, build, test suite, formatter, install or runtime check was run by this slice.
