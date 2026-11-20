---
title: 筆記存檔不再誤報「分支已變更」
status: review
created: 2026-11-17
base_commit: 785a6cb796801c7c7a27a88f058c3d27971aa283
---
RESUME: （待驗收）

- [ ] 暫停

## 目標
同一批工具中，`context_notes` 排在 `write` 之後存檔時，不再被自己的「工具開始」流水紀錄誤判成「分支已變更」而存檔失敗；真的換分支、換 session、session 關閉時仍然拒存。
來源：context 專案會話（2026-11-17）調查，本人選「C. 修 omp」。原版 18.20.0 與上游最新 18.22.0 都有此判斷（`pi-coding-agent/src/tools/context-notes.ts` 的 leaf 相等比較），本機補丁沒有碰這段，屬原版 bug。

## 驗收
- [x] 🎯 一次性真實排程對照（沙箱、mock 模型、真實 `write`＋`context_notes` 同批、會話寫檔）：修後 runtime 0 次「branch changed」且筆記在目前分支上；原版同一腳本的誤判次數照實記錄（重現不到就寫明）。
- [x] 存檔途中真的換到另一條分支，或中間出現壓縮／新 context 邊界時，仍拒存、不寫入筆記。
- [x] 補丁 0106 只改 `context-notes.ts` 那一條判斷；`bash patches/upgrade.sh 18.20.0` 全綠（零 fuzz、冒煙、7 項核心檢查）。
- [x] PATCHES.md 補 0106 一列；DECISIONS.md 原地更新（「升級與版本支援」釐清規則＋新主題一則）。
- [x] 補丁留 repo、不安裝（隨下次升級發布）；`~/.omp/agent/APPEND_SYSTEM.md` 加暫代規則，新會話即生效；交付寫明生效時機與 0106 安裝後刪暫代行。

## 做法
執行方式：main alone；一條判斷的補丁加文件，步驟依序、檔案少，不派子代理、不排審查（依 lessons 與 11-13 做法）。

1. 補丁 0106：存檔前記下的最後一筆紀錄仍在目前分支上、且其後沒有 compaction／reset boundary 時放行；owner、session、dispose 判斷不動。
2. 一次性對照腳本放 `/var/tmp`，驗完即刪；不加第 8 項常駐檢查。
3. `upgrade.sh 18.20.0` 全綠後更新 PATCHES.md（DECISIONS.md 已於本人確認時更新）。
4. 發布：寫好留在 repo，隨下次升級一起發（同 11-14 census 前例）；期間在 `~/.omp/agent/APPEND_SYSTEM.md` 的 `<context_notes>` 加「`context_notes` 不排在 `write` 之後同批」暫代規則。

本人 2026-11-17 回答「照推薦」：修 0106（本人回報截圖、代理查明後本人同意，符合 DECISIONS「升級與版本支援」，不是例外）、下次升級發布＋暫代規則、不加常駐檢查。

## 分工
| 切片 | 職責 | 代理 | 驗收 |
|---|---|---|---|

## 證據
- 補丁：`patches/.18.20.0-families/0106-omp-context-notes-same-branch-save-v18.20.0.patch`（sha256 `addf98a6…`），只改 `src/tools/context-notes.ts`：新增 `sameBranchContinues()`，取代 `getBranch().at(-1)?.id !== branchLeafId`；plan.tsv 第 14 列、manifest families 一筆。`apply.sh --print-capabilities` 34 項。
- `bash patches/upgrade.sh 18.20.0` exit 0：14 個補丁 APPLIED（`work/apply.log` 第 16 行 0106），bun build ok，smoke PASS，checks 7 passed；各步 0–4 秒。runtime 內 `context-notes.ts` 與補丁後檔案 `cmp` 相同。步驟 d 更新 manifest `candidate_tree_sha256` 為 `f1e1234d…`。
- 真實排程（`/var/tmp/omp-0106/compare.ts`，bwrap `--unshare-net`、私有 HOME、mock 模型、真實 `bash`／`write`／`context_notes`、檔案型 session）：40 輪＋150 輪（批次 `[write, notes]`、`[write, write, notes]`、`[bash, write, notes]`），修後 190/190 存入、0 次 branch changed、筆記 190 筆都在分支上；原版同腳本也 0 次——此 harness 的時序重現不到正式會話的競態，修正效果靠下行的確定性對照證明。
- 確定性對照（同腳本，在存檔等待 `ensureOnDisk` 時改 journal）：插入同分支 `tool_execution_start` 紀錄 → 原版拒存、修後存入（寫入 1 筆）；`branch()` 換到別的分支、`appendCompaction`、`appendResetBoundary` → 兩版都拒存，寫入 0 筆。
- 暫代規則：`~/.omp/agent/APPEND_SYSTEM.md` 第 67 行（`<context_notes>` 內）。本會話的 system prompt 即由此檔 `<context_notes>` 段組成，新會話啟動時讀入；目前執行中的會話不熱載入。
- 生效時機：0106 隨下次 `upgrade.sh <版本> --install` 發布、重開 omp 後生效；安裝後刪 APPEND_SYSTEM 第 67 行。
- 變更報告：[report.html](report.html)，只含 5 個 repo 路徑（0106 補丁、plan.tsv、manifest.json、PATCHES.md、DECISIONS.md），註明 APPEND_SYSTEM.md 不在 Git diff；main 重跑 `lint_report.py --repo . --report-dir .oil-diff` → `PASS: 0 errors, 0 warnings`。
## 紀錄
- 2026-11-17 建立
- 2026-11-17 寫入計畫；發現與 DECISIONS「原版 bug 一律不修」衝突、repo 有未安裝的 0105 與 5 項退役，列為待答問題。
- 2026-11-17 依文字計畫開工
- 2026-11-17 開始實作
- 2026-11-17 本人釐清：原版 bug 規則是「不主動找、不自行修；本人回報或代理回報且本人同意才修」，0106 屬可修情形、不是例外；DECISIONS 與 做法 已改寫。
- 2026-11-17 實作與驗證完成；throwaway 腳本驗完刪除。
- 2026-11-17 改動報告：report.html
- 2026-11-17 送交驗收
