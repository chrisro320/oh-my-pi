# Shared brief for 18.18.6 → 18.20.0 slices

Task record: `.tasks/stage/11-13-omp-18200-upgrade/TASK.md` (read 目標, 驗收, 做法, 分工). Retirement list (final, user-confirmed): `research/retire-inventory.md`. Upstream impact map: `research/upstream-risks.md`. Pre-retirement drift: `research/baseline.md`. Decisions: `DECISIONS.md` (topics 升級與版本支援, 狀態列與額度, 原生桌面安全, Antigravity, Devin request-only audit, Cron 與閒置請求, 退役與保留能力). Repository conventions: `AGENTS.md`, `patches/PATCHES.md` §9, `patches/DEPLOYMENT-RUNBOOK.md`.

Upstream target: 18.20.0, tag `v18.20.0` = `c308970263ae13744ea15ab67302e3dac840e266`. Same 13 `@oh-my-pi/*` packages as 18.18.6. Registry after rotation: `18.18.6` (installed, stable) and `18.20.0` (candidate); `18.18.0` retires.

## Retirements (apply to the 18.20.0 plan only; 18.18.6 plan, its patches and its gate legs stay byte-identical)
| Item | What leaves 18.20.0 | Keep |
|---|---|---|
| 0033／0081 cache half (family-status-accounting) | `cache_turn` segment, main-session hit rate (`getMainCacheHitRate` etc.), branch mid-truncation | the `usage` segment format hunks: reset countdown one decimal / whole number without `.0`, credits shown as bare `✦N` (user sees these today) |
| 0034, 0075 (family-hindsight) | whole family | — |
| 0010 (idle ephemeral turn) | whole patch; its only consumer is the retired `cron` companion | — |
| 0057 (family-image-budget-snapcompact) | Devin image budget hunks | 0044; regenerate `pi-catalog/src/compat/rules.json` from kdl sources (see `.tasks/stage/11-09-omp-18186-upgrade/research/compile-rules-18.18.6.py`) |
| 0083 (family-persistent-prefix-resume) | `^model` mention surface across resume | rest of the family |
| 0050 | whole patch | — |
| 0055, 0056, 0058, 0060 (family-devin-wire) | whole family | `cache-prefix-audit` companion keeps its Devin adapter |
| 0092 keepalive part | interplay with the retired `/cron` keepalive (0010 reservation) | warm replay / idle recap / idle compaction ownership (DECISIONS "Cron 與閒置請求") |
| 0095 | whole patch | — |
| 0102 + native overlay | whole patch; no `patches/native/18.20.0/` recipe; candidate ships the upstream npm native addons unchanged | — |
| Companions | `auto-continue`, `context-persist-audit`, `jev-memory-gate`, `payload-archive`, `cron`, `turn-timer` leave the 18.20.0 canonical set (18.18.6 keeps its 15); `engram` is non-canonical and only removed at install | canonical for 18.20.0: `auth-unlock`, `cache-prefix-audit`, `context-notes-save-gate`, `ctx`, `input-translator-extension`, `magic-commands`, `resume-cache-breakpoint`, `subagent-gate`, `tasks` |
| Sources | `patches/vision-warmup-extension.ts`, `patches/payload-dump-extension.ts` → `patches/.retired/` | mirrors still used by 18.18.6 stay until 18.18.6 retires |

Gates: a gate or leg that only covers a retired capability must not run for the 18.20.0 plan but must keep running for 18.18.6. Select by whether the plan carries the capability (lesson in `.tasks/lessons.md`: "退役能力時把穩定版仍在用的 gate 斷言一起刪掉"), not by version literals. Run every changed gate on both registered versions and record one mutation control per changed leg.

## Rules (binding)
- Offline: gates run in `bwrap --unshare-net` with private HOME/XDG/TMPDIR; never read or write live `~/.omp/agent`, its DBs, credentials, `~/.bun/install/omp-releases`. No real API requests.
- Every new or changed gate leg ships with a mutation control that turns it red (record the red output).
- Gate scope: user-observable behaviour through public entry points. A gate that breaks only because upstream refactored internals is rewritten against the public surface or deleted (list which, with reason).
- Version-agnostic gates: no version literals (`python3 patches/verify-no-version-literals.py`); behaviour that first appears in a release uses `plan.since("<first version with it>")`.
- Upstream sources: English comments only. Default adopt upstream; turn an upstream feature off only with concrete conflict evidence plus a re-enable condition.
- Do not commit, stash or reset git; leave unrelated uncommitted work untouched. Scratch under `/var/tmp/omp-18200/`. Reports in English.
- Report what actually ran: for each check, the command, exit code and which legs/sections executed. Anything that did not run is reported as not run, never as PASS.
