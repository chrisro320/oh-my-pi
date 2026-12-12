# Staged tasks

After review, move accepted task folders into `.tasks/archive/` at any depth. To reopen an archived task, move it back to `.tasks/stage/` and run `reopen`.

- [paused] 11-08-notes-precompact-branch-subagents  壓縮前存筆記、子代理筆記模式與分支繼承、平行合併鎖
- [halted] 11-08-omp-retire-ticked  執行退役清單勾選的 8 項 — stopped at: 尚未開工：只寫好目標、驗收、做法 — reason: 使用者 2026-11-08 決定先留紀錄、暫不執行；開工前先決定 0050 — from: 11-07-omp-version-agnostic-gates
- [review] 11-09-omp-18186-upgrade  OMP 18.18.6 升級（計畫與實作同一任務） — acceptance: 12/12 — report: .tasks/stage/11-09-omp-18186-upgrade/report.html — from: 11-07-omp-18180-implement
- [review] 11-10-context-notes-diagnostics  減少筆記狀態誤填與重複存檔失敗 — acceptance: 5/5 — report: .tasks/stage/11-10-context-notes-diagnostics/report.html — from: 10-25-context-notes-retention
- [review] 11-10-repository-guidelines  精簡重寫 Repository Guidelines — acceptance: 7/7
- [review] 11-10-rollover-answered-request  rollover 補回已回覆的請求不再被當成新插話 — acceptance: 5/5
- [review] 11-11-init-prompt-guidelines  精簡 /init 指令：只寫現況、不重複、準確 — acceptance: 7/7 — from: 11-10-repository-guidelines
- [review] 11-11-trellis-detach  現行文件不再指向 .trellis — acceptance: 3/3
- [halted] 11-13-omp-18200-upgrade  OMP 18.20.0 升級（計畫與實作同一任務） — stopped at: 18.20.0 已發布安裝（release 18.20.0-c44921d6f845-50ea7524-2fa23fe6），待本人重開 — reason: 流程本身被本人判定有重大問題；剩餘的筆記檢查清理、全量檢查、PATCHES 摘要由 11-13-omp-upgrade-redo 取代，資料庫備份併入該任務的待答題 — from: 11-09-omp-18186-upgrade
- [review] 11-13-omp-upgrade-redo  重做升級流程：補丁全留、檢查砍到 1,000 行 — acceptance: 7/7 — from: 11-13-omp-18200-upgrade
- [review] 11-14-release-launcher-census  下次升級：release launcher 清點程序時，其他程序起落不再擋下 OMP — acceptance: 4/4
- [review] 11-17-context-notes-branch-false-alarm  筆記存檔不再誤報「分支已變更」 — acceptance: 5/5 — report: .tasks/stage/11-17-context-notes-branch-false-alarm/report.html
- [review] 11-20-omp-upgrade  OMP 升級到 19.0.1（計畫與實作同一任務） — acceptance: 4/4 — report: .tasks/stage/11-20-omp-upgrade/report.html
- [review] 11-30-omp-1930-upgrade  OMP 升級到 19.3.0（計畫與實作同一任務） — acceptance: 5/5 — report: .tasks/stage/11-30-omp-1930-upgrade/report.html — from: 11-20-omp-upgrade
- [review] 12-05-omp-1944-upgrade  OMP 升級到 19.4.4（計畫與實作同一任務） — acceptance: 5/5 — report: .tasks/stage/12-05-omp-1944-upgrade/report.html — from: 11-30-omp-1930-upgrade
- [review] 12-09-omp-19410-upgrade  OMP 升級到 19.4.10（計畫與實作同一任務） — acceptance: 4/4 — report: .tasks/stage/12-09-omp-19410-upgrade/report.html — from: 12-05-omp-1944-upgrade
- [review] 12-11-context-notes-merge  Preserve working memory across topic switches — acceptance: 9/9 — from: 11-10-context-notes-diagnostics
- [dropped] 12-12-notes-midpoint-reminder  Remind once at 45% only when the window has no notebook save — reason: User declined: a conditional 45% reminder adds companion maintenance across OMP upgrades for little gain; the native ne… — from: 12-11-context-notes-merge
- [review] 12-12-omp-1951-upgrade  Upgrade OMP to 19.5.1 — acceptance: 6/6 — report: .tasks/stage/12-12-omp-1951-upgrade/report.html — from: 12-09-omp-19410-upgrade
