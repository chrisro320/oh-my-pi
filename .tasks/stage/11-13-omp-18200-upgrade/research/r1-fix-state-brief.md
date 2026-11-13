# R1 follow-up on the rebase state (runs after R2, before R3)

Read: `research/r-brief.md`, `research/brief-common.md`, `research/r1-review.md` items 2 and 3, `research/r1-report.md`, R2's report for tool changes it made (`research/r2-prefix.md`).

You own the rebase state for this slice only, plus `research/rebase-families-18.20.0.py` and `research/test-rebase-families-18.20.0.py`.

1. **Tool, review item 2**: `line_key` matching ignores location, so a seed's `-old/+new` left unapplied in one block but reproduced elsewhere in the same file is certified as seeded. Bind seed-line matches to their mapped hunk/location; when the location cannot be established unambiguously, require an explicit `record-resolution`. Add a test for the misplaced-edit case; all tool tests green; re-run `check` (all accepted families must still pass, or report precisely which and why).
2. **Family 2 amend, review item 3**: `baseUrlTable` in `pi-coding-agent/src/thread/services/auth-remote.ts` (family-usage-pipeline) expands only `options.provider`; include every member of `options.providers` so a worker-side query for a custom provider alias (e.g. a LiteLLM alias from `models.yml`) carries its base URL to main. `amend --family family-usage-pipeline --path pi-coding-agent/src/thread/services/auth-remote.ts` (no later accepted family owns that path until 0090). Add a leg to `verify-usage-thread-providers.ts` that proves the URL reaches main-side usage dispatch for a provider set, with a mutation control (single-provider expansion → red). Run the family-2 gates on the 18.20.0 snapshot and the changed gate on 18.18.6.

Report per r-brief format.
