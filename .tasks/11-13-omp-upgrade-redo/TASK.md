---
title: 重做升級流程：補丁全留、檢查砍到 1,000 行
status: active
created: 2026-11-13
from: 11-13-omp-18200-upgrade
base_commit: 0673dfe689ac7fe19381e2471737a622e8ff6aba
---
RESUME: 全部驗收完成（含退役 5 個、0105 精簡）；未安裝，下次升級生效。待本人決定 commit 與結案（建議 done --no-report）。

- [ ] 暫停

## 目標
補丁全部保留、不刪減。檢查砍到合計 ≤ 1,000 行，升級流程改成一支指令。升級只管：補丁套得上、套完 omp 正常運作、客製功能還在；原版 bug 與邊界情況不管。

## 驗收
- [x] 🎯 `bash patches/upgrade.sh 18.20.0` 一支指令：建 runtime → 套補丁 → 連結檢查 → 冒煙 → 核心功能檢查，全綠；實際跑一次並記錄各步耗時
- [x] 🎯 檢查程式（`patches/checks/*` 加 `patches/smoke/*`，不再有任何 `verify-*`）合計 ≤ 1,000 行（原約 48,000 行）
- [x] 核心功能檢查 7 項，每項在已套補丁的 runtime 通過、在原版 18.20.0 失敗：壓縮、resume 後快取、Anthropic 快取斷點與圖片、圖片預算、Codex effort、Anthropic 登入續期、輸入翻譯
- [x] 補丁套不上時：流程停下並一次列出所有套不上的補丁（用一個故意改壞的補丁跑過一次）
- [x] 補丁檔內容不變；外掛只改本人要求的筆記存檔檢查（`context-notes-save-gate.ts`）。之後本人另指示退役 0080／0081／0092／0099／0103（已移到 `.retired/11-13-18.20.0-small-patches/`，`upgrade.sh` 全綠、13 個補丁）
- [x] 狀態列額度 0026／0030／0031／0037 合併精簡為 0105：只留「只查目前 provider」與「Anthropic 只在自己的回合、至少隔 60 秒」；`upgrade.sh` 全綠；不安裝，下次升級生效
- [x] 18.18.6 支援移除（`versions.json` 只剩 18.20.0）；發布不再把 437 MB 的 `.retired` 複製進每個 release；PATCHES.md 精簡；DEPLOYMENT-RUNBOOK.md ≤ 1 頁；AGENTS.md 指令與現況一致

## 做法
執行方式：mix。1 個 `task`（FlowRewrite）改流程、刪舊檢查與文件；2 個 `task`（ChecksA／ChecksB）平行寫 7 項核心檢查；main 定規格、跑計時驗收與故障對照。不安排審查者。

決定（main，2026-11-13）：
- 其餘小補丁（狀態列、重試、TLS、Kitty、advisor、0046、0092、0094、0101、0104 等）只靠「套得上＋連結檢查＋冒煙」，不另寫功能檢查（1,000 行預算放不下 41 項）
- 補丁套不上 → 流程停下列清單；修法只限「讓它套上、檢查通過」，不碰原版其他問題
- 冒煙只留 version、cli-read、native-ipc、bound-controller；拿掉 gallery、native-dialog
- runtime 改由 `bun install @oh-my-pi/pi-coding-agent@<version>` 在私有目錄自動組裝，不再手工拼

參考 runtime：已套補丁 `/var/tmp/omp-redo/patched`（安裝版 runtime 的副本）；原版 `/var/tmp/omp-18200/m7/runtime`。舊 gate 參考：`~/.bun/install/omp-releases/18.20.0-c44921d6f845-50ea7524-2fa23fe6/ledger/verify-*`。

階段：
1. FlowRewrite ＋ ChecksA ＋ ChecksB 平行
2. main：`upgrade.sh 18.20.0` 計時跑一次；故意改壞補丁跑一次；行數統計

## 分工
| 切片 | 職責 | 代理 | 驗收 |
|---|---|---|---|
| FlowRewrite | `upgrade.sh`；apply.sh 拿掉 gate 機制；publish-release.py 脫離 verify 檔、ledger 排除 `.retired`；smoke ≤ 300 行；刪 verify-*、worker 架、18.18.6、native；文件 | task | 指令跑到 prepare 之前全綠 |
| ChecksA | `checks/compaction.ts`、`resume-cache.ts`、`anthropic-cache.ts`、`image-budget.ts` | task | 各 ≤ 90 行；已套補丁過、原版失敗 |
| ChecksB | `checks/codex-effort.ts`、`oauth-refresh.ts`、`input-translation.ts` | task | 同上 |
| 驗收 | 計時、故障對照、行數 | main | 🎯 兩項 |

## 證據
- 核心檢查（main 2026-11-13 重跑，private HOME）：7 項在 `/var/tmp/omp-redo/patched` 全部 `PASS` exit 0；在原版 `/var/tmp/omp-18200/m7/runtime` 全部 `FAIL` exit 1（compaction：沒向主鏈要 live chain；resume-cache：eval 提醒未持久化；anthropic-cache：尾端訊息沒有 cache 斷點；image-budget：未知 Responses 網關預算 5；codex-effort：沒存 effort snapshot；oauth-refresh：輪替後 access token 未落盤；input-translation：無 `emitPrepareUserInput`）。`wc -l patches/checks/*.ts` = 554 行。
- 筆記存檔檢查（本人 2026-11-13 要求）：拿掉「登記過的編號不能刪」與「superseded 要寫取代者」；live 外掛改後同步 repo 副本，throwaway 測試 5 種情境符合預期；重開 omp 後生效。
- 計時（main，先 `rm -rf /var/tmp/omp-upgrade-18.20.0` 從零跑）：`bash patches/upgrade.sh 18.20.0` exit 0，總計 91 秒；a 0s、b 81s（`bun install`）、c 2s、d 1s、e 0s、f 4s、g 3s。`candidate_tree_sha256` = `c44921d6f845…`，與已安裝 release 相同；冒煙 `status=PASS`；`checks: 7 passed`。改成零 fuzz 後重跑：18 個補丁全部套上，結果相同。
- 故障對照：ovnfs checkout 裡改壞 0098、0103 各一行上下文。原本 `apply.sh` 用預設 fuzz 2，照樣套上、exit 0（漏抓；舊流程靠已刪的 replay 驗證抓 fuzz）→ main 在 `apply.sh` 6 處 `patch` 加 `--fuzz=0`。重跑：exit 1，印出兩行 `CONFLICT`（0098、0103）＋ `nothing was installed`。
- 行數：`ls patches | grep -c '^verify-'` = 0；`wc -l patches/checks/* patches/smoke/*` = 853（checks 554＋smoke 299）。流程工具（不算檢查）：apply.sh 794、upgrade.sh 246、publish-release.py 341。
- 補丁不變：`diff -rq` 安裝版 ledger 的 `.18.20.0-families` 與 repo，只差已刪的 `approvals.json`；manifest 內容相同。
- 發布：暫存 HOME 跑 `publish-release.py prepare` exit 0，ledger 2.4 MB、不含 `.retired`（原 444 MB）。`versions.json` = `{"supported":["18.20.0"]}`。文件：PATCHES.md 83 行、DEPLOYMENT-RUNBOOK.md 53 行、AGENTS.md 50 行（main 補零 fuzz 與兩處用語）。
- 0105（UsageSlim 子代理，main 重跑確認）：改動 576 → 434 行（81 → 68 段，同 30 檔）；舊檔移到 `.retired/11-13-18.20.0-small-patches/`；0090 的 4 處 `invalidateReport` 改成原版等價寫法。main `bash patches/upgrade.sh 18.20.0` exit 0：`applied: 13 patch file(s)`、`bun build ok`、冒煙 `status=PASS`、`checks: 7 passed`；`--print-capabilities` = 33。子代理用舊狀態列 gate 一次性對照：只查目前 provider、跨 worker／broker 保持、Anthropic 60 秒限頻、50 秒重繪 TTL、in-flight 防護全部通過；0026／0030 的身分鍵與 baseURL 統一腿如預期失敗。未安裝。

## 紀錄
- 2026-11-13 建立
- 2026-11-13 本人改方向：補丁不刪，只減檢查、優化流程；檢查上限改 1,000 行
- 2026-11-13 依文字計畫開工
- 2026-11-13 開始實作
- 2026-11-13 RESUME → 驗收全部完成；待本人看結果後 done（不產 oil-diff 報告）。下次升級：bash patches/upgra…
- 2026-11-13 RESUME → 全部驗收完成（含退役 5 個、0105 精簡）；未安裝，下次升級生效。待本人決定 commit 與結案（建議 done…
