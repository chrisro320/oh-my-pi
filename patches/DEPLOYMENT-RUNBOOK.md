# 部署執行手冊（一頁）

補丁計畫的升級、安裝與回滾。所有驗證都在私有目錄與 `bwrap --unshare-net` 裡跑，不碰 provider、憑證或正式 agent 資料。

## 1. 一支指令升級

```sh
bash patches/upgrade.sh 19.8.15             # 驗證到「可安裝」為止
bash patches/upgrade.sh 19.8.15 --install   # 驗證後 prepare → installed smoke → publish
```

`upgrade.sh` 在 `/var/tmp/omp-upgrade-<version>/` 下依序執行，每步印出耗時：

| 步驟 | 做什麼 |
|---|---|
| a | 版本不同時建立 `.<version>-families`（改檔名／plan.tsv 的 `-v<old>`）、更新 `versions.json`、移除舊目錄；與登記版本相同時為 no-op |
| b | `bun install` 精確 `@oh-my-pi/pi-coding-agent@<version>` 到 `pristine/`，拒絕任何 `@oh-my-pi/*` 版本不符；每次從 pristine 重新複製出 `runtime/` |
| c | 以私有 `HOME` 執行 `apply.sh`（`OMP_PATCH_CANDIDATE=1`）；套不上就列出全部 failing entries 並停止 |
| d | 重寫 manifest 的 `version`、`archives` 套件清單與 `candidate_tree_sha256` |
| e | `bun build …/src/cli.ts --target=bun`（`omp-legacy-pi-modules` 是編譯期虛擬模組，唯一的 external） |
| f | `patches/smoke/` 四項：`version`、`cli-read`、`native-ipc`、`bound-controller` |
| g | 逐一執行 `patches/checks/*.ts`，任何失敗即失敗 |
| h | 沒有 `--install` 就停在這裡並印出安裝指令；有就 prepare、installed-path smoke、publish |

## 2. 補丁套不上時

流程會停下並印出 `PLAN FAIL <patch>`（以及在 chain 分析裡的 `CONFLICT`／`MISSING`），node_modules 未被寫入。套用一律零 fuzz（`patch --fuzz=0`）：上下文差一行也算套不上，只差上下文時以 `patch --fuzz=2` 套上後重新產生該補丁檔即可。

修法只有一種：**把該補丁 port 到新 upstream，直到它套得上、且對應的核心檢查通過為止**。不要改寫補丁以外的原版行為，也不要為上游 bug 或邊界情況加檢查或修正。port 完重跑同一支指令。

## 3. 安裝

`--install` 會把 runtime 與 ledger 複製到 `~/.bun/install/omp-releases/<version>-<candidate>-<runtime>-<ledger>/`，ledger 不含 `.retired` 與 `__pycache__`；installed-path smoke 通過才 `publish`，把 `~/.bun/bin/omp` 與 `~/.omp/patches` 指到新 release。發布前先關掉所有舊 omp session 與 broker：release launcher 以舊 owner 清單擋下啟動（exit 75），沒有強制繞過。

## 4. 第一次啟動前的 DB 備份

在**所有** omp 與 broker 都已結束的停機窗口內做，不要 `cp` 使用中的 `agent.db`／`-wal`／`-shm`：

```sh
D="$(mktemp -d "$HOME/omp-db-backup.$(date +%Y%m%dT%H%M%S).XXXXXX")"
sqlite3 -readonly "$HOME/.omp/agent/agent.db"    ".backup '$D/agent.db'"
sqlite3 -readonly "$HOME/.omp/agent/models.db"   ".backup '$D/models.db'"
chmod 600 "$D/agent.db" "$D/models.db"
sqlite3 -readonly "$D/agent.db"    'PRAGMA integrity_check;'
sqlite3 -readonly "$D/models.db"   'PRAGMA integrity_check;'
```

備份目錄留在 `$HOME` 下、不進 repo；確認兩個 `integrity_check` 都是 `ok` 再啟動新版。

## 5. 回滾規則

- **第一次啟動前**（receipt 仍是 staged、`production_admission_started` 為 false）：`python3 patches/publish-release.py rollback --release <release 路徑>` 還原上一個 launcher target 與 ledger；這是唯一的程式回滾方式，不動 agent DB／憑證。
- **第一次啟動後**：不再有 code-only 回滾。要退回舊資料只能另外、顯式地還原第 4 節的 DB 備份；不要為了繞過 admission 而重設 receipt 或還原舊 token 狀態。
