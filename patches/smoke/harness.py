"""Private sandbox support for the smoke checks; no credentials or provider calls."""
from __future__ import annotations
import json, os
from pathlib import Path
import pwd, shutil, subprocess
from datetime import datetime, timezone
PACKAGES = ("omp-stats", "omptype", "pi-agent-core", "pi-ai", "pi-catalog",
            "pi-coding-agent", "pi-mnemopi", "pi-natives", "pi-natives-linux-x64",
            "pi-tui", "pi-utils", "pi-wire", "snapcompact")
OUTPUT_LIMIT = 64 * 1024
NETWORK_SANDBOX = ("bwrap", "--die-with-parent", "--unshare-net", "--bind", "/", "/",
                   "--dev", "/dev", "--proc", "/proc", "--")
def now(): return datetime.now(timezone.utc).isoformat()
def runtime_version(root):
    """The release under test, read from the selected runtime, never a literal."""
    metadata = json.loads((Path(root) / "node_modules/@oh-my-pi/pi-coding-agent/package.json").read_text())
    version = metadata.get("version")
    if metadata.get("name") != "@oh-my-pi/pi-coding-agent" or not version:
        raise ValueError(f"runtime carries no pi-coding-agent release: {root}")
    return version
def validate_runtime(path, staged_release=None):
    root = Path(path).resolve(strict=True)
    live = Path(pwd.getpwuid(os.getuid()).pw_dir)
    if root != staged_release and any(root.is_relative_to((live / part).resolve()) for part in (".bun/install", ".omp")):
        raise ValueError("installed/cache/agent trees are not sandbox acceptance inputs")
    for entry in root.rglob("*"):
        if entry.is_symlink() and not entry.resolve(strict=True).is_relative_to(root):
            raise ValueError(f"runtime symlink escapes selected closure: {entry}")
    version = runtime_version(root)
    nm = root / "node_modules/@oh-my-pi"
    for package in PACKAGES:
        metadata = json.loads((nm / package / "package.json").read_text())
        if metadata["name"] != f"@oh-my-pi/{package}" or metadata["version"] != version:
            raise ValueError(f"selected {package} is not {version}")
    return root
def copy_runtime(source, destination):
    """Copy bytes, not hardlinks; rebase absolute internal links into the copy."""
    source, destination = Path(source), Path(destination)
    shutil.copytree(source, destination, symlinks=True)
    for entry in source.rglob("*"):
        if entry.is_symlink() and Path(os.readlink(entry)).is_absolute():
            copied = destination / entry.relative_to(source)
            target = destination / entry.resolve(strict=True).relative_to(source)
            copied.unlink()
            copied.symlink_to(os.path.relpath(target, copied.parent), target_is_directory=target.is_dir())
    return validate_runtime(destination)
def copy_ledger(source, destination):
    shutil.copytree(source, destination, symlinks=True,
                    ignore=shutil.ignore_patterns(".retired", "__pycache__"))
    (Path(destination) / ".runtime-root").unlink(missing_ok=True)
def bun_path():
    result = shutil.which("bun")
    if not result:
        raise ValueError("bun must be explicitly available on PATH")
    return str(Path(result).resolve(strict=True))
def environment(base, runtime, bun, version):
    base = Path(base)
    for leaf in ("home", "config", "cache", "data", "state", "tmp", "run", "agent"):
        (base / leaf).mkdir(parents=True, exist_ok=True)
    home = base / "home"
    (home / ".bun/install/global").mkdir(parents=True, exist_ok=True)
    (home / ".bun/install/global/node_modules").symlink_to(runtime / "node_modules", target_is_directory=True)
    (home / ".bun/bin").mkdir(parents=True, exist_ok=True)
    (home / ".bun/bin/omp").symlink_to("../install/global/node_modules/@oh-my-pi/pi-coding-agent/src/cli.ts")
    return {"PATH": f"{Path(bun).parent}:/usr/local/bin:/usr/bin:/bin", "HOME": str(home),
            "XDG_CONFIG_HOME": str(base / "config"), "XDG_CACHE_HOME": str(base / "cache"),
            "XDG_DATA_HOME": str(base / "data"), "XDG_STATE_HOME": str(base / "state"),
            "XDG_RUNTIME_DIR": str(base / "run"), "TMPDIR": str(base / "tmp"),
            "PI_CODING_AGENT_DIR": str(base / "agent"), "TERM": "dumb", "LANG": "C.UTF-8",
            "NO_COLOR": "1", "OMP_PATCH_VERSION": version, "OMP_PATCH_PLAN": "deployed"}
def write_json(path, value):
    Path(path).write_text(json.dumps(value, indent=2, ensure_ascii=True) + "\n")
def run(command, env, cwd, timeout=600):
    """Every command runs in a private network namespace with only loopback."""
    command = [str(part) for part in command]
    try:
        done = subprocess.run([*NETWORK_SANDBOX, *command], env=env, cwd=cwd, stdin=subprocess.DEVNULL,
                              capture_output=True, text=True, timeout=timeout)
        code, out, err, expired = done.returncode, done.stdout, done.stderr, False
    except subprocess.TimeoutExpired as error:
        decode = lambda value: value.decode("utf-8", "replace") if isinstance(value, bytes) else (value or "")
        code, out, err, expired = 124, decode(error.stdout), decode(error.stderr), True
    return {"command": command, "network": "bwrap --unshare-net (loopback only)", "exit": code,
            "timeout": expired, "truncated": len(out) + len(err) > 2 * OUTPUT_LIMIT,
            "stdout": out[-OUTPUT_LIMIT:], "stderr": err[-OUTPUT_LIMIT:]}
