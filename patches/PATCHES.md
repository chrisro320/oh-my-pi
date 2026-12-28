# omp 補丁台帳（現況）

本文件只描述目前有效的單一計畫：**19.8.15**。支援版本唯一宣告在 `patches/versions.json`（恰一個版本）；`apply.sh` 與其他工具都從該檔解析，未登記版本一律 fail closed（exit 2）。歷史、事故分析、已退役編號與舊 gate 地圖全在封存檔 `patches/.retired/`（入口 [.retired/11-07-PATCHES-history.md](.retired/11-07-PATCHES-history.md)，原檔逐位元保存）。

| 版本 | 計畫 | 能力 | families | 補丁檔 |
|---|---|---|---|---|
| 19.8.15 | `.19.8.15-families/plan.tsv` + `manifest.json` | 42（34 本機＋8 上游採用） | 21 | 21 |

## 1. 指令

| 目的 | 指令 |
|---|---|
| 一支指令升級（建 runtime → 套補丁 → 連結檢查 → 冒煙 → 核心檢查） | `bash patches/upgrade.sh 19.8.15` |
| 升級並安裝（prepare → installed smoke → publish） | `bash patches/upgrade.sh 19.8.15 --install` |
| 報告已安裝 release 的狀態（唯讀；repo 內的 `apply.sh` 會檢查已退役的 global 樹） | `OMP_PATCH_VERSION=19.8.15 bash ~/.omp/patches/apply.sh --check` |
| 回滾（僅限第一次啟動前，見 DEPLOYMENT-RUNBOOK §5） | `python3 patches/publish-release.py rollback --release <release 路徑>` |
| 唯讀選單 | `--print-plan`、`--print-capabilities`、`--print-families`、`--print-companions`、`--print-retired-companions` |

- `OMP_PATCH_VERSION` 未設時，`apply.sh` 以 installed `pi-coding-agent` 的版本精確路由。
- `apply` 先在 live mirror 上排練整個計畫；任何補丁 fail 時**一次列出全部** failing entries（`PLAN FAIL …`／`CONFLICT`／`MISSING`）並在寫入 node_modules 前退出。
- `OMP_PATCH_CANDIDATE=1` 表示隔離候選樹：不 stage 正式 companion 目錄（`upgrade.sh` 步驟 c 使用）。其他情況套用前一律驗證 live companion 集合。

## 2. 19.8.15 能力表（42 項：34 本機＋8 上游採用）

`family patch` 欄是 `patches/.19.8.15-families/` 下的檔名去掉 `-v19.8.15.patch`；`—` 表示上游已採用、沒有本機補丁。表內數字來自 `apply.sh --print-capabilities` 與 manifest。

| id | 行為 | family patch |
|---|---|---|
| 0017 | 一般的自足 native replay 已是暖的；connection-bound native history 仍要暖機 | `—` |
| 0035 | 迭代 soft 壓縮騎 live 前綴，分離摘要目標 | `family-compaction` |
| 0038 | date/cwd reminder 走 journal，provider-facing `messages[0]` 跨 resume／branch／fork／transfer／subagent revival 逐位元組相同 | `—` |
| 0043 | 打斷殘骸 prune 對稱，不依賴不落盤的 marker | `family-persistent-prefix-resume` |
| 0044 | 未知 Responses 網關由 wire-api 家族繼承 200 預算而非落到 floor 5 | `family-image-budget-snapcompact` |
| 0046 | supersede 剪枝延到空閒 flush，不切暖前綴 | `0046-omp-supersede-warm-prefix-guard` |
| 0047 | 跨程序 session 轉移權威（歸屬互斥）；date/cwd 錨點半由上游 journal 接管，patch 內已無此碼 | `family-persistent-prefix-resume` |
| 0062 | 縮減基線計入 standing summary，第二次 snapcompact 依 reader 計價 | `—` |
| 0063 | Codex V2 遠端壓縮走 live 狀態鏈，修 `cachedInputTokens 0` | `family-compaction` |
| 0066 | native compaction 經 `buildProviderContext` 帶 live system／wire tools／轉換後歷史 | `—` |
| 0067 | OpenAI 遠端 lane 工具／system 對齊＋摘要儀表 | `family-compaction` |
| 0068 | Codex `prev_id` 決策移到連線確定之後 | `family-compaction` |
| 0069 | Codex resume 恢復 effort 基線與切換歷史 | `0069-omp-codex-effort-history-resume` |
| 0070 | Codex V2 壓縮 fail-closed 三層降級 | `family-compaction` |
| 0072 | `/session` pin auth UI 不再同步 `require` `@oh-my-pi` auth 模組 | `—` |
| 0074 | 擴充注入不再清空訊息 cache 斷點＋final-wire 稽核＋2,000px 圖片前綴修復 | `0074-omp-anthropic-context-cache-boundaries` |
| 0076 | eval 狀態提醒持久化，resume 後回到同一位置 | `family-persistent-prefix-resume` |
| 0077 | turn-recovery 重試提醒持久化，resume 後重放同一位置 | `family-persistent-prefix-resume` |
| 0078 | Python producer 只輸出一個 PNG 優先、JPEG 備援的表示法 | `—` |
| 0079 | sealed 工具結果在 Kitty 轉圖未完成前不 retire（`isTranscriptBlockPending`） | `—` |
| 0082 | 一般輸入自動英譯、介面保留原文；19.4.4 起含特殊區塊（訊息內圖片、`^模型`、技能、密鑰、包起來的貼上）的訊息不翻譯，原文直送 | `family-input-translation` |
| 0084 | length-stop 重試提醒持久化 | `family-persistent-prefix-resume` |
| 0085 | 被拒提交與取消準備時的草稿還原 | `family-input-translation` |
| 0088 | 壓縮摘要請求改騎主鏈 live 快取鏈 | `family-compaction` |
| 0089 | 刪除 live 鏈容量閘門（未知大小不再被誤拒） | `family-compaction` |
| 0090 | Anthropic OAuth 輪替後不丟權杖＋`/auth-unlock`（含 worker 單一擁有者） | `0090-omp-oauth-durable-refresh` |
| 0093 | 模型／effort 選擇的 commit 順序（resume 一致）＋`thinking.set` 入口的套用順序；標籤半由上游接管 | `family-persistent-prefix-resume` |
| 0094 | Anthropic thinking 被拒狀態持久化，resume 不重送壞區塊 | `0094-omp-anthropic-thinking-drop-resume` |
| 0096 | Codex 壓縮握手重試＋由 provider 裁定容量 | `family-compaction` |
| 0098 | TLS 憑證暫時錯誤歸為可重試 | `0098-omp-tls-verify-transient-retry` |
| 0101 | 暖 subagent 復活沿用持久化 system prompt；`task.steps` 開啟時中斷的多步驟派工重啟後拿到剩下的步驟，不是舊的單一指令 | `0101-omp-subagent-warm-revival-persisted-prompt` |
| 0104 | notes-backed rollover 補回的原始請求與其後插話（19.5.1 起由上游 #22429 一併補回）若截斷前已有回覆（文字回答，或中途成功的 `write out://`：該 `toolCallId` 有非錯誤結果且在 compaction index 之前）：被同一則回覆答過的連續訊息合成一則一般使用者訊息，提示與該第一則回覆（每個 `<` 跳脫、最多 2,000 字）只出現一次，原文依序附上，不包成「插話、最優先」；最後一則回覆之後的插話與未回覆者照上游原樣送出 | `0104-omp-rollover-answered-request` |
| 0105 | 狀態列額度：只查目前 provider；Anthropic 只在自己的回合查、至少隔 60 秒，其他回合只讀快取 | `0105-omp-usage-scoped-polling` |
| 0106 | `context_notes` 存檔前記下的最後一筆紀錄仍在目前分支、其後沒有 compaction／reset boundary 就放行，不再因同批 `write` 之後自己的 `tool_execution_start` 紀錄誤報「session branch changed」；換分支、換 session、session 關閉仍拒存 | `0106-omp-context-notes-same-branch-save` |
| 0107 | `eval` 工具描述的 `Session tool names:` 只列頂層工具，排除已掛進 `Tool Commands` 的按需工具（含按需 MCP），`eval` 橋接仍保留其呼叫能力 | `0107-omp-eval-omit-mounted-tool-names` |
| 0109 | `history://current/full` 與裸 `history://current` 附帶 `?turns=`／`?budget=`／`?detail=` 時走逐輪精簡視圖（依 reader 決定是否含思考）；無查詢字串維持未壓縮原始紀錄。19.5.1 起由上游 #22441 提供 | `—` |
| 0110 | 以 `o2ctl mcp mount` 臨時掛載的 MCP 改為依呼叫端 `MCPToolScope` 隔離：主對話掛載後不再自動繼承進子代理（工具、伺服器說明、`list/status` 皆隔離）；子代理顯式掛載僅對自身生效、互不污染且隨 scope 關閉自動回收，常駐設定 MCP 維持原繼承行為 | `0110-omp-mcp-mount-scope-isolation` |
| 0111 | Tern 啟用 `display.collapseCompacted`（預設）時，`/btw` 對話氣泡只掛載目前可見視窗範圍內的項目（依最新 compaction 的 `firstKeptEntryId`/turn-start 裁剪起點或 `reset_boundary`），被壓縮／換窗或 `/clear` 清掉的舊 `/btw` 不再掛在全新視窗頂端，並清除其殘留焦點；仍保留於 `/btw` 歷史面板，關閉摺疊設定時亦完整恢復顯示 | `0111-omp-btw-collapsed-window-notes` |
| 0112 | `context_notes` 預設依 ID 合併，`open` 可更新 `progress`、`blockers`、`next_actions`；`completed` 自動歸檔，換窗保留來源和決策鏈，歸檔時捨棄的 `next_actions` 會在回執列出。重用歸檔 ID 會拒存；`{"id":…,"drop":true}` 只能刪已歸檔、已取代或已撤銷的紀錄；區塊外文字送了就取代、沒送就保留；`correct` 明確更正、`replace` 整份取代（也能修復壞掉的已存版本）、`reset` 清空。接近 16 KiB 只縮短歸檔摘要並回報 ID，仍超限就保留原版並列出可刪 ID。附 `dist/types` 宣告，讓 Notes 面板等 extension 能對 `prepareContextNotes` 做型別檢查 | `0112-omp-context-notes-merge` |
| 0113 | 降低上下文噪音：筆記注入（換窗開頭、續接）只帶 `open`／`active`／`current` 紀錄並註明省略的已結案筆數，不帶參數的 `context_notes` 仍回整本；視窗內存檔只送變動紀錄（已結案只列 ID）；超過 16 KiB 時先縮短歸檔摘要，再依結案先後移出最舊的已結案紀錄（本次存檔觸及者與有效紀錄不移），仍超限才拒存。notes-backed rollover 若發生在最後一則文字回答之後，只保留請求與該回答，不重播已結束回合的工具操作與截圖，回答已在 0104 合成訊息中完整出現就不再重複；回合中換窗（含 `new_context` 與自動 mid-turn）將保留尾巴收緊至當前發起提問（含緊鄰附件伴隨提示），不再把更早的已結案回合帶進新視窗，單一超大進行中回合仍照原規則截尾並補回發起提問。MCP 掛載通知中，同一視窗內重新掛上已列過說明的工具只在「Available again」列名稱，不重附說明與 inline help（大型 MCP 伺服器由上游 `mcp.namespaceThreshold` 收成單一 `mcp-<server>` 指令，19.8.3 起不再另行壓縮） | `0113-omp-context-noise` |
| 0114 | Anthropic OAuth／前綴編碼模式接收未帶 `_` 的 `tool_use`（如直呼未宣告的 MCP Tool Command）時保留原始 `wireName`；重放歷史、thread 重建與 `x-claude-code-sandy-plover` 皆原樣送出，不再偷偷補 `_` 破壞 `thinking.block_binding` 前綴與 prompt cache | `0114-omp-anthropic-tool-wire-name-replay` |
| 0115 | sharpshooter 記憶注入每個 session 只讀一次：背景 consolidator 在 session 中途改寫記憶檔時，system prompt 的記憶區塊保持不變，不再讓整段對話的 prompt cache 失效；新 session、session 釋放、`/memory clear` 之後才重新讀取 | `0115-omp-sharpshooter-injection-snapshot` |

2026-11-13 本人退役 0080（Kitty 圖片快取）、0081（狀態列 usage 格式）、0092（快取預熱閒置預算）、0099（固定重試間隔）、0103（advisor「Done」可見）；補丁檔移到 `.retired/11-13-18.20.0-small-patches/`。同日 0026／0030／0031／0037 併入 0105（狀態列只查當前 provider＋回合邊界刷新）；以身份鍵失效的快取與 canonical baseURL key 兩部分一併退役。

2026-12-12 升級 19.5.1：0109 改由上游 #22441 提供（只差在網址只帶未知參數時上游回原始紀錄、不報錯），補丁檔與 `checks/history-current-query.ts` 移到 `.retired/12-12-19.5.1-upstream-adopted/`，manifest `upstream_adoptions` 記錄其契約。

2026-12-14 升級 19.6.1：21 個補丁全數 port，無退役、無新增上游採用。與上游新功能合併的取捨：0105 的 provider 範圍與上游 `background`（Google AI Ultra 只在回合結束後查額度）並存，RPC 參數順序為 `signal, background, providers`；0069 的歷史思考強度快照改從上游新增的父 session 狀態表判斷 fork 來源；輸入翻譯沿用上游新增的語音附件；0090 保留上游新版、以 `data` 比對防競寫的 identity key 回填（舊版補丁是整段移除）；預設思考強度仍以模型驗證過的預設蓋過繼承的全域 `auto`，但使用者選的 `persistent` 優先。上游移除 `out://` 後，0104 判斷「中途 `write out://` 已回覆」的分支不再觸發。

2026-12-19 升級 19.8.3（跳過 19.7.x／19.8.0–19.8.2）：20 個補丁 port：14 個在零 fuzz 下套不上，其中 10 個以 19.6.1 原版三方合併解衝突，全部重生後零 fuzz 套用。0108 退役：上游 `mcp.namespaceThreshold`（預設 12）把大型 MCP 伺服器收成單一 `mcp-<server>` 指令，system prompt 與掛載通知都只剩一行；多個小型伺服器合計超過上限時仍會倒灌到 `More commands`，此為上游刻意保留的行為。補丁檔與 `checks/mcp-tool-command-overflow.ts` 移到 `.retired/12-19-19.8.3-mcp-namespaces/`。0113 移除大型伺服器只列名稱與整批卸載收成一行的通知壓縮，保留重新掛載去重。與上游新功能合併的取捨：`family-persistent-prefix-resume` 中以 `advertised_session_agents` 紀錄還原 task／eval 描述的部分改由上游的 committed head（resume 原樣沿用已送出的 system prompt 與工具定義）取代，不再保留；0105 的 provider 集合範圍併入上游新增的 `knownUsageReport` 最後成功值，並補上 hybrid broker store 的新呼叫簽名（19.6.1 版遺漏，broker 模式會退回查全部 provider）；0074 維持固定 2,000px 圖片上限，不採用上游跨過 20 張後才黏住的上限（後者仍會在第 21 張時重編碼一次舊圖）；0094 把上游新增的「最新回合思考被判定修改」丟棄也寫入 resume 紀錄；0090 隨上游移除 Factory Droid 刪掉對應改動，store 的 `refreshOAuthCredential` 回傳型別回到 `OAuthCredentials`（19.6.1 版的型別不一致，執行行為不變）。

2026-12-22 升級 19.8.9（自 19.8.3 直接升級）：21 個補丁 port：15 個逐位元沿用，6 個重生（0090、0105、`family-compaction`、`family-image-budget-snapcompact`、`family-input-translation`、`family-persistent-prefix-resume`），全部零 fuzz 套用；無退役、無新增上游採用，能力數含新加入的 0115。`family-compaction` 的 Codex recovery body 依上游新規則加上 `defuseToolMarkup`。

2026-12-28 升級 19.8.15：21 個補丁中 11 個原樣沿用，10 個重新產生，無退役。Codex 壓縮沿用上游的快取路由與 Responses Lite 設定，保留本機的連線恢復與 effort 歷史；Anthropic 斷點避開新工具控制區塊。輸入翻譯保留原文的數學排版和回合預算指令；`/btw` 的視窗過濾改用新版共用卡片。

## 3. Companions（部署資料，非補丁）

Canonical（manifest `companions`，缺一即拒絕套用）：`auth-unlock.ts`、`cache-prefix-audit.ts`、`context-notes-save-gate.ts`、`ctx.ts`、`input-translator-extension.ts`、`magic-commands.ts`、`resume-cache-breakpoint.ts`、`subagent-gate.ts`、`tasks.ts`。
Retired（manifest `retired_companions`，出現在 live 目錄即拒絕）：`spec-update-gate.ts`、`auto-continue.ts`、`context-persist-audit.ts`、`jev-memory-gate.ts`、`payload-archive.ts`、`cron.ts`、`turn-timer.ts`。
清單是計畫資料，只在 `manifest.json` 維護；`patches/*-extension.ts` 是對應的來源檔（`context-notes-save-gate.ts` 同名）。
`context-notes-save-gate.ts` 與 `0112` 須搭配更新。核心在寫入前驗證合併結果，companion 以實際落盤內容確認回執；不可先把新版 companion 單獨部署到舊核心。

## 4. 維護規則

- 補丁檔與 companion 原始碼是成品：升級只讓它們重新套得上，不改寫內容。
- 能力 id 四位數；新能力加入 `plan.tsv` 與 `manifest.json` 的同一列，順序即套用順序（後面的 hunk 依賴前面的輸出）。
- 核心檢查在 `patches/checks/<name>.ts`，每個 ≤ 90 行，`upgrade.sh` 步驟 g 以私有 runtime 執行；只證明「客製功能還在」，不追上游 bug 或邊界情況。
- 冒煙（`patches/smoke/`）固定四項：`version`、`cli-read`、`native-ipc`、`bound-controller`。
- 退役計畫、歷史補丁與舊驗證程式只放 `patches/.retired/`，不再參與任何流程。
