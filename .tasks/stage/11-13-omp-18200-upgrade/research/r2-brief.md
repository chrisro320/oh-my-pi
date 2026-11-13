# R2 — chain 4–8: persistent-prefix-resume, 0046, 0069, 0074, image-display

Read first: `research/r-brief.md` (tool loop, report format), `research/brief-common.md` (binding), `research/s-upstream-drift.md` §4–§8, `research/m0a-chain-classification.md` §4 (0083 hunk map: 20 hunks, three of them mixed), `research/m0a-review.md` (items on 0074 and the eval-surface leg). DECISIONS topics: Anthropic 前綴與訊息, 單一 writer resume, Warm subagent revival, 退役與保留能力.

You own the rebase state for families 4–8 only (stop after accepting family 8) and the gates selected for 0043, 0047, 0076, 0077, 0084, 0093, 0046, 0069, 0074, 0080, plus `verify-model-mention-surface-resume.ts` assertions. Gate registration lines in `apply.sh` for those gates are yours if a selection change is needed (M0b set the plan-aware selection; keep 18.18.6 `--print-gates` byte-identical).

## Families
4. **family-persistent-prefix-resume (0043, 0047, 0076, 0077, 0084, 0093)**: upstream 18.18.9 (#18732) froze the per-call model advertisement into `PromptSurface` (`session-tools.ts:379`, `advertisedPerCallModel` consumed by `task/index.ts:881` and `tools/eval.ts`). Remove 0083 entirely: the 17 pure hunks go; in the 3 mixed hunks (`session-tools.ts @@-317`, `@@-803`, `task/index.ts @@-972`) strip only the advertisement field and keep the persisted prompt surface/restore that belongs to 0043/0076/0077. Do not re-implement what upstream now does; if the journal persistence of the advertised surface is still needed for byte-stable resume, justify it with a failing scenario on pristine 18.20.0. Rewrite `agent-session.ts` hunk #28 (side-request builder) on top of upstream #18869's per-call marking (`!conversationKey || volatileSuffix`).
5. **0046**: clean; semantic check against the `session.rewrite` loop-phase change.
6. **0069**: clean; check only.
7. **0074**: upstream 18.20.0 (#18869) fixed the per-call mark producer (`extensions/runner.ts` `#isRepeatedProjection`). Decide per leg: keep the 2,000 px image prefix repair and tool-control/`isCacheableAnthropicBlock` handling; keep the wire-side breakpoint narrowing only if a scenario on 18.20.0 + upstream marking still freezes the rolling breakpoint (show it); otherwise drop that half as upstream-adopted. **Remove the raw request archive** (writing `.body.json`/`.thread.json`/`.history.json` under `payloads/<session>/anthropic-wire`, `OMP_PAYLOAD_ARCHIVE_OFF`) from 18.20.0 — retired with `payload-archive` (DECISIONS 退役與保留能力); in-memory audit/fingerprint logic may stay only if a kept gate needs it and it writes no request bodies. Adjust `verify-anthropic-request-audit.ts` legs accordingly (plan-aware; 18.18.6 keeps its legs).
8. **family-image-display (0080)**: clean; check only.

Also: `verify-model-mention-surface-resume.ts` — its `evalToolNames` scenario covers retained behaviour; make its assertions hold on 18.20.0 with upstream's frozen surface (model-mention legs stay 18.18.6-only).

## Acceptance
- Families 4–8 accepted; `check` equal.
- Selected gates PASS on an 18.20.0 snapshot through family 8; changed gates also PASS on 18.18.6; one mutation control per new/changed leg.
- Report: which halves were dropped as upstream-adopted (with the evidence scenario), hunk counts before/after per family, and confirmation that no code path in the 18.20.0 candidate writes request bodies to `payloads/`.
