# R1 — chain 1–3: family-status-accounting, family-usage-pipeline, family-image-budget-snapcompact

Read first: `research/r-brief.md` (tool loop, report format) and `research/brief-common.md` (binding). Your rows in `research/s-upstream-drift.md`: §1, §2, §3. M0a details: `research/m0a-chain-classification.md` §4 (the 0081/0033 split, the 0057 removal and `compile-rules-18.20.0.py`).

You own the rebase state (`/var/tmp/omp-18200/rebase`, families 1–3 only; stop after accepting family 3) and the gates selected for 0081, 0037, 0026, 0030, 0031, 0044. M0b has already made gate selection plan-aware; do not change `apply.sh` selection — report needed changes.

## Families
1. **family-status-accounting (0081 = kept usage-format half)**: seed applies at offset 0; accept. Behaviour to keep: reset countdown one decimal / whole number without `.0`, credits as bare `✦N`. Upstream changed the data feeding the `usage` segment (auto-redeem split 5h/weekly/Fable, Claude Fable weekly cap): confirm the kept format renders the new windows/labels correctly through `verify-usage-reset-format.ts`.
2. **family-usage-pipeline (0037, 0026, 0030, 0031)**: 3 conflicted hunks in `pi-ai/src/auth/usage.ts` (provider resolution/aggregation that upstream rewrote for the LiteLLM adapter: `UsageApi.replaceConfiguredProviders`, `UsageProvider.usesRequestKey`). Upstream also added `OAuthAccessResolution.apiKey` (`pi-ai/src/auth/types.ts:615`) and fixed account-pinned paths to send it (#19030). Adopt upstream's resolver precedence and request-key semantics; keep only what upstream still lacks: identity-keyed cache invalidation (0026), turn-boundary refresh + Anthropic 60 s gate + in-flight guard (0037), canonical-baseURL key (0030) unless upstream's request-key path makes it redundant (prove either way), current-provider-only queries and cross-worker provider set (0031). Never send a raw access token where upstream now sends `apiKey`. DECISIONS 狀態列與額度: quota polling queries only the current provider; Anthropic only from its own turns; others read the Anthropic cache or skip (IP rate limits).
3. **family-image-budget-snapcompact (0044)**: `rules.json` is regenerated, never hand-merged (`compile-rules-18.20.0.py`); accept.

## Acceptance
- Families 1–3 accepted; `check` equal.
- Gates for 0081, 0037/0026/0030/0031, 0044 PASS on an 18.20.0 snapshot through family 3 and on 18.18.6 (unchanged gates need only the 18.20.0 run); one mutation control per new/changed leg.
- Report per r-brief, including any capability you found fully provided upstream (with evidence) — report it, do not delete it.
