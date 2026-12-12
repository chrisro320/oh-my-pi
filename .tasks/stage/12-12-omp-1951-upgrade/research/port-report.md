# OMP 19.4.10 → 19.5.1 patch port

All **19 active patches** replayed in order with **900 hunks, 0 fuzz, 0 offset and 0 rejects**. The 15,123 replayed files and symlinks matched `port-19.5.1` HEAD `c2c94656f7ac86c09a213977336bacea50db488f` in `/home/chris/checkouts/chain1944`. No commit in `omp-move`.

`base-19.4.10` starts from `69bbf18` and contains all 20 production patches in the original order, including `0109` (`37d5238`, between `0108` and `0110`). `pristine-19.5.1` (`a4dcc750821c9e28ed337243194fa5968bf7afde`) is a separate direct child of `69bbf18`. Porting used the reconstructed commits, not `473d17b`.

| # | Family | 19.4.10 baseline | Cherry-pick | 19.5.1 commit | Files | Hunks | `.ts` / `.tsx` transpiled |
|---:|---|---|---|---|---:|---:|---:|
| 1 | 0105-omp-usage-scoped-polling | `99de132` | clean | `a19af6e` | 30 | 66 | 30 / 0 |
| 2 | family-image-budget-snapcompact | `425495e` | resolved | `a9cdb00` | 2 | 2 | 0 / 0 |
| 3 | family-persistent-prefix-resume | `16d8542` | resolved | `3b90004` | 22 | 155 | 22 / 0 |
| 4 | 0046-omp-supersede-warm-prefix-guard | `26bcede` | clean | `4ef14da` | 1 | 1 | 1 / 0 |
| 5 | 0069-omp-codex-effort-history-resume | `46015c6` | clean | `1ae3e92` | 3 | 10 | 3 / 0 |
| 6 | 0074-omp-anthropic-context-cache-boundaries | `6d70d7a` | clean | `79ede39` | 2 | 16 | 2 / 0 |
| 7 | family-input-translation | `bad529b` | resolved | `16786fb` | 50 | 228 | 43 / 7 |
| 8 | family-compaction | `d3cc2ee` | resolved | `0f52deb` | 28 | 194 | 24 / 0 |
| 9 | 0090-omp-oauth-durable-refresh | `12da869` | clean | `c8948b4` | 39 | 164 | 39 / 0 |
| 10 | 0094-omp-anthropic-thinking-drop-resume | `0479028` | clean | `44ab75a` | 3 | 12 | 3 / 0 |
| 11 | 0098-omp-tls-verify-transient-retry | `35819ff` | clean | `cbd3555` | 1 | 2 | 1 / 0 |
| 12 | 0101-omp-subagent-warm-revival-persisted-prompt | `0c53fd6` | resolved | `aab6ba0` | 1 | 4 | 1 / 0 |
| 13 | 0104-omp-rollover-answered-request | `664cf57` | resolved | `74d36a7` | 2 | 5 | 1 / 0 |
| 14 | 0106-omp-context-notes-same-branch-save | `c84d519` | clean | `45dbafb` | 1 | 3 | 1 / 0 |
| 15 | 0107-omp-eval-omit-mounted-tool-names | `3dfd777` | clean | `bef836d` | 1 | 2 | 1 / 0 |
| 16 | 0108-omp-mcp-tool-command-overflow-bound | `df79185` | clean | `80c4925` | 1 | 2 | 1 / 0 |
| 17 | 0110-omp-mcp-mount-scope-isolation | `52c72d1` | clean | `346629c` | 5 | 17 | 5 / 0 |
| 18 | 0111-omp-btw-collapsed-window-notes | `531ce7c` | clean | `5a89054` | 1 | 4 | 1 / 0 |
| 19 | 0112-omp-context-notes-merge | `681b097` | clean | `c2c9465` | 8 | 13 | 4 / 0 |
| | **Total** | | **13 clean; 6 resolved** | | **201 occurrences; 163 distinct** | **900** | **183 / 7** |

## Port decisions

Line numbers are relative to the listed port commit, under `@oh-my-pi`. Six picks conflicted across 16 files. The remaining picks, including `0106` and `0112`, were clean.

- **image-budget-snapcompact** — `pi-catalog/src/compat/rules.json:1`: kept the new one-line compiled catalog. Added just the image-budget source and the two priority −1 count caps (90 and 200) before image-tokenization.
- **persistent-prefix-resume** — `pi-coding-agent/src/session/session-storage.ts:260–269,599–645,1102–1150,1171–1176` and `pi-coding-agent/dist/types/session/session-storage.d.ts:194–205,292–299`: retained upstream's daemon ownership, managed move notifications, publish leases, offline enrollment and refusal on broker errors. Kept the per-ID OS sidecar lease alongside the broker claim so independent workers still exclude each other without a daemon (DECISIONS `resume.single-writer`). Only the reserving storage can join an exclusive transfer; release drops the OS handle after the last holder. Reused the session-owners directory next to the daemon directory, not the removed draft-marker and project-move-lock machinery.
- **persistent-prefix-resume** — `pi-coding-agent/src/session/session-manager.ts:3178–3184,3239–3244,3564–3565,3796–3828,5715–5718`: kept writer scopes around switching and moving, writable adoption and complete-artifact options. Source/fork admissions register managed cwd and directories. On a failed move, restore the journal, artifacts and metadata before updating the broker owner; fail closed if rollback or owner restoration fails.
- **persistent-prefix-resume** — `pi-coding-agent/src/session/agent-session.ts:2983–2984,15650–15666`: passed the selection commit through the existing options object so restoration still suppresses model-switch maintenance, and durable role/effort are committed before notification.
- **persistent-prefix-resume** — `pi-coding-agent/src/session/turn-recovery.ts:917–918,2823–2828,2863–2888` and `pi-coding-agent/dist/types/session/turn-recovery.d.ts:235`: kept the upstream abort signal, cancellable key lookup and active/model identity checks. Added the admission predicate as the second parameter and rechecked it after awaits.
- **input-translation** — `pi-coding-agent/src/modes/interactive/messages.tsx:325–333`: display the original when present; keep upstream skill-path capture in the fallback parser.
- **input-translation** — `pi-coding-agent/src/session/agent-session.ts:10591–10619`: kept upstream `deferMentions` (models and preludes), adding `displayText` so authored input alone authorizes shortcuts.
- **input-translation** — `pi-coding-agent/src/session/session-advisors.ts:3497`: kept `audience: "human"` and enabled original display text for that rendering.
- **input-translation** — `pi-coding-agent/src/ui/overlays/panels/agent-transcript-viewer-model.ts:36,602`: use the display accessor without restoring the obsolete entry-type import.
- **compaction** — `pi-coding-agent/src/session/agent-session.ts:6706–6759,11489–11500`: combine signal cancellation with generation/model admission guards on resume and prompt; flush notes before continuing with all upstream request options.
- **compaction** — `pi-coding-agent/src/session/session-context.ts:33–42`: replaced direct notes rendering with the projection helpers, retaining the new shake and idle-marker imports.
- **compaction** — `pi-coding-agent/src/session/session-maintenance.ts:35,77–78,7789–7801`: retain the cascade revision and Codex lane/chain-loss helpers, omit the obsolete cache-invalidation import and route cancellation errors through upstream `emitAuto`.
- **0101** — `pi-coding-agent/src/task/executor.ts:111–112`: import `extractSessionInit` for persisted warm revival alongside upstream `remapMovePath`.
- **0104** — `pi-coding-agent/src/session/session-context.ts:81–259,1030–1063`: keep upstream interjection classification and budget entirely; replace the single-request hook with the grouped replay below.

**Behavior deltas.** Upstream 19.5.1 now coordinates writers via a daemon; the local OS single-writer constraint remains active even offline. Upstream #22441 replaces `0109` for `history://current` and `/full`: `?detail`, `?budget` and `?turns` use the transcript view and reader thinking rule; bare URLs stay raw. Unknown-only queries now fall back to raw (task record, upstream comparison). Removed that row/family, recorded the adoption, and moved the patch and `history-current-query.ts` together to `patches/.retired/12-12-19.5.1-upstream-adopted/`. No other capability was retired.

**0112 cascade.** A dry run of production `0112` on pristine failed in `src/prompts/system/context-notes.md` (changed by compaction) and `src/tools/context-notes.ts` (changed by `0106`), not in `src/session/context-notes.ts`. With its predecessors present it cherry-picked cleanly and the regenerated patch is byte-identical to production.

### 0104 diff summary

`pi-coding-agent/src/prompts/system/experimental-context-rollover-answered-request.md:1–3` now names the initiating request, interjections or parent assignment and explains journal order. `fitRolloverReplay` still chooses the entries. A forward journal scan accumulates selected entries until the first terminal text answer or successful `write out://` call with its result before compaction, including replies in the retained tail. Each such group emits one normal user message: notice, escaped first reply once (2,000-character limit with history pointer), then original text/image blocks in order, including cloned provider-file metadata. The first entry supplies timestamp, attribution and cache key. Mixed rich text uses the notice/reply prefix, per-entry authored/skill projection or plain text, and blank-line separators. The cache compares timestamp, attribution, content and rich text. Remaining entries go through upstream `appendMessage` untouched.

### Bun scenario output

`buildSessionContext` on the final replay, compared with a separate pristine process for (c). (a) and (b) use two answer groups outside the retained tail; (b) also has a late steer. Assertions covered original blocks, distinct provider-file snapshots, mixed rich-text fallback, escaped reply text, object identity across rebuilds, and a parent assignment with a successful output write before a later terminal reply.

```text
a:
  compactionSummary steering=unset "rollover summary"
  user steering=unset "<system-notice>\nRetained from before the context-window rollover: the initiating"
  user steering=unset "<system-notice>\nRetained from before the context-window rollover: the initiating"
  assistant steering=unset "kept tail"
  stable users=true; groups=[request + first steer → A, second steer → B]; original blocks=true
b:
  compactionSummary steering=unset "rollover summary"
  user steering=unset "<system-notice>\nRetained from before the context-window rollover: the initiating"
  user steering=unset "<system-notice>\nRetained from before the context-window rollover: the initiating"
  user steering=true "late steer"
  assistant steering=unset "kept tail"
  stable users=true; groups=[request + first steer → A, second steer → B]; original blocks=true
c:
  compactionSummary steering=unset "rollover summary"
  user steering=unset "request\n  original\n[image]"
  user steering=true "first steer"
  user steering=true "second steer"
  assistant steering=unset "kept tail"
  stable users=true; byte-identical to pristine=true
parent: attribution=agent; first successful out:// reply=true; stable=true
```

## Export and verification actually run

- **Baseline 14.49s** after branch creation: 20/20 exit 0, no fuzz, offsets or rejects. Per-patch logs: `/var/tmp/omp-port1951/base1.log` … `base20.log`.
- **Pristine snapshot 73.66s wall**, including diagnosis. First rsync returned 23 on the read-only mount root timestamp and its directory-only exclusion missed the ovnfs `.git` pointer file. Restored the pointer to the intact private Git directory recorded in `ovnfs-remotes`; all branches remained present. Dry checksum comparison was empty. Compared the Git tree to pristine by hashing file bytes/symlink targets as Git blobs in Python and comparing both path sets: 15,112/15,112, no changes, extras or missing paths.
- **Initial port 306.25s wall; readonly correction and dependent re-picks 11.02s.** Per pick: scanned touched files for conflict markers and ran `Bun.Transpiler.transformSync` on every touched TS (including declarations) and TSX with matching loader. No markers or transpile failures. Initial replay matched its HEAD (5.34s checkout/comparison, 0.32s application, 6.93s comparison). LSP caught a readonly path mismatch in `shownRolloverReply`; changed that input to `readonly SessionEntry[]`, amended `0104` on a new branch and replayed its six successors. Only that parameter changed between heads. The final `session-context.ts` LSP check (0.81s) reported only unresolved Markdown text imports; the Bun scenario loaded both. The chain checkout lacks workspace packages; other diagnostic probes also reported missing ambient types and module resolution errors. No full typecheck.
- **Export 0.32s + 0.01s writes; corrected export 0.006s.** All original hashes and path inventories matched. Generated all 19 root-relative unified patches, stripping Git-only headers, modes and hunk titles. The active path sets stayed the same. Added modules `session-transfer-marker`, `compaction-trace` and `context-notes-index` each ship with their matching `dist/types` declaration. Updated family hashes/paths, plan and adoption only; other manifest fields left for the upgrade script.
- **Final fresh checkout + pristine comparison 4.97s; replay 0.15s; comparison 2.45s.** Verified plan/manifest alignment and SHA-256s, applied 19/19 at zero fuzz, zero offsets and zero rejects. Log: `/var/tmp/omp-port1951/replay.log`. All 15,123 path names and blob checksums matched HEAD; no extra files or symlinks. Permission bits ignored.
- **Bun scenario 0.16s pristine + 0.23s replay.** Both exit 0 with private HOME, no package installation. **Cleanup 0.02s** removed script, comparison JSON, private HOME, symlink and replay checkout. Final chain status clean. No `upgrade.sh`, build, install or test suite run.

### Command inventory

Repeated invocations are grouped below. `/var/tmp/omp-port1951/commands.log` records the expanded Python-driven subprocess invocations, baseline and conflict-commit operations, timings and exit codes. Python Eval also read/wrote the inventory, stripped diff metadata, merged conflict blocks, counted hunks, moved the two retired files, checked markers and checksums, wrote the temporary probe, removed scratch files and wrote this report. No standalone port script was kept.

`C=/home/chris/checkouts/chain1944`, `M=/home/chris/orca/projects/omp-move`, `U=/var/tmp/omp-upgrade-19.5.1/pristine/node_modules/@oh-my-pi`, `S=/var/tmp/omp-port1951`; Git in `$C` except the explicit source and patch-repo inspections. `root` is the plan row's NM/AGENT/AI directory; `sha` is the corresponding commit in the table.

```sh
pwd; cd "$C"; git status -sb; git branch; git log -1 --oneline; git ls-tree --name-only 69bbf18
which bun ovnfs patch rsync; date -u; lsp --help
git switch -c base-19.4.10 69bbf18
patch -p1 --fuzz=0 --forward --no-backup-if-mismatch -d <baseline-root> -i <production-patch>  # ×20
# Eval: d = await commit.draft(repo=C); await d.take('**'); await d.commit(family_id)
git status --porcelain
git switch -c pristine-19.5.1 69bbf18
rsync -a --checksum --delete --exclude=/.git/ "$U/" "$C/"
rsync -rlpci --dry-run --delete --exclude=/.git/ "$U/" "$C/"
ls -lad . .git .git/*; ovnfs ls; mount | grep chain1944; git status -sb
ls -la /var/tmp/omp-chain-19.4.4/.git; git -C /var/tmp/omp-chain-19.4.4 worktree list; ovnfs help; ls -la "$C/"
cat /var/tmp/omp-chain-19.4.4/.git/ovnfs-remotes; ovnfs ls chain1944 --json; ls /home/chris/.local/state/ovnfs; ovnfs explain chain1944 .git
git --git-dir=/home/chris/.local/state/ovnfs/git/chain1944 branch -v
git --git-dir=/home/chris/.local/state/ovnfs/git/chain1944 config --get core.worktree; ls -la /home/chris/checkouts/history-1944/.git
# Eval: restored gitdir pointer; same commit API for 'pristine 19.5.1'
git -c core.quotePath=false ls-tree -r <rev>  # source/replay checksum passes
git switch -c port-19.5.1 <pristine>
git cherry-pick <baseline-sha>  # active rows in order; 0109 skipped
git diff --name-only --diff-filter=U
git show :<1|2|3>:pi-catalog/src/compat/rules.json; git show :3:pi-coding-agent/src/session/session-storage.ts
git diff --cached --stat; git diff HEAD -- <storage|viewer|session-context>
git update-index --add -- <resolved-paths>; git cherry-pick --quit  # resolved picks only; same commit API
git rev-parse HEAD; git diff --name-only HEAD^ HEAD
bun --no-install -e 'for(const f of process.argv.slice(1)){const loader=f.endsWith(".tsx")?"tsx":"ts";new Bun.Transpiler({loader}).transformSync(await Bun.file(f).text())}' <touched-ts-and-tsx>
git diff --cached; git show HEAD -- <notice>; git diff --exit-code HEAD -- <notice>; git update-index -- <notice>
ovnfs new --help; git diff --name-status <sha>^ <sha>; git diff --name-only <sha>^ <sha>
git diff --name-only --diff-filter=A <sha>^ <sha>; git show --stat <0106>; git diff --name-only <pristine> <head>
patch -p1 --fuzz=0 --forward --no-backup-if-mismatch --dry-run -d "$U/pi-coding-agent" -i <production-0112>
(cd <root> && git diff -U3 --no-renames --relative <sha>^ <sha> -- .)
(cd "$U/../.." && ovnfs new --name omp-port1951-replay)  # twice, separate fresh checkouts
patch -p1 --fuzz=0 --forward --no-backup-if-mismatch -d <replay-root> -i <exported-patch>  # 2 × 19
ovnfs rm omp-port1951-replay  # after each replay
git switch -c port-19.5.1-readonly 828d7db
# Eval: commit.draft(repo=C); take(session-context.ts); commit(0104 family id, amend=True); repeat cherry-pick/check loop after 0104
git diff port-19.5.1 HEAD; git branch -m port-19.5.1 port-19.5.1-initial; git branch -m port-19.5.1
env -i PATH="$PATH" HOME="$S/home" TMPDIR="$S" bun --no-install "$S/rollover.ts" <pristine-or-replay-NM> <pristine|replay> "$S/unanswered.json"
git diff -U0 <sha>^ <sha> -- <conflicted-file>; git log --oneline <pristine>..HEAD
git rev-parse <pristine>^; git diff --shortstat <pristine> HEAD; git rev-parse --abbrev-ref HEAD
# In $M:
git diff --stat -- <plan> <manifest>; git diff --name-status HEAD -- <family-dir>
git status --short --untracked-files=normal -- <family-dir> <retired-dir> <old-check>
```

Additional shell probes (`lsp` with absolute file names) used these actions/arguments, grouped by file; read-only file inspections used `read` and `grep` tools. LSP reference batches took 4.04s and 1.78s; initial diagnostics took 1.52s on the chain and 10.75s on the replay.

```text
lsp references --file <file> --line <line> --symbol <symbol>
  agent-session.ts 15651 setModelWithProviderSessionReset; 10587 prepareUserInput
  turn-recovery.ts 918 maybeRestoreRetryFallbackPrimary
  session-manager.ts 3180 setSessionFile; 3568 moveTo
  session-storage.ts 1163 claimSession
  agent-transcript-viewer-model.ts 37 textContent; session-advisors.ts 3498 formatSessionHistoryMarkdown
  session-context.ts 590 buildSessionContext | head -15
lsp definition --file <session-context.ts> --line <line> --symbol <symbol>
  18 then 19 UserMessage; 25 then 24 flattenRichText; 2 customMessageEntryMessage; 2 isUserRequestEntry;
  38 skillPromptModelRichText; 51 isTerminalTextAssistantAnswer
lsp symbols --file <session-context.ts> | grep -E 'buildSessionContext|pushMessage|appendMessage'
lsp symbols --file <pi-ai/src/types.ts> | grep UserMessage
lsp diagnostics --file <chain/session-context.ts|session-storage.ts>
lsp diagnostics --file <replay/session-context.ts|session-storage.ts|session-manager.ts|turn-recovery.ts|agent-session.ts|session-maintenance.ts> | grep -vE 'Cannot find (module|name)|implicitly has|Property .(unref|dispose|asyncDispose).|Do you need to install' | head -28
time lsp diagnostics --file <final-replay/session-context.ts>
```
