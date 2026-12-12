---
title: Remind once at 45% only when the window has no notebook save
status: dropped
created: 2026-12-12
from: 12-11-context-notes-merge
---
RESUME: (dropped)

- [ ] Pause

## Goal
Restore a single midpoint notebook reminder without the duplicate saves of the removed 45%/80% pair: when context usage reaches 45% and the model has not saved `context_notes` in the current context window, send one hidden reminder; otherwise stay silent.

## Acceptance
- [ ] 🎯 A1 Window with no model save: crossing 45% delivers exactly one hidden reminder; further turns at 50–80% send none.
- [ ] A2 A successful model write anywhere in the window before 45% suppresses the reminder; a notebook read or a rejected write does not.
- [ ] A3 A Notes panel user edit does not count as a model save.
- [ ] A4 A new compaction, `new_context` rollover or reset rearms the check; reloading the session never duplicates a delivered reminder.
- [ ] A5 Delivery matches the old checkpoint: aside after a completed step, deferred to the next prompt when idle, main agent with rollover tools only; subagents never get it.
- [ ] A6 No 80% reminder; the native near-compaction reminder is untouched.
- [ ] A7 `bash patches/upgrade.sh 19.4.10` still passes; companion deployed to `~/.omp/agent/extensions/` only after approval.

## Plan
Execution: main agent only; one companion file plus docs, verified by a temporary probe on the candidate runtime.
1. In `patches/context-notes-save-gate.ts`, add a `dueMidpoint(ctx)` check: main agent with rollover tools, `getContextUsage().percent >= 45`, no model-save ack after the last `compaction`/`reset_boundary`, no reminder `custom_message` after it.
2. A model save is a `context-notes-save-gate-ack` entry whose `entryId` has no `context-notes-viewer-edit` marker.
3. Deliver from `turn_end` as an aside (skip idle, error, aborted) and from `before_agent_start` as the returned message; the custom message is the durable receipt.
4. Reminder text follows merge semantics: save only changed records by ID, update progress/blockers/next_actions; not a request to call `new_context`.
5. Probe on `/var/tmp/omp-upgrade-19.4.10/runtime` with the real `SessionManager`, real `context_notes` tool and the companion: cover A1–A6; delete the probe afterwards.
6. Update `DECISIONS.md` `notebook.compaction`, `PATCHES.md` companion note; run `upgrade.sh` without install; deploy the companion copy after approval.

## Evidence
| For | Observed | Source |
|---|---|---|

## Events
- 2026-12-12 Dropped: User declined: a conditional 45% reminder adds companion maintenance across OMP upgrades for little gain; the native near-compaction reminder stays.
