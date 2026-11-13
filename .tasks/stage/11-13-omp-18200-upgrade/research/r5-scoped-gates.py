#!/usr/bin/env python3
"""Targeted offline gate controls using the production sandbox/digest runner."""
import importlib.util
import os
from pathlib import Path
import sys

repo = next(p for p in Path(__file__).resolve().parents if (p / 'patches/run-gates.py').is_file())
spec = importlib.util.spec_from_file_location('r5_gate_runner', repo / 'patches/run-gates.py')
runner = importlib.util.module_from_spec(spec)
sys.modules[spec.name] = runner
spec.loader.exec_module(runner)
environment = runner.Runner.environment
injected = {name: value for name, value in os.environ.items() if name in {
    'OMP_WARM_REVIVAL_SCENARIOS', 'OMP_WARM_REVIVAL_NO_MUTATIONS',
    'OMP_OAUTH_WORKER_LEGS', 'OMP_IDLE_WARMING_LEG',
}}
def scoped_environment(self, base, runtime_nm, gate):
    return {**environment(self, base, runtime_nm, gate), **injected}
runner.Runner.environment = scoped_environment
raise SystemExit(runner.main())
