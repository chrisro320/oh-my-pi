---
title: Preserve working memory across topic switches
status: review
created: 2026-12-11
from: 11-10-context-notes-diagnostics
base_commit: bb2a58cf56690c047a4f2d9172343188551a0520
---
RESUME: (in review)

- [ ] Pause

## Goal
Preserve the working index and evidence when packaging follows five completed optimizations in the same scope.

## Acceptance
- [x] 🎯 A1 Recover the five outcomes, decision links, packaging progress, blockers and next actions after rollover.
- [x] A2 Partial updates preserve omitted data; legacy text, replacement and reset have distinct behavior.
- [x] A3 Completed topics archive automatically; pressure shortens only archives or rejects the save without mutation.
- [x] A4 Verify the tool, gate, prompts and release patch together without deploying.
- [x] A5 Reject reuse of completed t-1 and existing c-1 without blocking ordinary progress updates or explicit corrections.
- [x] 🎯 A6 A long session past the former wall (114 decision revisions or 148 archived topics) keeps saving after dropping archived or superseded records by ID; open topics, active constraints and current decisions cannot be dropped; the overflow error names the drop and replace paths.
- [x] A7 Free text outside the index behaves like a field: sending it replaces the stored text, omitting it keeps it; legacy text is still kept on first adoption.
- [x] A8 An invalid stored revision is reported as the stored revision's fault, and mode:replace can recover it without reset.
- [x] A9 Completing a topic with pending next_actions saves and reports the dropped next_actions so they can be re-registered.

## Plan
Main alone: the tool, companion and replay share one journal contract. Direct implementation authorized by the assignment.
1. Merge version-1 records by ID at the point of persistence and retain a single replayable revision.
2. Archive finished work, preserve evidence and protect ongoing work under byte pressure.
3. Align guidance and receipts, then exercise actual journal saves and recovery in the offline candidate.
4. Reopen (option B): `{"id":…,"drop":true}` removes only terminal records in merge/correct; free text replaces; invalid stored revision recoverable by replace; archive notice for dropped next_actions; core errors no longer carry the companion prefix. Regenerate 0112 from the runtime, extend the check, fix the 45%/82% typo, run upgrade.sh without install.

## Evidence
| For | Observed | Source |
|---|---|---|
| A1, A2 | Real file-backed SessionManager compaction, close and reopen restored two archived pointers plus packaging state. Legacy prose, scoped reset, boundary reset and explicit replacement passed. | `patches/checks/context-notes-merge.ts` |
| A3, A5 | UTF-8 archive compression retained protected rows; oversize blockers and reused t-1 or c-1 rejected without changing the revision. Field-only progress and explicit correction passed. | `bun patches/checks/context-notes-merge.ts <node_modules>` failed on pristine and passed on candidate |
| A4 | All 20 steps applied cleanly. CLI bundled; sandbox smoke passed. Isolated SDK print runtime with the companion loaded accepted a legacy completed topic, recorded canonical receipts, rejected invalid input and cleared on explicit reset. | `patches/apply.sh`, `bun build`, `patches/smoke/run-sandbox-smoke.py`, SDK `initializeExtensions` and `getToolForEvalBridge` |
| A6 | Through the real tool, archived saves filled the notebook past 100 topics until rejection naming `drop` and `mode:replace`; dropping open `pack` was refused; dropping two archived IDs let the rejected topic save. Direct probe: decision chain hit the wall at 114, listed candidates, and with 20-ID drops continued to revision 411. | `patches/checks/context-notes-merge.ts`; ad-hoc probe on candidate (deleted) |
| A7 | Repeated `Packaging notes` saves replaced the legacy line and never duplicated; omission kept it. Probe: `## Status` Testing→Signing→Signing→none left one `## Status\nSigning`, with a replacement notice; legacy adoption kept `Legacy evidence line` + `Fresh note`. | same |
| A8 | Injected revision with unknown key `note`: merge rejected with "stored notebook revision is invalid … mode:replace"; the following replace saved. | same |
| A9 | Completing `pack` (blockers cleared) saved with notice `Archived without their next_actions: pack ("Request key")`. | same |
| A4–A9 | `bash patches/upgrade.sh 19.4.10`: 20 patches applied, bun build ok, smoke PASS, 13 checks PASS; new 0112 sha `7f89fa46…`, candidate `33e296b4…`. Check FAIL on pristine. Not installed. | `/var/tmp/omp-upgrade-19.4.10/smoke.json` |
| A4 (types) | 0112 now also adds `dist/types/session/context-notes-index.d.ts`, byte-identical to `tsc --declaration --emitDeclarationOnly` of the module. `bash patches/upgrade.sh 19.4.10`: 20 patches applied, bun build ok, smoke PASS, 13 checks PASS; 0112 sha `d80ca0f7…`, candidate `39075a3f…`. Installed release `33e296b4…` lacks only this declaration. Notes viewer (`/mnt/data/Projects/omp_extensions/notes` `366d3f0`) typechecks against the candidate with its local stub removed. Not installed. | `/var/tmp/omp-upgrade-0112-dts.log`; `cmp` against `/var/tmp/cni-dts` emit |

## Events
- 2026-12-11 Started from text plan
- 2026-12-11 Started
- 2026-12-11 Closed without report: The only available base-to-worktree comparison includes unrelated uncommitted work and overlapping user edits in DECISIONS.md and the gate. No isolated report range is available.
- 2026-12-11 Sent to review
- 2026-12-12 Reopened: Long sessions hit a hard 16 KiB wall (no way to drop terminal records), free text outside the index accumulates, an invalid stored revision only allows reset, and next_actions vanish silently on completion.
- 2026-12-12 Closed without report: Base-to-worktree diff still mixes unrelated uncommitted user work (DECISIONS.md rewrite, lessons, undo-write extension) with this task; no isolated range exists until 0112 is committed.
- 2026-12-12 Sent to review
