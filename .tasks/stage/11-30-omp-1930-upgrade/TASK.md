---
title: OMP 升級到 19.3.0（計畫與實作同一任務）
status: review
created: 2026-11-30
from: 11-20-omp-upgrade
base_commit: b0a54ad75bad22885660297a1888eaca6c8b8b7a
---
RESUME: （待驗收）

- [ ] 暫停

## 目標
把正式 OMP 從 19.0.1 升到上游 19.3.0（本人 1A），14 個補丁、9 個 canonical companion 全部帶上：升級後 omp 正常啟動、客製功能還在。只用 `patches/upgrade.sh`，套不上只 port 該補丁或 companion（lessons、DECISIONS「升級與版本支援」）；不加檢查、不修原版、不排審查。

## 驗收
- [x] 🎯 `bash patches/upgrade.sh 19.3.0` 一次跑完 exit 0：14 個補丁零 fuzz APPLIED、bun build ok、smoke 4/4 PASS、checks 7/7 passed；各步耗時記入證據。
- [x] 🎯 9 個 canonical companion 在候選 runtime 一次性載入無錯（私有 HOME、`--unshare-net`，測完即刪，不新增常駐檢查）。
- [x] 🎯 本人核准後 `--install` 發布；舊 session 全關、DB 備份兩個 `integrity_check` 皆 ok 後，`omp --version` 回 `omp/19.3.0 (installed; ready for a new process)`，新開 omp 對話一輪正常；送一句中文，模型收到英文、畫面顯示原文（👤）。
- [x] 首次啟動 log 無主題退回、無 companion 載入失敗；`models.yml` 不再引用已移除的 `google-antigravity`。
- [x] DECISIONS「升級與版本支援」「Antigravity」「工具目錄順序」（原「xd:// 目錄順序」）「Discovery 403 保留」、PATCHES.md、DEPLOYMENT-RUNBOOK 範例版本原地更新。

## 做法
執行方式：mix — 衝突補丁排在鏈的最前面，整條鏈 14 個補丁（含只差上下文者）交一個 `taskex` 依 plan.tsv 循序 port、單一 owner；`input-translator-extension.ts` 只依賴上游 UI API，另交一個 `task` 平行 port；main 改 `resume-cache-breakpoint`（2B）與 `swarm-guard`（4aB）、重算 manifest、跑 `upgrade.sh`、一次性載入測試、驗收；不排 reviewer（lessons）。

停損：同一處 port 第 2 次仍不過即停下交本人；每階段回報實際耗時。途中出 19.3.x 不追（除非本人改目標）。

1. main：`upgrade.sh 19.3.0` 步驟 a 改名 families、更新 versions.json（已完成，步驟 c 同探測 11 個 CONFLICT）。
2. 平行：
   - `taskex` PortConflicts 在一次性 git 鏈工作區循序重生 14 個補丁：只差上下文者核對落點後重生；72 個 fuzz 3 仍失敗的 hunk 手工 port（0105 4 → image-budget 1 → persistent-prefix 11 → input-translation 30 → compaction 12 → 0090 13 → 0106 1）。19.2.0 起舊 `pi-tui` UI 檔搬到 `pi-coding-agent/src/ui`（TSX）等處，相關 hunk 改到新位置、維持原客製行為。
   - `task` CompanionPort：`input-translator-extension.ts` 改用 19.3.0 API（`@oh-my-pi/pi-tui/keys`、`/thinking` 已不存在；`ctx.ui.custom` 改為新 UI host）；不改英譯流程本身。
   - main：`resume-cache-breakpoint-extension.ts` 的目錄排序改為處理新的「Tool Commands」段落（2B）；`swarm-guard.ts`（repo 外，`/mnt/data/Projects/skills/swarm_native/extension/`）bash 改用 `cd <副本> &&` 前綴取代 `cwd`（4aB）。
3. main：重算 manifest families `paths`／`sha256`，重跑 `upgrade.sh 19.3.0` 至全綠；smoke／checks 因 API 變動失敗只 port 該檢查；一次性 companion 載入測試（9 個 canonical＋`swarm-guard`；`antigravity-prompt-fix`、`tern-git-zhtw` 只回報不修，4bA）。
4. 👤 本人核准 → `--install`；本人關閉舊 session 與 broker → DB 備份（runbook §4）→ 首次啟動 → 刪 `models.yml` 兩行 `google-antigravity` `compactionModel`（3A）→ 主題與 log 檢查 → 中文輸入實測。
5. companion 原始碼（英譯、`resume-cache-breakpoint`）在安裝時才部署到 `~/.omp/agent/extensions/`，避免執行中的 19.0.1 session 載入 19.3.0 版程式。

## 分工
| 切片 | 職責 | 代理 | 驗收 |
|---|---|---|---|
| 補丁鏈 | 14 個補丁循序重生（含 72 hunk 手工 port） | taskex `PortConflicts` | 全部零 fuzz 套上 |
| companion port | `input-translator-extension.ts` 新 UI API | task `CompanionPort` | 候選 runtime 載入無錯 |
| 目錄排序／swarm-guard | `resume-cache-breakpoint`（2B）、`swarm-guard`（4aB，ovnfs `swarm-1930`） | main | 一次性測試通過 |
| 全綠與發布 | manifest、`upgrade.sh`、載入測試、`--install`、首次啟動 | main＋👤 | 🎯 三項 |

## 證據
- 2026-11-30 探測（ovnfs 副本，用完已刪，未動 repo）：`upgrade.sh` 步驟 c，19.3.0 11 個 CONFLICT（0105、image-budget、persistent-prefix、0046、input-translation、compaction、0090、0094、0101、0104、0106），19.2.1 10 個（0106 可套）；步驟 b 各約 220 秒，pristine 留在 `/var/tmp/omp-upgrade-{19.3.0,19.2.1}/`。
- 鏈上逐補丁量測（`/var/tmp/omp-hunks.sh`、結果 `/var/tmp/hunks-19.3.0.txt`、`hunks-19.2.1.txt`）：零 fuzz 失敗 hunk 19.3.0 共 188、19.2.1 共 139；fuzz 3 仍失敗 19.3.0 共 72、19.2.1 共 54（上次 19.0.1 為 119／39）。
- 補丁目標檔已不存在（兩版相同）：0105 `pi-tui/src/status-line/*`、persistent-prefix `pi-tui/src/thinking.ts`、input-translation 7 檔（`chat/*`、`overlays/{copy,tree}-selector`、`hook-input`）、0090 `overlays/mcp-add-wizard.ts`；新位置在 `pi-coding-agent/src/ui/`、`src/modes/view-model/`、`src/session/transcript/`。
- 上游變更（`/var/tmp/omp-changelog-19.1-19.3.md`）：19.2.0 擴充 UI 改用 host pi-tui、移除 `setEditorComponent`、`ctx.ui.custom` 選項改變；19.1.0 `xd://` 改為 tool commands、`tools.xdev*` 改名 `tools.command*`（無自動遷移；本機 `xdevDocs: catalog` 等於新預設）；pi-ai 19.3.0 移除 `google-antigravity` provider（本機 `models.yml:97,118` 兩個 strata 模型的 `compactionModel` 用到）。
- live 擴充中只有 `input-translator-extension.ts` 用 pi-tui UI（import `pi-tui/keys`、`pi-tui/thinking`、`ctx.ui.custom`）；`resume-cache-breakpoint.ts` 的 xd:// 目錄正規化在 19.1 後找不到目標段落。
- 19.3.0 Tool Commands 目錄順序沿用啟用工具清單順序，未排序（`pi-coding-agent/src/sdk.ts:4836-4844`、`tools/tool-commands.ts:257`）；xd 正規化原因是 resume 後 cron／api_image 對調造成 281,090 cacheWrite（commit `817b45555`）。
- `swarm-guard.ts:295` 對綁定子代理的 bash 改寫 `cwd`；19.3.0 bash 已無 `cwd` 參數，只認開頭 `cd X &&`（`tools/bash.ts:886`）。`antigravity-prompt-fix.ts` 要改寫的句子在 19.0.1 主 system prompt 已不存在，`gcli2api` 不在 `models.yml`，19.3.0 再移除 `google-antigravity`。
- 2B：`resume-cache-breakpoint-extension.ts` 目錄排序改認 19.3.0「`# Tool Commands`／`## More commands (help on demand)`／`Run \`<tool-name> --help\` before first use.`」（`prompts/system/tool-command-catalog.md`）。一次性測試（19.3.0 `buildSystemPrompt`＋`renderToolCommandPromptDocs`，兩種掛載順序，腳本已刪）：排序前不同、排序後 Codex `instructions` 相同；已排序回傳原 payload；Anthropic `system[]` 正規化且保留 `cache_control`；重複段落不動。
- 4aB：`swarm-guard.ts`（ovnfs `swarm-1930`，安裝時 `ovnfs apply`）bash 改為把開頭 `cd <dir> &&`／`;` 當工作目錄、依舊有 `cwd` 規則導回副本，否則前置 `cd '<副本>' &&`；訊息改「bash starting with `cd <checkout> &&`」；`SKILL.md` 審查者指示同步。`bun test extension/swarm-guard.test.ts` 14 pass／0 fail（執行測試改在主資料夾起跑，證明前綴把寫入導到副本）；19.3.0 `extractLeadingCdTarget("cd '/work/copies/parser' && pwd")` → `{"path":"/work/copies/parser","rest":"pwd","separator":"&&"}`。
- CompanionPort（4m5s）：`matchesKey` → `pi-tui/driver/input/keys` `decodeKey`；`resolveThinkingLevelForModel` → `pi-coding-agent/thinking/levels`；失敗對話框改 `ctx.ui.custom` rows 介面（Enter 送原文、Esc 重試、非 TUI 走 notify 不變）。對 pristine 19.3.0 `tsc` 剩 11 個錯誤，皆為補丁提供的 API（`PrepareUserInputEvent`、`appendEntryPersisted`、`userInputPreparationVersion`、`SummaryOptions.allowTruncation`、`prepare_user_input`）；待補丁鏈完成後以候選 runtime 載入驗證。
- PortConflicts（taskex，52m34s）：一次性鏈 `/var/tmp/omp-chain-19.3.0`（`061a9f4`→`0084863`），報告 `.git/port-evidence/port-report.md`。手工 port：0105（狀態列移到 `modes/interactive/status-line.ts`）、image-budget（`rules.json` 插 2 條，上限 90／200）、persistent-prefix（1 段 import 上游已有而略）、input-translation（48 檔，改接新 Composer／transcript／overlay，擴充介面不變）、compaction、0090（略 5 段 `google-antigravity` 403 保留，本人方向已核：上游 `pi-ai/CHANGELOG.md:63` 移除；Codex 403 保留仍在）、0106；0046／0094／0101 只差上下文、0069／0074／0098／0104 只差位移。從 pristine 重播：14/14、828 hunk、0 fuzz／0 offset／0 reject。
- main 依 `final-files.tsv` 重算 manifest families `paths`／`sha256`（input-translation 44→48 檔、0090 36→35 檔，其餘不變）。
- 2026-11-30 `bash patches/upgrade.sh 19.3.0` exit 0（log `/var/tmp/upgrade-19.3.0-run2.log`）：applied 14、bun build ok、smoke `status=PASS`（version／cli-read／native-ipc／bound-controller 皆 matched）、checks 7 passed（anthropic-cache、codex-effort、compaction、image-budget、input-translation、oauth-refresh、resume-cache）；耗時 a 0s、b 1s、c 4s、d 34s、e 1s、f 4s、g 2s。
- 一次性載入測試（`/var/tmp/omp-load-companions.sh`，bwrap `--unshare-net`、私有 HOME、候選 runtime CLI 以 `--trusted-extension` 載入，任一錯誤即中止）：9 個 canonical（英譯、`resume-cache-breakpoint` 用 repo 版，其餘用 live 版）＋`swarm-guard`（`swarm-1930` 版）＋`antigravity-prompt-fix`、`tern-git-zhtw` 共 12 個 exit 0、離線模型回 `LOAD_PROBE_OK`、無錯誤 log。對照：同一指令在候選 runtime 載入舊 `@oh-my-pi/pi-tui/keys` 擴充即報 `Trusted extension failed to load`。
- 讀碼確認 19.3.0 tool commands（在 bash 內執行的 `ast_edit`／`lsp`／`debug`）仍走 extension hook：工具命令狀態共用正規 tool map（`session/session-tools.ts:616`），其中每個工具都包 `ExtensionToolWrapper`（`sdk.ts:4101-4102`），故 `swarm-guard` 逐工具路徑改寫照常；未實機測試。
- 安裝前預查（候選 runtime、bwrap `--unshare-net`、私有 HOME，暫存已刪）：本機 `config.yml`＋`models.yml`＋自訂主題 `titanium-clean` 載入後離線回合 exit 0、回 `LOAD_PROBE_OK`，stderr 與 log 無 unknown／invalid／xdev／antigravity 警告；19.3.0 `pi-tui/src/theme/schema.ts` `validateThemeJson("titanium-clean")` 通過。
- 2026-11-30 `bash patches/upgrade.sh 19.3.0 --install` exit 0（log `/var/tmp/upgrade-19.3.0-install.log`）：a–g 同上全綠（c 5s、d 1s、g 3s），h 42s；release `~/.bun/install/omp-releases/19.3.0-b1acf16df086-b2a2c18a-1fc08200`，installed-path smoke `status=PASS`，published。`~/.bun/bin/omp`、`~/.omp/patches` 皆指向新 release；`release.json` `production_admission_started: false`、`old_owners` 2 筆；`omp --version` → `omp/19.3.0 (installed; restart required; old owners: 3961766,4040931)`（兩個 19.0.1 程序）。
- 部署：`input-translator-extension.ts`、`resume-cache-breakpoint.ts` 以 repo 版覆蓋 `~/.omp/agent/extensions/`（舊版留 `*.bak-20261130-pre-19.3.0`，`cmp` 相同）；`ovnfs apply swarm-1930` 套回 `/mnt/data/Projects/skills/swarm_native`（3 檔未提交，live symlink 已是新版，`bun test` 14 pass）；`models.yml` 刪第 97、118 行 `google-antigravity` `compactionModel`（備份 `models.yml.bak-20261130-pre-19.3.0`），新 release runtime 以私有 HOME 載入新 `config.yml`＋`models.yml` 離線回合 exit 0。
- 2026-11-30 首次啟動（UTC 10:37，pid 4084922 TUI、4085017 daemon，皆 19.3.0 release）：`omp --version` → `omp/19.3.0 (installed; ready for a new process)`；`release.json` `production_admission_started: true`；無 19.0.1 程序。log `omp.2026-11-30.4084922.log` 唯一 warn 是 `lm-studio` `127.0.0.1:1234` ECONNREFUSED（本機 LM Studio 未開，19.0.1 log 也有），無主題退回、無擴充載入失敗。session 記錄 `omp-translator` `translated_turn`：原文「好了，重新啟動了。」→ 送模型「Alright, it's been restarted.」，log `Input reached its model request` 92ms。
- DB 備份缺口：`~/omp-db-backup.*` 只有 `20261120T005514`（升 19.0.1 前），本輪升級前未備份。19.3.0 `agent-storage.ts` `SCHEMA_VERSION` 仍為 6，只新增 `CREATE TABLE IF NOT EXISTS cache`；另有 `transcript-index`、`mcp/host/store` 等新增 DB 程式碼。[INFERENCE] 現行 DB 對 19.0.1 多為加法相容，未實測。
- 本人回報（截圖）：Tern 內快取計量條只剩「cache warm」＋`fallback` 標籤。原因：`omp-cache-meter` 外掛（`~/.omp/plugins/node_modules/omp-cache-meter` → `/mnt/data/Projects/tern-move/plugins/agent-cache-meter`，不在 9 個 canonical companion 內，未納入載入測試）以 `{render, describe}` 元件交給 `setWidget`；19.3.0 `pi-tui` 已無 `describe()`，`extension-ui-controller.ts` 把 `{render}` 當 rows 畫成 `canvas`，Tern 只收到 `rows` 節點（fallback）。上游 andreiverdes `main` 落後本 fork，無可用新版。
- 修正（`omp-extension/index.ts`、`host.ts`、`omp-host.d.ts`）：widget 改回傳讀 `tick` signal 的 accessor；`nativeRendering()` 為真時把 `toTsp` 樹轉成 `jsx` 節點交 Tern 原生繪製，否則 `canvas` 畫 `toAnsi`（19.3.0 終端 table painter 只收文字格，原生 meter 格會丟 `TypeError`，探測時實際重現）。`tsc --noEmit -p .` exit 0；一次性探測（19.3.0 runtime、`setNativeRenderingForTest`，已刪）：原生 meter／panel 樹為 `col,row,text,table,spacer`、role `omp.widget.cache-meter`／`cache-panel`、無 `rows`；終端畫出完整一行（hit rate 條、97.8%、倒數 4:00）與 panel 表；refresh 後 accessor 重跑。其他擴充無 `describe()`／`setWidget` 同類用法。
- DB 備份補 A：2026-12-05 升 19.4.4 前關閉全部 19.3.0 程序後備份 `~/omp-db-backup.20261205T061822.86sz9j`（`agent.db` 12 MB、`models.db` 35 MB）；main 重跑 `sqlite3 -readonly … 'PRAGMA integrity_check;'` 兩者 `ok`。這是 19.3.0 期間 DB 的還原點（詳 `12-05-omp-1944-upgrade`）。
- 改動報告 `report.html`（oil-diff，範圍 `b0a54ad75..5f59a14ff`，38 檔，5 個章節；在 ovnfs `oil-1130` 產生後複製到 `.oil-diff`，`lint_report.py --report-dir .oil-diff` → `PASS: 0 errors, 0 warnings`）。

## 紀錄
- 2026-11-30 建立
- 2026-11-30 本人答 1A（19.3.0）、3A（刪兩行 compactionModel）；Q2 待再確認，Q4 待答。
- 2026-11-30 依文字計畫開工
- 2026-11-30 開始實作
- 2026-11-30 本人答 2B（Tool Commands 排序）、4aB（修 swarm-guard）、4bA（antigravity-prompt-fix 不動）並開工；步驟 a 完成；CompanionPort、2B、4aB 完成，等 PortConflicts。
- 2026-11-30 PortConflicts 完成；manifest 重算；`upgrade.sh 19.3.0` 全綠；12 擴充載入無錯；文件更新。停在安裝前等本人核准。
- 2026-11-30 本人選 A：安裝。19.3.0 已發布、擴充與設定已部署，等本人關閉舊程序、備份 DB、首次啟動。
- 2026-11-30 本人選 3A：commit。omp-move `5f59a14ff`（38 檔；不含 `context-notes-save-gate.ts`、`DECISIONS.md` Notebook 82% 兩段、`TASK.md`）；swarm_native `3bcaddacc`（3 檔，ovnfs `swarm-1930` 已刪）；agent-cache-meter `04bee3409`（3 檔，含本人 11-14 未提交的 `cache_warming_result` 改動）。皆未 push。
- 2026-11-30 本人重開 omp，確認 Tern 快取計量條顯示正常（原生，無 `fallback`）。
- 2026-12-05 DB 備份以 12-05 升 19.4.4 前的快照補 A（integrity_check 皆 ok），勾 18；剩變更報告 → done。
- 2026-12-05 改動報告：report.html
- 2026-12-05 送交驗收
