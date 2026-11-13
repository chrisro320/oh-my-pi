---
title: OMP 18.20.0 升級（計畫與實作同一任務）
status: halted
created: 2026-11-13
from: 11-09-omp-18186-upgrade
base_commit: 0673dfe689ac7fe19381e2471737a622e8ff6aba
halt_at: 18.20.0 已發布安裝（release 18.20.0-c44921d6f845-50ea7524-2fa23fe6），待本人重開
halt_reason: 流程本身被本人判定有重大問題；剩餘的筆記檢查清理、全量檢查、PATCHES 摘要由 11-13-omp-upgrade-redo 取代，資料庫備份併入該任務的待答題
---
RESUME: （告一段落）

- [ ] 暫停

## 目標
先拿掉不再需要的客製（本人，2026-11-13），再把正在用的客製 omp 18.18.6 升到上游 18.20.0（目前最新）：留下的自訂功能都還在，prompt cache 前綴、壓縮鏈、Anthropic OAuth 不被破壞；上游新功能預設採用。版本登記輪替為 18.18.6、18.20.0。

## 驗收
- [ ] 🎯 退役讓這次升級實際變輕：本人確認的退役項目不進 18.20.0 計畫（補丁 hunk、能力、專屬 gate、companion 清單），列出退役前後的 family／hunk／gate／companion 數與 18.20.0 要改寫的處數；若 native overlay 退役，候選版用上游原版 native addon，不再需要 Rust 建置
- [ ] 🎯 候選版在 18.20.0 上，所有保留能力的 gate 在 `bwrap --unshare-net`、私有 HOME 下單批 PASS（全量批次最多兩次：首次組裝、最終驗收），runtime 雜湊不變；完整 oracle（fuzz-0 重放、候選摘要、還原、二次重放）PASS；18.18.6 穩定版同一批也 PASS
- [ ] 🎯 候選 release 的安裝路徑 smoke（`--version`、read 工具、native IPC、gallery）全數 PASS，native 驗證 PASS（overlay 或上游原版，依退役結果），在私有 HOME 實際啟動
- [ ] 版本輪替一次完成：`versions.json` = 18.18.6、18.20.0；18.18.0 的計畫、補丁、專屬 gate 移入 `patches/.retired/`；只為 18.18.0 存在的 `since()` 分支刪除；版本字面檢查 0 違規、gate 覆蓋檢查 0 差異
- [ ] 無法原樣套用的補丁組（`research/baseline.md`）重寫並接受；能原樣套用的逐組做語意檢查，被上游改動打破或已被上游取代的有重寫、gate 或改列上游採用
- [ ] 上游風險逐條處理（`research/upstream-risks.md`）：各有負責的 gate 或明說不影響的理由
- [ ] Antigravity 照上游恢復：18.20.0 候選版上 `google-antigravity` 不再被暫停（已存登入可用、新登入前出現警告），0014／0054 不回來
- [ ] 外掛在 18.20.0 載入 PASS；companion 位元組清單更新；背景執行緒雙模式下受影響 gate PASS
- [ ] 每個重寫段結束有 `reviewer` 定點審查；總審查無未解決的可行動問題；`patches/PATCHES.md` 改成描述 18.18.6（已安裝）與 18.20.0（候選）
- [ ] 全程沒有對真實 API 發出請求，沒有改動正在使用的 omp、DB、憑證與 cache（Q3 核准的安裝步驟除外）
- [ ] rollover 後已用中途顯示（`write out://`）回覆過的插話不再被補回成新插話（本人 2026-11-13 核准，只修 18.20.0）：新 gate 腿 PASS、拿掉判定的突變轉紅、未回覆照舊逐位元組相同
- [ ] 候選版在 `task.steps` 開啟時，0101 子代理暖重啟仍正確：中斷的多步驟派工重啟後拿到剩下的步驟，不是舊的單一指令（gate 腿＋突變）

## 做法
執行方式：混合。main 整合、每段結束跑受影響 gate 並記證據；補丁照 `plan.tsv` 鏈順序一段一段交棒（同一時間只有一個 worker 動重寫工作區），機械段用 `task`，語意難段直接用 `taskex`；不碰重寫工作區的工作（native overlay、外掛載入）平行；每段結束 `reviewer` 定點審查，最後總審查。

沿用（DECISIONS「升級與版本支援」「發布與退回」）：預設採用上游新功能；兩版規則（加新版同時退役最舊）；不打真實 API；`taskex` 同時最多 2 個；安裝／發布另經核准。

已決定（本人 2026-11-13）：
- 退役清單定案：`research/retire-inventory.md`（本人勾選＋指定 Devin 整組、0050）；`cache-prefix-audit` 保留。0033／0081 只退 cache 半，`usage` 段格式保留（main 更正盤點遺漏，狀態列外觀不變）
- 本人說「繼續」，其餘題目採建議值：退役只從 18.20.0 計畫拿掉（18.18.6 不動，companion 在安裝時才從正式目錄移除）；17 GB `payloads` 存檔不動；Trellis 程式維持另案 `11-11-trellis-code-retire`；目標 18.20.0；Antigravity 照上游恢復；做到候選版就停，安裝另等核准
- worker 共用說明：`research/brief-common.md`

階段：
- M0a 版本輪替＋退役後 families：釘 18.20.0 tarball 雜湊與 tag commit；`versions.json` = 18.18.6、18.20.0；18.18.0 計畫、native 配方、專屬 gate 移入 `.retired/`；從 18.18.6 建 `.18.20.0-families/`（整組退役的不帶、0057 與 status-accounting cache 半拿掉 hunk）；改寫 rebase 工具到 18.20.0；重放得到實際改寫清單（0083、0092 keepalive 留給 R 段）
- M0b gate／companion 依計畫選取：共用 gate 的退役腿只對帶該能力的計畫跑；companion canonical 依計畫（18.18.6 15 個、18.20.0 9 個）；18.20.0 無 native overlay；靜態檢查
- R 補丁重寫（照鏈順序）；能原樣套用的各組做語意檢查
- S 上游風險：逐條對應 gate 或寫明不影響
- M7 外掛載入、native（上游原版）、smoke 工具（與 R 平行）；M6 背景執行緒雙模式
- M8 總驗收：完整 oracle、兩版全量 gate 批次、`reviewer`；PATCHES.md、runbook 更新
- M9 停在候選版，安裝另等核准；安裝 18.20.0 時一併在 `~/.omp/agent/config.yml` 的 `task:` 開 `steps: true`、`autoParallel: on`（本人 2026-11-13）

## 分工
| 切片 | 職責 | 代理 | 驗收 |
|---|---|---|---|
| M0a | 版本輪替、退役後 families、釘版、rebase 工具、重放 | `task`（pool `m0a-rotate`） | 🎯 退役變輕、版本輪替 |
| M0b | gate／companion 依計畫選取、native 無 overlay、PATCHES.md、靜態檢查 | `task`（pool `m0b-gates`） | 🎯 退役變輕、版本輪替 |
| R1 | 鏈 1–3：status-accounting（接受）、usage-pipeline（3 處＋接上游 `apiKey`／`usesRequestKey`）、image-budget（`rules.json` 重生） | `taskex`（額度與憑證語意） | 補丁重寫 |
| R2 | 鏈 4–8：persistent-prefix-resume（拿掉 0083、改寫 #28）、0046、0069、0074（逐腿判定上游 #18869）、image-display | `taskex` | 補丁重寫、上游風險 |
| R3 | 鏈 9：input-translation | `task`，失敗兩次升 `taskex` | 補丁重寫 |
| R4 | 鏈 10：compaction（prepare／snapcompact 兩階段） | `taskex` | 補丁重寫、上游風險 |
| R5 | 鏈 11–18：0090（`apiKey` 契約）、0092（拿掉 keepalive），接著 0094、0098、0099、0101、0103、0104 語意檢查（原 R6 併入，少一次交接；本人 2026-11-13 問為何較慢後調整） | `taskex` | 補丁重寫、上游風險 |
| S | Antigravity 照上游的離線證據（`task`，pool `s-antigravity`，與 R3 平行）；其餘上游風險、只因上游重構而壞的 gate 改寫 | `task` | Antigravity、上游風險 |
| M6、M7 | 背景執行緒、外掛載入、native、smoke；smoke 與雙模式指令先備妥（pool `m7-prep`，與 R3 平行） | `task` | 外掛、🎯 smoke |
| 段審查 | 高風險段逐段審（M0a、M0b、R1、R2、R4、R5），與下一段平行；R3、R6 低風險併入 M8 總審查（本人 2026-11-13 問逐段審是否合理後調整） | `reviewer` | 審查 |
| M8 | oracle、全量批次、總審查 | main＋`reviewer` | 🎯 gate |
| 👤 安裝 | 核准安裝（Q3） | 使用者 | 不改動執行環境 |

## 證據
- 2026-11-13 規劃前量測（`research/baseline.md`，`research/drift-replay.py`）：fuzz-0 鏈式重放 18.18.6 對照 0/24 組、0/1183 處；18.19.0 10/24 組、36 處；18.20.0 11/24 組、40 處（其中 11 處是 `.d.ts`）；上游風險對照（`research/upstream-risks.md`）；Antigravity 18.18.7 起只在新登入前警告，已存登入在新版恢復可用（`pi-catalog/src/compat/types.ts:587` 註解、`rules.json` 無 `disabled`）；#18483／PR #18484 仍 OPEN
- 2026-11-13 上游漂移地圖（`scout`，`research/s-upstream-drift.md`）：0083 的 `task`／`eval` 工具說明凍結已由上游 #18732 做掉（main 以 tarball 複驗：18.20.0 `session-tools.ts:379` `perCallModelAdvertisement`、`task/index.ts:881` `advertisedPerCallModel`）→ 前綴組 16 處中 10 處直接拿掉；compaction 風險最高（`compaction.prepare`／snapcompact 單次掃描／`session.rewrite`）；0090、usage-pipeline 要接上游新的 `OAuthAccessResolution.apiKey`（main 複驗 18.20.0 `pi-ai/src/auth/types.ts:615`）；0074、0101 部分已由上游修正，逐腿判定
- 2026-11-13 外掛早期相容（`task`，`research/m7-companions-early.md`）：原版 18.20.0 私有沙箱載入 9 個保留外掛，8 個綁定成功、`input-translator` 依設計等 0082 補丁（換上 stub 後綁定成功）；型別檢查 18.20.0 與 18.18.6 同為 23 個既有缺口、差異 0；上游原版 native addon modern／baseline 皆可載入（main 複驗 sha256 `c3ba6d66…`／`f8340272…`）；不需改外掛。另見：`magic-commands`、`context-notes-save-gate` 正式副本比 repo 鏡像多既有內容（DECISIONS 已定保留正式副本）
- 2026-11-13 M0a（`task`，`research/m0a-rotate.md`、`m0a-chain-classification.md`）：26/26 tarball sha512 與 registry 相符、tag `c3089702…` 確認；`versions.json` = 18.18.6、18.20.0，18.18.0 的 32 個檔移入 `.retired/11-13-pre-18.20.0-plans/`；18.20.0 計畫 18 組／41 能力（34 本機＋7 採用）／950 處 hunk／58 gate（18.18.6 為 24／54／1183／68）；0081 保留 usage 格式半、0033 退役；18.18.6 `--verify-rollups` PASS。main 複驗：`OMP_PATCH_VERSION=18.18.0` exit 2；用 HEAD 的 ovnfs checkout 比對 18.18.6 `--print-plan/--print-capabilities/--print-gates` 三者 sha256 相同（`fde35e5a…`／`30f0ea7f…`／`f65d3049…`）；hunk 數 950／1183、gate 數 58／68 重算相符。rebase 合併試算 11 組乾淨、7 組衝突
- 2026-11-13 M0b（`task`，`research/m0b-gates.md`）：companion 依計畫（18.18.6 15 個、18.20.0 9 個），正式目錄殘留退役外掛時 `apply` exit 2；共用 gate 的退役腿依計畫跳過並回報 SKIP；`verify-native-overlay.py --upstream` 比對上游原版 addon（對 18.18.6 addon 會失敗，非空轉）；PATCHES.md 改寫為 18.18.6 已安裝＋18.20.0 候選；runbook 補 native 與 companion 步驟。main 複驗：18.18.6 三份清單 sha256 仍為 `fde35e5a`／`30f0ea7f`／`f65d3049`；18.20.0 gate 57；`verify-gate-coverage.py` 兩版 0 差異；版本字面 0；18.18.6 `--verify-rollups` PASS（candidate `cf759d13…`，zero_fuzz／reverse／second replay 皆 true）
- 2026-11-13 main 修 `research/rebase-families-18.20.0.py` `export`：保留工具不推導的 manifest 欄位（`companions`、`retired_companions`、`native`）（M0a 審查第 1 項）；`py_compile` 通過
- 2026-11-13 R1（`taskex`，`research/r1-usage.md`、`r1-report.md`）：家族 1–3 接受；status-accounting 3 處（只剩 usage 格式）、usage-pipeline 79 處（保留上游 resolver 優先序與 `usesRequestKey`、帳號 `apiKey`；0031 的 provider-set 程式從退役 0095 搬入，60 行逐一登記）、image-budget 2 處（無 0057）；gate 18.20.0 5/5、18.18.6 6/6 PASS，8 個突變對照轉紅。發現並修好 rebase 工具漏洞（會把同族已退役 hunk 帶回）：改為只合併窄化 seed，`accept`／`check`／`export` 逐行稽核，工具測試 8/8。main 複驗：測試 8/8 OK；`check` → audit PASS、accepted 3、replay_equals_work true（digest `43f46fd4…`）
- 2026-11-13 M0b 審查（`reviewer`，`research/m0b-review.md`）8 項 → 修正（`task`，`research/m0b-fix.md`）：Devin／0095 退役後殘留的型別探測與 producer 腿改依計畫跳過；worker 鏡像檢查拆成獨立保留腿；native `--upstream` 必須 modern＋baseline 兩項齊全（7 個負向案例 exit 1）；覆蓋檢查每個登記版本恰一張表（缺／重複皆 exit 1）；runbook 改為安裝時把 7 個退役外掛＋`engram.ts` **搬到**備份目錄、失敗或回退時搬回（假 HOME 演練 exit 0）。每項皆有突變對照轉紅。main 複驗：coverage 兩版 0 差異、版本字面 0、18.18.6 三份清單 sha256 未變
- 2026-11-13 R1 審查（`reviewer`，`research/r1-review.md`）5 項：P1 稽核把 seed 內殘留的已退役碼（0083、0010／keepalive）也算合法 → 交 R2 加「退役符號黑名單」或窄化 seed；P2 `baseUrlTable` 只序列化單一 provider（自訂 LiteLLM alias 拿不到 URL）→ R2 後以 `amend` 修家族 2（`auth-remote.ts` 要在 0090 接受前改）；P2 兩條 gate 腿沒打到真正行為 → `task`（pool `r1-fix-gates`）；P2 `line_key` 不綁位置 → R2 後修工具
- 2026-11-13 R1 gate 補強（`task`，`research/r1-fix-gates.md`）：重置同意改走真正的 sweep（5h／weekly／Fable × 三種同意 = 9 例）；帳號釘選請求實際打到離線 transport，驗證送出的是結構化 `apiKey`。18.20.0、18.18.6 皆 PASS；3 個突變對照（Fable 對錯設定、Fable 被刪、消費端改送 access token）全部轉紅
- 2026-11-13 R2（`taskex`，`research/r2-prefix.md`、`r2-report.md`）：家族 4–8 接受（226 → 198 處）；0083 自訂廣告持久化全刪、改用上游凍結的 `PromptSurface`，只留 agents／`evalToolNames` journal；0074 的線上斷點收斂保留（原版 18.20.0 實測斷點 `[]/[]`、接受後 `[0]/[1,2]`），原始請求存檔模組整個刪除（10 種請求情境都不產生 `payloads/`）；工具加退役符號黑名單（0083、0010 耦合、0074 存檔），測試 12/12。15 個相關 gate 在 18.20.0、18.18.6 皆 PASS。main 複驗：`check` accepted 8、replay_equals_work true（`df536e2b…`）；測試 OK；候選樹 src 內無 `OMP_PAYLOAD_ARCHIVE_OFF`（剩下的 `anthropic-wire` 字樣是上游模組名）
- 2026-11-13 R2 審查（`reviewer`，`research/r2-review.md`＋訊息補充）：P1 退役 0083 也拿掉「重開舊對話沿用 task／eval 角色清單」，改角色後重開會重建一次 cache → 以 `ask` 詢問本人，逾時採預選 A（照上游、不保留），寫入 DECISIONS 退役與保留能力；P2 0074 在「早期 per-call 投影每次變動＋其後超過 20 個 block」時沒有 volatile 之前的錨點 → r2-fix；P2 退役符號黑名單只查擁有該符號的家族 → r2-fix；請求本文落盤範圍界定為已退役的逐請求存檔，上游 400／413 與 `PI_REQ_DEBUG` 傾印不在範圍（寫入 DECISIONS）
- 2026-11-13 R1 狀態修正（`taskex`，`research/r1-fix-state.md`、`r1-fix-state-report.md`）：工具 seed 比對改綁 hunk 位置（錯位、歧義、重疊都要明確登記），測試 16/16，回到舊比對時錯位測試轉紅；家族 2 `baseUrlTable` 改為展開所有 `providers`（79 → 81 處），新增 worker 冷啟動自訂 alias 的 URL 腿，18.20.0 PASS、18.18.6 以 `since("18.20.0")` 跳過（舊版本來就有此限制），突變（只展開單一 provider）轉紅。main 複驗：測試 OK；`check` accepted 8、replay_equals_work true（`5dbca765…`）
- 2026-11-13 R2 修正（`taskex`，`research/r2-fix.md`、`r2-fix-report.md`）：0074 保留 volatile 之前的可快取錨點（變動投影情境斷點 `[1,4]`→`[1,6]`，穩定投影仍 `[0]`→`[1,2]`，4 斷點上限不變），移除新錨點迴圈或只對 API-key 關閉皆轉紅；退役符號黑名單改為每個家族都查（含登記過的 resolution），工具測試 17/17；角色清單跨重開的腿在 18.20.0 明確顯示 SKIP 與 DECISIONS 理由。18.18.6 本來就缺這個錨點，新腿以 `since("18.20.0")` 跳過。main 複驗：測試 OK；`check` accepted 8、replay_equals_work true（`a7640058…`）
- 2026-11-13 Antigravity 離線證據（`task`，`research/s-antigravity.md`、`s-antigravity-evidence.ts/.json`）：18.20.0 未暫停、合成的已存登入可用、請求送到攔截的離線 transport；新登入先出現上游警告，答 no 取消、答 yes 才進授權頁（停在交換前）；18.18.6 對照為 `ProviderDisabledError`；0014／0054 不存在（id 非決定性、信封為上游形狀）。main 複驗 JSON：p1–p4 皆 PASS、exit 0（11／12／8／19 項）
- 2026-11-13 smoke 準備（`task`，`research/m7-prep.md`）：`patches/smoke/` 改為依計畫判斷（cache_turn、payload-archive、native 釘選）；18.18.6 私有 runtime smoke 6/6 PASS、斷言與上次接受的收據相同（main 複驗 receipt status PASS、6 項 exit 0）；原版 18.20.0 只有依補丁的兩項失敗（預期）。發現 `verify-native-dialog-lifecycle.ts` 有兩條 0050 專屬腿 → 已併入 R5；`run-worker-runtime-controls.py` 尚未依計畫篩選 → M6 前要處理
- 2026-11-13 R3（`task`，`research/r3-input.md`、`r3-input-report.md`）：家族 9 接受（212 處、44 路徑不變），10 個衝突只去掉 18.18.6 的 0010 背景行、保留上游新增（`display`、`hasPendingSubmission`、ask 選項備註等）；18.20.0 選取 gate 中 input-translation 腿全過（`verify-extensions-load-18180` 剩 0092 的 `cache_warming_result` 待 R5），18.18.6 3/3 PASS；`input-translator` 外掛在候選快照上綁定成功（原版 18.20.0 依設計拒絕）。main 複驗：`check` accepted 9、replay_equals_work true（`9d4e4acd…`）；工作樹 src 內無 0010 識別字
- 2026-11-13 M6 前置（`task`，`patches/run-worker-runtime-controls.py`）：突變對照改為依計畫篩選，缺能力的列 SKIP 並寫明原因、全跳過即失敗。修改前在 18.18.6 候選上其實跑不完（Devin 目標檔不存在而中斷、Q7 抓不到）；修改後 18.18.6 17 項全紅（應紅）、1 項 SKIP（計畫沒有 0071）；18.20.0 選 11/18，其餘 7 項因退役 SKIP。main 複驗 receipt：18.18.6 PASS 17、SKIP 1；18.20.0 列表 11 執行、7 SKIP。Q7 的判定文字由 `900` 改為路由自身斷言，留給 M8 總審查確認
- 2026-11-13 R4（`taskex`，`research/r4-report.md`）：家族 10 接受（185 → 186 處、29 路徑，8 個能力全保留，手寫解決 11 行、退役符號 0）；上游 `compaction.prepare`、snapcompact 單次掃描、`session.rewrite` 原樣保留（我們的補丁本來就沒有這三段，不需刪重複實作）；改 4 支 gate 改看上游階段名稱與 displayText 不進摘要。18.20.0 到第 10 組：11 支 gate PASS，另一支 thread-isolation 的 8 條壓縮腿 PASS、warm-replay 等 0092（R5 第 5 項）；18.18.6 12 支全 PASS；6 個突變對照全紅。main 複驗：`check` accepted 10、replay_equals_work true（`4220813c…`）；收據 repaired／stable 皆 PASS
- 2026-11-13 R4 審查（`reviewer`，`research/r4-review.md`）：上游三個壓縮階段、Codex 鏈、lane trace、live-chain 摘要、displayText 不外流、退役識別字皆無問題；3 個 P2：(1) `requestPurpose: "side"` 標記在 18.20.0 已無任何讀取者（main 查證：上游原版 0 處、through-10 快照無 `anthropic-request-audit.ts`）→ 連同 0092／0094 的同類標記與型別一併拿掉，交 R5 第 7 項；(2) 提示中途取消後仍可能送出筆記 → R5 第 8 項（`amend --propagate` 修家族 10）；(3) snapcompact 讓出事件迴圈的 gate 用 microtask 證明不夠 → 另派 `task`（pool `r4-gate-fix`）。修正併入 R5 審查複查
- 2026-11-13 R4 gate 修正（`task`，`research/r4-gate-fix.md`）：`verify-snapcompact-frame-reprice.ts` 改用 `setImmediate` 證明掃描與繪製之間真的讓出事件迴圈（實測 Bun 中 `setTimeout(0)` 分不出差別）；18.20.0 到第 10 組 PASS、18.18.6 PASS、兩支 runtime 雜湊不變；改成 microtask 或拿掉讓出都在同一斷言轉紅。main 複驗 log：候選 4 條 PASS、兩個突變都是 `snapcompact render must follow a preflight event-loop yield`；突變副本已刪
- 2026-11-13 R5（`taskex`，`research/r5-report.md`）：家族 11–18 接受（尾段 247 → 239 處；全鏈 920 處）；0090 接上游 OAuth `apiKey`（主執行緒與 worker 兩條取用路徑都有紅對照）；0092 拿掉 keepalive、保留預熱／recap／壓縮擁有權；0099 退避階梯以 `delayMs` 驗證；0101 只留上游仍會丟的保證（原版反例 `r5-pristine-revival.json`）；0104 加入 `write out://` 判定（19 條腿）；R4 兩項修正以 `amend --propagate` 套入（`requestPurpose` 全拿掉、取消後不送筆記）；`task.steps` 中斷後暖重啟拿到剩下步驟 PASS；autoParallel 的程式路徑沒有任何家族碰到。候選與穩定各 17 支選取 gate PASS，工具測試 19/19。main 複驗：`check` accepted 18、replay_equals_work true（`ec340197…`）；工作樹 src 內 `requestPurpose`／0010 識別字 0 處
- 2026-11-13 R5 審查（`reviewer`，`research/r5-review.md`）：0090、0092、0094、0098、0099、0101（含 `task.steps`）、0103、0104 的 `write out://` 判定、R4 兩項修正與 snapcompact gate 修正皆無問題；2 個 P2 都是拿掉 0010 時一併丟失的「這次提示／對話是否還有效」檢查：(1) 回復到原本模型時，等待憑證期間被取消或換模型，仍會改回模型並記到錯的對話；(2) IRC 喚醒在等待 work-pool 重建期間若已 `/new` 或換對話，仍會送筆記並在新對話開一輪。18.18.6 兩處都有檢查 → 交 `taskex`（pool `r5-fix`），以 `amend --propagate` 補回、不帶回 0010
- 2026-11-13 M6／M7 候選版首輪（`task`，`research/m67-candidate.md`，候選 `r5-through18`、runtime `18c27241…` 前後不變）：背景執行緒矩陣 58 格 54 PASS，主執行緒 29/29 全過；worker 模式 4 格 FAIL：3 支 gate 內建的突變對照進不到 worker（正向腿全過），另有 `task.steps` 暖重啟腿逾時 → 交 `taskex`（pool `m6-fix`）查。強制放置對照 29/29 拒絕；runtime 對照 11 執行／7 SKIP，符合設計。smoke 6 項中 5 項 PASS（`native-dialog` 已過），`bound-controller` 失敗是因為尚未匯出補丁（10 組仍是種子位元組），匯出後重跑；9 個外掛全部綁定、載入錯誤 0。main 複驗矩陣收據：58 格、4 格 FAIL 與報告一致
- 2026-11-13 R5 修正（`taskex`，`research/r5-fix-report.md`）：補回兩處「還有效嗎」檢查：回復原模型時帶入提示的有效性判斷，並在寫入前確認模型沒被換掉；IRC 喚醒在 work-pool 重建後重新確認對話，換了對話就丟棄、同對話被取代就暫存，不送筆記也不開新一輪。以 `amend --propagate` 修 `family-persistent-prefix-resume`（`turn-recovery.ts`）與 `family-compaction`（`agent-session.ts`），0010 未帶回。`verify-context-notes-append-projection.ts` 新增 8 條競態腿，候選 23/23 PASS；18.18.6 20/20，其中兩條「只換模型」腿 SKIP，因為舊版本來就有此限制。3 個拿掉檢查的突變對照讓 8 條腿全紅。暖重啟 13/13、rollover 19/19、外掛 8/8、thread 隔離 9/9 皆 PASS。新 runtime `r5fix-through18`（`5bd58d7e…`）。main 複驗：`check` accepted 18、replay_equals_work true（`346b3aba…`）；工作樹 src 內 0010／`requestPurpose` 識別字 0 處；已請 R5 審查者定點複查
- 2026-11-13 R5 修正複查（`reviewer` 定點）：原 2 項關閉；修正本身帶出 2 個新 P2：(1) 換對話時，若 `session_before_switch` 掛鉤還在等，IRC 喚醒會暫存、立刻又被喚醒，形成無限迴圈卡住整個對話；(2) 沒有選模型的對話，每次提示都被當成「已被取代」，看不到原本的「尚未選模型」提示 → 交回同一位 `taskex`（`r5-fix-1`）修第 2 輪
- 2026-11-13 匯出與 oracle（main，第一次，對 `346b3aba…`；第 2 輪修正後要重匯出）：匯出前副本 `/var/tmp/omp-18200/families-before-export`；`export` audit PASS；`replay` 18/18 套上、0 失敗 hunk、0 殘留；`verify-release-family-plan.py` 18.20.0 PASS（18 族／41 能力，fuzz 0、可還原、二次重放相同，候選 `346b3aba…`），18.18.6 PASS（24 族／54 能力，候選 `cf759d13…`＝已安裝版）；`apply.sh --verify-rollups` 18.20.0 exit 0；`release_approvals.py` 兩版 exit 0；`verify-gate-coverage.py` 41／54 列 0 差異；版本字面 0
- 2026-11-13 smoke（main，`research/m8-smoke-18.20.0.json`、`m8-smoke-18.18.6.json`）：匯出後 `bound-controller` 轉為 PASS；`native-dialog` 原本因 0050 腿印 `SKIP` 而判失敗 → `patches/smoke/run-sandbox-smoke.py` 改為只接受「計畫確實沒有該能力」的 `SKIP`，且至少要有一條 PASS（對照：計畫含 0050 時同樣輸出判失敗）。候選 `r5fix-through18` 6/6 PASS、18.18.6 6/6 PASS，凍結雜湊不變
- 2026-11-13 M6 修正（`taskex`，`research/m6-fix-report.md`）：3 支 gate 的突變對照進不到 worker 是舊限制（18.18.6 worker 模式同樣失敗：worker 啟動時先載入模組，gate 後掛的 `Bun.plugin` 來不及），改成先在拋棄式 runtime 副本上注入錯誤再啟動；`task.steps` 暖重啟逾時是測試替身的問題（記錄器被遞迴序列化而堆疊溢位），不是產品錯誤，修正後主執行緒／worker 各約 75 ms 完成，拿掉 steps 的突變兩種模式都轉紅。4 支 gate × 候選／穩定 × 兩種模式共 16 格 PASS（`research/m6-fix-accepted-cells.json`），132 個突變觀察皆被拒絕。main 複驗收據：16 格 exit 0。附註：第一份候選 /tmp 副本有一個 native addon 位元組不同（原因未明，已回報），該批結果作廢並以雜湊相符的新副本重跑
- 2026-11-13 PATCHES.md（`task`，只改 `patches/PATCHES.md`）：數字全取自匯出的計畫與 `--print-*`：18.20.0 為 18 族、41 能力（34 本機＋7 上游採用）、57 gate、9 外掛；18.18.6 為 24 族、54 能力、68 gate、15 外掛。hunk 由 1183 降到 928（文件原寫 950，重新點數後更正；persistent-prefix-resume 168→147、0092 53→51）。改正 0095／`requestPurpose` 的說法；補上 0104 的 `write out://`、0101 的 `task.steps`、0103 的 0050 腿依計畫跳過、R5 修正補回的檢查，以及 snapcompact 與 worker 對照、smoke `SKIP` 規則的說明。`verify-gate-coverage.py` 與版本字面檢查 exit 0。候選摘要目前寫 `346b3aba…`，第 2 輪修正重匯出後要更新
- 2026-11-13 R5 修正第 2 輪（`taskex` `r5-fix-1`，`research/r5-fix-report.md` 的 fix 2 段）：換對話時，IRC 喚醒先等換完再確認一次，不再無限迴圈；兩邊都沒選模型時視為「沒變」，會照常出現「尚未選模型」提示。附「每個等待點可能插進來的狀況 → 對應測試」對照表。筆記 gate 在 worker 模式卡住，查明是測試替身問題（舊版與修正前同樣卡），已一併修好。筆記 gate 候選 28/28、穩定 21/21，主執行緒與 worker 兩種模式都通過；突變對照轉紅（喚醒次數 9≠1、缺模型提示）。選取 gate 兩版 5/5。main 複驗：`check` accepted 18、replay_equals_work true（`639d9a47…`）；0010／`requestPurpose` 識別字 0 處；已請審查者定點複查
- 2026-11-13 重新匯出與 oracle（main，候選 `639d9a47…`）：`export` OK；`replay` 18/18、0 失敗 hunk、0 殘留；`verify-release-family-plan.py` 18.20.0 PASS（18 族／41 能力，fuzz 0、可還原、二次重放相同）、18.18.6 PASS（`cf759d13…`）；`--verify-rollups` exit 0；`release_approvals.py` 兩版 exit 0；gate 覆蓋 41／54 列 0 差異；版本字面 0
- 2026-11-13 全量 gate 第 1 批（main，`run-gates.py` 全選單，`bwrap --unshare-net`，收據 `/var/tmp/omp-18200/m8-full1-18.20.0.json`、`m8-full1-18.18.6.json`）：18.18.6 穩定版 68/68 PASS；18.20.0 候選（`r5fix2-through18`）56/57，唯一紅燈是 `verify-provider-registry-lazy` 仍以已退役的 `anthropic-request-audit.ts` 當「載入補過的 anthropic」的標記 → 交 `task`（pool `lazy-gate-fix`）改用 18.20.0 仍保留的標記；兩邊 runtime 雜湊不變
- 2026-11-13 R5 修正第 2 輪複查（`reviewer` 定點）：原兩項（換對話無限迴圈、沒選模型）關閉；同一個新等待點再找出 2 個 P2：(1) 換對話期間被暫存的待送訊息，換完後會被放回「新」對話；(2) 等換對話時若 work-pool 又開始重建（含換對話剛結束又排進另一個），喚醒沒有重新等，會用舊的派工說明送出。依升級規則（`taskex` 兩輪修正都帶出新問題）由 main 接手第 3 輪
- 2026-11-13 R5 修正第 3 輪（main 接手產品修正，gate 腿交 `taskex` pool `r5-fix3-legs`）：`#wakeForIrc` 等完換對話後，重新確認 work-pool 重建與換對話兩道關卡都沒變才送出（關卡有變就再等一次）；喚醒暫存的待送訊息只放回原本那個對話：換對話若還沒結束就等它結束，換成新對話就丟棄，但一律解除暫存。以 `amend --family family-compaction --propagate` 套入（傳到 0090、0092），兩族皆 `record-resolution`；`check` accepted 18、replay_equals_work true（`6208046b…`）；與第 2 輪的差異只有 `agent-session.ts`。新 runtime `r5fix3-through18`（只換這一個檔，內容與 work 相同）
- 2026-11-13 第 3 輪審查（`reviewer` 新開 `r5-fix3-review`）：兩道關卡重新確認的部分關閉；但我把「放回待送訊息」延到換對話結束後再做，帶出 4 個 P2（新對話提交後失敗時仍放回、後續喚醒吃掉被擋的訊息、放回後沒有再排出、丟棄時沒釋放 TTSR 保留）→ main 改回「在 `#endInFlight` 前同步放回、只放回同一個對話，否則丟棄並釋放 TTSR 保留」，曾試以 session 檔案判斷但 `fork()`／磁碟錯誤換檔也會換檔名而作罷。`check` accepted 18、replay_equals_work true（`31b30495…`）；runtime `r5fix3-through18` 已同步。gate 腿（`taskex` `r5-fix3-legs-1`，`research/r5-fix3-report.md`）在舊版上 10/10 兩模式 PASS、5 個突變全紅，已請它在新版上重跑並補「已送出的喚醒在掛鉤等待中結束」的順序；新審查者複查中（`r5-fix3-recheck`）
- 2026-11-13 第 3 輪複查（`reviewer` `r5-fix3-recheck-1`）：先前 4 項中 3 項關閉；另找出 2 個 P2：(1) `/new` 在清空 agent 之後、更新對話代號之前失敗時，舊的待送訊息與 IRC 記錄仍可能落進新對話；(2) 已被取消的喚醒還在等新的重建，後續喚醒可能先送出並吃掉被擋的訊息 → main 再修：新增 `#agentResetEpoch`（在 `newSession()` 清空 agent 當下就加一），喚醒以「已釋放／對話代號／清空代號」三者判斷是否被取代；被取代的喚醒不再等新的重建，立刻收尾放回訊息。`check` accepted 18、replay_equals_work true（`ec5adc92…`）；runtime 已同步；gate 腿與複查進行中
- 2026-11-13 第 3 輪再複查：清空代號（`#agentResetEpoch`）一項關閉；「已在等新重建時才被取消」的時序仍可讓後續喚醒先送出 → main 第三次修：新增 `#ircWakesHoldingFollowUps` 計數，有其他喚醒還握著被擋的訊息時，後續喚醒改為暫存記錄，等握有者收尾放回訊息後，由既有的排出流程喚醒。`check` accepted 18、replay_equals_work true（`c53e42e8…`）；runtime 已同步；gate 腿與複查進行中
- 2026-11-13 第 4 次複查：「後續喚醒先送出」關閉；另找出 1 個 P2：兩個喚醒各握一批被擋訊息時，放回順序會顛倒 → main 改為同一時間最多一個喚醒握有訊息，其他喚醒一律暫存記錄，後到的訊息留在佇列裡排在被握的那批之後。`check` accepted 18、replay_equals_work true（`74e5b34b…`）；runtime 已同步。本人問「同一處為何修 6 輪」，已說明並給 A／B／C 選項（`out://why-same-spot.md`）；本輪改請審查者一次列完所有「等待點 × 可能事件」組合，所有問題（含 P3）一次回報
- 2026-11-13 本人指出同一處修 7 輪代表做法本身有問題 → 停掉 `r5-fix3-legs-1`、`r5-fix3-recheck-1`；IRC 喚醒改回「原版 18.20.0＋18.18.6 的取代檢查＋存筆記」，拿掉這幾輪加的計數器、等待迴圈、清空代號與收尾邏輯（模型回復與排程續跑的檢查屬 18.18.6 等價，保留）。`check` accepted 18、replay_equals_work true（`c44921d6…`）；runtime 已同步。筆記 gate 15 項 FAIL：13 項測的是超出 18.18.6 的行為（待刪），`irc-pooled-rebuild-{new,switch}-session` 2 項待在 18.18.6 跑同一測試判定歸屬；等本人選擇
- 2026-11-13 本人要求 10 分鐘內直接安裝、只顧 18.20.0：匯出 18 組（`c44921d6…`）；runtime 與 work 5,929 檔逐一相同；原生模組（上游）PASS；`prepare` → `18.20.0-c44921d6f845-50ea7524-2fa23fe6`；安裝路徑冒煙 PASS（`/var/tmp/omp-18200/install/smoke.json`）；已安裝版原生模組 PASS；`publish` 完成，`omp --version` 顯示 18.20.0（需重開，舊程序 4 個）。退役外掛 7 個移到 `~/.omp/extensions-retired-18.20.0-20261113T133117Z`（含 SHA256SUMS）；`config.yml` 加 `task.steps: true`、`task.autoParallel: "on"`。未做：首次啟動前 DB 備份、筆記 gate 多餘 15 項刪除、全部 gate、最終審查、PATCHES.md 摘要更新

## 紀錄
- 2026-11-13 建立
- 2026-11-13 依文字計畫開工
- 2026-11-13 開始實作
- 2026-11-13 審查節奏調整：高風險段逐段審、R3／R6 併入總審查（理由：M0a 審查已抓 3 個 P1，但純型別／零漂移段落逐段審效益低）
- 2026-11-13 加速調整（本人問為何比上次慢）：R6 併入 R5；Antigravity 證據與 smoke／雙模式準備提前與 R3 平行；量測對照見 `research/baseline.md`（改動量 950 處／衝突 40 處，皆少於上次 1,183／66）
- 2026-11-13 本人反映 rollover 後重答已回覆的問題：原因是 0104 只認回合結束的文字回覆、不認中途顯示；本人核准 1A（只修 18.20.0）2A（只算 `write out://`），併入 R5 第 6 項
- 2026-11-13 告一段落：18.20.0 已發布安裝（release 18.20.0-c44921d6f845-50ea7524-2fa23fe6），待本人重開（原因：流程本身被本人判定有重大問題；剩餘的筆記檢查清理、全量檢查、PATCHES 摘要由 11-13-omp-upgrade-redo 取代，資料庫備份併入該任務的待答題）
