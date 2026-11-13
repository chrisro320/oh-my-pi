# r5-fix3-review

派工池每份報告的原文，由 tasks 擴充自動存檔；證據請在 TASK.md 查證後另寫。

<!-- item r5-fix3-review#1 3f20fdffe3f8d8ec -->
## r5-fix3-review#1 · success

{
  "findings": [
    {
      "title": "Fence restoration at the actual new-session commit",
      "body": "If a wake parks follow-ups and finishes while a `/new` hook is pending, `newSession()` can commit the replacement through `sessionManager.newSession()` and then fail before incrementing `#sessionGeneration`. For example, `#memory.resetContextForNewTranscript()` can reject while rebuilding the system prompt. The deferred callback then sees the old generation and restores the outgoing follow-ups and drain latch into the replacement session. Before this change, the same interleaving restored the queue before `agent.reset()` cleared it. Fence restoration at the actual transcript commit, including post-commit failures.",
      "priority": 2,
      "confidence": 0.98,
      "file_path": "/var/tmp/omp-18200/rebase/work/pi-coding-agent/src/session/agent-session.ts",
      "line_start": 1957,
      "line_end": 1959
    },
    {
      "title": "Keep blocked follow-ups parked across successor IRC wakes",
      "body": "When a wake finishes during a pending, ultimately cancelled switch hook, restoration is deferred but `#endInFlight()` immediately drains stranded IRC messages. A successor wake can therefore start and inspect an empty follow-up queue while the first wake still holds an interrupt-blocked follow-up. Once the transition settles, the first callback restores that follow-up before the successor dispatches; the agent loop then consumes it as part of the successor IRC turn, undoing the user's interrupt. Before this change, restoration preceded the drain, so the successor wake parked the follow-up itself. Coordinate the successor wake with restoration or re-evaluate the blocked queue before dispatch.",
      "priority": 2,
      "confidence": 0.97,
      "file_path": "/var/tmp/omp-18200/rebase/work/pi-coding-agent/src/session/agent-session.ts",
      "line_start": 1964,
      "line_end": 1967
    },
    {
      "title": "Re-run the idle drain after deferred restoration",
      "body": "If a follow-up is parked because the transcript has a non-resumable tail, an IRC wake can leave an assistant tail while a switch hook is pending and later cancelled. The in-flight finalizer drains the empty queue before the hook settles; `restoreParked()` subsequently puts the now-resumable follow-up back without scheduling another drain. It remains stranded until unrelated activity occurs, whereas the previous restoration-before-`#endInFlight()` ordering scheduled its continuation. Reconcile the idle queue after deferred restoration.",
      "priority": 2,
      "confidence": 0.99,
      "file_path": "/var/tmp/omp-18200/rebase/work/pi-coding-agent/src/session/agent-session.ts",
      "line_start": 1960,
      "line_end": 1966
    },
    {
      "title": "Release TTSR reservations for discarded held follow-ups",
      "body": "A parked follow-up can contain a deferred `ttsr-injection` with an outstanding rule reservation. If a session replacement commits while it is held, the new generation guard drops the message after `#releaseHeldQueuedMessages()` but never calls `#releaseTtsrReservations()`; the transition's normal cleanup only sees messages in its queue snapshot, not this held one. The reservation remains in `TtsrCoordinator.#deferredReservations`, causing later matches for that rule to be skipped in the replacement session. Release the reservations when discarding the held messages.",
      "priority": 2,
      "confidence": 0.96,
      "file_path": "/var/tmp/omp-18200/rebase/work/pi-coding-agent/src/session/agent-session.ts",
      "line_start": 1957,
      "line_end": 1959
    }
  ],
  "overall_correctness": "incorrect",
  "explanation": "The barrier rejoin addresses the requested asynchronous transition and work-pool-tail interleavings, but deferred follow-up restoration introduces four actionable ownership and drain regressions.",
  "confidence": 0.97,
  "review_status": {
    "round_2_transition_barriers": "Closed for the specified asynchronous interleavings: each loop backedge awaits, and the ownership checks and dispatch have no intervening await.",
    "round_2_replacement_ownership": "Open: a post-commit /new failure can leave the generation unchanged and restore old follow-ups into the replacement.",
    "drain_resume_and_hold_lifecycle": "Open: successor wakes can consume blocked follow-ups, eligible follow-ups can strand, and dropped TTSR messages can retain reservations.",
    "retired_identifiers": "Closed for the reviewed source change: no retired 0010 reservation identifiers or requestPurpose occur in agent-session.ts.",
    "gate_coverage": "The currently written parked-follow-up legs start the transition before the wake dispatches; they do not exercise the deferred-restoration branch where a running wake finishes during the hook. Add that ordering to the affected legs.",
    "verification": "Read-only source review; no tests or builds run."
  }
}

<!-- pool-summary ef98d38e151cedc4 -->
## 池彙總（r5-fix3-review）

Pool `r5-fix3-review` completed (1 item(s), 1 batch(es)).

## r5-fix3-review-1-b1 · agent `r5-fix3-review-1` · completed
- [r5-fix3-review#1] completed — # Review: R5 fix 3 (main's product change) — IRC wake barrier rejoin + parked f…

{
  "r5-fix3-review#1": {
    "findings": [
      {
        "title": "Fence restoration at the actual new-session commit",
        "body": "If a wake parks follow-ups and finishes while a `/new` hook is pending, `newSession()` can commit the replacement through `sessionManager.newSession()` and then fail before incrementing `#sessionGeneration`. For example, `#memory.resetContextForNewTranscript()` can reject while rebuilding the system prompt. The deferred callback then sees the old generation and restores the outgoing follow-ups and drain latch into the replacement session. Before this change, the same interleaving restored the queue before `agent.reset()` cleared it. Fence restoration at the actual transcript commit, including post-commit failures.",
        "priority": 2,
        "confidence": 0.98,
        "file_path": "/var/tmp/omp-18200/rebase/work/pi-coding-agent/src/session/agent-session.ts",
        "line_start": 1957,
        "line_end": 1959
      },
      {
        "title": "Keep blocked follow-ups parked across successor IRC wakes",
        "body": "When a wake finishes during a pending, ultimately cancelled switch hook, restoration is deferred but `#endInFlight()` immediately drains stranded IRC messages. A successor wake can therefore start and inspect an empty follow-up queue while the first wake still holds an interrupt-blocked follow-up. Once the transition settles, the first callback restores that follow-up before the successor dispatches; the agent loop then consumes it as part of the successor IRC turn, undoing the user's interrupt. Before this change, restoration preceded the drain, so the successor wake parked the follow-up itself. Coordinate the successor wake with restoration or re-evaluate the blocked queue before dispatch.",
        "priority": 2,
        "confidence": 0.97,
        "file_path": "/var/tmp/omp-18200/rebase/work/pi-coding-agent/src/session/agent-session.ts",
        "line_start": 1964,
        "line_end": 1967
      },
      {
        "title": "Re-run the idle drain after deferred restoration",
        "body": "If a follow-up is parked because the transcript has a non-resumable tail, an IRC wake can leave an assistant tail while a switch hook is pending and later cancelled. The in-flight finalizer drains the empty queue before the hook settles; `restoreParked()` subsequently puts the now-resumable follow-up back without scheduling another drain. It remains stranded until unrelated activity occurs, whereas the previous restoration-before-`#endInFlight()` ordering scheduled its continuation. Reconcile the idle queue after deferred restoration.",
        "priority": 2,
        "confidence": 0.99,
        "file_path": "/var/tmp/omp-18200/rebase/work/pi-coding-agent/src/session/agent-session.ts",
        "line_start": 1960,
        "line_end": 1966
      },
      {
        "title": "Release TTSR reservations for discarded held follow-ups",
        "body": "A parked follow-up can contain a deferred `ttsr-injection` with an outstanding rule reservation. If a session replacement commits while it is held, the new generation guard drops the message after `#releaseHeldQueuedMessages()` but never calls `#releaseTtsrReservations()`; the transition's normal cleanup only sees messages in its queue snapshot, not this held one. The reservation remains in `TtsrCoordinator.#deferredReservations`, causing later matches for that rule to be skipped in the replacement session. Release the reservations when discarding the held messages.",
        "priority": 2,
        "confidence": 0.96,
        "file_path": "/var/tmp/omp-18200/rebase/work/pi-coding-agent/src/session/agent-session.ts",
        "line_start": 1957,
        "line_end": 1959
      }
    ],
    "overall_correctness": "incorrect",
    "explanation": "The barrier rejoin addresses the requested asynchronous transition and work-pool-tail interleavings, but deferred follow-up restoration introduces four actionable ownership and drain regressions.",
    "confidence": 0.97,
    "review_status": {
      "round_2_transition_barriers": "Closed for the specified asynchronous interleavings: each loop backedge awaits, and the ownership checks and dispatch have no intervening await.",
      "round_2_replacement_ownership": "Open: a post-commit /new failure can leave the generation unchanged and restore old follow-ups into the replacement.",
      "drain_resume_and_hold_lifecycle": "Open: successor wakes can consume blocked follow-ups, eligible follow-ups can strand, and dropped TTSR messages can retain reservations.",
      "retired_identifiers": "Closed for the reviewed source change: no retired 0010 reservation identifiers or requestPurpose occur in agent-session.ts.",
      "gate_coverage": "The currently written parked-follow-up legs start the transition before the wake dispatches; they do not exercise the deferred-restoration branch where a running wake finishes during the hook. Add that ordering to the affected legs.",
      "verification": "Read-only source review; no tests or builds run."
    }
  }
}
Transcript: history://r5-fix3-review-1 · full output: agent://r5-fix3-review-1

Pool queue drained.
