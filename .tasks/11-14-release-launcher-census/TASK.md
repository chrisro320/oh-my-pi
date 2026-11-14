---
title: 下次升級：release launcher 清點程序時，其他程序起落不再擋下 OMP
status: paused
created: 2026-11-14
---
RESUME: 下次升級時：照做法修 patches/release-launcher.py 的 process_snapshot 與 old_owners 比對，加回歸（背景起落 /bin/true 時 omp --version 仍 ready、真舊版仍擋），隨 upgrade.sh 發布；升級後請 tern-move 任務 11-14-projects-omp-gate 在 Tern 重測 New chat。

- [x] 暫停
  - 原因：本人決定等下次 OMP 升級再一起做，不為此單獨發布
  - 恢復條件：下次 OMP 升級

## 目標
下次升級 OMP 時一併修 `patches/release-launcher.py`：只要有其他程序剛好起落，閘道就拒絕啟動（「process census unsettled」／「process census changed」），讓 Tern Projects 的 New chat 時好時壞（實測）。閘道對任何參數都先清點，所以 Projects 的 Resume、Tern 自己開 OMP 等所有經過 `~/.bun/bin/omp` 的啟動都可能同樣被擋（未實測）。修完後一般啟動不再被無關程序擋下，真的有舊版 OMP 時仍照舊擋。本人 2026-11-14 決定等下次升級再做，不為此單獨發布。

## 驗收
- [ ] 🎯 背景不斷起落 `/bin/true` 時，`omp --version` 30 次都回「ready for a new process」（修前 30／30 拒絕）
- [ ] 🎯 升級後在本人 Tern 的 Projects 與 Workspaces 按 New chat，都直接開出 OMP（tern-move 任務 `11-14-projects-omp-gate` 的 🎯 項）
- [ ] 真的有舊版 OMP／broker 程序時，仍擋下並列出 old owners；讀不到擁有者的程序仍算 unresolved
- [ ] 隨下次升級用 `patches/upgrade.sh` 正常發布，新 release 的 `launcher_sha256` 對應修改後的腳本

## 做法
- 方向（實作時再定）：`process_snapshot` 讀取途中已消失的程序（`FileNotFoundError`／`ProcessLookupError`）直接略過，不當成 unsettled；`PermissionError` 照舊算 unresolved。`old_owners` 的前後兩次比對只比對 OMP 相關程序（舊 root、launcher、`__omp_` worker、`--auth-broker`、comm 為 omp），不比對全部程序。
- 不單獨發布：發布新 release 後，所有正在跑的 OMP 都算舊版，要全部關掉才能開新的，所以跟下次升級一起做。

## 分工
| 切片 | 職責 | 代理 | 驗收 |
|---|---|---|---|

## 證據
- 現況與重現步驟：`/mnt/data/Projects/tern-move/.tasks/11-14-projects-omp-gate/TASK.md` 的證據（Projects 實測 3 次 New chat 被拒 2 次；`omp --version` 安靜時 40／40 ready、背景起落 `/bin/true` 時 30／30「process census unsettled」）。
## 紀錄
- 2026-11-14 建立
- 2026-11-14 暫停：本人決定等下次 OMP 升級再一起做，不為此單獨發布（恢復條件：下次 OMP 升級）
- 2026-11-14 RESUME → 下次升級時：照做法修 patches/release-launcher.py 的 process_snapshot 與…
