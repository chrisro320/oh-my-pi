# r5-fix3-recheck

派工池每份報告的原文，由 tasks 擴充自動存檔；證據請在 TASK.md 查證後另寫。

<!-- item r5-fix3-recheck#1 2975bff57993b508 -->
## r5-fix3-recheck#1 · success

{
  "findings": [
    {
      "title": "Fence parked messages when a new session resets the agent",
      "body": "When a newer work-pool rebuild keeps an old wake waiting after its original tail settles, `/new` can reset the agent and create the replacement session, then fail before incrementing `#sessionGeneration` (for example, during the memory prompt rebuild). After the transition and newer tail settle, the unchanged generation lets the wake defer its old IRC record and restore its parked follow-ups into the replacement queue. The added tail rejoin creates this window even when the original wake could have completed before `/new` began. Invalidate a transcript or queue-ownership epoch at the irreversible reset; comparing session files would also reject legitimate forks.",
      "priority": 2,
      "confidence": 0.95,
      "file_path": "/var/tmp/omp-18200/rebase/work/pi-coding-agent/src/session/agent-session.ts",
      "line_start": 1956,
      "line_end": 1964
    },
    {
      "title": "Release superseded wakes before joining a newer yield tail",
      "body": "If a wake holding an interrupt-blocked follow-up is aborted while its original yield tail is pending, and a newer tail is installed before that tail settles, this loop waits for the newer tail before noticing the prompt-generation change. `abort()` resets the first wake's in-flight bracket, so a second IRC wake can arrive after the original tail settles, find no follow-up to park, and wait on the same newer tail. When it settles, the successor dispatches before the first wake's finalizer restores the follow-up; the agent loop then consumes it, undoing the user's interrupt. Stop rejoining once the wake is superseded, or prevent successors from dispatching until its held queue is restored.",
      "priority": 2,
      "confidence": 0.96,
      "file_path": "/var/tmp/omp-18200/rebase/work/pi-coding-agent/src/session/agent-session.ts",
      "line_start": 1893,
      "line_end": 1896
    }
  ],
  "previous_findings": {
    "1": "The prior deferred-callback interleaving is closed, but post-commit leakage remains reachable through the newly extended tail wait; see finding 1. The claim that a failed `/new` leaves the old agent state intact is incorrect: `agent.reset()` runs before the new session is created. A separate ownership epoch invalidated at that reset is narrower than a session-file fence.",
    "2": "The prior pending-hook successor interleaving is closed by synchronous restoration before `#endInFlight`, but the superseded-wake/new-tail successor race in finding 2 remains.",
    "3": "Closed: restoration now precedes `#endInFlight`, so its idle drain sees the restored queue.",
    "4": "Closed: discarded, non-withdrawn held messages have their TTSR reservations released; the hold is released in either branch."
  },
  "overall_correctness": "incorrect",
  "explanation": "The synchronous finalizer fixes the four previously identified deferred-restoration paths, but the added yield-tail rejoin exposes two actionable ownership and successor-wake races.",
  "confidence": 0.95,
  "verification": "Read-only source and control-flow review; no tests or builds run."
}

<!-- pool-summary 0f8db3120ebab894 -->
## 池彙總（r5-fix3-recheck）

Pool `r5-fix3-recheck` completed (1 item(s), 1 batch(es)).

## r5-fix3-recheck-1-b1 · agent `r5-fix3-recheck-1` · completed
- [r5-fix3-recheck#1] completed — # Recheck: R5 fix 3, revised — read-only, English; per finding say "closed" or …

{
  "r5-fix3-recheck#1": {
    "findings": [
      {
        "title": "Fence parked messages when a new session resets the agent",
        "body": "When a newer work-pool rebuild keeps an old wake waiting after its original tail settles, `/new` can reset the agent and create the replacement session, then fail before incrementing `#sessionGeneration` (for example, during the memory prompt rebuild). After the transition and newer tail settle, the unchanged generation lets the wake defer its old IRC record and restore its parked follow-ups into the replacement queue. The added tail rejoin creates this window even when the original wake could have completed before `/new` began. Invalidate a transcript or queue-ownership epoch at the irreversible reset; comparing session files would also reject legitimate forks.",
        "priority": 2,
        "confidence": 0.95,
        "file_path": "/var/tmp/omp-18200/rebase/work/pi-coding-agent/src/session/agent-session.ts",
        "line_start": 1956,
        "line_end": 1964
      },
      {
        "title": "Release superseded wakes before joining a newer yield tail",
        "body": "If a wake holding an interrupt-blocked follow-up is aborted while its original yield tail is pending, and a newer tail is installed before that tail settles, this loop waits for the newer tail before noticing the prompt-generation change. `abort()` resets the first wake's in-flight bracket, so a second IRC wake can arrive after the original tail settles, find no follow-up to park, and wait on the same newer tail. When it settles, the successor dispatches before the first wake's finalizer restores the follow-up; the agent loop then consumes it, undoing the user's interrupt. Stop rejoining once the wake is superseded, or prevent successors from dispatching until its held queue is restored.",
        "priority": 2,
        "confidence": 0.96,
        "file_path": "/var/tmp/omp-18200/rebase/work/pi-coding-agent/src/session/agent-session.ts",
        "line_start": 1893,
        "line_end": 1896
      }
    ],
    "previous_findings": {
      "1": "The prior deferred-callback interleaving is closed, but post-commit leakage remains reachable through the newly extended tail wait; see finding 1. The claim that a failed `/new` leaves the old agent state intact is incorrect: `agent.reset()` runs before the new session is created. A separate ownership epoch invalidated at that reset is narrower than a session-file fence.",
      "2": "The prior pending-hook successor interleaving is closed by synchronous restoration before `#endInFlight`, but the superseded-wake/new-tail successor race in finding 2 remains.",
      "3": "Closed: restoration now precedes `#endInFlight`, so its idle drain sees the restored queue.",
      "4": "Closed: discarded, non-withdrawn held messages have their TTSR reservations released; the hold is released in either branch."
    },
    "overall_correctness": "incorrect",
    "explanation": "The synchronous finalizer fixes the four previously identified deferred-restoration paths, but the added yield-tail rejoin exposes two actionable ownership and successor-wake races.",
    "confidence": 0.95,
    "verification": "Read-only source and control-flow review; no tests or builds run."
  }
}
Transcript: history://r5-fix3-recheck-1 · full output: agent://r5-fix3-recheck-1

Pool queue drained.
