# Project records

Proposed format for agent-maintained project memory. Keep the existing Markdown paths. Use English for authored text, stable keys for lookup, and original spelling for commands, paths and quoted diagnostics. Each fact has one owner.

| Path | Owns | Unit of update |
|---|---|---|
| `DECISIONS.md` | A choice that constrains future work and the reason to keep it | One row per independently changeable choice |
| `.tasks/lessons.md` | A recurring failure an agent can recognize and prevent | One row per trigger and corrective action |
| `.tasks/<task>/TASK.md` | A deliverable, its acceptance criteria, evidence and next action | One task per directory, one checkbox per observable outcome |
| `.omp/STATE.md` | The latest project snapshot for a new session | Replace the generated snapshot |

## Decisions

Use a stable key and short clauses. Add a scope, exception or rejected alternative when omitting it would change what the next agent does. Split choices that can change independently. Keep evidence beside the task that established it.

| Key | Choice | Why |
|---|---|---|
| upgrade.support | Maintain one version, the current upgrade target. | A second supported version would double verification work. |
| release.rollback | Permit rollback only before the new version's first launch. | Older OAuth code could read a journal written by the new version. |
| tools.ambiguous-catalog | Preserve the original payload when a tool catalog is duplicated or ambiguous. | Normalization needs an unambiguous catalog boundary. |

The target version resolves from `patches/versions.json`. A release number belongs in the decision only when the rule itself has a version boundary.

## Lessons

Put the recognizable situation first and give the agent a specific action. A pinned lesson contributes its trigger and action to session startup. Keep the full row here and generate the startup text from it. Remove a lesson once tooling reliably prevents the failure.

| Key | When | Action | Source | Pin |
|---|---|---|---|---|
| review.third-round | The same issue reaches a third review round. | Ask the user or accept the work as it stands. | `11-13-omp-18200-upgrade` | yes |
| report.dirty-base | A change report starts from an already dirty worktree. | Filter to paths touched by this task. Disclose overlapping earlier edits in shared files. | `~/.omp/agent/skills/oil-diff/scripts/collect_diff.py` | no |

## Tasks

Keep the existing task slug, lifecycle and front matter. Keep one editable pause switch and one resume line. Express acceptance as observable outcomes. Attach the evidence directly to the corresponding criterion using a small key. Use a separate file under `research/` when a trace or report is too long for the row. Add plan, assignment and event sections only when they carry information needed to continue or audit the task.

Excerpt from the 19.4.4 upgrade, showing one of its acceptance criteria and the open follow-up at handoff.

```markdown
---
title: Upgrade OMP to 19.4.4
status: review
created: 2026-12-05
from: 11-30-omp-1930-upgrade
base_commit: 5f59a14ffeb0392172402e135ca1be568c171308
---
RESUME: Await user verification of the revised /state view in a fresh Tern session.

- [ ] Pause

## Goal

Run OMP 19.4.4 with all 14 patches and 9 canonical companions.

## Acceptance

- [x] 🎯 A1 Apply all 14 patches with zero fuzz, build the CLI, and pass smoke and core checks.

## Evidence

| For | Observed | Source |
|---|---|---|
| A1 | 14 applied, build passed, smoke 4/4, core checks 7/7, exit 0 | /var/tmp/upgrade-19.4.4-run4.log |
```

Keep the current workflow values (`planning`, `active`, `paused`, `review`, `halted`, `dropped`). Preserve user-controlled archival by directory move. A passed acceptance check can coexist with a pending user review.

## State

The State extension owns this file. Preserve its machine stamp, generate current Git facts from Git, and give each capability a short observed condition and a source. When a task owns the next action, point to its slug. Keep a review-stage task distinct from an installed, working release. Omit empty fields and distinguish an unknown result from an observed zero.

Example excerpt using the 19.4.4 task's recorded observations.

| Area | Observed | Source |
|---|---|---|
| runtime | 19.4.4 installed and started | `12-05-omp-1944-upgrade` |
| state.terminal | Home and End redraw immediately | `12-05-omp-1944-upgrade` |
| state.tern | Revised view awaiting user verification at handoff | `12-05-omp-1944-upgrade` |

Render the workspace table from the same collection pass with columns `Workspace | Branch | Commit | Ahead | Behind | Dirty`. Keep the snapshot timestamp in the stamp. Refreshing a snapshot replaces stale observations.

## Reading and rollout

- **New session** — Read the snapshot, open-task resume lines and pinned lesson actions. Fetch other records by key or task slug as work requires.
- **Task handoff** — Start with the task's status, resume line and open criteria. Follow an evidence reference when a result needs verification.
- **Compatibility** — The existing Tasks reader recognizes literal Chinese headings and the pause label. Teach its readers and writers both layouts before generating English records. Cover task creation, pause/resume, acceptance, evidence, staging, and session-start lesson lookup. Preserve old keys, links and unchecked work during conversion.
- **Generation** — Update the State extension's summary prompt, normalization, renderer, fallbacks and startup projection together. Verify a second sync still produces English and refreshes the workspace facts.
- **Migration check** — Compare decisions under the same exceptions, pinned actions, task status, checklist counts and evidence references before and after conversion. Keep existing archived tasks readable in place.
