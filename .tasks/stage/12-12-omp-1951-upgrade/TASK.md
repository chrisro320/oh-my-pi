---
title: Upgrade OMP to 19.5.1
status: review
created: 2026-12-12
from: 12-09-omp-19410-upgrade
base_commit: ebc19e3fb8e0b6d22a83537792addb06c70c120b
---
RESUME: (in review)

- [ ] Pause

## Goal
Move production OMP from 19.4.10 to upstream latest 19.5.1 (user 2026-12-12 "Please update 1951"). Every active patch still works except `0109`, which upstream #22441 replaces; `0104` is rewritten on top of upstream #22429 (rollover now replays the initiating request plus its interjections) so already-answered replays still arrive as normal user messages with their first reply. Only `patches/upgrade.sh`; failing patches are ported in plan order (DECISIONS `upgrades.patch-policy`, lessons `upgrades.scope-and-stop-loss`); no new checks, no upstream fixes. Install/publish needs separate user approval (DECISIONS `release.lifecycle`).

## Acceptance
- [x] 🎯 A1 `bash patches/upgrade.sh 19.5.1` exits 0: every plan patch APPLIED at zero fuzz, bun build ok, smoke 4/4 PASS, all core checks pass; per-step time in Evidence.
- [x] A2 `0109` retired: plan row, manifest family, patch and `checks/history-current-query.ts` moved to `patches/.retired/`; PATCHES.md records the upstream replacement.
- [x] 🎯 A3 `0104` on the 19.5.1 replay: on a candidate-runtime `buildSessionContext` run, (a) an answered initiating request plus answered interjections outside the tail arrive as normal user messages carrying the notice, the first reply once per reply, and the exact original blocks in journal order, with no steering envelope; (b) an interjection after the last reply keeps the upstream steering replay; (c) an unanswered rollover is byte-identical to pristine 19.5.1; (d) a rebuild returns the same message objects. Script deleted afterwards.
- [x] A4 Live extensions in `~/.omp/agent/extensions/` and `~/.omp/plugins` load once without error on the candidate runtime (private HOME, `--unshare-net`, removed after).
- [x] 🎯 A5 After user approval, `--install` publishes; after old sessions close and the DB backup passes both `integrity_check`, `omp --version` reports `omp/19.5.1 (installed; ready for a new process)` and a new omp turn works (👤).
- [x] A6 DECISIONS (`upgrades.patch-policy`, `rollover.replied-request`), PATCHES.md and DEPLOYMENT-RUNBOOK example version updated in place; committed.

## Plan
Execution: main runs `upgrade.sh` and verifies; one `taskex` ports the chain sequentially (plan order, single owner) in an ovnfs checkout of `~/checkouts/chain1944`, including the specified `0104` rewrite; main reviews the `0104` diff itself. No reviewer. Stop-loss: second failed fix at the same spot → stop for the user.
1. main: `bash patches/upgrade.sh 19.5.1` → step c conflict list (pre-scan of 3 packages: persistent-prefix, input-translation, compaction, 0101, 0104, 0109).
2. taskex: pristine 19.5.1 commit on top of `473d17b`'s pristine parent, cherry-pick all patches except `0109`, rewrite `0104`, regenerate patch files, manifest and plan in `patches/.19.5.1-families/`; replay from pristine at zero fuzz.
3. main: retire `0109` + its check (A2), rerun `upgrade.sh 19.5.1` to exit 0 (A1), `0104` scenario run (A3), extension load test (A4).
4. main: DECISIONS/PATCHES/RUNBOOK, commit (A6).
5. 👤 Approve install → `--install` → user closes old sessions and broker → DB backup (runbook §4) → first launch and one turn (A5).

## Evidence
| For | Observed | Source |
|---|---|---|
| Baseline | Production `omp/19.4.10`, release `19.4.10-33e296b447e1-6563affe-53f3da56`, plan 20 patches (`0105`…`0112`); npm `latest` `19.5.1` (2026-12-11T18:17Z). | `readlink ~/.omp/patches`; npm registry |
| Pre-scan | 19.4.10 plan replayed with `patch --fuzz=0` onto npm 19.5.1 `pi-agent-core`/`pi-ai`/`pi-coding-agent` only: rejects in persistent-prefix (22), input-translation (18), compaction (11, incl. `session-context.ts` notes-projection import), 0101 (1), 0104 (4/4, anchor `if (i < firstKeptIdx) appendMessage(entry)` removed by #22429), 0109 (4); 0106 and 0112 clean. Other packages not scanned. | `/tmp/omp1951` scratch replay |
| Upstream notes core | `tools/context-notes.ts`, `session/context-notes.ts`, both notes prompts byte-identical 19.4.10 → 19.5.1; #22429 changes only `session-context.ts` rollover replay and `experimental-context-rollover.md`. | `cmp`, `diff` |
| 0109 overlap | 19.5.1 `history-protocol.ts` renders `?detail/budget/turns` on `history://current[/full]` as a transcript view with the reader thinking rule and the raw view without a query; only delta: unknown-only query keys fall back to raw instead of erroring. | `diff` 19.4.10 → 19.5.1 |
| Plan approval | Form timed out and submitted its preselected values: approve, `0104` group-by-reply, keep `0106` (DECISIONS `upgrades.patch-policy` retains active patches). | ask form 2026-12-12 |
| Run 1 | `bash patches/upgrade.sh 19.5.1` exit 1: a renamed plan to `.19.5.1-families`, `versions.json` → `19.5.1`; b `bun install` 91 packages 229s (13 `@oh-my-pi` packages); c CONFLICT ×8: image-budget-snapcompact, persistent-prefix-resume, input-translation, compaction, 0101, 0104, 0109, 0112; nothing installed. | `/var/tmp/upgrade-19.5.1-run1.log` |
| PortChain1951 | taskex 14m15s: `base-19.4.10` (20/20 production patches clean on `69bbf18`), `pristine-19.5.1` `a4dcc75`, `port-19.5.1` → `c2c9465`; 13 clean / 6 resolved (16 files); 0112 conflict was a cascade (needs compaction's `context-notes.md` and 0106's `tools/context-notes.ts`), regenerated byte-identical; replay 19/19, 900 hunks, 0 fuzz/offset/reject, 15,123 paths equal HEAD. Behavior delta: upstream daemon writer coordination kept alongside the local OS sidecar lease (DECISIONS `resume.single-writer`). | `research/port-report.md` |
| 0104 review | Main read `74d36a7`: upstream `fitRolloverReplay` selection unchanged; forward scan from the reset boundary groups replay entries until a terminal text answer or successful `write out://` (result before compaction, tail included); each group → one user message (notice, escaped first reply once, original blocks), entries after the last reply via upstream `appendMessage`; cache keyed by the group's first entry. | `git show 74d36a7` |
| Run 2 | exit 1 at step d: `OMP publication refused: <urlopen error [SSL: UNEXPECTED_EOF_WHILE_READING] …>` (same transient as 19.4.10 run 3); c applied in 5s. | `/var/tmp/upgrade-19.5.1-run2.log` |
| Run 3 (A1) | `bash patches/upgrade.sh 19.5.1` exit 0: a 0s, b 0s, c 6s, d 103s, e 0s (link ok), f 4s smoke `status=PASS`, g 7s `checks: 12 passed` (history-current-query retired). Manifest: version 19.5.1, 19 families, archives all 19.5.1, candidate `8a441b2405e4…`, `upstream_adoptions` has 0109. | `/var/tmp/upgrade-19.5.1-run3.log`; `jq` |
| A3 scenario | Main's own script `/var/tmp/omp-a3-0104.ts` under bwrap `--unshare-net`, private HOME, candidate vs pristine runtime: 8/8 ok (two groups `REQ-1+STEER-1`→`SHOWN-1` (`write out://`), `STEER-2`→`FINAL-1` (terminal text), reply quoted once, no steering; `STEER-3` after the last reply stays `steering`, only it gets the `User interjection during work` envelope via `wrapSteeringForModel`; rebuild returns identical objects; unanswered case `Bun.deepEquals` pristine). Negative control (pristine as candidate): 6 FAIL. Script deleted. | script output |
| Candidate load test (A4) | `/var/tmp/omp-load-ext-19.5.1.sh` (recreated from the 19.4.4 script) on `/var/tmp/omp-upgrade-19.5.1/runtime`: 21 extensions/plugins linked, exit 0, `LOAD_PROBE_OK`; log only `workbuddy` offline ECONNREFUSED. Script and work dir deleted. | load script output |
| Commit (A6) | `b0abf3abd` "升級: OMP 19.5.1，19 個補丁移植、0104 改寫、0109 由上游採用" (`patches/**` + `DECISIONS.md`, 50 paths); `.tasks/` left for the closing commit. | `commit.draft` |
| Install | User said "Deploy". `bash patches/upgrade.sh 19.5.1 --install` exit 0 (log `/var/tmp/upgrade-19.5.1-install.log`): a 0s, b 1s, c 5s, d 1s, e 0s, f 5s smoke PASS, g 7s checks 12 passed, h 42s; release `~/.bun/install/omp-releases/19.5.1-8a441b2405e4-86708587-17444911`, installed-path smoke `status=PASS`, published. `~/.bun/bin/omp` and `~/.omp/patches` point to it; `omp --version` → `omp/19.5.1 (installed; restart required; old owners: 1123129,1779226)`; `release.json` `production_admission_started: false`, rollback target `19.4.10-33e296b447e1-6563affe-53f3da56`. | `readlink`, `release.json` |
| Cutover script | `/var/tmp/omp-1951-cutover.sh` (same as the 19.4.10 one: `/usr/bin/pgrep` guard on `omp-releases/*/pi-coding-agent/src/cli.ts`, runbook §4 backup of `agent.db`/`models.db` with both `integrity_check`, then `omp --version`). `bash -n` ok; guarded run exit 1 listing 1123129 (daemon) and 1779226 (TUI), no backup dir created. | guarded run |
| First launch (A5) | User closed old omp and ran the cutover script: backup `~/omp-db-backup.20261212T090241.IhmyEv` (`agent.db` 13.6 MB, `models.db` 35.4 MB), re-check `PRAGMA integrity_check` both `ok`; live DBs `quick_check` both `ok`. `omp --version` → `omp/19.5.1 (installed; ready for a new process)`; `release.json` `production_admission_started: true`. Only 19.5.1 processes: TUI 1931951 (09:02:46, session `01a26a22…`) and its `__omp_worker_daemon` 1932051 (`omp daemon listening` build `19.5.1+1797080158427292`). First-launch logs 14 + 2 lines, all `debug`, zero warn/error. Resumed turn ("im back") delivered and answered with tool calls on the new runtime. | `omp --version`, `release.json`, `pgrep`, `~/.omp/logs/omp.2026-12-12.{1931951,1932051}.log` |
| Notes extension dev runtime | User: "update the notes as well". `/mnt/data/Projects/omp_extensions/notes/node_modules` repointed from `/var/tmp/omp-upgrade-19.4.10/runtime/node_modules` to the installed `19.5.1-8a441b2405e4-86708587-17444911/runtime/node_modules` (0112 `context-notes-index.d.ts` present). `tsc -p tsconfig.json` exit 0 (1,559 files); `bun test notes.test.ts` 23 pass / 0 fail (private HOME). Pre-existing uncommitted notes edits (README, test, two comment removals) left untouched. Other extension dev links still on old runtimes: history/undo-write 19.3.0, state/identity/auto-push/no-comments-gate 19.4.4 (not changed). | `readlink`, tsc, bun test |

## Events
- 2026-12-12 Started from text plan
- 2026-12-12 Started
- 2026-12-12 Paused: User deferred install at the verified candidate (2026-12-12) (resume when: User approves install: run bash patches/upgrade.sh 19.5.1 --install, then cutover (old sessions closed, runbook §4 DB backup), first launch)
- 2026-12-12 RESUME → User approved deploy; running --install
- 2026-12-12 Pause cleared; back to active
- 2026-12-12 Change report: report.html
- 2026-12-12 Sent to review
