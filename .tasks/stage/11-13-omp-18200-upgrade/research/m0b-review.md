# m0b-review

派工池每份報告的原文，由 tasks 擴充自動存檔；證據請在 TASK.md 查證後另寫。

<!-- item m0b-review#1 ea0f19b63a896195 -->
## m0b-review#1 · success

{
  "findings": [
    {
      "title": "Exclude retired Devin declarations from the Codex type probe",
      "body": "The 18.20.0 plan retires the Devin-wire family, but this probe still unconditionally imports `mapOptionsForApi` and calls it with `conversationId`. The upstream 18.20.0 declarations export neither that helper nor the added option; the 18.18.6 Devin patch supplied them. Consequently the 0070/0096 gate fails its `tsc` check on the candidate even though those capabilities remain supported. Guard both the import and its call by the owning Devin capability, as the adjacent 0034 and 0010 probes are guarded.",
      "priority": 1,
      "confidence": 1,
      "file_path": "patches/verify-codex-compaction-chain-fail-closed.ts",
      "line_start": 1118,
      "line_end": 1120
    },
    {
      "title": "Skip all 0095-only request-purpose producer assertions",
      "body": "The new 0095 guard skips the session-side producer but leaves the earlier edit-auto-repair and memory-job `sideStep` assertions unconditional. Those producers receive `requestPurpose: \"side\"` from the retired 0095 patch; upstream 18.20.0 sends neither that marker nor `initiatorOverride`, so the retained 0074 audit gate classifies their requests as main and fails its side-work assertion. Guard those producer legs by 0095 as well, or retire the archive-specific gate for 18.20.0 when the raw archive is removed, while preserving the 18.18.6 checks.",
      "priority": 1,
      "confidence": 1,
      "file_path": "patches/verify-anthropic-request-audit.ts",
      "line_start": 502,
      "line_end": 506
    },
    {
      "title": "Preserve stable companions across installation and rollback",
      "body": "The installation procedure removes six companions before `prepare`, while the still-active 18.18.6 release requires those same modules. If preparation or smoke fails, the old release remains selected but its next startup lacks the removed extensions; a pre-admission rollback has the same problem because `publish-release.py restore` restores only the launcher and ledger, not companions. Preserve the exact old companion bytes and make their removal reversible on failure or rollback, with the cutover coordinated with publication.",
      "priority": 1,
      "confidence": 0.99,
      "file_path": "patches/DEPLOYMENT-RUNBOOK.md",
      "line_start": 84,
      "line_end": 84
    },
    {
      "title": "Keep retained worker-mirror checks outside the retired cache leg",
      "body": "Both 0033 and 0083 are absent from the 18.20.0 plan, so this guard skips the entire leg, not just its retired cache-hit and model-mention assertions. The skipped code also checks retained `RemoteAgentSession` methods including `setWorkPoolYieldItems` and `runEphemeralTurn` and the mirrored session-agent state; those checks no longer run for the candidate even though worker-mode behavior remains in scope. Split the retained mirror checks into an independently selected leg and guard only the retired assertions.",
      "priority": 2,
      "confidence": 0.98,
      "file_path": "patches/verify-worker-runtime.ts",
      "line_start": 101,
      "line_end": 101
    },
    {
      "title": "Require both upstream native addon entries before passing",
      "body": "`check_upstream` iterates whatever happens to be in `native.files` without validating the required set. If that list is empty, or contains only one variant, the verifier still prints PASS after checking zero or one addons; this remains true with `--tgz-cache`, because its archive-member loop uses the same list. Require exactly the modern and baseline filenames with valid pinned hashes before comparing the archive and runtime, so a missing entry cannot turn native validation into a no-op.",
      "priority": 2,
      "confidence": 1,
      "file_path": "patches/verify-native-overlay.py",
      "line_start": 101,
      "line_end": 105
    },
    {
      "title": "Fail when the capability menu query fails",
      "body": "If the new `apply.sh --print-capabilities` subprocess fails, for example because the manifest is malformed or Python is unavailable, its empty stdout becomes an empty capability set. A direct invocation of this gate can then omit the 18.18.6 0034 and 0010 published-type checks and still report PASS rather than reporting the plan-resolution failure. Check the subprocess exit code and include stderr before using its output, as the other changed gates do.",
      "priority": 2,
      "confidence": 0.99,
      "file_path": "patches/verify-codex-compaction-chain-fail-closed.ts",
      "line_start": 54,
      "line_end": 57
    },
    {
      "title": "Require a coverage table for each registered plan",
      "body": "The new section scan accepts any one matching table as sufficient. If the candidate's section is removed, renamed, or has no recognizable rows while the 18.18.6 table remains, the checker skips the candidate and reports PASS for the predecessor alone; previously a missing candidate section was an error. Compare the checked versions against the registered plans and fail for a missing or duplicate table.",
      "priority": 2,
      "confidence": 1,
      "file_path": "patches/verify-gate-coverage.py",
      "line_start": 84,
      "line_end": 87
    },
    {
      "title": "Include the non-canonical engram extension in the install removal step",
      "body": "The approved retirement explicitly includes `engram.ts` and defers its removal until installation, but this runbook lists only the seven manifest-retired entries and calls that list authoritative. `engram.ts` is non-canonical and absent from `retired_companions`, so following the documented removal and passing `apply` can leave it installed. Add its separate installation-time removal to the procedure without requiring it in the canonical companion set.",
      "priority": 2,
      "confidence": 0.99,
      "file_path": "patches/DEPLOYMENT-RUNBOOK.md",
      "line_start": 84,
      "line_end": 84
    }
  ],
  "overall_correctness": "incorrect",
  "explanation": "The candidate gate selection retains assertions for retired capabilities and drops retained worker-boundary checks; the native verifier and coverage checker also have false-pass paths. The documented companion cutover can leave the stable release without its extensions after a failed installation or rollback. Review was static and read-only; no tests, gates, or builds were run.",
  "confidence": 0.99
}

<!-- pool-summary 7537a7c7041234b0 -->
## 池彙總（m0b-review）

Pool `m0b-review` completed (1 item(s), 1 batch(es)).

## m0b-review-1-b1 · agent `m0b-review-1` · completed
- [m0b-review#1] completed — # Review: M0b (plan-aware gate legs, companion sets per plan, native without ov…

{
  "m0b-review#1": {
    "findings": [
      {
        "title": "Exclude retired Devin declarations from the Codex type probe",
        "body": "The 18.20.0 plan retires the Devin-wire family, but this probe still unconditionally imports `mapOptionsForApi` and calls it with `conversationId`. The upstream 18.20.0 declarations export neither that helper nor the added option; the 18.18.6 Devin patch supplied them. Consequently the 0070/0096 gate fails its `tsc` check on the candidate even though those capabilities remain supported. Guard both the import and its call by the owning Devin capability, as the adjacent 0034 and 0010 probes are guarded.",
        "priority": 1,
        "confidence": 1,
        "file_path": "patches/verify-codex-compaction-chain-fail-closed.ts",
        "line_start": 1118,
        "line_end": 1120
      },
      {
        "title": "Skip all 0095-only request-purpose producer assertions",
        "body": "The new 0095 guard skips the session-side producer but leaves the earlier edit-auto-repair and memory-job `sideStep` assertions unconditional. Those producers receive `requestPurpose: \"side\"` from the retired 0095 patch; upstream 18.20.0 sends neither that marker nor `initiatorOverride`, so the retained 0074 audit gate classifies their requests as main and fails its side-work assertion. Guard those producer legs by 0095 as well, or retire the archive-specific gate for 18.20.0 when the raw archive is removed, while preserving the 18.18.6 checks.",
        "priority": 1,
        "confidence": 1,
        "file_path": "patches/verify-anthropic-request-audit.ts",
        "line_start": 502,
        "line_end": 506
      },
      {
        "title": "Preserve stable companions across installation and rollback",
        "body": "The installation procedure removes six companions before `prepare`, while the still-active 18.18.6 release requires those same modules. If preparation or smoke fails, the old release remains selected but its next startup lacks the removed extensions; a pre-admission rollback has the same problem because `publish-release.py restore` restores only the launcher and ledger, not companions. Preserve the exact old companion bytes and make their removal reversible on failure or rollback, with the cutover coordinated with publication.",
        "priority": 1,
        "confidence": 0.99,
        "file_path": "patches/DEPLOYMENT-RUNBOOK.md",
        "line_start": 84,
        "line_end": 84
      },
      {
        "title": "Keep retained worker-mirror checks outside the retired cache leg",
        "body": "Both 0033 and 0083 are absent from the 18.20.0 plan, so this guard skips the entire leg, not just its retired cache-hit and model-mention assertions. The skipped code also checks retained `RemoteAgentSession` methods including `setWorkPoolYieldItems` and `runEphemeralTurn` and the mirrored session-agent state; those checks no longer run for the candidate even though worker-mode behavior remains in scope. Split the retained mirror checks into an independently selected leg and guard only the retired assertions.",
        "priority": 2,
        "confidence": 0.98,
        "file_path": "patches/verify-worker-runtime.ts",
        "line_start": 101,
        "line_end": 101
      },
      {
        "title": "Require both upstream native addon entries before passing",
        "body": "`check_upstream` iterates whatever happens to be in `native.files` without validating the required set. If that list is empty, or contains only one variant, the verifier still prints PASS after checking zero or one addons; this remains true with `--tgz-cache`, because its archive-member loop uses the same list. Require exactly the modern and baseline filenames with valid pinned hashes before comparing the archive and runtime, so a missing entry cannot turn native validation into a no-op.",
        "priority": 2,
        "confidence": 1,
        "file_path": "patches/verify-native-overlay.py",
        "line_start": 101,
        "line_end": 105
      },
      {
        "title": "Fail when the capability menu query fails",
        "body": "If the new `apply.sh --print-capabilities` subprocess fails, for example because the manifest is malformed or Python is unavailable, its empty stdout becomes an empty capability set. A direct invocation of this gate can then omit the 18.18.6 0034 and 0010 published-type checks and still report PASS rather than reporting the plan-resolution failure. Check the subprocess exit code and include stderr before using its output, as the other changed gates do.",
        "priority": 2,
        "confidence": 0.99,
        "file_path": "patches/verify-codex-compaction-chain-fail-closed.ts",
        "line_start": 54,
        "line_end": 57
      },
      {
        "title": "Require a coverage table for each registered plan",
        "body": "The new section scan accepts any one matching table as sufficient. If the candidate's section is removed, renamed, or has no recognizable rows while the 18.18.6 table remains, the checker skips the candidate and reports PASS for the predecessor alone; previously a missing candidate section was an error. Compare the checked versions against the registered plans and fail for a missing or duplicate table.",
        "priority": 2,
        "confidence": 1,
        "file_path": "patches/verify-gate-coverage.py",
        "line_start": 84,
        "line_end": 87
      },
      {
        "title": "Include the non-canonical engram extension in the install removal step",
        "body": "The approved retirement explicitly includes `engram.ts` and defers its removal until installation, but this runbook lists only the seven manifest-retired entries and calls that list authoritative. `engram.ts` is non-canonical and absent from `retired_companions`, so following the documented removal and passing `apply` can leave it installed. Add its separate installation-time removal to the procedure without requiring it in the canonical companion set.",
        "priority": 2,
        "confidence": 0.99,
        "file_path": "patches/DEPLOYMENT-RUNBOOK.md",
        "line_start": 84,
        "line_end": 84
      }
    ],
    "overall_correctness": "incorrect",
    "explanation": "The candidate gate selection retains assertions for retired capabilities and drops retained worker-boundary checks; the native verifier and coverage checker also have false-pass paths. The documented companion cutover can leave the stable release without its extensions after a failed installation or rollback. Review was static and read-only; no tests, gates, or builds were run.",
    "confidence": 0.99
  }
}
Transcript: history://m0b-review-1 · full output: agent://m0b-review-1

Pool queue drained.
