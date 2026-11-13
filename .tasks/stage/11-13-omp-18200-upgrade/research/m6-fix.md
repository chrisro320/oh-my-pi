# m6-fix

派工池每份報告的原文，由 tasks 擴充自動存檔；證據請在 TASK.md 查證後另寫。

<!-- item m6-fix#1 d43d9472980d2476 -->
## m6-fix#1 · success

{
  "status": "PASS",
  "report": ".tasks/stage/11-13-omp-18200-upgrade/research/m6-fix-report.md",
  "changes": [
    "verify-oauth-durable-refresh.ts, compaction-session-policy-probe.ts and verify-anthropic-thinking-drop-resume.ts now apply faults to disposable runtime copies before worker bootstrap. Removed late Bun.plugin hooks; controls require an evaluated-module marker and their behavioral failure.",
    "verify-subagent-warm-revival-prompt.ts excludes MockModel.calls from model wire serialization, retains all recorder assertions, records k-phase timings, asserts the initial three-step spawn actually completes, and requires the steps mutation's exact behavioral failure rather than accepting a timeout."
  ],
  "findings": {
    "loader_failure_new_in_18_20_0": false,
    "stable_before": "All three loader-control gates failed identically in stable worker mode (exits 1): late onLoad callback count remained zero. THREAD_SERVICES eagerly imports auth/executor/SDK modules before the gate installs its plugin.",
    "steps_failure": "Gate fixture problem, not a task.steps/0101 product bug. Enumerable MockModel.calls exposed recorded live contexts/options to SessionPublisher's recursive model serialization, producing repeated stack overflows and delaying worker timers. The original isolated scenario blocked inside the initial public spawn before park/restore. Hiding the observation-only recorder removes that recursion without changing runtime sources.",
    "steps_final": "Pinned candidate k completes in 74 ms main / 78 ms worker. Both send all three initial requests, then restore interrupted step two and remaining step three. Removing steps produces the required red assertion: 'restore must finish step two and send step three exactly once, got 1 requests' in both modes."
  },
  "verification": {
    "accepted_cells": "16/16 PASS: all four gates on candidate and stable, both main and worker, via worker-matrix.sh. Complete commands, exits and stdout/stderr: research/m6-fix-accepted-cells.json.",
    "candidate": "8/8 PASS on a fresh copy of /home/chris/checkouts/r5-through18. Runtime sha256 before/after and source after all equal 18c2724134d75c09d0a2df260dafca69d750ada06c66ae1a83898321faf1d561 (17,471 entries).",
    "stable": "8/8 PASS. OAuth 69 scenarios; thinking five legs / 46 offline requests; policy and target-key legs; warm revival 12 scenarios. Source/copy digest 43915f3fc7a6ddd9d5a6b66438a4e9d59ea6cb0752d8e185ec9fc92a5aa33548 in both digest receipts.",
    "negative_controls": "132 mutation-child observations rejected across accepted cells, including all changed controls in both modes. Candidate controls per mode: OAuth 8, policy 8, thinking 8, warm revival 9; stable: 9, 8, 8, 8.",
    "static": "python3 patches/verify-no-version-literals.py: exit 0, TOTAL 0 version literals.",
    "isolation": "All execution offline with bwrap --unshare-net and private HOME/XDG. No rebase, family, product, worker-runner, apply.sh or TASK.md edits; no install or real API requests."
  },
  "copy_anomaly": "First candidate /tmp copy had one differing native addon byte; cause unestablished and reported to xd://report_issue. Its preliminary candidate results were excluded. All eight accepted candidate cells were rerun on a fresh hash-verified copy, whose hash stayed unchanged. Temporary runtime copies removed.",
  "remaining_for_main": "No unresolved finding for these four cells. Use the updated gates against the final integrated R5-fence candidate in M8; this slice tested the specifically assigned pinned r5-through18 runtime, not a full matrix/menu or oracle."
}

<!-- pool-summary 6519476e902a170d -->
## 池彙總（m6-fix）

Pool `m6-fix` completed (1 item(s), 1 batch(es)).

## m6-fix-1-b1 · agent `m6-fix-1` · completed
- [m6-fix#1] completed — # Target: the 4 worker-mode FAIL cells of the 18.20.0 M6 dual-mode matrix (all …

{
  "m6-fix#1": {
    "status": "PASS",
    "report": ".tasks/stage/11-13-omp-18200-upgrade/research/m6-fix-report.md",
    "changes": [
      "verify-oauth-durable-refresh.ts, compaction-session-policy-probe.ts and verify-anthropic-thinking-drop-resume.ts now apply faults to disposable runtime copies before worker bootstrap. Removed late Bun.plugin hooks; controls require an evaluated-module marker and their behavioral failure.",
      "verify-subagent-warm-revival-prompt.ts excludes MockModel.calls from model wire serialization, retains all recorder assertions, records k-phase timings, asserts the initial three-step spawn actually completes, and requires the steps mutation's exact behavioral failure rather than accepting a timeout."
    ],
    "findings": {
      "loader_failure_new_in_18_20_0": false,
      "stable_before": "All three loader-control gates failed identically in stable worker mode (exits 1): late onLoad callback count remained zero. THREAD_SERVICES eagerly imports auth/executor/SDK modules before the gate installs its plugin.",
      "steps_failure": "Gate fixture problem, not a task.steps/0101 product bug. Enumerable MockModel.calls exposed recorded live contexts/options to SessionPublisher's recursive model serialization, producing repeated stack overflows and delaying worker timers. The original isolated scenario blocked inside the initial public spawn before park/restore. Hiding the observation-only recorder removes that recursion without changing runtime sources.",
      "steps_final": "Pinned candidate k completes in 74 ms main / 78 ms worker. Both send all three initial requests, then restore interrupted step two and remaining step three. Removing steps produces the required red assertion: 'restore must finish step two and send step three exactly once, got 1 requests' in both modes."
    },
    "verification": {
      "accepted_cells": "16/16 PASS: all four gates on candidate and stable, both main and worker, via worker-matrix.sh. Complete commands, exits and stdout/stderr: research/m6-fix-accepted-cells.json.",
      "candidate": "8/8 PASS on a fresh copy of /home/chris/checkouts/r5-through18. Runtime sha256 before/after and source after all equal 18c2724134d75c09d0a2df260dafca69d750ada06c66ae1a83898321faf1d561 (17,471 entries).",
      "stable": "8/8 PASS. OAuth 69 scenarios; thinking five legs / 46 offline requests; policy and target-key legs; warm revival 12 scenarios. Source/copy digest 43915f3fc7a6ddd9d5a6b66438a4e9d59ea6cb0752d8e185ec9fc92a5aa33548 in both digest receipts.",
      "negative_controls": "132 mutation-child observations rejected across accepted cells, including all changed controls in both modes. Candidate controls per mode: OAuth 8, policy 8, thinking 8, warm revival 9; stable: 9, 8, 8, 8.",
      "static": "python3 patches/verify-no-version-literals.py: exit 0, TOTAL 0 version literals.",
      "isolation": "All execution offline with bwrap --unshare-net and private HOME/XDG. No rebase, family, product, worker-runner, apply.sh or TASK.md edits; no install or real API requests."
    },
    "copy_anomaly": "First candidate /tmp copy had one differing native addon byte; cause unestablished and reported to xd://report_issue. Its preliminary candidate results were excluded. All eight accepted candidate cells were rerun on a fresh hash-verified copy, whose hash stayed unchanged. Temporary runtime copies removed.",
    "remaining_for_main": "No unresolved finding for these four cells. Use the updated gates against the final integrated R5-fence candidate in M8; this slice tested the specifically assigned pinned r5-through18 runtime, not a full matrix/menu or oracle."
  }
}
Transcript: history://m6-fix-1 · full output: agent://m6-fix-1

Pool queue drained.
