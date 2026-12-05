# 專案決策

現行選擇與理由；能力清單見 [PATCHES.md](patches/PATCHES.md)。

## 升級與版本支援
只維護升級目標版本（現為 `19.4.4`）。補丁全部保留、不刪減；升級只管三件事：補丁套得上、套完 omp 正常運作、客製功能還在。原版新版的 bug、邊界情況不主動找、不自行修；本人回報的，或代理回報且本人同意的，才修（本人 2026-11-13，2026-11-17 釐清）。
檢查程式合計 ≤ 1,000 行：冒煙測試加上 7 項核心功能檢查（`patches/checks/`）；升級用 `patches/upgrade.sh`，補丁一律零 fuzz 套用，套不上就停下列清單，只 port 該補丁。現行升級流程（18.20.0 花約 8 小時）已由此取代。
否決：同時維護兩版（本人不退回，只會加倍驗證成本）；未告知本人就替原版找問題、補邊界情況（不是我們的工作，未發現就當不存在）；藉升級刪減補丁（本人要的是減檢查、優化流程）。
預設採用上游新功能；暫停須有具體衝突證據與重新開啟條件。`task.workerThreads=4`，Codex 採上游 `textVerbosity: low`。

## 發布與退回
採不可變 release；安裝／發布須另經核准，舊程序正常退出後重開，不強制接管 owner。新版首次啟動前才可退回前一版，避免舊 OAuth 程式讀取新 journal。
外掛另部署，保留正式副本的 `/jevify` 英文字串，不整份覆蓋。
launcher 清點略過途中結束的程序；前後兩次只比對會被當成舊 owner 的程序，不含新版程序與 launcher，無關程序起落不擋啟動。否決：比對全部程序或納入 launcher（Tern 同時開多個 OMP、19.0 常駐程序閒置退出再起都會隨機拒絕）。

## `/init` 指令覆蓋
以 `~/.omp/agent/commands/init.md` 同名覆蓋內建 `/init`（使用者層級優先於內建）；產出規則以該檔為準。
否決：補丁改內建 prompt（兩版補丁、gate 與重新發布只為改文字）；只放本專案 `.omp/commands/`（其他專案用不到）。
理由：不動原始碼、升級不失效；代價是上游對內建 `/init` 的改進不會自動帶入。

## omp-move 停用 Trellis，改用 Task
本專案永久停用 Trellis（不再恢復），改用 `tasks`；保留 `.trellis/tasks/`、`.trellis/workspace/`、`.trellis/spec/` 與 `.trellis/legacy-omp/` 供參考。
不轉換／恢復舊任務，不改其他專案或全域設定。

## OMP2 遷移原則
讀取 OMP2 原始碼，逐項比對現有能力與封存故障簽名，判定已涵蓋、需重設計或可刪除；優先 cache／prefix 與憑證安全，不直接搬補丁或只看 release notes。
壓縮前存筆記、筆記子代理與壓縮後分支等 OMP2 架構確定或使用者要求再做；不得卡住壓縮，須看實際剩餘空間。

## 平行隔離合併鎖
omp #18483 等上游，不自行移植 PR #18484；ovnfs 修正不能替代 omp 的合併鎖。

## ovnfs 與系統提示
透過 PATH 提供 `ovnfs`，不設定 `ovnfs.path`；避免重組執行中會話的 system prompt、破壞 prefix cache。

## sudo
採 `/etc/sudoers.d/90-chris-nopasswd` 免密碼，代理用 `sudo -n` 失敗即停；不存密碼或用互動視窗，以免無人時卡住。
接受任何 `chris` 程序皆可無聲取得 root 的風險；刪該檔即撤銷。外流的舊密碼仍須更換。

## 排隊與 steering
Alt+Up 先撤回 live-owned 訊息再 abort，還原顯示文字、保留其他排隊訊息；不靠關閉 steering 解決 ownership 錯誤。
初始 idle admission 與取得 in-flight slot 後的 queue policy 分開；保留等待後安全檢查，不用 timeout／重試掩蓋排程錯誤。

## Kitty 圖片 placement
Orca 的 `d=i` 只刪 placement（含 `p`），保留 source；`d=I` 才刪資源。不逐幀重送 base64 或加 cache 掩蓋協定錯誤。

## 狀態列與額度
`18.20.0` 起退役 `cache_turn` 段、主會話命中率與 branch 截斷；usage 段格式（0081）也退役，採原版格式（本人 2026-11-13）。
`rightSegments` 為 `session_name, context_pct, usage`；不放 `token_total`。
額度輪詢只查目前 provider；Anthropic 只由自身回合查詢、至少隔 60 秒，其他 provider 的回合只看 Anthropic 快取、沒有就略過，避免 IP 限流（0105，由 0026／0030／0031／0037 合併精簡；快取身分鍵與 baseURL 統一部分退役，本人 2026-11-13）。

## TLS 與重試節奏
僅模型回合將 `unknown certificate verification error` 視為 transient，主會話與子代理相同；不擴成所有 TLS 錯誤或額度查詢重試。此文字只是 heuristic，缺 CA 仍可能白等。
重試間隔（0099）退役，採原版排程（本人 2026-11-13）。

## 原生桌面安全
電腦控制維持關閉（`computer.enabled: false`）；`18.20.0` 起不帶 native overlay（AT-SPI 兩秒上限、Chrome profile 標題）與 0102 確認逾時，改用上游原版 native addon，升級不再建置 Rust。重新開啟電腦控制前先重評這三項。
否決：保留 overlay（每次升級都要 Rust 工具鏈重建兩個 addon，只為保護關閉中的功能）。

## Anthropic-only durable OAuth protection
只有 Anthropic 啟用 durable reservation、未知結果拒絕、result staging 與 `/auth-unlock`；所有 provider 仍保留 single-flight、lease／renewal、正常錯誤處理與 CAS publication。
忽略非 Anthropic 舊 pending marker，不清 auth state；符合的已 staged replacement 仍經 lease/CAS 發布一次。接受其他 provider 沒有額外 at-most-once 保證，不繞過 lease/CAS。

## OAuth 未知結果與解鎖
未知結果不得重送可能已消耗的 token；解鎖以 fence 在同一交易釋放舊 reservation 並取得新 reservation，不能先刪再搶。記憶體中的新 token 先由原 exchange owner 落盤；remote／broker 無法證明安全時 fail closed。
取消只結束 caller 自己的等待，不取消共用 exchange；晚到結果從原始 provider promise staging，shutdown 等其完成，不因 timeout 遺失旋轉後的 token。

## OAuth 探測與落盤
Usage probe 仍寫 journal；只有其 token endpoint 回覆 status ≥400 且解析得 `error: "invalid_grant"`，才 fenced 地解除自己的 marker、保留 active row。傳輸錯誤、timeout、abort、壞 payload、5xx／429 不解除，不以訊息文字判斷。
共用 SQLite 採 `synchronous=NORMAL`，僅四個 OAuth 換 token 紀錄交易暫用 `FULL`；不讓每次 worker 寫入都強制落盤。

## Discovery 403 保留
Codex 遇 `403` 時，只沿用該已設定帳號自身曾成功發現的 rows，`accountAccess` 不借用別人的權限；成功結果含空集合均取代該帳號舊 roster，`401` 不變。19.3.0 上游移除 `google-antigravity`，其 403 保留隨之拿掉。
不恢復已移除／無成功歷史帳號的資格。沿用 cache TTL，不加重試或保證 generation 成功。

## Antigravity
上游 18.18.7 起以「新登入前警告」取代暫停；`18.20.0` 照上游恢復，已存登入直接可用，不另加開關。0014／0054 維持退役。
19.3.0 起照上游移除 `google-antigravity` provider，不以補丁保留；本機 Strata 模型的 `compactionModel` 改用預設（本人 2026-11-30）。

## Notebook compaction gate removed
壓縮僅提醒，不以筆記新鮮度擋手動／自動壓縮或 `new_context`；`/compact` 直接 rollover，不強迫存筆記或安排 repair turn。notes-backed rollover 只保留最新已存筆記，未存進度不會自動恢復。

## Notebook 45%／80% checkpoint
45% 與 80% 指完整 active context window，在安全 step／整批工具完成後提醒；main 且四個 notebook tools 可用時，每個 compaction/reset boundary 各一次，存新 revision 不重置；一次跳過兩檔只送 80%，送過 80% 後不補 45%。
idle 時延至下一次 prompt，不喚醒或要求 continuation；用已持久化訊息與 in-flight latch 去重，不用 timer、revision 或 process-only 去重。
80% 低於 `compaction.thresholdPercent` 85，壓縮前仍有機會存；在 200k 視窗上與 runtime 自己的近門檻提醒（約 74% 起）重疊，接受這個重複。

## Rollover 補回已回覆請求
補回的最後請求若截斷前（含保留尾段內）已有回覆——文字回覆，或成功的 `write out://` 中途顯示（18.20.0 起）——改送一般使用者訊息：提醒＋第一則回覆（引用資料、`<` 全轉義、最多 2,000 字，超過指向完整歷史）＋原請求（原樣、原順序），不包成插話；只標「已回覆」不標「已完成」。未回覆照舊；父代理指派同樣處理（0104）。
否決：只改 rollover 說明文字（擋不住「最優先」）、附最後一則回覆（常是後來別的事）、請模型摘要回覆（多花費且每次重建不穩定）、在 rollover 模式省略工具輸出（這次主要空間不是工具輸出）、bash 轉到 `out://` 也算回覆（多半是進度報告）、18.18.6 也補中途顯示判定（要另發布重啟，且即將被 18.20.0 取代）。
近期原文保留量 `compaction.keepRecentTokens` 調為 30,000（全域設定，也影響一般壓縮）。

## 派工設定
安裝 18.20.0 時開 `task.steps: true`（多步驟派工）與 `task.autoParallel: on`（本人 2026-11-13）；候選版需證明 0101 暖重啟在多步驟派工下正確。
19.4.0 起照上游 `task.maxRecursionDepth` 預設 1：子代理不再自己開子代理，不另設；要恢復巢狀派工設 2。
否決：`autoParallel: suggest`（只報告拆法、不派工）；在 18.18.6 先寫入（舊版沒有這兩個設定）。
代價：每則新的頂層提示多一次 judge 判斷（目前 judge 角色為 TypeSafe `jev-1.14.0`，屬 native judge，可用）。

## Notebook child isolation
依 `ctx.agent.kind === "main"` 判斷筆記提醒與 hooks，不依 depth（`/tan` 是 depth-zero child）。子代理在既有 overlay 固定 `compaction.experimentalContextManagement:false`，沿用 `methodOrder`，不另建 SDK overlay 破壞繼承。

## 筆記結構保護
使用單一 version-1 `context-notes-index` block，constraints／topics／decisions 有穩定唯一 ID、status、source 與內容；不再需要的紀錄可直接刪除，連到已刪紀錄的 `supersedes` 不算斷鏈（本人 2026-11-13）。
阻擋壞 schema、斷鏈（指向仍在的非 superseded 紀錄）、跨類別引用、cycle 與 terminal constraint／decision 改寫；標成 superseded 不必寫取代者（本人 2026-11-13）。只驗結構，不保證重要性、語意正確或已召回原始紀錄。
從 active branch 的 core notes／write acknowledgement 重建，到 reset 為止；拒絕未確認的重疊寫入，storage failure 不報成功。不另建 ledger 或恢復壓縮擋門。

## Append-only notebook projection
筆記 revision 留在 chronological tail，只有 compaction 把最新有效筆記放進 head；重播採持久化 delivery 位置，不因 resume 改寫 prefix。
相同文字仍算新 revision，但不加重複訊息；clear 加 tombstone，不刪歷史。中斷的 delivery 在 idle prompt 前恢復，不打斷 streaming／工具批次或另建 persistence。

## 筆記格式與讀取提示
首次存檔前由靜態 `<context_notes>` 提供分類欄位與合法 status，完成 topic 用 `completed`；read／clear 不提示，非空 save 才附格式與 history 指引，不要求 read-back。
不新增 status 別名、自動改寫或重複的舊版指示；狀態與欄位契約見 [PATCHES.md](patches/PATCHES.md#82-context-notes-save-gate)。
事前指引避免猜值，欄位診斷提供實際值與合法選項；保留既有結構與登記保護，不以錯誤狀態換取存檔成功。

## 筆記存檔分支判斷（0106）
存檔前記下的最後一筆紀錄仍在目前分支、其後沒有 compaction／reset boundary 就放行；session、owner、dispose 判斷不變。不加常駐檢查。
否決：失敗自動重試（掩蓋症狀）；改排程讓筆記不與 `write` 同批（動到所有工具順序）；第 8 項核心檢查（補丁零 fuzz 套用，上游改到此處會停下）。
理由：原版（18.20.0、18.22.0）要求最後一筆完全不變；`write` 獨佔排程使筆記晚起跑，自己的 `tool_execution_start` 紀錄落在兩次檢查之間，同批接在 `write` 後 74 次失敗 11 次，換窗前會漏存筆記。

## Warm subagent revival keeps the persisted system prompt
warm revival 重用 `session_init.systemPrompt`、還原 `workPoolYieldItems`，不重繪 roster 破壞 prefix；無 init／空 prompt 才沿用 render，不拋錯。

## Anthropic 前綴與訊息
採上游 date/cwd journal，跨午夜／resume／branch／revival 一致，不留 `providerOnly` tail。live／rebuild 同樣剪掉 aborted/error turns 及配對 results，保留 committed-text stall continuation 與 request-control carriers。
採 message threads，在本地修正暖機／摘要搶 anchor 與邏輯／wire body 差異；稽核在 gzip 前看 raw body，不改送出 bytes。不能只為避開可修的衝突而關閉 threads。
`18.20.0` 起退役旁支請求標記（0095）與 `context-persist-audit`（只寫日誌、無使用者可見效果）；不修改歷史。

## Anthropic 圖片前綴
所有圖片數量均套 2,000px ceiling，含 Kimi Anthropic shim；保留更嚴 host dimension、payload-byte 上限與既有 decode concurrency，避免跨過 20 張時重編前面的圖片。
接受大圖解析度降低與切換時一次 prefix 變動；單加 image-count budget 或 shim 不轉送的 override 無效，不另建 family。

## 工具目錄順序
`resume-cache-breakpoint` 用同一規則正規化 Codex `instructions` 與 Anthropic `system[]` 的完整、無歧義工具目錄；19.1 起目標是「Tool Commands」段落（取代 `xd://` 目錄）。保留 `cache_control`，已正規化時回傳原 payload，只複製改動的容器。
否決：讓它隨 19.1 失效（上游仍依啟用順序列出，resume 換序曾造成 281,090 cacheWrite）；改 session prompt／tool schema 或用 `before_agent_start` override（會改變 mount notice／mid-turn rebuild）。重複／有歧義目錄不動（本人 2026-11-30）。

## Devin request-only audit
Devin 補丁（0055／0056／0058／0060、0057）自 `18.20.0` 退役；`cache-prefix-audit` 仍保留 Devin adapter（無升級成本），身份與 diff 只存在 request row，response 不借用最後 requester 的 session／diff。`HEADER_DRIFT` 的 session 標記僅 best-effort，不作因果證據。

## 模型 effort 預設
explicit temporary effort 優先；有目標模型 default 時勝過繼承的 `auto`，沒有才沿用原 auto/current 選擇，啟動與切換均遵守。不改 YAML、全域停用 auto 或特判模型。

## CPA Claude protocol
只有 `cpa.models` 的 `claude-opus-5-5`／`claude-sonnet-5-5` 使用 `api: anthropic-messages`、`compat.injectClaudeCodeInstruction:false`，保留 signed thinking 並避免 billing `cch` 改 prefix。
provider 預設、URL、auth 與其他模型不變；不改整個混合 provider，也不保證 cache hit。

## Cron 與閒置請求
`/cron` 快取保溫（`cron` 外掛＋0010）自 `18.20.0` 退役，`18.18.6` 行為以 PATCHES.md 為準；overseer-omp 的 `overseer-rails` 仍以 `disabledExtensions` 關閉（工具清單變動會讓系統提示不穩、resume 快取失效）。

## 輸入英譯與特殊區塊
19.4.x 起輸入是「文字＋特殊區塊」文件；展開普通貼上後仍含特殊區塊（訊息內截圖、`^模型`、技能捷徑、`@s:` 密鑰、包起來的貼上）的訊息不翻譯，原文直送模型；純文字與另附圖片照常英譯（本人 2026-12-05）。
否決：保留區塊、只翻周圍文字的新版英譯（要改補丁與擴充介面，多一段開發）；整段換成英文（區塊失效，密鑰／權限判斷與圖片位置錯）。

## 單一 writer resume
主執行緒與 worker 透過原生 OS lease 互斥，同 ID 釋放後才接手；不 silent fork 或另建主執行緒橋接。

## 退役與保留能力
退役項目與版本歸屬以 PATCHES.md 為準，不恢復已退役客製；保留 0047b 單一 writer 與 0093 commit 半。
`18.20.0` 退役（本人 2026-11-13）：cache_turn、Hindsight（0034／0075）、電腦控制（0102＋native overlay）、0095、0083、0050（改用 Tern Project 開舊對話）、Devin、`/cron`（含 0010）、Kitty 圖片快取（0080）、usage 格式（0081）、快取預熱閒置預算（0092）、固定重試間隔（0099）、advisor「Done」可見（0103）；外掛 `auto-continue`、`context-persist-audit`、`jev-memory-gate`、`payload-archive`、`cron`、`turn-timer`、`engram`；0074 寫入 `payloads/<session>/anthropic-wire` 的原始請求檔隨 `payload-archive` 一併停止（cache 斷點與圖片前綴修正保留）。理由：功能已關、不再使用或只剩診斷，減少每次升級的改寫與驗證；保留 `cache-prefix-audit`。
0083 連同「重開舊對話沿用當初 task／eval 角色清單」一起退，採上游同程序凍結；接受改 `modelRoles` 後重開的舊對話首則請求重建一次 cache（建議值，本人未另選）。上游自帶的錯誤請求傾印（400／413、`PI_REQ_DEBUG`）不在退役範圍。
HTML `/export` 接受 canonical English user text；其他顯示路徑不變。
