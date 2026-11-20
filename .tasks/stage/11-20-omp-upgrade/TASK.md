---
title: OMP 升級到 19.0.1（計畫與實作同一任務）
status: review
created: 2026-11-20
base_commit: 785a6cb796801c7c7a27a88f058c3d27971aa283
---
RESUME: （待驗收）

- [ ] 暫停

## 目標
把正式 OMP 從 18.20.0 升到上游新版（建議 19.0.1），repo 現有補丁全部帶上：升級後 omp 正常啟動、客製功能還在。同一次發布首次上線 repo 已備妥未安裝的變更：0105 用量輪詢、退役 image-display／0092／0099／0103、0106 筆記存檔分支判斷；並一起發 `11-14-release-launcher-census` 的閘道修正。只用 `patches/upgrade.sh`，套不上只 port 該補丁（lessons、DECISIONS「升級與版本支援」）。

## 驗收
- [x] 🎯 `bash patches/upgrade.sh 19.0.1` 一次跑完 exit 0：14 個補丁零 fuzz APPLIED、bun build ok、smoke 4/4 PASS、checks 7/7 passed；各步耗時記入證據。
- [x] 🎯 本人核准後 `--install` 發布；舊 session 全關、DB 備份兩個 `integrity_check` 皆 ok 後，`omp --version` 回 `omp/19.0.1 (installed; ready for a new process)`，新開 omp 能正常對話一輪（👤）。
- [x] 0106 生效後刪除 `~/.omp/agent/APPEND_SYSTEM.md` 的「`context_notes` 不排在 `write` 之後同批」暫代行。
- [x] DECISIONS.md「升級與版本支援」目標版本、DEPLOYMENT-RUNBOOK.md 範例版本原地更新。

## 做法
執行方式：mix — main 跑 `upgrade.sh`、機械重生只差上下文的補丁、修 launcher、驗收；真衝突交一個 `taskex` 依 plan.tsv 順序逐組 port（5 組都改 `agent-session.ts`，只能循序、單一 owner）；不排 reviewer（lessons）。

停損：同一處 port 第 2 次仍不過即停下交本人；每階段回報實際耗時。不追途中新出的 19.0.x（除非本人改目標）。

1. main：`upgrade.sh 19.0.1`（步驟 a 改名 families、更新 versions.json）；只差上下文的 hunk（80 個）在鏈上以 fuzz 套上後重新產生補丁檔。
2. `taskex` PortConflicts 循序 port 真衝突（fuzz 3 仍失敗）：family-persistent-prefix-resume 12 → family-image-budget-snapcompact 2 → family-input-translation 11 → family-compaction 4 → 0090-omp-oauth-durable-refresh 10。維持原客製行為，不改補丁外的原版行為。同時 main 做 census 修正（另一任務）。
3. main：重跑 `upgrade.sh 19.0.1` 至全綠；smoke／checks 若因 19 API 變動失敗，只 port 該檢查，不加新檢查。
4. 👤 本人核准 → `upgrade.sh 19.0.1 --install`；本人關閉所有舊 session 與 broker → DB 備份（runbook §4）→ 首次啟動 → 刪暫代行 → Tern New chat 重測（census 任務 🎯）。

## 分工
| 切片 | 職責 | 代理 | 驗收 |
|---|---|---|---|
| 上下文漂移 | 只差上下文的 hunk 重生補丁檔 | main | 鏈上零 fuzz |
| 真衝突 port | 5 組 39 hunk 循序 port、重生補丁檔 | taskex `PortConflicts` | 各組零 fuzz 套上 |
| launcher census | `release-launcher.py` 修正＋一次性實測 | main | census 任務驗收 |
| 全綠與發布 | `upgrade.sh`、`--install`、首次啟動 | main＋👤 | 🎯 兩項 |

## 證據
- 2026-11-20 探測（ovnfs 副本，未動 repo）：`upgrade.sh 19.0.1` 與 `18.22.2` 步驟 c 皆 9 個 CONFLICT（0105、image-budget、persistent-prefix、0069、input-translation、compaction、0090、0101、0104）；步驟 b 各約 2 分鐘。
- 鏈上逐補丁量測（`/var/tmp/omp-hunks.sh`）：零 fuzz 失敗 hunk 19.0.1 共 119、18.22.2 共 85；fuzz 3 仍失敗（需手工 port）19.0.1 共 39（persistent-prefix 12、input-translation 11、oauth 10、compaction 4、image-budget 2）、18.22.2 共 31。
- 19.0.1 背景常駐程序改為 `__omp_worker_daemon`（`pi-coding-agent/src/daemon/protocol.ts:19`），閒置 3 秒自行結束（`daemon/server.ts:39`）；launcher 既有 `__omp_` 前綴判斷已涵蓋。
- port 結果（taskex PortConflicts，一次性 git 鏈工作區，用完已刪）：14/14 從 pristine 重播皆 fuzz 0 CLEAN。手工 port：image-budget（`rules.json` 依 19.0.1 編譯格式插入 2 條規則）、persistent-prefix（改用上游 `isStrandedIn`、新 `forkFrom`；`seance` 選項上游已移除故略）、input-translation（改用上游 queue 種類簡寫）、compaction（併入新 aside 佇列；修正一處 fuzz 放錯進 `withAuth(...)` 的 trace）、0090（health／usage／pool 改接新結構）。fuzz 重生：0105、0101 位置正確；0069 fuzz 把 `effortControl` 放到 `ToolCall`，改回 `OpenAIResponsesHistoryPayload` 後在鏈上原位重生。
- main 跟進：`bun build` 抓到 persistent-prefix 用了上游已改名的 `#artifactManagerSessionFile`（19.0.1 為 `#artifactManagerLocalRoot`），補丁檔改一行。一次性型別比對（`bun check` 對補丁觸及檔，patched 減 pristine，腳本已刪）抓到 0090 漏了 `REMOTE_REFRESH_SENTINEL` import（19.0.1 原版 `refresh.ts` 不再 import；18.20.0 已安裝版有），補回後重生 0090。修前那次 run 正停在 oauth-refresh 檢查，被我中止，沒等到結果。其餘型別差異：0104（原樣套用、18.20.0 即有）與 live steering 撤回分支少 `queue` 欄位（消費端只比 `=== "followUp"`，執行行為相同），未改。
- 冒煙 native-ipc：19.0 移除 `src/launch/client.ts`（專案 broker 併入每使用者 daemon），`patches/smoke/ipc-smoke.ts` 改用上游 `isolateDaemonForSmokeTest()`＋`smokeTestDaemon()`（同 `cli.ts` smoke 用法），`run-sandbox-smoke.py` 斷言路徑改 `daemon/client.ts`；未新增檢查，檢查程式合計 859 行。
- 步驟 d：registry 間歇 SSL EOF，`publish-release.py manifest` 下載失敗兩次；以同檔 `pinned_archive()` 加重試先釘好 6 個 archive，之後步驟 d 不再下載。manifest families 的 `paths`／`sha256` 依補丁檔重算。
- 2026-11-20 最終 `bash patches/upgrade.sh 19.0.1` exit 0（log `/var/tmp/upgrade-19.0.1-final.log`）：applied 14、bun build ok、smoke `status=PASS`（version／cli-read／native-ipc／bound-controller）、checks 7 passed（anthropic-cache、codex-effort、compaction、image-budget、input-translation、oauth-refresh、resume-cache）；耗時 a 0s、b 1s、c 2s、d 1s、e 0s、f 5s、g 2s。
- 2026-11-20 `bash patches/upgrade.sh 19.0.1 --install` exit 0（log `/var/tmp/upgrade-19.0.1-install.log`）：a–g 同上全綠，h 23s；release `~/.bun/install/omp-releases/19.0.1-499d79e60e10-ee29c18e-65cddcff`，installed-path smoke `status=PASS`，published。`~/.bun/bin/omp`、`~/.omp/patches` 皆指向新 release；`release.json` `production_admission_started: false`、`old_owners` 4 筆。`omp --version` → `omp/19.0.1 (installed; restart required; old owners: 2802761,2812220,2846470,2846515)`（本會話 18.20.0 主程序、兩個 `__omp_worker_daemon_brok…`、一個 `__omp_worker_text_predic…`）。
- 發布後刪除 `~/.omp/agent/APPEND_SYSTEM.md` 的 0106 暫代行（新程序皆為 19.0.1，含 0106）；PATCHES.md 0106 列與 DECISIONS「筆記存檔分支判斷（0106）」已拿掉「未安裝／暫代」字樣（發布前改，ledger 內同步）。
- 2026-11-20 首次啟動：DB 備份 `~/omp-db-backup.20261120T005514.pbjBPe`（00:55:14，晚於發布 00:48、早於首次啟動 00:55:32），`agent.db`／`models.db` `integrity_check` 皆 `ok`；`omp --version` → `omp/19.0.1 (installed; ready for a new process)`；`release.json` `production_admission_started: true`；唯一 omp 程序 2852407 跑 19.0.1 release 的 `cli.ts --resume`（本會話），本輪 bash／read／edit 工具正常、tasks 擴充的 `<project-tasks>` 已注入；APPEND_SYSTEM 0106 暫代行已不存在。
- 首次啟動 log（`~/.omp/logs/omp.2026-11-20.2852407.log`）：自訂主題 `titanium-clean` 缺 19.0 新增的必填色 `btwMode`，退回 dark 主題。依上游 dark（`btwMode` = accent）在 `~/.omp/agent/themes/titanium-clean.json` 補 `"btwMode": "electricBlue"`；以 19.0.1 `pi-tui` `validateThemeJson` 驗證通過。其餘僅 lm-studio／workbuddy／openai-codex 模型探索逾時（網路／本機服務，與升級無關）。
- 變更報告 `report.html`（oil-diff，`785a6cb7..WT` 共 43 檔、0 未列；`lint_report.py` `PASS: 0 errors, 0 warnings`；1440／1100 兩種寬度排版檢查）。

## 紀錄
- 2026-11-20 建立
- 2026-11-20 依文字計畫開工
- 2026-11-20 開始實作
- 2026-11-20 本人答 1A 2A 3A 4A 5A：目標 19.0.1、census 一起發、一次性實測、全綠停下等「安裝」、不追 19.0.2。
- 2026-11-20 全綠；停在安裝前等本人核准。
- 2026-11-20 本人選 A：安裝。19.0.1 已發布，等本人關閉舊程序、備份 DB、首次啟動。
- 2026-11-20 本人已重開；首次啟動驗收完成，補自訂主題 `btwMode`。
- 2026-11-20 改動報告：report.html
- 2026-11-20 本人選 B：結案並 commit。
- 2026-11-20 送交驗收
