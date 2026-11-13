# 規劃前量測：18.18.6 → 18.19.0／18.20.0（2026-11-13）

- 目前執行中：客製 18.18.6，release `18.18.6-cf759d13f662-dbfc6005-4749ab1c`（`~/.bun/bin/omp --version` = `omp/18.18.6 (installed; ready for a new process)`）。`patches/versions.json` 登記 18.18.0、18.18.6。`patches/PATCHES.md` 表頭仍寫 18.18.0 已安裝、18.18.6 未安裝，已過時。
- 上游：npm 最新 18.20.0（2026-11-12T23:52Z）；tag `v18.19.0` = `04cd1a7549a02d62ad1d24826198d52507595683`，`v18.20.0` = `c308970263ae13744ea15ab67302e3dac840e266`。13 個 `@oh-my-pi/*` 套件集合不變。
- omp #18483 與修正 PR #18484 仍 OPEN。

## fuzz-0 鏈式重放（`drift-replay.py`，依 `.18.18.6-families/plan.tsv` 順序，`patch -p1 --fuzz=0 -N`；`pi-natives-linux-x64` 沒有補丁，不下載）

| 版本 | 失敗組 | 失敗 hunk |
|---|---|---|
| 18.18.6（對照組） | 0/24 | 0/1183 |
| 18.19.0 | 10/24 | 36/1183 |
| 18.20.0 | 11/24 | 40/1183 |

18.20.0 失敗明細（log：`/var/tmp/omp-1820-drift/18.20.0/logs/<family>.txt`）；40 處中 11 處是 `dist/types/*.d.ts` 型別檔：

| 補丁組 | hunk | 主要檔案 |
|---|---|---|
| family-persistent-prefix-resume | 16 | `session-tools.ts`（6）、`task/index.ts`、`tools/eval.ts`、`tools/index.ts`（各 2）、`agent-session.ts`、3 個 `.d.ts` |
| family-hindsight | 5 | `agent-session.ts`、`session-tools.ts`（各 2）、`session-memory.ts` |
| 0092-omp-cache-warming-idle-budget | 4 | `extensions/types.ts` 與其 `.d.ts`（3） |
| family-usage-pipeline | 3 | `pi-ai/src/auth/usage.ts` |
| family-input-translation | 3 | `modes/types.ts` 與 2 個 `.d.ts` |
| family-compaction | 2 | `pi-agent-core` `compaction.ts`、`agent-session.ts` |
| 0050-omp-session-history-preview | 2 | `pi-tui` `session-selector.ts` |
| 0095-omp-context-audit-request-purpose | 2 | `agent-session.ts`、`sharpshooter/consolidate.ts` |
| 0010-omp-extension-idle-ephemeral-turn | 1 | `agent-session.ts` |
| family-image-budget-snapcompact | 1 | `pi-catalog` `rules.json`（重生即可） |
| 0090-omp-oauth-durable-refresh | 1 | `pi-ai` `auth/usage.d.ts` |

18.19.0 → 18.20.0 只多 0050（2）、family-compaction（+1）、0095（+1）。

觀察：persistent-prefix-resume 的 `task`／`eval` 工具說明區段與 18.18.9「他處改 role 不再重寫 `task`／`eval` 工具說明、per-call 模型清單凍結進基底 prompt」同一處，可能部分已被上游取代，需語意判定（採用上游或重寫）。乾淨套用的 13 組仍要逐組對照上游改動做語意檢查（`upstream-risks.md`）。
