# R1 — accepted families 1–3

## Result and handoff

All three families are accepted. State: `/var/tmp/omp-18200/rebase/state.json`, `next = 3`, no pending family. No family 4 preparation, export, commit, installation, full gate batch, or real provider request was run.

Final source snapshot: `/var/tmp/omp-18200/r1-retired-free-snapshot`.
Final test runtime: `/home/chris/checkouts/r1-18200/node_modules` (ovnfs checkout of the private M7 runtime, overlaid with that snapshot).

Final `check` (exit 0):

```text
through: family-image-budget-snapcompact
accepted: 3
replay_equals_work: true
digest: 43f46fd443d7d7203f88c2ed9e5219d7c7d48775d6f4fb1dbb4f6d0d8e1f8a6a
```

Only these gate files were edited by R1:

- `patches/verify-usage-reset-format.ts`
- `patches/verify-usage-statusline-gate.ts`
- `patches/verify-usage-thread-providers.ts`

`apply.sh`, its selections, M0b's image-budget gate changes, stable patches, TASK.md, and the live installation were not edited.

## Per-family changes

| Family | Accepted | 18.18.6 hunks | Narrowed seed hunks | Final accepted hunks | Paths |
|---|---:|---:|---:|---:|---:|
| family-status-accounting | yes | 26 | 3 | 3 | 1 |
| family-usage-pipeline | yes | 75 | 75 | 79 | 30 |
| family-image-budget-snapcompact | yes | 3 | 2 | 2 | 2 |

### 1. family-status-accounting — 0081 usage-format half

The three retained usage hunks apply cleanly. Countdown formatting remains a single floored decimal unit with no trailing `.0`; credits remain bare `✦N` on ANSI and native surfaces. No upstream format adoption was found.

The report-fed gate now drives `StatusLineComponent.refreshUsageInBackground`, `renderBottomBar`, and `describeComposerFacts`, rather than directly manufacturing its normalized cache. It verifies:

- Shared 5h/weekly windows preserve upstream's display priority even when a Fable-scoped weekly cap is also present.
- A scoped Fable weekly report retains its `fable` tier label and `6.4d` reset text.
- Report-level reset inventory still renders as bare `✦3`, even when not redeemable.
- Existing 14 countdown boundaries on both surfaces and Unicode/ASCII preset strings still run.

Retirement: all 23 cache/branch hunks from the original 26-hunk family are absent. An important tool defect initially reintroduced seven of those hunks into `segments.ts`; they were removed and the family amended before final acceptance. The initial merged family was 10 hunks; the final family is exactly the three usage-format hunks. The final candidate receipt below supersedes earlier candidate runs.

### 2. family-usage-pipeline — 0037/0026/0030/0031

Three seed hunks failed against upstream's changed resolver region; the historical merge presented two conflict blocks in `pi-ai/src/auth/usage.ts`. Resolution preserves upstream's:

- runtime override → configured adapter → resolver precedence;
- `replaceConfiguredProviders` invalidation behavior;
- `usesRequestKey` path, including its key-resolution failure handling and one inference-key probe instead of probing every stored credential;
- configured adapters absent from a broker response being eligible for local fallback.

The local read-only credential collection, explicit provider-set filter, cache identity/alias behavior, turn-boundary refresh, Anthropic 60-second gate, and in-flight guard remain.

A retained-capability dependency was found in retired 0095: `AgentSession.fetchUsageReports` still accepted a singular provider while the retained statusline/thread callers passed sets. Main approved moving only that 0031 implementation into this family. It now owns:

- the provider-set session signature and matching declaration;
- explicit empty-set forwarding;
- scoped cache-row merging without dropping other providers' cached rows;
- scoped reset-sweep heartbeats and Codex-only completion;
- Anthropic salvage reading the cached Anthropic snapshot, or skipping it when absent.

No 0095 context-audit/request-purpose code was restored. Upstream's per-window reset consent (`resetWindowModes` / `resetWindowsEnabled`) remains in the sweep; the gate checks all three Claude windows on the newer runtime and the historical single setting on stable.

**0030 is not redundant.** Upstream's request-key branch is conditional on the adapter's `usesRequestKey`; the Claude adapter does not opt in. Claude usage/reset requests resolve their endpoint through `claudeOAuthBaseUrls`, while pristine `UsageCache.reportKey` only strips trailing slashes. The retained canonicalization is still needed to collapse absent/origin/`/v1`/`/api/oauth` spellings. The existing seven-input key-collapse, identity/legacy-alias invalidation, and read-only miss legs pass.

**OAuth `apiKey` contract:** R1 introduces no account-pinned raw-token substitution. Existing remote OAuth methods forward the whole resolution unchanged. New public AuthStorage legs exercise both structured Copilot request-key probing and `oauth.accessById`: routing metadata survives and the pinned `apiKey` differs from `accessToken`. The request-key and pinned-account mutations below turn those legs red. Later 0090 must continue to preserve this upstream contract.

No retained numbered capability was found fully implemented upstream. Configured-adapter registration and request-key probing are upstream-owned pieces, not replacements for the retained local capabilities.

### 3. family-image-budget-snapcompact — 0044 only

`rules.json` was regenerated, not merged by hand:

```sh
python3 .tasks/stage/11-13-omp-18200-upgrade/research/compile-rules-18.20.0.py \
  --pristine /var/tmp/omp-18200/rebase/pristine \
  --kdl /var/tmp/omp-18200/rebase/work \
  --out /var/tmp/omp-18200/rebase/work/pi-catalog/src/compat/rules.json
```

Exit 0: 511981 bytes; `provider_rules: []`. The two 0044 API fallback rules remain, and the 0057 Devin provider-budget hunk does not return. This family has no upstream adoption. The final image-budget and catalog-parity gates pass on both versions.

Final emitted patch SHA-256 values (not exported):

| Family | SHA-256 |
|---|---|
| status-accounting | `1a136aedee427ff8901b8ca9abda9ecb731d2d9190a7636873eb4c65915c8d1b` |
| usage-pipeline | `93906f3525af4a9cfd00f338f8eaa19125335ac3d83927486b6e6375a4a0b7e3` |
| image-budget-snapcompact | `7f0a105fbf3d5e6e91cc85986f3a578fd0e9ec323df3d60fc87acb61881cc706` |

## Rebase tool repair and the R2+ contract

Main expanded R1 to own `research/rebase-families-18.20.0.py` after the retirement leak was found.

### What the old tool actually merged

It used the historical pre-N and post-N snapshots, so its merge delta was family N's own complete 18.18.6 delta, **not cumulative history**. Earlier families' unchanged content was common to both historical sides; it was not wholesale reapplied. Narrowing the path list did not narrow the delta inside a retained path. That is why family 1 reintroduced the seven retired cache/branch hunks in `segments.ts`.

The final families 1–3 were checked for this failure mode using line provenance, not symbol-name greps: upstream legitimately still contains Hindsight and `runEphemeralTurn` symbols. Every accepted addition/removal now traces to its own narrowed seed, except the explicitly approved 0031 migration described above. No earlier retired-family delta is present in these accepted family diffs.

### New behavior

- `prepare` and `classify` use only the target plan's narrowed seed. GNU `patch --merge=diff3 --fuzz=0` constructs target-native proposals and conflict markers. Historical snapshots are evidence only, never merge inputs.
- The original narrowed seed is frozen as `fragments/<family>/seed.patch`, so a later export cannot launder an accepted diff into its own provenance.
- `accept`, `check`, and `export` audit every added/removed line occurrence. Matches consume same-path, same-side, exact seed occurrences; duplicate occurrences are not blanket allowances.
- Anything else fails with `path:line: untraced +/-text` unless explicitly recorded. Records pin the exact extra line/side/location, a reason, the seed hash, and the resolved file hash. A later edit invalidates that record.
- Bare GNU diff3 markers are rejected by `accept` and export, as well as labeled markers.
- `audit` writes the full line-to-seed/resolution trace to `/var/tmp/omp-18200/rebase/audit.json`.

Normal R2+ loop:

```sh
python3 <tool> prepare
python3 <tool> take
# Resolve source conflicts with source-edit tools.
python3 <tool> record-resolution --family <family> --path <runtime-relative-path> \
  --reason '<reviewed explanation for the precise non-seed rewrite>'
python3 <tool> accept
python3 <tool> check
```

`record-resolution` is needed only when a reviewed rewrite has non-seed lines; never use it to bless an unexplained audit failure. For an accepted-family amendment, amend its snapshot first, then record the reviewed non-seed delta and run `check`.

R1 has exactly two resolution records, both for the approved 0031 migration: 59 source lines and one declaration line. Audit summary:

| Family | Seed-traced +/- occurrences | Explicit-resolution occurrences |
|---|---:|---:|
| status-accounting | 59 | 0 |
| usage-pipeline | 506 | 60 |
| image-budget-snapcompact | 12 | 0 |

The fixed seed-proposal path was also exercised on the three real seeds against pristine target inputs (these families have disjoint target paths): family 1 clean/1 path; family 2 only `pi-ai/src/auth/usage.ts` conflicted/30 paths; family 3 clean/2 paths. Logs: `/var/tmp/omp-18200/r1-seed-proposals/<family>/merge.log`.

### Tool regression tests

```sh
python3 .tasks/stage/11-13-omp-18200-upgrade/research/test-rebase-families-18.20.0.py
```

Final exit 0: **8/8 tests OK**, using real `patch`, real `diff`, and isolated synthetic files. They cover historical-hunk non-reintroduction; unresolved conflicts; explicit reviewed resolution; duplicate-line leakage; unseeded removals; stale resolution hashes; mandatory check/export rejection; frozen seeds; and new-file replay. One initial harness failure was its imported-tool run not adopting the CLI's `umask 022`; the fixture now matches that CLI contract, and all eight pass.

Final actual-chain command (exit 0) was:

```sh
python3 .tasks/stage/11-13-omp-18200-upgrade/research/rebase-families-18.20.0.py check
```

It printed audit PASS for all three families and the equal replay digest at the top of this report.

## Final scoped gate runs

All runs used `patches/run-gates.py`, hence `bwrap --unshare-net`, private HOME/XDG/TMPDIR, read-only runtime mounts, and before/after runtime hashes. No full menu was run.

```sh
python3 patches/run-gates.py \
  --node-modules /home/chris/checkouts/r1-18200/node_modules \
  --families family-status-accounting,family-usage-pipeline,family-image-budget-snapcompact \
  --gates verify-catalog-regen-parity -j 1 \
  --out /var/tmp/omp-18200/r1-candidate-retired-free \
  --json /var/tmp/omp-18200/r1-candidate-retired-free.json

python3 patches/run-gates.py \
  --node-modules /var/tmp/omp-18200/m0b/runtime/node_modules \
  --families family-status-accounting,family-usage-pipeline,family-image-budget-snapcompact \
  --gates verify-catalog-regen-parity -j 1 \
  --out /var/tmp/omp-18200/r1-stable-accepted \
  --json /var/tmp/omp-18200/r1-stable-accepted.json
```

Both exit 0:

| Gate | 18.20.0 through family 3 | 18.18.6 |
|---|---|---|
| verify-usage-reset-format | PASS | PASS |
| verify-usage-statusline-gate | PASS | PASS |
| verify-usage-thread-providers | PASS | PASS |
| verify-provider-image-budget | PASS | PASS |
| verify-catalog-regen-parity | PASS | PASS |
| verify-main-cache-hit | not selected (retired cache half) | PASS |

Legs exercised:

- Usage format: all 14 countdown cases on both surfaces, bare credits, Unicode/ASCII, report-fed shared/Fable windows and tier labels.
- Usage pipeline: configured/runtime/resolver precedence, provider replacement invalidation, inference-key-only probing, structured request/account keys, broker-local configured fallback and exclusion/empty filters, seven canonical URL inputs, identity/alias invalidation, read-only misses, Anthropic turn/60s throttle, non-Anthropic scoping, and delayed in-flight protection. The newer upstream-resolution legs intentionally do not run on stable; the rest do.
- Thread providers: public session cache/salvage consumer, single/multiple/empty/unrestricted provider sets over real worker RPC in both directions, published declaration/type-hop checks, all applicable upstream Claude reset consent windows.
- Image budget: the existing complete gate, with M0b's capability-aware 0057 selection; no R1 edits to this gate.
- Catalog parity: 8/8 claims; 94 provider IDs, 252 compiled/on-disk KDL files, 83 model providers/6270 rows on candidate; its three internal mutation children all rejected their mutated copies with exit 1.

Runtime SHA-256 before = after:

- Candidate: `71554c4bb30a6df884d6f58da3a56b44961c16abb270270c5c20daf7fc9c282f` (17463 entries).
- Stable: `43915f3fc7a6ddd9d5a6b66438a4e9d59ea6cb0752d8e185ec9fc92a5aa33548` (17421 entries).

Earlier scoped runs exposed only fixture issues introduced during gate expansion: native fact rendering needed `modelRegistry.isUsingSubscription`, and the pinned Copilot key contains additional metadata compared with the nonrefreshing peek key, so its assertion now compares the routing contract rather than incorrectly demanding byte identity. Both were corrected before final PASS. The earlier candidate had the retirement leak described above and is not the final accepted snapshot.

## Mutation controls for new/changed legs

Controls used a separate ovnfs runtime checkout, never the rebase work tree or either positive-test runtime. It has been removed; receipts and full logs remain. Each command used:

```sh
python3 patches/run-gates.py --node-modules /home/chris/checkouts/r1-usage-mutants/node_modules \
  --gates <gate(s)> -j 1 --out /var/tmp/omp-18200/<receipt-name> \
  --json /var/tmp/omp-18200/<receipt-name>.json
```

Every row below exited **1**, with the mutant runtime's own hash unchanged:

| Receipt name | Gate(s) | Runtime mutation | Observed red output |
|---|---|---|---|
| r1-mut-precedence | usage-statusline-gate | Remove configured adapter from `providerFor` precedence | `configured usage adapters outrank the resolver` |
| r1-mut-request-key | usage-statusline-gate | Bypass `usesRequestKey` branch | `request-key adapters probe the inference key once, not every stored row`; actual keys `stored-a`, `stored-b` |
| r1-mut-account-key-final | usage-statusline-gate | Return raw access token as pinned `apiKey` | `account-pinned apiKey must not regress to the raw access token` |
| r1-mut-broker-tier | usage-statusline-gate, usage-reset-format | Remove configured broker fallback; independently drop normalized tier labels | `configured adapters missing from broker reports still probe locally`; Fable line became `⏱ 7d 42% (6.4d) · ✦3` instead of the labeled line |
| r1-mut-flight-provider-set | usage-statusline-gate, usage-thread-providers | Remove in-flight guard; independently reduce session set to singular provider | `repaints never fork an in-flight usage request` (2 vs 1); scoped result incorrectly included `google` and `openai-codex` |
| r1-mut-window | usage-thread-providers | Drop Fable consent from `cfgClaudeResets`' combined public settings | `the fixture covers every upstream Claude auto-redeem window`; actual missing `autoRedeemFable` |

The three changed gates each have a targeted red control. The other control rows separately protect the new upstream-resolution, structured-key, broker fallback, and in-flight assertions.

## Remaining main-agent work

R1 has no open actionable issue. Main should run the requested fixed-point reviewer on this segment/tool change, propagate the R2+ tool contract into the shared brief, and retain the upstream `apiKey` contract in later 0090. Full oracle, complete two-version menus, background-thread mode matrix, release smoke, export, and installation were not run by R1 and remain their assigned stages.
