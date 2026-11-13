# r5-review

派工池每份報告的原文，由 tasks 擴充自動存檔；證據請在 TASK.md 查證後另寫。

<!-- item r5-review#1 13a90c6e1c3da0fd -->
## r5-review#1 · success

{
  "findings": [
    {
      "title": "Pass the admission fence into fallback restoration",
      "body": "When an expired model fallback is being restored, this new post-preflight fence runs only after `maybeRestoreRetryFallbackPrimary()` has returned, but the call at this prompt path does not pass an admission predicate. If the user aborts, changes session, or selects another model while that helper awaits `getApiKey(primaryModel)`, the helper still commits `setModelWithProviderSessionReset(primaryModel)`, clears the active fallback, and appends an ephemeral model-change entry before the fence observes the stale generation. This can overwrite a successor model and record the selection in the wrong transcript; the 18.18.6 caller passed its `isCurrent` predicate. Pass the captured generation/session/cancellation predicate into the helper (and retain the equivalent guard for automatic continuation) before allowing the next setup phase.",
      "priority": 2,
      "confidence": 0.99,
      "file_path": "pi-coding-agent/src/session/agent-session.ts",
      "line_start": 9735,
      "line_end": 9736
    },
    {
      "title": "Recheck IRC wake ownership after the work-pool rebuild",
      "body": "An IRC wake captures `generation` and then awaits `whenWorkPoolYieldSettled()`. After the retired 0010 hunk is removed, this callback has no generation, disposal, or session-transition check before the newly added notebook flush and `agent.prompt(records)`. If `/new`, a branch/session switch, or an abort completes while the work-pool prompt rebuild is pending, the callback can flush pending notes and start the old wake on the replacement transcript, producing an unsolicited turn and leaking old-session records; the 18.18.6 implementation parked the records on this supersede path. Restore an ownership check after the await and defer/drop stale records as appropriate without restoring the retired idle reservation.",
      "priority": 2,
      "confidence": 0.98,
      "file_path": "pi-coding-agent/src/session/agent-session.ts",
      "line_start": 1902,
      "line_end": 1904
    }
  ],
  "overall_correctness": "incorrect",
  "explanation": "The final through-18 source and the reported candidate/stable gate receipts cover the requested OAuth, warm-replay, thinking-drop, retry, warm revival, native-dialog, and rollover behavior, but the upgrade loses two retained prompt/session-ownership fences while removing 0010: fallback restoration can commit after its admission is canceled, and an IRC wake can dispatch after its captured generation is superseded. Both are concrete races in the accepted snapshot, despite the positive scoped gate receipts.",
  "confidence": 0.99,
  "areas_without_additional_findings": [
    "0090 OAuthAccessResolution.apiKey propagation through account-pinned and worker paths, durable refresh ownership, /auth-unlock, Claude version retry interaction, and per-window auto-redeem: no additional finding.",
    "0092 warm replay, idle recap/compaction start-time ownership, errorMessage side-call records, Anthropic statefulResponses:false, requestPurpose retirement, and the full warm-replay/extension-hook gates: no additional upgrade-introduced finding. The idle-maintenance arm-time warm-replay gap was present in the 18.18.6 stable source and was excluded as pre-existing.",
    "0094 stateful thinking-drop memory versus upstream route-static strip-thinking-history, 0098 TLS classification, 0099 observable retry ladder, and 0103 advisor/native dialog behavior: no additional finding.",
    "0101 persisted prompt and pooled yield restoration, including the new task.steps warm-revival scenario and untouched autoParallel path: no finding.",
    "0104 out:// answer ordering, matching result boundary, failure/non-output/bash exclusions, escaping/cap, resume and second-rollover byte identity: no finding.",
    "R4 notebook cancellation fence itself: the final candidate gate and mutation control pass; the separate fallback-restoration race is reported above. The R4 snapcompact setImmediate witness and microtask mutation control are consistent.",
    "Reported scoped evidence: R5 reports fuzz-0 replay_equals_work with digest ec340197…, candidate 14/14 initial selected gates plus final steps/notebook/rollover receipts, stable 15/15, and unchanged runtime hashes. Read-only review only; no builds, tests, network requests, or live-install access were performed."
  ]
}

<!-- pool-summary 57447d4c3ad6fad6 -->
## 池彙總（r5-review）

Pool `r5-review` completed (1 item(s), 1 batch(es)).

## r5-review-1-b1 · agent `r5-review-1` · completed
- [r5-review#1] completed — # Review: R5 (chain 11–18: 0090, 0092, 0094, 0098, 0099, 0101, 0103, 0104) + R4…

{
  "r5-review#1": {
    "findings": [
      {
        "title": "Pass the admission fence into fallback restoration",
        "body": "When an expired model fallback is being restored, this new post-preflight fence runs only after `maybeRestoreRetryFallbackPrimary()` has returned, but the call at this prompt path does not pass an admission predicate. If the user aborts, changes session, or selects another model while that helper awaits `getApiKey(primaryModel)`, the helper still commits `setModelWithProviderSessionReset(primaryModel)`, clears the active fallback, and appends an ephemeral model-change entry before the fence observes the stale generation. This can overwrite a successor model and record the selection in the wrong transcript; the 18.18.6 caller passed its `isCurrent` predicate. Pass the captured generation/session/cancellation predicate into the helper (and retain the equivalent guard for automatic continuation) before allowing the next setup phase.",
        "priority": 2,
        "confidence": 0.99,
        "file_path": "pi-coding-agent/src/session/agent-session.ts",
        "line_start": 9735,
        "line_end": 9736
      },
      {
        "title": "Recheck IRC wake ownership after the work-pool rebuild",
        "body": "An IRC wake captures `generation` and then awaits `whenWorkPoolYieldSettled()`. After the retired 0010 hunk is removed, this callback has no generation, disposal, or session-transition check before the newly added notebook flush and `agent.prompt(records)`. If `/new`, a branch/session switch, or an abort completes while the work-pool prompt rebuild is pending, the callback can flush pending notes and start the old wake on the replacement transcript, producing an unsolicited turn and leaking old-session records; the 18.18.6 implementation parked the records on this supersede path. Restore an ownership check after the await and defer/drop stale records as appropriate without restoring the retired idle reservation.",
        "priority": 2,
        "confidence": 0.98,
        "file_path": "pi-coding-agent/src/session/agent-session.ts",
        "line_start": 1902,
        "line_end": 1904
      }
    ],
    "overall_correctness": "incorrect",
    "explanation": "The final through-18 source and the reported candidate/stable gate receipts cover the requested OAuth, warm-replay, thinking-drop, retry, warm revival, native-dialog, and rollover behavior, but the upgrade loses two retained prompt/session-ownership fences while removing 0010: fallback restoration can commit after its admission is canceled, and an IRC wake can dispatch after its captured generation is superseded. Both are concrete races in the accepted snapshot, despite the positive scoped gate receipts.",
    "confidence": 0.99,
    "areas_without_additional_findings": [
      "0090 OAuthAccessResolution.apiKey propagation through account-pinned and worker paths, durable refresh ownership, /auth-unlock, Claude version retry interaction, and per-window auto-redeem: no additional finding.",
      "0092 warm replay, idle recap/compaction start-time ownership, errorMessage side-call records, Anthropic statefulResponses:false, requestPurpose retirement, and the full warm-replay/extension-hook gates: no additional upgrade-introduced finding. The idle-maintenance arm-time warm-replay gap was present in the 18.18.6 stable source and was excluded as pre-existing.",
      "0094 stateful thinking-drop memory versus upstream route-static strip-thinking-history, 0098 TLS classification, 0099 observable retry ladder, and 0103 advisor/native dialog behavior: no additional finding.",
      "0101 persisted prompt and pooled yield restoration, including the new task.steps warm-revival scenario and untouched autoParallel path: no finding.",
      "0104 out:// answer ordering, matching result boundary, failure/non-output/bash exclusions, escaping/cap, resume and second-rollover byte identity: no finding.",
      "R4 notebook cancellation fence itself: the final candidate gate and mutation control pass; the separate fallback-restoration race is reported above. The R4 snapcompact setImmediate witness and microtask mutation control are consistent.",
      "Reported scoped evidence: R5 reports fuzz-0 replay_equals_work with digest ec340197…, candidate 14/14 initial selected gates plus final steps/notebook/rollover receipts, stable 15/15, and unchanged runtime hashes. Read-only review only; no builds, tests, network requests, or live-install access were performed."
    ]
  }
}
Transcript: history://r5-review-1 · full output: agent://r5-review-1

Pool queue drained.
