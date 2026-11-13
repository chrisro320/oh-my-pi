# r5-fix3-legs

派工池每份報告的原文，由 tasks 擴充自動存檔；證據請在 TASK.md 查證後另寫。

<!-- item r5-fix3-legs#1 bf6cfa97696eab11 -->
## r5-fix3-legs#1 · success

{
  "status": "complete",
  "files": [
    "patches/verify-context-notes-append-projection.ts",
    ".tasks/stage/11-13-omp-18200-upgrade/research/r5-fix3-report.md"
  ],
  "results": {
    "candidate_matrix_main": "10/10 PASS; exit 0",
    "candidate_matrix_worker": "10/10 PASS; exit 0",
    "stable_full_matrix_main": "21/21 PASS; exit 0",
    "stable_full_matrix_worker": "21/21 PASS; exit 0",
    "candidate_requested_batch": "5/5 PASS; full notebook 34/34; exit 0",
    "stable_requested_batch": "5/5 PASS; exit 0",
    "mutations": "Five isolated mutations, both modes: all 10 runs exit 1 on their own assertions; 20 named leg failures cover every changed/new leg.",
    "version_literals": "0 violations; exit 0",
    "runtime_hashes": "Candidate, previous candidate, stable and all matrix/control inputs unchanged."
  },
  "report": ".tasks/stage/11-13-omp-18200-upgrade/research/r5-fix3-report.md",
  "receipts": [
    "/var/tmp/omp-18200/r5fix3-legs-evidence/commands.json",
    "/var/tmp/omp-18200/r5fix3-legs-evidence/mutations.json",
    "/var/tmp/omp-18200/r5fix3-legs-evidence/runtime-hashes.json",
    "/var/tmp/omp-18200/r5fix3-candidate-selected.json",
    "/var/tmp/omp-18200/r5fix3-stable-selected.json"
  ],
  "notes": "No product defect exposed; product/rebase/TASK.md untouched. All private control checkouts removed and dedicated daemon stopped."
}

<!-- pool-summary 5030457850abf7d7 -->
## 池彙總（r5-fix3-legs）

Pool `r5-fix3-legs` completed (1 item(s), 1 batch(es)).

## r5-fix3-legs-1-b1 · agent `r5-fix3-legs-1` · completed
- [r5-fix3-legs#1] completed — # Target: gate legs + mutation controls for main's R5 fix 3 (product code alrea…

{
  "r5-fix3-legs#1": {
    "status": "complete",
    "files": [
      "patches/verify-context-notes-append-projection.ts",
      ".tasks/stage/11-13-omp-18200-upgrade/research/r5-fix3-report.md"
    ],
    "results": {
      "candidate_matrix_main": "10/10 PASS; exit 0",
      "candidate_matrix_worker": "10/10 PASS; exit 0",
      "stable_full_matrix_main": "21/21 PASS; exit 0",
      "stable_full_matrix_worker": "21/21 PASS; exit 0",
      "candidate_requested_batch": "5/5 PASS; full notebook 34/34; exit 0",
      "stable_requested_batch": "5/5 PASS; exit 0",
      "mutations": "Five isolated mutations, both modes: all 10 runs exit 1 on their own assertions; 20 named leg failures cover every changed/new leg.",
      "version_literals": "0 violations; exit 0",
      "runtime_hashes": "Candidate, previous candidate, stable and all matrix/control inputs unchanged."
    },
    "report": ".tasks/stage/11-13-omp-18200-upgrade/research/r5-fix3-report.md",
    "receipts": [
      "/var/tmp/omp-18200/r5fix3-legs-evidence/commands.json",
      "/var/tmp/omp-18200/r5fix3-legs-evidence/mutations.json",
      "/var/tmp/omp-18200/r5fix3-legs-evidence/runtime-hashes.json",
      "/var/tmp/omp-18200/r5fix3-candidate-selected.json",
      "/var/tmp/omp-18200/r5fix3-stable-selected.json"
    ],
    "notes": "No product defect exposed; product/rebase/TASK.md untouched. All private control checkouts removed and dedicated daemon stopped."
  }
}
Transcript: history://r5-fix3-legs-1 · full output: agent://r5-fix3-legs-1

Pool queue drained.
