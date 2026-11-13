# Shared brief for chain-rewrite slices (18.18.6 → 18.20.0)

Read first: `research/brief-common.md` (binding rules, retirement table), `research/m0a-rotate.md` (M0a report), `research/m0a-chain-classification.md`, `research/s-upstream-drift.md` (upstream drift per family — read your families' rows), `research/upstream-risks.md`.

## Tool and state
- Rebase tool: `research/rebase-families-18.20.0.py` (state root `/var/tmp/omp-18200/rebase`; `work/` is the candidate tree). Loop per family, strictly in chain order: `prepare` → `take` → resolve conflict markers in `work/` with source-edit tools → `accept`. `register --path` adds a new target-native path; `amend --family --path` repairs an already-accepted family only when no later accepted family owns the path. `check` replays all accepted families at fuzz 0 on fresh pristine and must equal `work/`. (Confirm the exact subcommands with `--help`; M0a adapted the 18.18.6 tool.)
- Exactly one worker uses the rebase state at a time. Never run `export` (main does it).
- `dist/types/*.d.ts` hunks follow their `src` counterparts; regenerate them the way the prior round did rather than hand-editing when the tool supports it.

- **Retired code must not re-enter.** Since R1 (`research/r1-usage.md`, `research/r1-report.md`) the tool's `prepare`/`classify` merge only the frozen narrowed seed with diff3 markers, and `accept`/`check`/`export` run an audit: every changed line must trace to the family's seed or to an explicit resolution. Any non-seed rewrite needs `record-resolution --family <ID> --path <PATH> --reason "<why>"` before `accept`. Tool tests: `python3 research/test-rebase-families-18.20.0.py` must stay green if you touch the tool.
## Per family
1. Clean families: still read the upstream drift rows; if upstream changed behaviour around the patch (new call path, changed default, moved logic), adjust and say why. If upstream now provides the behaviour, stop and report it as an upstream-adoption candidate with evidence — do not delete the family yourself.
2. Conflicted families: re-anchor; keep the patch's intent, adopt upstream's new structure; never revert an upstream feature to make a hunk fit.
3. Retirements that land in your family (brief-common table) are removed in the same pass; report before/after hunk counts.
4. Gates: run only the gates selected for your families: `python3 patches/run-gates.py --families <ids> --node-modules <snapshot>` with a snapshot built by the tool through your last accepted family. A gate that broke only because upstream refactored internals is rewritten against the public surface or deleted (list which, with reason). Each new or changed leg gets a mutation control that turns it red. Never run the full batch.

## Report (English)
Per family: accepted yes/no; hunks re-anchored; semantic changes and why; retired code removed (before/after hunk counts); gates run with command, exit code and legs executed; mutation controls with their red output; `check` result; open risks. Anything not run is reported as not run.
