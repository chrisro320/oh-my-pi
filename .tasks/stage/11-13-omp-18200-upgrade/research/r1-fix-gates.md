# r1-fix-gates

派工池每份報告的原文，由 tasks 擴充自動存檔；證據請在 TASK.md 查證後另寫。

<!-- item r1-fix-gates#1 d7a191bf32f8f1ce -->
## r1-fix-gates#1 · success

R1 review items 4 and 5 closed; only `patches/verify-usage-thread-providers.ts` and `patches/verify-usage-statusline-gate.ts` edited.

## 1. Reset consent through the sweep (`verify-usage-thread-providers.ts`, was L169)
New block (gated by the existing `plan.since("18.18.7")`, so 18.18.6 skips it): for each of the 5h / weekly / Fable windows it plants one expiring Cedar grant (only that window's limit id in `clears`, that limit at 80% used) plus the report inventory and a live-listing status, then drives the **public** entry point `session.fetchUsageReports(undefined, ["anthropic"])` and awaits `sweepCoordinator.sweepPromise` — the real salvage sweep. Each window runs three cases:
- own `yes` (others `no`): exactly one spend of that window's credit, one "Auto-redeemed" notice, the live listing was consulted;
- another window `yes`, this one `no`: no Claude listing, no spend, no prompt — consent does not leak across windows;
- own `unset` (others `no`): no spend, exactly one prompt notice that names **that window's** setting id (`claudeResets.autoRedeem5h/Weekly/Fable`).
Per-case accounts (`acct-claude-reset-<n>`) keep the spend fence from turning later cases into "adopted recent reset"; `sweepCoordinator.resetLockPath` points inside the scratch tree so the fence never touches the agent DB.

## 2. Account-pinned request consumer to the wire (`verify-usage-statusline-gate.ts`, was L91–99)
After the existing `accessById` leg (inside the same `plan.since("18.18.7")` block): pins a real session to the stored Copilot OAuth row (`auth.sessions.pin`), resolves the request key through the real consumer `ModelRegistry.getApiKey(model, sessionId)`, and asserts it is the structured envelope (raw token ≠ key, `token: raw-access-token`, `apiEndpoint: https://api.copilot.example.test`). It then drives the real `streamOpenAICompletions` Copilot request on an injected offline transport, with `globalThis.fetch` replaced by a denial for the duration, and asserts one POST to `https://api.copilot.example.test/chat/completions` (the endpoint only present in the structured key) with `authorization: Bearer raw-access-token`. 18.18.6 skips the block.

## Runs (all via `python3 patches/run-gates.py --gates verify-usage-statusline-gate,verify-usage-thread-providers --node-modules <nm>`, bwrap `--unshare-net`, private HOME/XDG/TMPDIR)
| Runtime | Exit | Result |
|---|---|---|
| 18.20.0 `/home/chris/checkouts/r1-18200/node_modules` (17463 entries, 71554c4b…) | 0 | 2 PASS (0.8s / 2.2s); runtime digest unchanged |
| 18.18.6 `/var/tmp/omp-18200/m0b/runtime/node_modules` (17421 entries, 43915f3f…) | 0 | 2 PASS (0.5s / 1.5s); runtime digest unchanged |

Legs executed on 18.20.0: every pre-existing leg plus the 9 reset-consent sweeps (3 windows × 3 consent cases) and the pinned-consumer/wire leg. On 18.18.6 both new blocks are skipped by `since()`; all pre-existing legs ran.

## Mutation controls (throwaway runtime copies, each run exit 1, copy digest unchanged, mutation still reachable in the copy)
- `settings.ts` `resetWindowSettings.anthropic.fable` → `cfgClaudeResetsAutoRedeemWeekly` → `AssertionError: fable: the sweep re-plans the salvable Claude account`
- fable line dropped from `resetWindowSettings.anthropic` → same assertion (red)
- `pi-ai/src/auth/cascade.ts` `return oauthResolved.apiKey` → `oauthResolved.credential.access` (consumer hands back the raw access token) → `AssertionError: the request consumer must not hand the raw access token to the transport` (red)
The old settings-object assertion and the `usesRequestKey`/`accessById` legs stay green under these mutants, so the new legs are what catch them. Copies deleted; logs kept at `/var/tmp/omp-18200/r1-fix-gates/receipts/` (`candidate-pass-*`, `stable-pass-*`, `mut-a-fable-mapped-weekly.log`, `mut-b-fable-dropped.log`, `mut-c-consumer-uses-accesstoken.log`).

`python3 patches/verify-no-version-literals.py` exit 0 (0 literals in 125 files). No real API request, no write to live omp/DB/credentials/cache; rebase state, family patches, apply.sh and other gates untouched.


<!-- pool-summary 1ba883db8541c785 -->
## 池彙總（r1-fix-gates）

Pool `r1-fix-gates` completed (1 item(s), 1 batch(es)).

## r1-fix-gates-1-b1 · agent `r1-fix-gates-1` · completed
- [r1-fix-gates#1] completed — # Target: R1 review items 4 and 5 (`.tasks/stage/11-13-omp-18200-upgrade/research/r1-…

{
  "r1-fix-gates#1": "R1 review items 4 and 5 closed; only `patches/verify-usage-thread-providers.ts` and `patches/verify-usage-statusline-gate.ts` edited.\n\n## 1. Reset consent through the sweep (`verify-usage-thread-providers.ts`, was L169)\nNew block (gated by the existing `plan.since(\"18.18.7\")`, so 18.18.6 skips it): for each of the 5h / weekly / Fable windows it plants one expiring Cedar grant (only that window's limit id in `clears`, that limit at 80% used) plus the report inventory and a live-listing status, then drives the **public** entry point `session.fetchUsageReports(undefined, [\"anthropic\"])` and awaits `sweepCoordinator.sweepPromise` — the real salvage sweep. Each window runs three cases:\n- own `yes` (others `no`): exactly one spend of that window's credit, one \"Auto-redeemed\" notice, the live listing was consulted;\n- another window `yes`, this one `no`: no Claude listing, no spend, no prompt — consent does not leak across windows;\n- own `unset` (others `no`): no spend, exactly one prompt notice that names **that window's** setting id (`claudeResets.autoRedeem5h/Weekly/Fable`).\nPer-case accounts (`acct-claude-reset-<n>`) keep the spend fence from turning later cases into \"adopted recent reset\"; `sweepCoordinator.resetLockPath` points inside the scratch tree so the fence never touches the agent DB.\n\n## 2. Account-pinned request consumer to the wire (`verify-usage-statusline-gate.ts`, was L91–99)\nAfter the existing `accessById` leg (inside the same `plan.since(\"18.18.7\")` block): pins a real session to the stored Copilot OAuth row (`auth.sessions.pin`), resolves the request key through the real consumer `ModelRegistry.getApiKey(model, sessionId)`, and asserts it is the structured envelope (raw token ≠ key, `token: raw-access-token`, `apiEndpoint: https://api.copilot.example.test`). It then drives the real `streamOpenAICompletions` Copilot request on an injected offline transport, with `globalThis.fetch` replaced by a denial for the duration, and asserts one POST to `https://api.copilot.example.test/chat/completions` (the endpoint only present in the structured key) with `authorization: Bearer raw-access-token`. 18.18.6 skips the block.\n\n## Runs (all via `python3 patches/run-gates.py --gates verify-usage-statusline-gate,verify-usage-thread-providers --node-modules <nm>`, bwrap `--unshare-net`, private HOME/XDG/TMPDIR)\n| Runtime | Exit | Result |\n|---|---|---|\n| 18.20.0 `/home/chris/checkouts/r1-18200/node_modules` (17463 entries, 71554c4b…) | 0 | 2 PASS (0.8s / 2.2s); runtime digest unchanged |\n| 18.18.6 `/var/tmp/omp-18200/m0b/runtime/node_modules` (17421 entries, 43915f3f…) | 0 | 2 PASS (0.5s / 1.5s); runtime digest unchanged |\n\nLegs executed on 18.20.0: every pre-existing leg plus the 9 reset-consent sweeps (3 windows × 3 consent cases) and the pinned-consumer/wire leg. On 18.18.6 both new blocks are skipped by `since()`; all pre-existing legs ran.\n\n## Mutation controls (throwaway runtime copies, each run exit 1, copy digest unchanged, mutation still reachable in the copy)\n- `settings.ts` `resetWindowSettings.anthropic.fable` → `cfgClaudeResetsAutoRedeemWeekly` → `AssertionError: fable: the sweep re-plans the salvable Claude account`\n- fable line dropped from `resetWindowSettings.anthropic` → same assertion (red)\n- `pi-ai/src/auth/cascade.ts` `return oauthResolved.apiKey` → `oauthResolved.credential.access` (consumer hands back the raw access token) → `AssertionError: the request consumer must not hand the raw access token to the transport` (red)\nThe old settings-object assertion and the `usesRequestKey`/`accessById` legs stay green under these mutants, so the new legs are what catch them. Copies deleted; logs kept at `/var/tmp/omp-18200/r1-fix-gates/receipts/` (`candidate-pass-*`, `stable-pass-*`, `mut-a-fable-mapped-weekly.log`, `mut-b-fable-dropped.log`, `mut-c-consumer-uses-accesstoken.log`).\n\n`python3 patches/verify-no-version-literals.py` exit 0 (0 literals in 125 files). No real API request, no write to live omp/DB/credentials/cache; rebase state, family patches, apply.sh and other gates untouched.\n"
}
Transcript: history://r1-fix-gates-1 · full output: agent://r1-fix-gates-1

Pool queue drained.
