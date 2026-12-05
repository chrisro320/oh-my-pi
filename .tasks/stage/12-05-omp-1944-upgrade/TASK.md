---
title: OMP 升級到 19.4.4（計畫與實作同一任務）
status: review
created: 2026-12-05
from: 11-30-omp-1930-upgrade
base_commit: 5f59a14ffeb0392172402e135ca1be568c171308
---
RESUME: （待驗收）

- [ ] 暫停

## 目標
把正式 OMP 從 19.3.0 升到上游最新 19.4.4（本人 2026-12-05「Plan and execute the update」），14 個補丁、9 個 canonical companion 全部帶上：升級後 omp 正常啟動、客製功能還在。只用 `patches/upgrade.sh`，套不上只 port 該補丁或 companion（lessons、DECISIONS「升級與版本支援」）；不加檢查、不修原版、不排審查。安裝／發布另經本人核准（DECISIONS「發布與退回」）。

## 驗收
- [x] 🎯 `bash patches/upgrade.sh 19.4.4` 一次跑完 exit 0：14 個補丁零 fuzz APPLIED、bun build ok、smoke 4/4 PASS、checks 7/7 passed；各步耗時記入證據。
- [x] 🎯 正式目錄 `~/.omp/agent/extensions/` 全部擴充（9 canonical＋其餘 live）與 `~/.omp/plugins` 外掛在候選 runtime 一次性載入無錯（私有 HOME、`--unshare-net`，測完即刪，不新增常駐檢查）。
- [x] 🎯 本人核准後 `--install` 發布；舊 session 全關、DB 備份兩個 `integrity_check` 皆 ok 後，`omp --version` 回 `omp/19.4.4 (installed; ready for a new process)`，新開 omp 對話一輪正常；送一句中文，模型收到英文、畫面顯示原文；Tern 快取計量條正常（👤）。
- [x] 首次啟動 log 無主題退回、無擴充載入失敗。
- [x] DECISIONS「升級與版本支援」、PATCHES.md、DEPLOYMENT-RUNBOOK 範例版本原地更新；上游預設改變（`task.maxRecursionDepth` 2→1）的取捨寫入 DECISIONS。

## 做法
執行方式：mix — 補丁鏈有順序依賴，交一個 `taskex` 在 git 鏈上以 3-way cherry-pick 循序重生 14 個補丁（單一 owner，比 19.3.0 的 fuzz 手工 port 少改很多）；main 同時查 companion 對 19.4.x 破壞性變更的相容性、寫一次性載入測試；鏈完成後 main 跑 `upgrade.sh`、載入測試、更新文件，停在安裝前等本人核准；不排 reviewer（lessons）。

停損：同一處 port 第 2 次仍不過即停下交本人；每階段回報實際耗時。途中出 19.4.x 新版不追（除非本人改目標）。

1. main（已完成）：`upgrade.sh 19.4.4` 步驟 a 改名 families、更新 versions.json；步驟 c 11 個 CONFLICT；3-way 量測只剩 10 個 commit 有衝突（見證據）。
2. 平行：
   - `taskex` PortChain：ovnfs `chain1944` 從 `pristine-19.4.4` 循序 cherry-pick 14 個 19.3.0 鏈 commit、解衝突（保留上游改動＋原客製行為），重生 `.19.4.4-families/*.patch` 與 manifest families `paths`／`sha256`，從 pristine 零 fuzz 重播 14/14。
   - main：companion／外掛對 19.4.x 破壞性 API 逐一 grep；`resume-cache-breakpoint` 的 Tool Commands 目錄文字對照 19.4.4 模板；一次性載入腳本 `/var/tmp/omp-load-ext-19.4.4.sh`（全部 live 擴充＋啟用外掛＋`config.yml` `extensions:`）。
   - `task` ExtPort：`history.ts`、`state.ts`（`/mnt/data/Projects/omp_extensions`，repo 外）改用 19.4.4 API；ovnfs `history-1944`／`state-1944` 提交，安裝時才 `ovnfs apply`（避免執行中的 19.3.0 session 載入新版）。
3. main：`upgrade.sh 19.4.4` 至全綠（smoke／checks 因 API 變動失敗只 port 該檢查）；一次性載入測試；文件更新。
4. 👤 本人核准 → `--install`；本人關閉舊 session 與 broker → DB 備份（runbook §4）→ history／state port 套到 live 工作樹（只套 `2982f73`／`68237e3` 那 6 行，不碰他人未提交改動）→ 首次啟動 → log 與中文輸入、Tern 計量條實測。英譯、`resume-cache-breakpoint` companion 本輪未改，不需部署。

## 分工
| 切片 | 職責 | 代理 | 驗收 |
|---|---|---|---|
| 補丁鏈 | 14 個補丁 3-way 重生、manifest families | taskex `PortChain` | pristine 零 fuzz 重播 14/14 |
| companion 相容 | 破壞性 API 檢查、載入腳本 | main | 一次性載入無錯 |
| history／state 擴充 | `pickerState` 等移除 API 改接 19.4.4 | task `ExtPort` | 兩個 checkout typecheck＋載入測試 exit 0 |
| 全綠與文件 | `upgrade.sh`、載入測試、DECISIONS／PATCHES／RUNBOOK | main | 🎯 前兩項 |
| 發布 | `--install`、DB 備份、首次啟動 | main＋👤 | 🎯 第三項 |

## 證據
- 2026-12-05 `bash patches/upgrade.sh 19.4.4`（log `/var/tmp/upgrade-19.4.4-run1.log`）：a 0s（`.19.3.0-families` → `.19.4.4-families`、versions.json 改 19.4.4）、b 37s；c 11 個 CONFLICT（0105、image-budget、persistent-prefix、0074、input-translation、compaction、0090、0094、0101、0104、0106），0046／0069／0098 零 fuzz 可套。
- 3-way 量測（ovnfs `chain1944`，來源 `/var/tmp/omp-chain-19.4.4` ＝ 19.3.0 鏈 clone；`pristine-19.4.4` 分支 `e93f9ea`；結果 `/var/tmp/omp-chain-measure-19.4.4.txt`）：cherry-pick 乾淨 0046、0069、0098、0106；有衝突 10 個 commit（0105 3 檔、image-budget 1、persistent-prefix 8、0074 1、input-translation 18、compaction 4、0090 8、0094 1、0101 1、0104 1；marker 數含前一個 commit 留下的級聯）。
- 上游變更摘要 `/var/tmp/omp-changelog-19.3-19.4.4.md`：19.4.0 prompt 模板改 Jinja、`task.maxRecursionDepth` 預設 2→1（`task/settings.ts:541`）；19.4.1 `agent.db` 憑證可加密，未設 `auth.encrypt` 時既有明文 store 維持明文（`config/model-settings.ts:59-70`）；19.4.2 同一回覆的工具呼叫並行、`AgentTool.concurrency` 移除、`images.autoResize` → `images.noAutoResize`（本機未設）；pi-utils stderr guard 換名。本機 `~/.omp/agent` 無 Handlebars 區塊模板。
- 相容檢查：19 個 live 擴充／外掛（9 canonical、`history`、`identity`、`notes`、`state`、`swarm-guard`、`antigravity-prompt-fix`、`tern-git-zhtw`、外掛 `omp-cache-meter`、`omp-antigravity-local`、`config.yml` 的 `omp-workbuddy`）grep 無 stderr guard／`registerHelper`／`concurrency`／glyphs／thinking-loop／`session.compacting` 用法；`state.ts`、`tasks.ts` 的 `context` hook 只改文字，不觸發 19.4.4 `dropMalformedContextMessages`（`extensibility/extensions/runner.ts:2950`）。
- 19.4.4 Tool Commands 目錄模板改 Jinja，一次性渲染（`renderToolCommandPromptDocs`，腳本已刪）輸出 `## More commands (help on demand)\n- \`zeta\` — …\n- \`alpha\` — …\n\nRun …`：列連續、仍未排序，`resume-cache-breakpoint` 解析規則照用且仍需要。
- 載入測試（pristine 19.4.4 副本 `/var/tmp/omp-ext-runtime-19.4.4`）：全部 19 個 → `history`、`state` 報 `Export named 'pickerState' not found`（19.4.x 移除，19.3.0 `pi-tui/src/term/painters/picker.ts:140`），英譯報缺 `prepare_user_input`（補丁提供，候選 runtime 再測）；排除這 3 個後 16 個 exit 0、`LOAD_PROBE_OK`，log 只有 `workbuddy` 離線 ECONNREFUSED。
- ExtPort（task，3m41s）：`pickerState` → `nodeState`（19.4.4 `pi-tui/src/term/widgets.ts:77`，上游 `ui/styles/pickers/transcript-view.ts:80-102` 同用法），各 6 行；`history-1944` `2982f73`、`state-1944` `68237e3`。`tsc --noEmit -p .` 兩者通過；`bun test state.test.ts` 41 pass／0 fail；載入測試兩個 override 後 exit 0、`LOAD_PROBE_OK`。main 抽查 `git show`：只改 import 與 6 處呼叫。live `state` 資料夾另有他人未提交改動（`state.ts` 135 行等 4 檔），checkout 工作樹＝該改動＋port，驗證跑的就是安裝後會載入的內容；安裝時只把 port 那 6 行套到 live 工作樹，不動他人改動。TUI 捲動未實機測。
- PortChain（taskex，35m36s，報告 `research/port-report.md`）：`port-19.4.4` 14 commit（`3410e5c`…`01a2ecd`），10 個解衝突；167 `.ts`＋7 `.tsx` 逐 commit 轉譯與 marker 檢查通過；從 pristine 重播 14/14、843 hunk、0 fuzz／offset／reject，與 HEAD 相同。無能力退回上游；只略去英譯舊的延遲清圖（19.4.4 原生已釋放）。英譯 A 的判斷在 `input-controller.ts:1465-1468`（Enter 與 Ctrl+Enter 兩條路）；0090 加密 store 下改用原生解密後比對；0094 只持久化本地 prefix-binding 修復。
- 2026-12-05 `bash patches/upgrade.sh 19.4.4` exit 0（log `/var/tmp/upgrade-19.4.4-run4.log`；run2／run3 在步驟 d 下載官方 tarball 遇 `SSL: UNEXPECTED_EOF`，curl 與 Python 單獨重抓正常，第 4 次通過）：applied 14、bun build ok、smoke `status=PASS`、checks 7 passed（anthropic-cache、codex-effort、compaction、image-budget、input-translation、oauth-refresh、resume-cache）；耗時 a 0s、b 1s、c 5s、d 39s、e 0s、f 5s、g 3s。
- 候選 runtime 載入測試（`/var/tmp/omp-load-ext-19.4.4.sh /var/tmp/omp-upgrade-19.4.4/runtime history=…/history-1944/history.ts state=…/state-1944/state.ts`）：19 個（含 repo 版英譯、`resume-cache-breakpoint`）exit 0、`LOAD_PROBE_OK`，log 只有 `workbuddy` 離線 ECONNREFUSED。
- 文件：DECISIONS「升級與版本支援」改 19.4.4、「派工設定」加 `task.maxRecursionDepth`、新「輸入英譯與特殊區塊」；PATCHES.md 版本與 0082 列；RUNBOOK 範例版本。
- 2026-12-05 `bash patches/upgrade.sh 19.4.4 --install` exit 0（log `/var/tmp/upgrade-19.4.4-install.log`）：a–g 同上全綠（c 5s、d 1s、f 4s、g 3s），h 42s；release `~/.bun/install/omp-releases/19.4.4-fc254c5bb8d5-af5d147d-3f26809a`，installed-path smoke `status=PASS`，published；`~/.bun/bin/omp`、`~/.omp/patches` 皆指向新 release；`release.json` `production_admission_started: false`、`old_owners` 2 筆（761720 本對話 TUI、3138672 19.3.0 `omp daemon`）；`omp --version` → `omp/19.4.4 (installed; restart required; old owners: 761720,3138672)`。
- 切換腳本 `/var/tmp/omp-1944-cutover.sh`（`bash -n` 通過）；預查：`sqlite3` 在、兩個 port `git apply --check` 對 live 工作樹（含他人未提交改動）皆可套。
- 首次啟動（2026-12-05 06:18 EST，TUI pid 809652 `--resume` 本 session、daemon 809731，皆 19.4.4 release；無 19.3.0 程序）：`omp --version` → `omp/19.4.4 (installed; ready for a new process)`；`release.json` `production_admission_started: true`。DB 備份 `~/omp-db-backup.20261205T061822.86sz9j`，main 重跑兩個 `integrity_check` 皆 `ok`。history／state live 工作樹已含 port（`nodeState` 各 4 處，他人未提交改動仍在）。log `omp.2026-12-05.809652.log`／`809731.log` 無 warn/error、無主題退回、無擴充載入失敗。session 記錄 `omp-translator` `translated_turn`：原文「19.4.4 首次啟動檢查…」→ 送模型英文，`displayText` 為原文；本 session 起手注入 `<project-state>`（state hook 運作）。
- history／state 終端實測（系統 `/usr/bin/tmux` 160×45，`omp --session-dir` 指向 `/var/tmp` 的 11-30 session 複本，用完已刪）：`/history` 開在第 2/2 頁底部；PgUp、↑↓、滑鼠滾輪逐列捲動；頁首再 PgUp 接上一頁底部；`→` 下一頁頂部、`←` 上一頁底部、`End` 最後一頁；`Ctrl+O` 展開改 37 列；`Esc`、`q` 關閉，`Alt+Shift+H` 開啟。`/state`（縮到 120×14 讓內容溢出）：↑↓／j k／PgUp PgDn 正確、`q`／`Esc` 關閉。發現：`Home`／`End` 收到但畫面要等下一個按鍵才跳（`resetViewerScroll` 只寫未追蹤的 `transcript.scroll`，不觸發重畫）；19.3.0 `bodyWindow` 與 `pickerState` 除改名外逐字相同，故為舊有行為、非本次 port 造成（依程式比對，未在 19.3.0 實跑）。測試程序 log 只有被 `kill-server` 結束時的 `AgentStorage is closed` warn。
- 本人 Tern 截圖：`/state` 顯示原始 markdown（`##`、`**`、`|---|`、`<!-- -->`）貼在頁底、無標題列與按鈕。原因（state.ts 舊有）：overlay 只有一個 `text` 子節點，`page.dock: 1` 把它當成停靠列；Tern 不走終端 painter。另 `onKey` 在 Tern 吃掉 ↑↓／PgUp 卻不捲動。修正（live `state/state.ts` 檢視器段，未碰他人改動的 hunk）：子節點改 `md`（去掉 stamp 行）＋`/history` 同款 `omp.rewind.bar`（State · 專案 · 狀態，按鈕「整理並記錄 r」「關閉 Esc」，`onAction`）；Tern 下捲動鍵交回 Tern；終端 `Home`／`End` 改走 `scroll()` 立即重畫，刪 `resetViewerScroll`。驗證（ovnfs `state-1944` 暫放此檔、19.4.4 runtime，後已還原）：`tsc --noEmit -p .` exit 0、`bun test state.test.ts` 41 pass／0 fail；tmux 120×14 實測 `/state`：外觀不變、`End`／`Home` 立即到底／頂、PgDn、`k`、滾輪正常、`q` 關閉。Tern 原生畫面未實測（👤）。live repo 的 `node_modules` 仍指 19.3.0 runtime（缺 `@types/node`，tsc 在 live 跑不起來，未改）。
- 本人回「1」（2026-12-05）：Tern 快取計量條、歷史頁確認正常。`/state` 新版畫面在 06:29 改檔後尚無新開的 omp 程序載入（本 session 06:18 起、另一個 06:27 起；omp 不熱載擴充），新 Tern 畫面仍待本人重開後看。
- commit omp-move `5b77383a4`「patches: 升級到 OMP 19.4.4，14 個補丁移植並重生計畫」（`.19.4.4-families`、versions.json、PATCHES、RUNBOOK、DECISIONS 本任務三段；不含他人 `context-notes-save-gate.ts`、`undo-write-extension.ts`、DECISIONS Notebook／`undo_write` 段）。history／state repo 未 commit。
- 改動報告 `report.html`（oil-diff，範圍 `5f59a14ff..5b77383a4`，36 檔，6 個章節；`lint_report.py --report-dir .oil-diff` → `PASS: 0 errors, 0 warnings`）。

## 紀錄
- 2026-12-05 建立
- 2026-12-05 依文字計畫開工
- 2026-12-05 開始實作
- 2026-12-05 PortChain 停在 input-translation（19.4.x 輸入改為帶特殊區塊的文件，英譯 v1 只回傳整段文字）；本人選 A：含特殊區塊的訊息不翻譯，其餘照舊。ExtPort 完成。
- 2026-12-05 本人要求加快：PortChain 步驟 2 只重生補丁與 manifest。`upgrade.sh 19.4.4` 全綠、19 個擴充載入無錯、文件更新；停在安裝前等本人核准。
- 2026-12-05 本人選 1：安裝。19.4.4 已發布，等本人關閉舊程序後跑切換腳本、首次啟動。
- 2026-12-05 首次啟動檢查：版本、DB 備份、port、log、英譯皆符合；history／state 終端實測可用（state `Home`／`End` 延遲重畫為舊有行為）。等本人看 Tern 畫面。
- 2026-12-05 本人嫌 Tern 的 `/state` 醜：改走原生 markdown＋Rewind 操作列，順修 Tern 捲動鍵與終端 Home／End 延遲。等本人重開 omp 後在 Tern 看。
- 2026-12-05 改動報告：report.html
- 2026-12-05 送交驗收
