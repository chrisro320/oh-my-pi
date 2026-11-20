---
title: 下次升級：release launcher 清點程序時，其他程序起落不再擋下 OMP
status: review
created: 2026-11-14
base_commit: 785a6cb796801c7c7a27a88f058c3d27971aa283
---
RESUME: （待驗收）

- [ ] 暫停

## 目標
下次升級 OMP 時一併修 `patches/release-launcher.py`：只要有其他程序剛好起落，閘道就拒絕啟動（「process census unsettled」／「process census changed」），讓 Tern Projects 的 New chat 時好時壞（實測）。閘道對任何參數都先清點，所以 Projects 的 Resume、Tern 自己開 OMP 等所有經過 `~/.bun/bin/omp` 的啟動都可能同樣被擋（未實測）。修完後一般啟動不再被無關程序擋下，真的有舊版 OMP 時仍照舊擋。本人 2026-11-14 決定等下次升級再做，不為此單獨發布。

## 驗收
- [x] 🎯 背景不斷起落 `/bin/true` 時，`omp --version` 30 次都回「ready for a new process」（修前 30／30 拒絕）
- [x] 🎯 升級後在本人 Tern 的 Projects 與 Workspaces 按 New chat，都直接開出 OMP（tern-move 任務 `11-14-projects-omp-gate` 的 🎯 項）
- [x] 真的有舊版 OMP／broker 程序時，仍擋下並列出 old owners；讀不到擁有者的程序仍算 unresolved
- [x] 隨下次升級用 `patches/upgrade.sh` 正常發布，新 release 的 `launcher_sha256` 對應修改後的腳本

## 做法
- 已實作：`process_snapshot` 與 `old_owners` 讀取途中已消失的程序（`FileNotFoundError`／`ProcessLookupError`）直接略過；`PermissionError` 照舊算 unresolved，其餘讀取錯誤照舊 unsettled。前後兩次比對改為：第一次沒找到舊 owner 時再掃一次，第二次只要出現舊 owner 就照舊拒絕（「process census changed」）。只比對「會被當成舊 owner 的程序」，不含新版 runtime 程序與 launcher：兩者本來就允許存在，納入比對的話 Tern 同時開多個 OMP、19.0 常駐程序閒置退出再起，都會重現同樣的隨機拒絕。
- 不單獨發布：發布新 release 後，所有正在跑的 OMP 都算舊版，要全部關掉才能開新的，所以跟下次升級一起做。

## 分工
| 切片 | 職責 | 代理 | 驗收 |
|---|---|---|---|

## 證據
- 現況與重現步驟：`/mnt/data/Projects/tern-move/.tasks/11-14-projects-omp-gate/TASK.md` 的證據（Projects 實測 3 次 New chat 被拒 2 次；`omp --version` 安靜時 40／40 ready、背景起落 `/bin/true` 時 30／30「process census unsettled」）。
- 2026-11-20 沙箱實測（`bwrap --unshare-pid --unshare-net`，假 HOME／release，`--version`；一次性腳本跑完即刪）：修前（git HEAD 版）安靜 10/10 ready；背景起落 `/bin/true` 30 次中 23 次「process census unsettled」、6 次「process disappeared during admission census」、1 次 ready。修後安靜 10/10、起落中 30/30「ready for a new process」。
- 同一沙箱、背景持續起落下：`__omp_worker_daemon` 參數程序 5/5、comm 為 `omp-old` 的程序 5/5、receipt 記錄但缺 start_time 的 pid 5/5，皆回「restart required; old owners: <pid>」。`PermissionError`→unresolved 分支程式未改動，未另行實測。
- 2026-11-20 `upgrade.sh 19.0.1 --install` 發布 `~/.bun/install/omp-releases/19.0.1-499d79e60e10-ee29c18e-65cddcff`：`release.json` `launcher_sha256` = `bin/omp` = repo `patches/release-launcher.py` 的 sha256 `4b151850…6c41d`。
- 2026-11-20 19.0.1 首次啟動（`omp --version` = `omp/19.0.1 (installed; ready for a new process)`）、Tern 0.9.29 由本人從選單重開後，本人在 Projects 與 Workspaces 各按一次 New chat，回報「已測試，沒有問題」；tern-move `11-14-projects-omp-gate` 同步勾 🎯 並送交驗收。
## 紀錄
- 2026-11-14 建立
- 2026-11-14 暫停：本人決定等下次 OMP 升級再一起做，不為此單獨發布（恢復條件：下次 OMP 升級）
- 2026-11-14 RESUME → 下次升級時：照做法修 patches/release-launcher.py 的 process_snapshot 與…
- 2026-11-20 依文字計畫開工
- 2026-11-20 開始實作
- 2026-11-20 暫停：修正已隨 19.0.1 發布、launcher sha 已核對；剩 Tern New chat 重測需本人操作 Tern（恢復條件：本人在 Tern 的 Projects 與 Workspaces 各按一次 New chat（或請 tern-move 任務 11-14-projects-omp-gate 重測）並回報結果）
- 2026-11-20 開始實作
- 2026-11-20 未附改動報告：launcher 修改已在 commit 8dd6727f8，變更報告見 .tasks/stage/11-20-omp-upgrade/report.html §03
- 2026-11-20 送交驗收
