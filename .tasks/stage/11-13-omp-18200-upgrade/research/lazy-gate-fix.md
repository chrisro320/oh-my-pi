# lazy-gate-fix

派工池每份報告的原文，由 tasks 擴充自動存檔；證據請在 TASK.md 查證後另寫。

<!-- item lazy-gate-fix#1 792e63cd8197f478 -->
## lazy-gate-fix#1 · success

Fixed the one red claim in `patches/verify-provider-registry-lazy.ts` (only file touched).

## Change
The anthropic "patched module loaded" marker is now selected by what the plan carries, not by version:
- added an `apply.sh --print-companions` lookup next to the existing `--print-capabilities` one (same pattern `verify-anthropic-request-audit.ts` uses).
- `patch-anthropic.ts` leg:
  - plan still ships the `payload-archive.ts` companion (18.18.6) → unchanged old marker: `anthropic-request-audit.ts` must be in the module load set.
  - plan retires the archive (18.20.0) → new marker from retained capability 0094: the *loaded* anthropic module's exported `buildAnthropicClientOptions` function object (obtained from `require.cache`, i.e. the module the table actually resolved) must compose `wrapRequestFetch` + `wrapWireFetch` around the compressor. Pristine upstream 18.20.0 never names either identifier (~1 ms, no dispatch, no API traffic).
- shipped mutation control, pushed only for the plan that asserts the new marker (so 18.18.6 keeps no control for a leg it does not run): in a throwaway pi-ai copy restore upstream's `const baseFetch = compressedFetch;`, child must report `FAIL patch-anthropic.ts`.
- header doc line describing `patch-<p>` updated.

## Verification (all commands run; nothing else touched)
1. Candidate 18.20.0: `python3 patches/run-gates.py --node-modules /home/chris/checkouts/r5fix2-through18/node_modules --gates verify-provider-registry-lazy` → **PASS, exit 0**, 116.6 s, runtime digest unchanged; log `/var/tmp/omp-gates-k1w6zz7n/logs/verify-provider-registry-lazy.log`; **23/23 claims**:
   `ok patch-anthropic.ts: the loaded anthropic composes 0094's request-diagnostics fetch (buildAnthropicClientOptions)`
   `ok fault:patch-anthropic.ts: rejected the mutated copy (exit 1)`
   (dev in this run also `ok route/symbols/live-anthropic.ts`, 4 other fault legs green.)
2. Stable 18.18.6: same command with `--node-modules /var/tmp/omp-18200/m0b/runtime/node_modules` → **PASS, exit 0**, 116.2 s; log `/var/tmp/omp-gates-94h4hl1l/logs/verify-provider-registry-lazy.log`; **22/22 claims**, old marker byte-identical: `ok patch-anthropic.ts: the patched anthropic imports its request-audit module`; `patch-devin.ts` and `antigravity-request` legs behave as before.
3. Extra control "the unpatched anthropic loaded": copy of the patched pi-ai with pristine `/var/tmp/omp-18200/pristine/nm/.../src/providers/anthropic.ts` (script `/var/tmp/omp-18200/gategate/unpatched-anthropic-control.sh`) → **exit 1**, `FAIL patch-anthropic.ts: the loaded buildAnthropicClientOptions never composes wrapRequestFetch/wrapWireFetch (unpatched module)`, 17/18 claims, every other claim green.
4. `python3 patches/verify-no-version-literals.py` → exit 0, `TOTAL 0 version literals in 0 files (scanned 125)`; same with the changed file as the only argument → exit 0.

Note: first attempt used a runtime `wrapRequestFetch` option probe — it returned wrapped=0 on both versions because 18.20.0 no longer plumbs that option from `AnthropicOptions` into `clientArgs` once the audit is retired; replaced by the loaded-function marker above before any report. Scratch/probe files live under `/var/tmp/omp-18200/gategate/` only; `git status` shows `M patches/verify-provider-registry-lazy.ts` and nothing else of mine (other listed changes are peers').

<!-- pool-summary d576745b25330d06 -->
## 池彙總（lazy-gate-fix）

Pool `lazy-gate-fix` completed (1 item(s), 1 batch(es)).

## lazy-gate-fix-1-b1 · agent `lazy-gate-fix-1` · completed
- [lazy-gate-fix#1] completed — # Target: `patches/verify-provider-registry-lazy.ts` only — one red claim on th…

{
  "lazy-gate-fix#1": "Fixed the one red claim in `patches/verify-provider-registry-lazy.ts` (only file touched).\n\n## Change\nThe anthropic \"patched module loaded\" marker is now selected by what the plan carries, not by version:\n- added an `apply.sh --print-companions` lookup next to the existing `--print-capabilities` one (same pattern `verify-anthropic-request-audit.ts` uses).\n- `patch-anthropic.ts` leg:\n  - plan still ships the `payload-archive.ts` companion (18.18.6) → unchanged old marker: `anthropic-request-audit.ts` must be in the module load set.\n  - plan retires the archive (18.20.0) → new marker from retained capability 0094: the *loaded* anthropic module's exported `buildAnthropicClientOptions` function object (obtained from `require.cache`, i.e. the module the table actually resolved) must compose `wrapRequestFetch` + `wrapWireFetch` around the compressor. Pristine upstream 18.20.0 never names either identifier (~1 ms, no dispatch, no API traffic).\n- shipped mutation control, pushed only for the plan that asserts the new marker (so 18.18.6 keeps no control for a leg it does not run): in a throwaway pi-ai copy restore upstream's `const baseFetch = compressedFetch;`, child must report `FAIL patch-anthropic.ts`.\n- header doc line describing `patch-<p>` updated.\n\n## Verification (all commands run; nothing else touched)\n1. Candidate 18.20.0: `python3 patches/run-gates.py --node-modules /home/chris/checkouts/r5fix2-through18/node_modules --gates verify-provider-registry-lazy` → **PASS, exit 0**, 116.6 s, runtime digest unchanged; log `/var/tmp/omp-gates-k1w6zz7n/logs/verify-provider-registry-lazy.log`; **23/23 claims**:\n   `ok patch-anthropic.ts: the loaded anthropic composes 0094's request-diagnostics fetch (buildAnthropicClientOptions)`\n   `ok fault:patch-anthropic.ts: rejected the mutated copy (exit 1)`\n   (dev in this run also `ok route/symbols/live-anthropic.ts`, 4 other fault legs green.)\n2. Stable 18.18.6: same command with `--node-modules /var/tmp/omp-18200/m0b/runtime/node_modules` → **PASS, exit 0**, 116.2 s; log `/var/tmp/omp-gates-94h4hl1l/logs/verify-provider-registry-lazy.log`; **22/22 claims**, old marker byte-identical: `ok patch-anthropic.ts: the patched anthropic imports its request-audit module`; `patch-devin.ts` and `antigravity-request` legs behave as before.\n3. Extra control \"the unpatched anthropic loaded\": copy of the patched pi-ai with pristine `/var/tmp/omp-18200/pristine/nm/.../src/providers/anthropic.ts` (script `/var/tmp/omp-18200/gategate/unpatched-anthropic-control.sh`) → **exit 1**, `FAIL patch-anthropic.ts: the loaded buildAnthropicClientOptions never composes wrapRequestFetch/wrapWireFetch (unpatched module)`, 17/18 claims, every other claim green.\n4. `python3 patches/verify-no-version-literals.py` → exit 0, `TOTAL 0 version literals in 0 files (scanned 125)`; same with the changed file as the only argument → exit 0.\n\nNote: first attempt used a runtime `wrapRequestFetch` option probe — it returned wrapped=0 on both versions because 18.20.0 no longer plumbs that option from `AnthropicOptions` into `clientArgs` once the audit is retired; replaced by the loaded-function marker above before any report. Scratch/probe files live under `/var/tmp/omp-18200/gategate/` only; `git status` shows `M patches/verify-provider-registry-lazy.ts` and nothing else of mine (other listed changes are peers')."
}
Transcript: history://lazy-gate-fix-1 · full output: agent://lazy-gate-fix-1

Pool queue drained.
