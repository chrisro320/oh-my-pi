# 退役盤點（18.18.6 現有客製 → 18.20.0 前先瘦身，2026-11-13）

**定案（本人 2026-11-13）**：`[x]` = 退役，`[ ]` = 保留。本人勾選第 1、2 節（`cache-prefix-audit` 保留），另指定退役 Devin 整組與 0050（改用 Tern Project）。退役只從 18.20.0 計畫拿掉；正在跑的 18.18.6 不變（兩版規則）。

證據來源（唯讀）：
- `~/.omp/agent/config.yml`：狀態列 `rightSegments: session_name, context_pct, usage`；`memory.backend: off`，hindsight `autoRetain`／`autoRecall`／`mentalModelsEnabled` 全關；`computer.enabled: false`；`disabledExtensions` 含 `auto-continue`、`engram`、`jev-memory-gate`；`advisor.enabled: true`；`modelRoles` 的 memory／ARTIST／vision 仍指向 `google-antigravity`。
- 近 30 天 1226 個對話檔的 assistant 回覆（`provider` 欄，粗估）：workbuddy 46785、anthropic 11697、openai-codex 11048、kimi-code 9007、cpa 7859、pixel 6408、devin 4814、google-antigravity 3621（多在 11-10 暫停前）、deepseek 3211。
- 日誌：`cache-keepalive.log`（`/cron`）最後寫入 2026-11-09；`context-persist-audit.log`、`cache-prefix-audit.log` 今天仍在寫；`~/.omp/agent/payloads` 17 GB。
- 18.20.0 改寫量：`baseline.md`（fuzz-0 失敗處數）。

## 1. 建議退役（功能已關、沒有使用者看得到的效果、或只剩診斷）

- [x] **0033＋0081 狀態列 `cache_turn` 命中率段**（含分支名中段截斷、只算主會話）：你的狀態列已經沒有這一段。改寫 0 處。**更正**：同一補丁組也改了你正在顯示的 `usage` 段格式（重置倒數一位小數、credits 只顯示 `✦N`）；這一半保留，只退 cache 半，狀態列外觀不變。
- [x] **0034＋0075 Hindsight 記憶**（recall 快照、promotion slot）：記憶後端關閉、三個開關全關，保護的對象不存在。省 5 處改寫。
- [x] **`jev-memory-gate`、`engram` 外掛**：設定裡已停用；前者只為 Hindsight 寫入把關。
- [x] **0102＋native overlay 電腦控制**（確認視窗 60 秒上限；AT-SPI 2 秒上限與 Chrome 標題比對）：`computer.enabled: false`。退掉後每次升級**不必再編 Rust native**（省掉 Rust 工具鏈、兩個 addon 重建與驗證）。
- [x] **0095＋`context-persist-audit` 外掛**：只在背景寫日誌比對 resume 重建結果，沒有畫面提示；0095 只為讓這個稽核不誤報。省 2 處改寫；它的 Trellis 豁免也一起消失（`11-11-trellis-code-retire` 的一項）。
- [x] **Devin 整組**（0055 JWT 快取、0056 metadata、0058 thinking 簽名回放、0060 idle cascade、0057 Devin 圖片預算）：本人指定。`cache-prefix-audit` 的 Devin adapter 保留（外掛內，無升級成本）。
- [x] **0050 `omp -r` 預覽**：本人指定，改用 Tern Project 開舊對話。省 2 處改寫。
- [x] **`payload-archive` 外掛**：每個請求原文存檔，已累積 17 GB；純診斷，且是 `apply` 的前置條件（雜湊釘住）。退掉後 cache miss 只能靠 `cache-prefix-audit` 指紋判斷，看不到原始請求。既有 17 GB 存檔要不要刪另外決定。
- [x] **`auto-continue` 外掛**：設定裡已停用。
- [x] **0083 `^model` 標記跨 resume 保持**：上次統計 30 天 16 則訊息／9 個對話；位在改寫量最大的前綴組（16 處），上游 18.18.9 已把 per-call 模型清單凍結進基底 prompt，可能已涵蓋。
- [x] **清理**：`patches/vision-warmup-extension.ts`（9 月已卸載）、`patches/payload-dump-extension.ts`（手動探測工具，未部署）、`~/.omp/agent/extensions/*.bak-*` 三個備份檔。

## 2. 待你判斷（有在用的跡象，但可能已不需要）

- [x] **`/cron` 快取保溫**（`cron` 外掛＋0010 閒置 turn 原子化＋0092 的 `/cron` 擁有者部分）：最後使用 11-09。不再用就退，省 1＋部分 4 處改寫。
- [x] **`turn-timer` 外掛**（工作中秒數）：上游 `display.showTurnTime` 只在回合結束後顯示總時間，不是即時計時。
- [ ] **`cache-prefix-audit` 外掛＋`/cacheaudit`**：cache miss 診斷；沒有補丁成本。若 `payload-archive` 也退，這是剩下唯一的前綴診斷。

## 3. 建議保留（有實際使用或保護核心成本）

| 項目 | 理由 | 18.20.0 改寫 |
|---|---|---|
| 0037、0026、0030、0031 額度顯示 | 狀態列有 `usage`；避免 Anthropic IP 限流（DECISIONS） | 3 |
| 前綴／resume：0043、0047、0076、0077、0084、0093、0046、0101、0094、0074、`resume-cache-breakpoint` | prompt cache 命中核心（anthropic、cpa、codex 用量最大） | 16（扣 0083 後待重算） |
| 壓縮：0035、0063、0067、0068、0070、0088、0089、0096 | `methodOrder` remote→soft→handoff→snapcompact；Codex 用量大 | 2 |
| 0090＋`auth-unlock` Anthropic OAuth | anthropic 11697 則 | 1 |
| 0069 Codex effort resume | openai-codex 11048 則 | 0 |
| 0044 未知 Responses 網關圖片預算 | 與 0057 同組，`rules.json` 重生即可 | 1 |
| 0082、0085＋`input-translator` 輸入英譯 | 你的輸入正被翻譯後送出 | 3（多為型別檔） |
| 0080 Kitty 圖片、0103 advisor Done、0104 rollover、0098 TLS 重試、0099 重試節奏 | 在用或剛修，改寫 0 | 0 |
| `magic-commands`、`subagent-gate`、`tern-git-zhtw`、`ctx`、`tasks`、`context-notes-save-gate` | 在用 | — |
