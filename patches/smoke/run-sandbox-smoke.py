#!/usr/bin/env python3
"""Private four-check sandbox acceptance, NOT installed-release/admission proof.
  run-sandbox-smoke.py --runtime R --ledger L --out E   # candidate tree
  run-sandbox-smoke.py --release REL --out E            # unpublished staged release

version, cli-read (synthetic model, real read tool), native-ipc (real addon and
broker) and bound-controller (apply.sh --check) run in private copies under
bwrap --unshare-net with a private HOME/XDG/TMPDIR; no provider request,
credential or live agent data is used. --out is the JSON receipt that publish
reads. Exit 0 = every assertion matched; failure/timeout returns 1.
"""
from __future__ import annotations

import argparse, json, os
from pathlib import Path
import shutil, sys, tempfile

sys.dont_write_bytecode = True
from harness import (bun_path, copy_ledger, copy_runtime, environment, now, run,
                     runtime_version, validate_runtime, write_json)

HERE = Path(__file__).resolve().parent
CHECKS = ("version", "cli-read", "native-ipc", "bound-controller")
def assertion(name, row, version, marker, nm):
    stdout, stderr = row["stdout"], row["stderr"]
    if name == "version":
        return stdout.strip() == f"omp/{version}"
    if name == "cli-read":
        return (marker in "".join(stdout.split()) and "OMP_REAL_READ_OBSERVED" in stderr
                and str(nm / "pi-ai/src/providers/mock.ts") in stderr)
    if name == "native-ipc":
        return ("OMP_NATIVE_ROUNDTRIP_OBSERVED" in stdout and f"OMP_{version}_NATIVE_BROKER_OBSERVED" in stdout
                and str(nm / "pi-natives/native/index.js") in stderr
                and str(nm / "pi-coding-agent/src/launch/client.ts") in stderr)
    lines = [line for line in stdout.splitlines() if line.strip()]
    return (len(lines) > 1 and all(line.startswith("APPLIED ") for line in lines)
            and lines[-1] == "APPLIED  bin/omp -> src/cli.ts")
def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--runtime", type=Path)
    parser.add_argument("--ledger", type=Path)
    parser.add_argument("--release", type=Path)
    parser.add_argument("--out", required=True, type=Path)
    parser.add_argument("--timeout", type=int, default=600)
    args = parser.parse_args()
    os.umask(0o077)
    if args.timeout <= 0:
        parser.error("timeout must be positive")
    release = None
    if args.release:
        if args.runtime or args.ledger:
            parser.error("--release selects its own runtime and ledger")
        release = args.release.resolve(strict=True)
        receipt = json.loads((release / "release.json").read_text())
        if receipt.get("code_installation") != "staged" or receipt.get("production_admission_started"):
            parser.error("--release must be an unpublished staged release")
        args.runtime, args.ledger = release / "runtime", release / "ledger"
    elif not (args.runtime and args.ledger):
        parser.error("--runtime and --ledger are required without --release")
    runtime = validate_runtime(args.runtime, release and (release / "runtime").resolve(strict=True))
    version = runtime_version(runtime)
    ledger = args.ledger.resolve(strict=True)
    output = args.out.resolve()
    if output.exists():
        parser.error("--out must be a new JSON path")
    bun = bun_path()
    payload = {"version": version, "status": "FAIL", "started": now(), "runtime": str(runtime),
               "ledger": str(ledger), "bun": bun, "checks": {}, "boundary": "Private sandbox only: synthetic model, "
               "real read/native IPC, bwrap --unshare-net; no provider, publication or physical UI proof."}
    if release is not None:
        payload["release"] = str(release)
    work = None
    try:
        with tempfile.TemporaryDirectory(prefix=f"omp-{version.replace('.', '')}-smoke-",
                                         dir=os.environ.get("TMPDIR") or "/tmp") as temporary:
            work = Path(temporary).resolve()
            selected = copy_runtime(runtime, work / "runtime")
            copy_ledger(ledger, work / "ledger")
            (work / "ledger/.runtime-root").write_text(f"{selected}\n")
            (work / "bin").mkdir()
            (work / "bin/source-omp").symlink_to(selected / "node_modules/@oh-my-pi/pi-coding-agent/src/cli.ts")
            probes = selected / ".omp-smoke"
            probes.mkdir()
            for name in ("cli-smoke.ts", "ipc-smoke.ts"):
                shutil.copyfile(HERE / name, probes / name)
            env = environment(work / "private", selected, bun, version)
            marker = f"OMP_{version.replace('.', '')}_READ_{os.getpid()}"
            fixture = Path(env["HOME"]) / "read-fixture.txt"
            fixture.write_text(f"offline-read-proof\n{marker}\n")
            env.update(OMP_SMOKE_RUNTIME=str(selected), OMP_SMOKE_FIXTURE=str(fixture),
                       OMP_SMOKE_READ_MARKER=marker)
            cli = selected / "node_modules/@oh-my-pi/pi-coding-agent/src/cli.ts"
            nm = selected / "node_modules/@oh-my-pi"
            commands = {
                "version": [bun, cli, "--version"],
                "cli-read": [bun, cli, "--no-session", "--no-skills", "--no-lsp", "--trusted-extension",
                             probes / "cli-smoke.ts", "--model", "release-smoke/verification",
                             "-p", "Read the fixture file and report."],
                "native-ipc": [bun, probes / "ipc-smoke.ts"],
                "bound-controller": ["bash", work / "ledger/apply.sh", "--check"],
            }
            for name in CHECKS:
                row = run(commands[name], env, env["HOME"], args.timeout)
                matched = assertion(name, row, version, marker, nm)
                row["assertion"] = {"matched": bool(matched and not row["timeout"] and not row["truncated"])}
                payload["checks"][name] = row
                write_json(output, payload)
            if (len(payload["checks"]) == len(CHECKS)
                    and all(row["assertion"]["matched"] for row in payload["checks"].values())):
                payload["status"] = "PASS"
    except Exception as error:
        payload["error"] = f"{type(error).__name__}: {error}"
    finally:
        payload["finished"] = now()
        payload["private_tree_removed"] = work is None or not work.exists()
        if not payload["private_tree_removed"]:
            payload["status"] = "FAIL"
        write_json(output, payload)
    print(f"status={payload['status']} evidence={output}")
    return 0 if payload["status"] == "PASS" else 1
if __name__ == "__main__":
    raise SystemExit(main())
