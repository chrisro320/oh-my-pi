# r5-fix

派工池每份報告的原文，由 tasks 擴充自動存檔；證據請在 TASK.md 查證後另寫。

<!-- item r5-fix#1 acb728e0b4c07903 -->
## r5-fix#1 · success

{
  "status": "complete",
  "report": ".tasks/stage/11-13-omp-18200-upgrade/research/r5-fix-report.md",
  "changes": [
    "Restored generation/session/cancellation admission predicates for prompt and automatic retry-primary restoration, including scheduled continuation generation capture.",
    "Added a pre-commit captured-model check so pending credential resolution cannot overwrite a newer explicit model selection.",
    "Restored post-work-pool IRC ownership checks: drop replaced-transcript records and park in-session superseded wakes before notebook flush or prompt.",
    "Added eight public/session race legs to verify-context-notes-append-projection.ts, with three independent fence-removal controls covering every leg."
  ],
  "provenance": {
    "amendments": [
      "family-persistent-prefix-resume: turn-recovery.ts, propagated through 0099",
      "family-compaction: agent-session.ts, propagated through 0090 and 0092"
    ],
    "record_resolution": "All non-seed changes recorded; final cross-family audit PASS.",
    "check": {
      "exit": 0,
      "accepted": 18,
      "replay_equals_work": true,
      "digest": "346b3aba51ab410ee7af96e60ee3dd10f66f0e16f2298fc474b7bbc6d0e064f0"
    }
  },
  "runtime": {
    "path": "/home/chris/checkouts/r5fix-through18/node_modules",
    "sha256": "5bd58d7ecb9f19dd96054701a583071a82b9b8ceb0f572c17c2541945cfd6957",
    "entries": 17471,
    "source_snapshot": "/var/tmp/omp-18200/r5fix-accepted-through18-snapshot",
    "original_smoke_runtime_modified": false
  },
  "verification": {
    "candidate": {
      "notebook_projection": "PASS 23/23, including all eight new race legs and existing cancellation leg",
      "warm_revival": "PASS 13/13 plus nine mutation controls, including task.steps",
      "rollover": "PASS 19/19",
      "extensions_load": "PASS 8/8, nine companions",
      "thread_isolation": "PASS 9/9",
      "retry_slow_schedule": "PASS five public-session cases, worker settings mirror and five mutation controls; exit 0 with normal 900-second allowance"
    },
    "stable": {
      "notebook_projection": "PASS 20/20 executed scenarios; six new abort/new/switch legs PASS",
      "skips": "Two pure-model-selection legs explicitly SKIP: stable only fences generations, while public setModel does not supersede the prompt generation. Candidate fixes this pre-existing limitation."
    },
    "mutations": "All eight new legs failed their own behavioral assertions across admission, model and IRC fence-removal controls; every control exited 1 and retained its input runtime hash.",
    "tool_tests": "19/19 PASS, exit 0",
    "version_literals": "0 violations across 125 files, exit 0",
    "runtime_hashes": "Unchanged in candidate, stable and all mutation receipts"
  },
  "receipts": [
    "/var/tmp/omp-18200/r5fix-candidate-final.json",
    "/var/tmp/omp-18200/r5fix-stable-final.json",
    "/var/tmp/omp-18200/r5fix-retry-final.json",
    "/var/tmp/omp-18200/r5fix-evidence/commands.json",
    "/var/tmp/omp-18200/r5fix-evidence/mutations.json"
  ],
  "intermediate_failures": "Recorded transparently in the report: initial notebook timeout and temporary callback issue repaired; the combined candidate receipt has five required PASS rows but overall exit 1 from an insufficient 120-second retry timeout. The subsequent complete retry invocation exited 0.",
  "scope": "No export, full menu, install, real API request, live ~/.omp writes, commits or TASK.md edits. Mutation checkouts removed; fixed runtime retained. Main can review and export the accepted repairs."
}

<!-- pool-summary 260135d07a6cb651 -->
## 池彙總（r5-fix）

Pool `r5-fix` completed (1 item(s), 1 batch(es)).

## r5-fix-1-b1 · agent `r5-fix-1` · completed
- [r5-fix#1] completed — # Target: fix the two R5-review P2 ownership races in the 18.20.0 plan (rebase …

{
  "r5-fix#1": {
    "status": "complete",
    "report": ".tasks/stage/11-13-omp-18200-upgrade/research/r5-fix-report.md",
    "changes": [
      "Restored generation/session/cancellation admission predicates for prompt and automatic retry-primary restoration, including scheduled continuation generation capture.",
      "Added a pre-commit captured-model check so pending credential resolution cannot overwrite a newer explicit model selection.",
      "Restored post-work-pool IRC ownership checks: drop replaced-transcript records and park in-session superseded wakes before notebook flush or prompt.",
      "Added eight public/session race legs to verify-context-notes-append-projection.ts, with three independent fence-removal controls covering every leg."
    ],
    "provenance": {
      "amendments": [
        "family-persistent-prefix-resume: turn-recovery.ts, propagated through 0099",
        "family-compaction: agent-session.ts, propagated through 0090 and 0092"
      ],
      "record_resolution": "All non-seed changes recorded; final cross-family audit PASS.",
      "check": {
        "exit": 0,
        "accepted": 18,
        "replay_equals_work": true,
        "digest": "346b3aba51ab410ee7af96e60ee3dd10f66f0e16f2298fc474b7bbc6d0e064f0"
      }
    },
    "runtime": {
      "path": "/home/chris/checkouts/r5fix-through18/node_modules",
      "sha256": "5bd58d7ecb9f19dd96054701a583071a82b9b8ceb0f572c17c2541945cfd6957",
      "entries": 17471,
      "source_snapshot": "/var/tmp/omp-18200/r5fix-accepted-through18-snapshot",
      "original_smoke_runtime_modified": false
    },
    "verification": {
      "candidate": {
        "notebook_projection": "PASS 23/23, including all eight new race legs and existing cancellation leg",
        "warm_revival": "PASS 13/13 plus nine mutation controls, including task.steps",
        "rollover": "PASS 19/19",
        "extensions_load": "PASS 8/8, nine companions",
        "thread_isolation": "PASS 9/9",
        "retry_slow_schedule": "PASS five public-session cases, worker settings mirror and five mutation controls; exit 0 with normal 900-second allowance"
      },
      "stable": {
        "notebook_projection": "PASS 20/20 executed scenarios; six new abort/new/switch legs PASS",
        "skips": "Two pure-model-selection legs explicitly SKIP: stable only fences generations, while public setModel does not supersede the prompt generation. Candidate fixes this pre-existing limitation."
      },
      "mutations": "All eight new legs failed their own behavioral assertions across admission, model and IRC fence-removal controls; every control exited 1 and retained its input runtime hash.",
      "tool_tests": "19/19 PASS, exit 0",
      "version_literals": "0 violations across 125 files, exit 0",
      "runtime_hashes": "Unchanged in candidate, stable and all mutation receipts"
    },
    "receipts": [
      "/var/tmp/omp-18200/r5fix-candidate-final.json",
      "/var/tmp/omp-18200/r5fix-stable-final.json",
      "/var/tmp/omp-18200/r5fix-retry-final.json",
      "/var/tmp/omp-18200/r5fix-evidence/commands.json",
      "/var/tmp/omp-18200/r5fix-evidence/mutations.json"
    ],
    "intermediate_failures": "Recorded transparently in the report: initial notebook timeout and temporary callback issue repaired; the combined candidate receipt has five required PASS rows but overall exit 1 from an insufficient 120-second retry timeout. The subsequent complete retry invocation exited 0.",
    "scope": "No export, full menu, install, real API request, live ~/.omp writes, commits or TASK.md edits. Mutation checkouts removed; fixed runtime retained. Main can review and export the accepted repairs."
  }
}
Transcript: history://r5-fix-1 · full output: agent://r5-fix-1

Pool queue drained.
