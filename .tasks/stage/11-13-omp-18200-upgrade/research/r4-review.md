# r4-review

派工池每份報告的原文，由 tasks 擴充自動存檔；證據請在 TASK.md 查證後另寫。

<!-- item r4-review#1 3e704d856baf3ce1 -->
## r4-review#1 · success

{
  "findings": [
    {
      "title": "Remove retired side-request markers from the compaction family",
      "body": "The accepted family marks every instrumented one-shot as `requestPurpose: \"side\"` here and also marks advisor streams in `pi-coding-agent/src/session/session-advisors.ts:1461`. The 18.20.0 retirement decision removes session-side request-purpose marking, and the frozen through-10 snapshot has no consumer for either marker after the 0074 request-audit writer was removed. The telemetry addition also refers to a property not yet declared by `SimpleStreamOptions` in this snapshot. Remove these retained producers and make the retirement audit catch them, without removing any separately approved wire-level contract.",
      "priority": 2,
      "confidence": 1,
      "file_path": "/var/tmp/omp-18200/r4-through10-snapshot/pi-agent-core/src/telemetry.ts",
      "line_start": 1890,
      "line_end": 1890
    },
    {
      "title": "Recheck prompt ownership before flushing notebook deliveries",
      "body": "If a prompt is aborted while `maybeRestoreRetryFallbackPrimary()` is awaiting credential resolution, the method resumes without checking its captured generation or `setupAbort.signal`; its subsequent usage preflight is also called without that signal. This new flush can therefore append a notebook delivery receipt and mutate the current agent state for a prompt that was already canceled, potentially after a session or branch transition. A pending revision is then positioned before messages recorded prior to the next real prompt instead of being recovered at that prompt. Recheck cancellation and prompt ownership before the flush, and pass the setup signal into the preflight.",
      "priority": 2,
      "confidence": 0.97,
      "file_path": "/var/tmp/omp-18200/r4-through10-snapshot/pi-coding-agent/src/session/agent-session.ts",
      "line_start": 9718,
      "line_end": 9720
    },
    {
      "title": "Test an event-loop turn between the preflight and render",
      "body": "The new yield assertion sets its witness with `queueMicrotask`, so replacing the production `Bun.sleep(0)` with `await Promise.resolve()` would still satisfy it even though no event-loop turn occurs between the blocking scan and render. That leaves the explicitly requested responsiveness guarantee unprotected, and the recorded shape mutation does not exercise this timing assertion. Use a timer or I/O turn as the witness and add a control that replaces the event-loop yield with a microtask-only yield.",
      "priority": 2,
      "confidence": 1,
      "file_path": "patches/verify-snapcompact-frame-reprice.ts",
      "line_start": 45,
      "line_end": 45
    }
  ],
  "overall_correctness": "incorrect",
  "explanation": "The accepted family retains retired request-purpose producers and can flush notebook deliveries after prompt cancellation. The new snapcompact gate also does not prove the required event-loop yield; the remaining reviewed areas below have no additional findings.",
  "confidence": 0.97,
  "areas_without_additional_findings": [
    "The upstream compaction.prepare wrapper, single preflight shape passed to rendering, and session.rewrite phase are preserved.",
    "Codex V2 chaining, previous-response ID, fail-closed handling, handshake and retry routing, lane tracing, Anthropic live-chain summaries, and capacity-gate removal.",
    "displayText stripping in the reviewed main and compaction message projections.",
    "No 0010 reservation, cache_turn, 0083 advertisement persistence, payload-archive, or Devin identifiers were found in the accepted family output. The separate 0095 request-purpose markers are reported above.",
    "Stable-version gate selection and the archive-declaration skip; the disclosed through-10 warm-replay failure remains a later 0092 dependency rather than an R4 finding."
  ],
  "verification": "Read-only review; no builds or tests were run. Inspected the accepted family patch and frozen through-10 snapshot, the four changed gates, the author's R4 report, and the reported gate and mutation receipts."
}

<!-- pool-summary 8ece343c83038dd7 -->
## 池彙總（r4-review）

Pool `r4-review` completed (1 item(s), 1 batch(es)).

## r4-review-1-b1 · agent `r4-review-1` · completed
- [r4-review#1] completed — # Review: R4 (chain 10: family-compaction — 0035, 0063, 0067, 0068, 0070, 0088,…

{
  "r4-review#1": {
    "findings": [
      {
        "title": "Remove retired side-request markers from the compaction family",
        "body": "The accepted family marks every instrumented one-shot as `requestPurpose: \"side\"` here and also marks advisor streams in `pi-coding-agent/src/session/session-advisors.ts:1461`. The 18.20.0 retirement decision removes session-side request-purpose marking, and the frozen through-10 snapshot has no consumer for either marker after the 0074 request-audit writer was removed. The telemetry addition also refers to a property not yet declared by `SimpleStreamOptions` in this snapshot. Remove these retained producers and make the retirement audit catch them, without removing any separately approved wire-level contract.",
        "priority": 2,
        "confidence": 1,
        "file_path": "/var/tmp/omp-18200/r4-through10-snapshot/pi-agent-core/src/telemetry.ts",
        "line_start": 1890,
        "line_end": 1890
      },
      {
        "title": "Recheck prompt ownership before flushing notebook deliveries",
        "body": "If a prompt is aborted while `maybeRestoreRetryFallbackPrimary()` is awaiting credential resolution, the method resumes without checking its captured generation or `setupAbort.signal`; its subsequent usage preflight is also called without that signal. This new flush can therefore append a notebook delivery receipt and mutate the current agent state for a prompt that was already canceled, potentially after a session or branch transition. A pending revision is then positioned before messages recorded prior to the next real prompt instead of being recovered at that prompt. Recheck cancellation and prompt ownership before the flush, and pass the setup signal into the preflight.",
        "priority": 2,
        "confidence": 0.97,
        "file_path": "/var/tmp/omp-18200/r4-through10-snapshot/pi-coding-agent/src/session/agent-session.ts",
        "line_start": 9718,
        "line_end": 9720
      },
      {
        "title": "Test an event-loop turn between the preflight and render",
        "body": "The new yield assertion sets its witness with `queueMicrotask`, so replacing the production `Bun.sleep(0)` with `await Promise.resolve()` would still satisfy it even though no event-loop turn occurs between the blocking scan and render. That leaves the explicitly requested responsiveness guarantee unprotected, and the recorded shape mutation does not exercise this timing assertion. Use a timer or I/O turn as the witness and add a control that replaces the event-loop yield with a microtask-only yield.",
        "priority": 2,
        "confidence": 1,
        "file_path": "patches/verify-snapcompact-frame-reprice.ts",
        "line_start": 45,
        "line_end": 45
      }
    ],
    "overall_correctness": "incorrect",
    "explanation": "The accepted family retains retired request-purpose producers and can flush notebook deliveries after prompt cancellation. The new snapcompact gate also does not prove the required event-loop yield; the remaining reviewed areas below have no additional findings.",
    "confidence": 0.97,
    "areas_without_additional_findings": [
      "The upstream compaction.prepare wrapper, single preflight shape passed to rendering, and session.rewrite phase are preserved.",
      "Codex V2 chaining, previous-response ID, fail-closed handling, handshake and retry routing, lane tracing, Anthropic live-chain summaries, and capacity-gate removal.",
      "displayText stripping in the reviewed main and compaction message projections.",
      "No 0010 reservation, cache_turn, 0083 advertisement persistence, payload-archive, or Devin identifiers were found in the accepted family output. The separate 0095 request-purpose markers are reported above.",
      "Stable-version gate selection and the archive-declaration skip; the disclosed through-10 warm-replay failure remains a later 0092 dependency rather than an R4 finding."
    ],
    "verification": "Read-only review; no builds or tests were run. Inspected the accepted family patch and frozen through-10 snapshot, the four changed gates, the author's R4 report, and the reported gate and mutation receipts."
  }
}
Transcript: history://r4-review-1 · full output: agent://r4-review-1

Pool queue drained.
