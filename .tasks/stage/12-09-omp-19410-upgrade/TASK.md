---
title: OMP 升級到 19.4.10（計畫與實作同一任務）
status: review
created: 2026-12-09
from: 12-05-omp-1944-upgrade
base_commit: e4a0b9e2e6463bd35338df093f401b2c26423ab9
---
RESUME: (in review)

- [ ] Pause

## Goal
Move production OMP from 19.4.4 to upstream latest 19.4.10 (user 2026-12-09 "Update OMP.") with all 19 patches in `patches/.19.4.10-families/plan.tsv` and the companions: omp starts after the upgrade and the custom features survive. Only `patches/upgrade.sh`; failing patches are ported in isolation (lessons `upgrades.scope-and-stop-loss`, DECISIONS `upgrades.patch-policy`); no new checks, no upstream fixes, no reviews. Install/publish needs separate user approval (DECISIONS `release.lifecycle`).

## Acceptance
- [x] 🎯 A1 `bash patches/upgrade.sh 19.4.10` exits 0: 19 patches APPLIED at zero fuzz, bun build ok, smoke 4/4 PASS, checks 12/12 passed; per-step time in Evidence.
- [x] A2 Live extensions in `~/.omp/agent/extensions/` and `~/.omp/plugins` load once without error on the candidate runtime (private HOME, `--unshare-net`, removed after).
- [x] 🎯 A3 After user approval, `--install` publishes; after old sessions close and the DB backup passes both `integrity_check`, `omp --version` reports `omp/19.4.10 (installed; ready for a new process)` and a new omp turn works (👤).
- [x] A4 DECISIONS `upgrades.patch-policy`, PATCHES.md and DEPLOYMENT-RUNBOOK example version updated in place.

## Plan
Execution: main runs `upgrade.sh`; ≤3 failing patches main ports itself, more → one `taskex` sequential 3-way cherry-pick in an ovnfs checkout (chain order dependency, single owner); no reviewer. Stop-loss: second failed fix at the same spot → stop for the user; report actual time per stage; ignore releases newer than 19.4.10.
1. main: rerun `bash patches/upgrade.sh 19.4.10` (retry the stalled `bun install`) → step c result.
2. Port only failing patches until zero-fuzz APPLIED and checks pass → rerun to exit 0 (A1).
3. One-shot extension/plugin load test on the candidate runtime, script deleted afterwards (A2).
4. Update DECISIONS/PATCHES/RUNBOOK versions, commit (A4).
5. 👤 Approve install → `--install` → user closes old sessions and broker → DB backup (runbook §4) → first launch and one turn (A3).

## Evidence
| For | Observed | Source |
|---|---|---|
| Baseline | Production `omp/19.4.4`, release `19.4.4-c5f210b97da9-0829e679-8970554a`, ledger plan 19 patches incl. `0107`–`0111`; npm `latest` `19.4.10` (published 2026-12-09T20:55Z). | `readlink ~/.omp/patches`; `npm view @oh-my-pi/pi-coding-agent dist-tags` |
| Step a (unapproved) | `.19.4.4-families` → `.19.4.10-families` (21 files; contents identical except path/version strings in `plan.tsv`, `manifest.json`), `versions.json` → `19.4.10`; uncommitted. Step b `bun install` stalled at `Resolving dependencies` ~6 min, cancelled. | `/var/tmp/upgrade-19.4.10-run1.log` |
| Run 2 | `bash patches/upgrade.sh 19.4.10` exit 1: a 0s, b 173s (`bun install` 91 packages 172.64s; registry via proxy ~240 KB/s, earlier "stall" was slow download, not a hang), c CONFLICT ×10: 0105, image-budget, persistent-prefix, 0069, input-translation, compaction, 0090, 0101, 0104, 0109; nothing installed. | `/var/tmp/upgrade-19.4.10-run2.log` |
| Upstream 19.4.5–19.4.10 | Breaking: Bash `async` param and `async.enabled`/`bash.autoBackground.*`/`eval.autoBackground.*`/`bash.reapBackground` removed; extension widgets and `onTerminalInput` cleared on every conversation switch (`/new`, `/resume`; 19.4.4 cleared only on extension `ctx.newSession`/`switchSession`, `extension-ui-controller.ts:435-437,475` → 19.4.10 `#stageSessionSwitchTeardown` `:1765`); `encourageEdits` removed (local `config.yml:260` `encourageEdits: false` becomes inert); `@oh-my-pi/pi-utils/xml` removed (no live user). | `/var/tmp/omp-changelog-19.4.4-19.4.10.md` |
| Widget scoping impact | `notes` remounts on `session_switch` (`notes.ts:2262-2265`), `input-translator` listener is per in-flight attempt and lifecycle rotates on switch, `identity` panel is on-demand. Cache-meter plugin keeps `meterShown=true` across `session_switch` (`agent-cache-meter/omp-extension/index.ts:206,238-243`) → meter likely stays gone after `/new`/`/resume` until its show state flips [INFERENCE, not run]. Not fixed (out of upgrade scope); reported to user. | code read |
| Pristine load test | Copy of pristine 19.4.10 (`/var/tmp/omp-ext-runtime-19.4.10`), `/var/tmp/omp-load-ext-19.4.10.sh`: 20 of 21 live extensions/plugins exit 0 `LOAD_PROBE_OK` (log only `workbuddy` offline ECONNREFUSED); input translator refused as expected (needs patched `prepare_user_input`), retest on candidate. | load script output |
| PortChain19410 | taskex 17m52s: `port-19.4.10` `69bbf18`→`473d17b`, 10 clean / 9 resolved (26 conflicted files), 891 hunks; replay from pristine 19/19 at 0 fuzz/offset/reject, tree equal to HEAD; 0090 gains 4 paths (`hybrid-store.ts`, `sources.ts` + d.ts). No unresolved decisions; behavior deltas: native Responses Lite opt-in now consistent (default full transport), native quota interval does not bypass the Anthropic turn gate. | `research/port-report.md` |
| Run 3 | exit 1 at step d: `OMP publication refused: <urlopen error [SSL: UNEXPECTED_EOF_WHILE_READING] …>` fetching official tarballs (same transient as 19.4.4 run2/3); c applied 19 in 5s. | `/var/tmp/upgrade-19.4.10-run3.log` |
| Run 4 | exit 1: a 0s, b 0s, c 5s (applied 19), d 50s, e 1s, f 6s smoke `status=PASS`, g 11/12 — `FAIL history-current-query: detail=full must include thinking for thinking reader`. | `/var/tmp/upgrade-19.4.10-run4.log` |
| Check port | Upstream 19.4.10 changed `history://` detail semantics: a global level (`detail=full`) now forces `thinking: "omit"`; thinking needs a per-kind request (`pi-coding-agent/src/internal-urls/history-protocol.ts` `parseDetail`; prompt `prompts/internal-urls/history.md:1` "Thinking requires an explicit per-kind request and a compatible reader"). Adopted upstream (DECISIONS `upgrades.upstream-features`); 0109's own rule (no bound reader → omit) unchanged. `patches/checks/history-current-query.ts:62-65` now queries `detail=thinking:full`: candidate `PASS`, pristine `FAIL` (route rejects query). | direct bwrap run |
| Run 5 (A1) | `bash patches/upgrade.sh 19.4.10` exit 0: a 0s, b 0s, c 5s (applied 19), d 1s, e 0s (link ok), f 6s smoke `status=PASS`, g 7s `checks: 12 passed`. | `/var/tmp/upgrade-19.4.10-run5.log` |
| Candidate load test (A2) | `/var/tmp/omp-upgrade-19.4.10/runtime`: all 21 (incl. repo input translator and `resume-cache-breakpoint`) exit 0 `LOAD_PROBE_OK`; log only `workbuddy` offline ECONNREFUSED. Script, work dirs and both ext runtimes (19.4.4 leftover too) deleted. | load script output |
| Commit (A4) | `b1cc249d4` "升級: OMP 19.4.10，19 個補丁移植並重生計畫" (`patches/**` only, 46 paths). `DECISIONS.md:5` edited to `19.4.10` but left uncommitted: the whole file is another agent's uncommitted English-table rewrite (HEAD still says `19.4.4` in prose). Live `context-notes-save-gate.ts` identical to repo working copy. | `commit.draft` output |
| Pre-existing drift (not fixed) | DECISIONS `upgrades.verification` says "seven core checks" and a 1,000-line cap; actual 12 checks = 966 lines + smoke 305 = 1,271 (0107–0111 checks added before this task). | `wc -l patches/checks/*.ts` |
| Elapsed | Plan approved ~22:15; candidate verified 22:44 EST (PortChain 17m52s). | timestamps |
| Install | User chose "1" (install). `bash patches/upgrade.sh 19.4.10 --install` exit 0 (22:46:47–22:47:49 EST; log `/var/tmp/upgrade-19.4.10-install.log`): a–g as run 5 (c 6s, checks 12 passed), h 42s; release `~/.bun/install/omp-releases/19.4.10-b18e83306f84-a6e8fd16-dff70d9d`, installed-path smoke `status=PASS`, published. `~/.bun/bin/omp` and `~/.omp/patches` point to it; `omp --version` → `omp/19.4.10 (installed; restart required; old owners: 1854249,3326733)`; `release.json` `production_admission_started: false`, old owners `omp daemon` 1854249 and `omp` TUI 3326733 (this session). | `readlink`, `release.json` |
| Cutover script | `/var/tmp/omp-19410-cutover.sh`: refuses while any `omp-releases/*/src/cli.ts` process runs (tested: exit 1 listing 1854249, 3326733), else runbook §4 backup of `agent.db`/`models.db` with both `integrity_check`, then `omp --version`. | `bash -n` + guarded run |
| Change report | `report.html` (oil-diff, range `e4a0b9e2e..b1cc249d4` = the upgrade commit only, 46 paths, 6 sections; no other agents' uncommitted files); `lint_report.py --report-dir .oil-diff` → `PASS: 0 errors, 0 warnings` (main reran). | `report.html` |
| First launch (A3) | User ran cutover 22:58:54 EST, resumed this session 22:59. `omp --version` → `omp/19.4.10 (installed; ready for a new process)`; `release.json` `production_admission_started: true`; only 19.4.10 processes (TUI 3358904 `--resume`, daemon 3358981 "omp daemon listening" build `19.4.10+…`), no 19.4.4. Backup `~/omp-db-backup.20261209T225854.fiEhEo`: `agent.db` and `models.db` `integrity_check` both `ok` (main reran). First-launch log: only 2× warn `AgentStorage schema version mismatch` 7→8 = upstream one-time v7→v8 migration notice (`agent-storage.ts:507-519`); live `schema_version` now 8; no extension load failure. Turn works: input translator recorded `translated_turn` "已經重新啟動。" → "It has already been restarted." with `runtime.version` `19.4.10`; resume rollover and tools run. | `omp --version`, `ps`, `sqlite3`, `~/.omp/logs/omp.2026-12-09.3358904.log`, session jsonl |

## Events
- 2026-12-09 Started from text plan
- 2026-12-09 Started
- 2026-12-09 Change report: report.html
- 2026-12-09 Sent to review
