# 上游 18.18.7–18.20.0 對客製的風險（規劃前，2026-11-13）

來源：`gh release view v18.18.7 … v18.20.0 -R can1357/oh-my-pi`（全文 124 KB，可重抓）；tag `v18.19.0` = `04cd1a7549a02d62ad1d24826198d52507595683`，`v18.20.0` = `c308970263ae13744ea15ab67302e3dac840e266`。13 個 `@oh-my-pi/*` 套件集合與 18.18.6 相同（`npm view … dependencies` 比對無差異）。

| 上游改動 | 版本 | 可能受影響 | 處理 |
|---|---|---|---|
| Antigravity 恢復，只在新登入前要求輸入 `yes` 接受封號風險；`disabled` 規則拿掉 | 18.18.7 | 已存登入在新版直接恢復可用；0014／0054 已在 18.18.6 退役 | Q2 決定 |
| 預設系統提示與工具說明精簡；新增 `systemPromptTemplates`、`encourageEdits`；`task` 說明縮短 | 18.19.0／18.20.0 | prefix 相關 family（persistent-prefix-resume、0074、0101 warm revival）；上線當下 cache 重建一次屬預期 | 重寫後 gate 證明前綴穩定 |
| context-hook 改寫訊息只在位元組變動時標 per-call（修 rolling breakpoint 凍結） | 18.20.0 | 0074 cache 邊界、`resume-cache-breakpoint`／`context-persist-audit` companion | 語意檢查＋gate |
| 他處改 role 不再重寫 `task`／`eval` 工具說明（修 Anthropic cache 失效） | 18.18.9 | 與既有前綴客製可能重疊 → 可能可採用上游 | 語意檢查 |
| `prepareCompaction()` 改為 `compaction.prepare` 階段；snapcompact 前檢一次解析、分兩段；`session.rewrite` 階段 | 18.20.0 | family-compaction、family-image-budget-snapcompact | 重寫＋gate |
| OAuth：`OAuthAccessResolution.apiKey`；`claude_code_version_too_old` 自動重試；auto-redeem 拆 5h／weekly／fable；Codex 帳號用盡等待修正 | 18.18.7–18.20.0 | 0090 durable refresh、family-usage-pipeline | 重寫＋gate；不得打真實 API |
| `/resume` picker 用 `app.session.delete`（Backspace／Delete）；`--session <id> --restore` | 18.18.8／18.20.0 | 0050 空白鍵預覽 | 重寫＋走公開入口的 gate |
| `ctx.toolCall.earlierEffectsSettled`；worker-thread 子代理不再報綁定錯 | 18.18.9／18.20.0 | 0101、背景執行緒 | 雙模式 gate |
| `secrets.yml` 改原生 Rust regex（不支援 lookaround，無效規則擋啟動） | 18.20.0 | 本機無 `~/.omp/agent/secrets.yml`、`~/.omp/secrets.yml` | 不影響（已查） |
| todo `blocked` 狀態、`task.file` 移除；browser `open` 參數改名 | 18.19.0 | companion 與 `patches/` 無引用（已 grep） | 不影響 |
| `getConfigAgentDirName()`、`estimateSkillsTokens()` 移除 | 18.18.8／18.18.9 | companion 與 `patches/` 無引用（已 grep） | 不影響 |
| 新 `session_before_shutdown` hook；installer 預設改 standalone binary | 18.18.7／18.18.8 | 本專案走不可變 release，不用 installer | 不影響 |
| omp #18483（平行隔離合併掉改動） | — | issue 與 PR #18484 仍 OPEN（2026-11-13 查） | 照 DECISIONS 繼續等上游 |
