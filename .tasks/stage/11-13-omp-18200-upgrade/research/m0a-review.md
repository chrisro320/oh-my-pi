# m0a-review

派工池每份報告的原文，由 tasks 擴充自動存檔；證據請在 TASK.md 查證後另寫。

<!-- item m0a-review#1 a9d14b83ce91e7d3 -->
## m0a-review#1 · success

{
  "findings": [
    {
      "title": "Preserve companion lists when exporting the candidate manifest",
      "body": "After the planned family rebase, `export` reconstructs `manifest.json` from scratch without the `companions` and `retired_companions` fields added by M0b. `apply.sh` now loads both fields for every mode, so the exported candidate makes even `--print-plan` fail and prevents the release oracle and gate runner from starting. Preserve the existing companion plan when writing the finalized manifest; the initial family builder should preserve it as well if rerun.",
      "priority": 1,
      "confidence": 1,
      "file_path": ".tasks/stage/11-13-omp-18200-upgrade/research/rebase-families-18.20.0.py",
      "line_start": 524,
      "line_end": 528
    },
    {
      "title": "Remove the retired Antigravity wire assertion from the restored-provider leg",
      "body": "This guard now runs the old 0014 session-key assertion for 18.20.0, although 0014 and 0054 remain retired. The upstream `buildAntigravityRequestEnvelope` takes no `options.sessionId` argument and derives its stateless session ID from the first user text, so the `first` and `other` requests in this fixture have the same ID and the assertion necessarily fails. The associated mutation also requires the nonexistent text `profile, state, options.sessionId)`. Consequently the always-selected provider-registry gate cannot pass on the intended upstream provider. Replace this patch-specific assertion and mutation with coverage of the retained upstream behavior rather than restoring the retired patch.",
      "priority": 1,
      "confidence": 1,
      "file_path": "patches/verify-provider-registry-lazy.ts",
      "line_start": 309,
      "line_end": 312
    },
    {
      "title": "Remove the retained Anthropic raw-payload archive",
      "body": "Removing the `payload-archive` companion does not stop raw request archival: the 18.20.0 copy of 0074 still constructs this audit for ordinary Anthropic requests and, unless `OMP_PAYLOAD_ARCHIVE_OFF` is set, writes `.body.json` and complete `.thread.json` or `.history.json` files under `payloads/<session>/anthropic-wire`. Thus the candidate continues accumulating raw conversation payloads despite the approved retirement stating that only fingerprint-based cache diagnostics remain. Remove the archive-specific hunks and their dependent gate for 18.20.0 while retaining 0074's cache-boundary behavior and the unchanged 18.18.6 plan.",
      "priority": 1,
      "confidence": 0.98,
      "file_path": "patches/.18.20.0-families/0074-omp-anthropic-context-cache-boundaries-v18.20.0.patch",
      "line_start": 95,
      "line_end": 98
    },
    {
      "title": "Keep the retained eval-surface resume proof selected",
      "body": "Removing 0083 from this row also deselects `verify-model-mention-surface-resume.ts`, because its sole gate guard is 0083. That gate contains a separate `evalToolNames` scenario which verifies that a changed construction-time tool view does not rewrite the published eval description across resume; the persistent-prefix family still retains that journal/restore behavior. No other selected gate exercises this scenario, so the 18.20.0 rewrite and final batch can lose a retained cache-prefix guarantee without detection. Split or reselect the retained eval-surface leg independently of 0083, while keeping the retired model-mention legs limited to 18.18.6.",
      "priority": 2,
      "confidence": 0.99,
      "file_path": "patches/.18.20.0-families/plan.tsv",
      "line_start": 4,
      "line_end": 4
    },
    {
      "title": "Add a positive offline check for restored Antigravity login",
      "body": "For 18.20.0 this change skips the only `refreshOAuthToken(\"google-antigravity\", ...)` scenario without replacing it with a positive authentication check. The newly enabled discovery fixture explicitly bypasses auth-pause enforcement, the auth-unlock fixture checks only that the provider is excluded from the Anthropic journal, and the provider-registry fixture invokes the request builder directly; none verifies that a stored Antigravity login is usable or that a new login displays the upstream warning. Add offline public-entry-point scenarios and mutation controls for both required behaviors while retaining the paused-provider scenario for 18.18.6.",
      "priority": 2,
      "confidence": 0.98,
      "file_path": "patches/verify-oauth-durable-refresh.ts",
      "line_start": 2607,
      "line_end": 2610
    }
  ],
  "overall_correctness": "incorrect",
  "explanation": "The candidate has an incompatible Antigravity gate and an export path that discards the companion plan, plus retirement and coverage gaps. Review was static and read-only; no builds, tests, gates, or verification scripts were run.",
  "confidence": 0.99
}

<!-- pool-summary 606905629664ea7e -->
## 池彙總（m0a-review）

Pool `m0a-review` completed (1 item(s), 1 batch(es)).

## m0a-review-1-b1 · agent `m0a-review-1` · completed
- [m0a-review#1] completed — # Review: M0a (version rotation + retired 18.20.0 family set) Inputs: worker re…

{
  "m0a-review#1": {
    "findings": [
      {
        "title": "Preserve companion lists when exporting the candidate manifest",
        "body": "After the planned family rebase, `export` reconstructs `manifest.json` from scratch without the `companions` and `retired_companions` fields added by M0b. `apply.sh` now loads both fields for every mode, so the exported candidate makes even `--print-plan` fail and prevents the release oracle and gate runner from starting. Preserve the existing companion plan when writing the finalized manifest; the initial family builder should preserve it as well if rerun.",
        "priority": 1,
        "confidence": 1,
        "file_path": ".tasks/stage/11-13-omp-18200-upgrade/research/rebase-families-18.20.0.py",
        "line_start": 524,
        "line_end": 528
      },
      {
        "title": "Remove the retired Antigravity wire assertion from the restored-provider leg",
        "body": "This guard now runs the old 0014 session-key assertion for 18.20.0, although 0014 and 0054 remain retired. The upstream `buildAntigravityRequestEnvelope` takes no `options.sessionId` argument and derives its stateless session ID from the first user text, so the `first` and `other` requests in this fixture have the same ID and the assertion necessarily fails. The associated mutation also requires the nonexistent text `profile, state, options.sessionId)`. Consequently the always-selected provider-registry gate cannot pass on the intended upstream provider. Replace this patch-specific assertion and mutation with coverage of the retained upstream behavior rather than restoring the retired patch.",
        "priority": 1,
        "confidence": 1,
        "file_path": "patches/verify-provider-registry-lazy.ts",
        "line_start": 309,
        "line_end": 312
      },
      {
        "title": "Remove the retained Anthropic raw-payload archive",
        "body": "Removing the `payload-archive` companion does not stop raw request archival: the 18.20.0 copy of 0074 still constructs this audit for ordinary Anthropic requests and, unless `OMP_PAYLOAD_ARCHIVE_OFF` is set, writes `.body.json` and complete `.thread.json` or `.history.json` files under `payloads/<session>/anthropic-wire`. Thus the candidate continues accumulating raw conversation payloads despite the approved retirement stating that only fingerprint-based cache diagnostics remain. Remove the archive-specific hunks and their dependent gate for 18.20.0 while retaining 0074's cache-boundary behavior and the unchanged 18.18.6 plan.",
        "priority": 1,
        "confidence": 0.98,
        "file_path": "patches/.18.20.0-families/0074-omp-anthropic-context-cache-boundaries-v18.20.0.patch",
        "line_start": 95,
        "line_end": 98
      },
      {
        "title": "Keep the retained eval-surface resume proof selected",
        "body": "Removing 0083 from this row also deselects `verify-model-mention-surface-resume.ts`, because its sole gate guard is 0083. That gate contains a separate `evalToolNames` scenario which verifies that a changed construction-time tool view does not rewrite the published eval description across resume; the persistent-prefix family still retains that journal/restore behavior. No other selected gate exercises this scenario, so the 18.20.0 rewrite and final batch can lose a retained cache-prefix guarantee without detection. Split or reselect the retained eval-surface leg independently of 0083, while keeping the retired model-mention legs limited to 18.18.6.",
        "priority": 2,
        "confidence": 0.99,
        "file_path": "patches/.18.20.0-families/plan.tsv",
        "line_start": 4,
        "line_end": 4
      },
      {
        "title": "Add a positive offline check for restored Antigravity login",
        "body": "For 18.20.0 this change skips the only `refreshOAuthToken(\"google-antigravity\", ...)` scenario without replacing it with a positive authentication check. The newly enabled discovery fixture explicitly bypasses auth-pause enforcement, the auth-unlock fixture checks only that the provider is excluded from the Anthropic journal, and the provider-registry fixture invokes the request builder directly; none verifies that a stored Antigravity login is usable or that a new login displays the upstream warning. Add offline public-entry-point scenarios and mutation controls for both required behaviors while retaining the paused-provider scenario for 18.18.6.",
        "priority": 2,
        "confidence": 0.98,
        "file_path": "patches/verify-oauth-durable-refresh.ts",
        "line_start": 2607,
        "line_end": 2610
      }
    ],
    "overall_correctness": "incorrect",
    "explanation": "The candidate has an incompatible Antigravity gate and an export path that discards the companion plan, plus retirement and coverage gaps. Review was static and read-only; no builds, tests, gates, or verification scripts were run.",
    "confidence": 0.99
  }
}
Transcript: history://m0a-review-1 · full output: agent://m0a-review-1

Pool queue drained.
