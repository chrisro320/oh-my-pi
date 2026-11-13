# m6-controls

派工池每份報告的原文，由 tasks 擴充自動存檔；證據請在 TASK.md 查證後另寫。

<!-- item m6-controls#1 67df5f16ea70194f -->
## m6-controls#1 · success

# M6 precondition done — `patches/run-worker-runtime-controls.py` is plan-aware

Only file changed: `patches/run-worker-runtime-controls.py`. `run-worker-matrix.py` and `run-worker-placement-controls.py` already intersect with `apply.sh --print-gates`; no change needed (verified in code).

## Change
- Resolves the plan from the runtime (`version_registry.resolve_plan`, fail-closed) and reads `apply.sh --print-capabilities` / `--print-companions` with `OMP_PATCH_VERSION=<plan>`, exactly like the gates.
- Every control now carries its own needs (6th tuple element), mirroring `verify-worker-runtime.ts`: `0081`→0033; `Q5`→0034,0033,0010; Devin (3 controls)→0055,0056; Devin dump control→0055,0056,**0071**; `payload`→companion `payload-archive.ts`; the rest unconditional.
- A control whose needs are absent is recorded `status:"SKIP", detail:"plan does not carry …"` and never `rejected`/PASS; executed controls get `status PASS/FAIL`.
- Receipt gains `plan` (version, capabilities, companions). `--list` prints the selection + reasons without mutating or writing a receipt; baseline/`worker-matrix.sh` path untouched.
- Two pre-existing 18.18.6 stalenesses surfaced by the new listing were fixed in the same file:
  - The `0071 each realm keeps` control targets `${process.pid}-t${threadId}-a${attempt}`, which no longer exists (18.18.6 plan has no 0071: 0 matches in the runtime, `OMP_DEVIN_DUMP` absent, family patch contains none). It is now gated by 0071 and SKIPs with that reason.
  - `Q7`'s pin text `900` was stale; the mutation (`#upsertModelUsageStmt.run` no-op) actually turns the gate red at the shipped route's own assertion, so the pin is now `main answers after applying this worker's writes`.
- Guard: `assert selected >= 1, 'every mutation control is skipped for <plan>'` before mutating and `assert executed` before exit.

## Pre-change run (reconstructed original script, same runtime) — exit 1
`python3 /tmp/m6-prechange/patches/run-worker-runtime-controls.py /tmp/m6-controls-stable /var/tmp/omp-18200/m6-controls/prechange-18.18.6.json` → **exit 1**, baseline exit 0 (36s); controls 0–9 red except **Q7 rejected=False**; **crash at control 10**: `AssertionError: ('pi-ai/src/providers/devin.ts', 0)`. So the old driver could not complete on the 18.18.6 candidate at all; only the 18.18.0 archived receipt ever passed.

## 18.18.6 post-change run — exit 0
`python3 patches/run-worker-runtime-controls.py /tmp/m6-controls-stable /var/tmp/omp-18200/m6-controls/postchange-18.18.6.json` → **exit 0** (93s); baseline exit 0, 37s. 18 controls: **17 executed, all red with their named observable, 1 SKIP**:
- PASS (exit 1 + observable present): 0081, mirror, Q2, Q3, Q5, Q7, Q8, Devin(JWT), Devin(session UUID), Devin(requestId), threads×2, bridges×3, OAuth9, payload.
- SKIP: Devin dump control — `plan does not carry 0071`.
Same declarations/order as before; the only execution delta is the 0071 control that has no target or gate assertion in the 18.18.6 plan.

## 18.20.0 selection (pristine runtime `/var/tmp/omp-18200/m7/runtime`) — exit 0
`python3 patches/run-worker-runtime-controls.py /var/tmp/omp-18200/m7/runtime /tmp/unused.json --list` → **exit 0**, `selected 11 of 18 mutation controls for 18.20.0` (plan: 41 capabilities, 9 companions; no `rejected` key on skipped rows):
- SKIP `0081` — plan does not carry 0033
- SKIP `Q5` — plan does not carry 0034, 0033, 0010
- SKIP Devin ×3 — plan does not carry 0055, 0056
- SKIP Devin dump — plan does not carry 0055, 0056, 0071
- SKIP `payload` — plan does not carry companion payload-archive.ts
- RUN: mirror, Q2, Q3, Q7, Q8, threads×2, bridges×3, OAuth9.
18.18.6 `--list`: 17 RUN / 1 SKIP (0071). Saved: `/var/tmp/omp-18200/m6-controls/list-18.18.6.json`, `list-18.20.0.json`.

## Guard mutation (all-skip) — exit 1, red as intended
Scratch copy of the driver with `skip_reason` forced to skip everything: `--list` → **exit 1**, `AssertionError: every mutation control is skipped for 18.18.6`; the `selected >= 1` guard fires. (Execution-path guard uses the same helper and `executed` assert.)

## Static / scope
- `python3 patches/verify-no-version-literals.py` → **exit 0**, 0 violations (125 files; registry 18.18.6, 18.20.0).
- `py_compile` OK, new `.pyc` removed.
- Source runtime untouched: the five mutation-target files in `/tmp/m6-controls-stable` are byte-identical to `/var/tmp/omp-18200/m0b/runtime`; all mutations happen in throwaway `/tmp` copies; every run under `bwrap --unshare-net` with private HOME via `worker-matrix.sh`; no real API request, live omp/DB/credentials/cache untouched.
- Not run: real 18.20.0 candidate execution (no candidate exists yet); the 18.20.0 branch is proven by the menu-driven `--list` selection and by the plan-shape equivalence with the gate's own SKIP logic.

Receipts: `/var/tmp/omp-18200/m6-controls/{prechange,postchange}-18.18.6.json`, `list-18.18.6.json`, `list-18.20.0.json`. Nothing written under a gate-owned or family-owned path.


<!-- pool-summary e04088bcec47d768 -->
## 池彙總（m6-controls）

Pool `m6-controls` completed (1 item(s), 1 batch(es)).

## m6-controls-1-b1 · agent `m6-controls-1` · completed
- [m6-controls#1] completed — # Target: make `patches/run-worker-runtime-controls.py` plan-aware (M6 precondi…

{
  "m6-controls#1": "# M6 precondition done — `patches/run-worker-runtime-controls.py` is plan-aware\n\nOnly file changed: `patches/run-worker-runtime-controls.py`. `run-worker-matrix.py` and `run-worker-placement-controls.py` already intersect with `apply.sh --print-gates`; no change needed (verified in code).\n\n## Change\n- Resolves the plan from the runtime (`version_registry.resolve_plan`, fail-closed) and reads `apply.sh --print-capabilities` / `--print-companions` with `OMP_PATCH_VERSION=<plan>`, exactly like the gates.\n- Every control now carries its own needs (6th tuple element), mirroring `verify-worker-runtime.ts`: `0081`→0033; `Q5`→0034,0033,0010; Devin (3 controls)→0055,0056; Devin dump control→0055,0056,**0071**; `payload`→companion `payload-archive.ts`; the rest unconditional.\n- A control whose needs are absent is recorded `status:\"SKIP\", detail:\"plan does not carry …\"` and never `rejected`/PASS; executed controls get `status PASS/FAIL`.\n- Receipt gains `plan` (version, capabilities, companions). `--list` prints the selection + reasons without mutating or writing a receipt; baseline/`worker-matrix.sh` path untouched.\n- Two pre-existing 18.18.6 stalenesses surfaced by the new listing were fixed in the same file:\n  - The `0071 each realm keeps` control targets `${process.pid}-t${threadId}-a${attempt}`, which no longer exists (18.18.6 plan has no 0071: 0 matches in the runtime, `OMP_DEVIN_DUMP` absent, family patch contains none). It is now gated by 0071 and SKIPs with that reason.\n  - `Q7`'s pin text `900` was stale; the mutation (`#upsertModelUsageStmt.run` no-op) actually turns the gate red at the shipped route's own assertion, so the pin is now `main answers after applying this worker's writes`.\n- Guard: `assert selected >= 1, 'every mutation control is skipped for <plan>'` before mutating and `assert executed` before exit.\n\n## Pre-change run (reconstructed original script, same runtime) — exit 1\n`python3 /tmp/m6-prechange/patches/run-worker-runtime-controls.py /tmp/m6-controls-stable /var/tmp/omp-18200/m6-controls/prechange-18.18.6.json` → **exit 1**, baseline exit 0 (36s); controls 0–9 red except **Q7 rejected=False**; **crash at control 10**: `AssertionError: ('pi-ai/src/providers/devin.ts', 0)`. So the old driver could not complete on the 18.18.6 candidate at all; only the 18.18.0 archived receipt ever passed.\n\n## 18.18.6 post-change run — exit 0\n`python3 patches/run-worker-runtime-controls.py /tmp/m6-controls-stable /var/tmp/omp-18200/m6-controls/postchange-18.18.6.json` → **exit 0** (93s); baseline exit 0, 37s. 18 controls: **17 executed, all red with their named observable, 1 SKIP**:\n- PASS (exit 1 + observable present): 0081, mirror, Q2, Q3, Q5, Q7, Q8, Devin(JWT), Devin(session UUID), Devin(requestId), threads×2, bridges×3, OAuth9, payload.\n- SKIP: Devin dump control — `plan does not carry 0071`.\nSame declarations/order as before; the only execution delta is the 0071 control that has no target or gate assertion in the 18.18.6 plan.\n\n## 18.20.0 selection (pristine runtime `/var/tmp/omp-18200/m7/runtime`) — exit 0\n`python3 patches/run-worker-runtime-controls.py /var/tmp/omp-18200/m7/runtime /tmp/unused.json --list` → **exit 0**, `selected 11 of 18 mutation controls for 18.20.0` (plan: 41 capabilities, 9 companions; no `rejected` key on skipped rows):\n- SKIP `0081` — plan does not carry 0033\n- SKIP `Q5` — plan does not carry 0034, 0033, 0010\n- SKIP Devin ×3 — plan does not carry 0055, 0056\n- SKIP Devin dump — plan does not carry 0055, 0056, 0071\n- SKIP `payload` — plan does not carry companion payload-archive.ts\n- RUN: mirror, Q2, Q3, Q7, Q8, threads×2, bridges×3, OAuth9.\n18.18.6 `--list`: 17 RUN / 1 SKIP (0071). Saved: `/var/tmp/omp-18200/m6-controls/list-18.18.6.json`, `list-18.20.0.json`.\n\n## Guard mutation (all-skip) — exit 1, red as intended\nScratch copy of the driver with `skip_reason` forced to skip everything: `--list` → **exit 1**, `AssertionError: every mutation control is skipped for 18.18.6`; the `selected >= 1` guard fires. (Execution-path guard uses the same helper and `executed` assert.)\n\n## Static / scope\n- `python3 patches/verify-no-version-literals.py` → **exit 0**, 0 violations (125 files; registry 18.18.6, 18.20.0).\n- `py_compile` OK, new `.pyc` removed.\n- Source runtime untouched: the five mutation-target files in `/tmp/m6-controls-stable` are byte-identical to `/var/tmp/omp-18200/m0b/runtime`; all mutations happen in throwaway `/tmp` copies; every run under `bwrap --unshare-net` with private HOME via `worker-matrix.sh`; no real API request, live omp/DB/credentials/cache untouched.\n- Not run: real 18.20.0 candidate execution (no candidate exists yet); the 18.20.0 branch is proven by the menu-driven `--list` selection and by the plan-shape equivalence with the gate's own SKIP logic.\n\nReceipts: `/var/tmp/omp-18200/m6-controls/{prechange,postchange}-18.18.6.json`, `list-18.18.6.json`, `list-18.20.0.json`. Nothing written under a gate-owned or family-owned path.\n"
}
Transcript: history://m6-controls-1 · full output: agent://m6-controls-1

Pool queue drained.
