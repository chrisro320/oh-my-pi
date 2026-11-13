#!/usr/bin/env python3
"""Generate ordered 18.20.0 family transitions; no behavioral verification.

prepare applies only the narrowed target seed with diff3 conflict markers,
never a historical family's retired delta. Resolve proposals with source-edit
tools; record any non-seed changes with record-resolution before accept.
accept/check/export reject retired additions in every family, then require every
changed line to trace to its frozen seed or an explicit resolution. check also
requires fuzz-0 replay to equal work.

`replay` is the read-only measurement command: it applies every 18.20.0
registry patch, in plan.tsv order, to a fresh pristine 18.20.0 tree under
/var/tmp/omp-18200/rebase, reports which families apply at fuzz 0 (and any
large hunk offsets) and writes nothing into the repository.

`classify` applies the same seeds to a private work copy without changing
state.json. Historical snapshots remain only as independently pinned evidence.
"""
import argparse
from collections import defaultdict, deque
import hashlib
import importlib.util
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import tarfile
import tempfile

REPO = next(p for p in Path(__file__).resolve().parents if (p / 'patches/apply.sh').is_file())
ROOT = Path('/var/tmp/omp-18200/rebase')
ROOTS = {'NM': '', 'AGENT': 'pi-coding-agent', 'CORE': 'pi-agent-core', 'AI': 'pi-ai', 'TUI': 'pi-tui', 'SNAP': 'snapcompact'}
OLD_VERSION, NEW_VERSION = '18.18.6', '18.20.0'
UPSTREAM_COMMIT = 'c308970263ae13744ea15ab67302e3dac840e266'
BASELINE = REPO / f'patches/.{OLD_VERSION}-families/manifest.json'
TARGET = REPO / f'patches/.{NEW_VERSION}-families'
# Official archives, pinned by the manifests themselves; every file is
# sha256-checked against its manifest row before it is used. The release oracle
# names them `<package>-<version>.tgz`; an `oh-my-pi-`-prefixed copy (the npm
# pack name) is accepted too, because both are the same bytes.
ARCHIVE_CACHE = Path(os.environ.get('OMP_PLAN_TARBALLS', '/var/tmp/omp-18200/tgz'))
# 18.20.0 rotation (user decisions, 2026-11-13): the Hindsight family, the idle
# ephemeral turn, the session-history preview, the whole Devin wire family, the
# context audit and computer control leave; three families lose one half each
# (0033 cache, 0057 Devin image budget, 0083 ^model mention surface). The
# per-half removal happens when the family is accepted; the registry already
# carries the narrowed capability lists.
RETIRED_ROWS = {
    'family-hindsight', '0010-omp-extension-idle-ephemeral-turn',
    '0050-omp-session-history-preview', 'family-devin-wire',
    '0095-omp-context-audit-request-purpose', '0102-omp-computer-control-confirm-deadline',
}
RETIRED_CAPABILITIES = {'0033', '0034', '0075', '0010', '0057', '0055', '0056', '0058', '0060',
                        '0050', '0095', '0102', '0083'}
# A frozen seed proves origin, not continued approval: every family's additions
# must satisfy all retirement denials, even with an explicit resolution record.
# The agents/evalToolNames journal is retained; upstream's own nonoptional
# PromptSurface advertisement and advertisedPerCallModel are not retired.
RETIRED_ADDITIONS = {
    'family-persistent-prefix-resume': re.compile(
        r'\b(?:advertisedPerCallModelAdvertisement|getAdvertisedPerCallModelAdvertisement|'
        r'readPersistedAdvertisement|currentPerCallModelAdvertisement)\b|'
        r'\b(?:persisted|surface)\.perCallModelAdvertisement\b|'
        r'\bperCallModelAdvertisement\s*\?:|'
        r'\bperCallModelAdvertisement:\s*PerCallModelAdvertisement\s*\|\s*undefined|'
        r'^\s*perCallModelAdvertisement,\s*$'),
    '0092-omp-cache-warming-idle-budget': re.compile(
        r'\b(?:runIdleEphemeralTurn|hasIdleEphemeralReservation|IdleEphemeralTurn\w*)\b|'
        r'#idleEphemeralReservation\b'),
    '0074-omp-anthropic-context-cache-boundaries': re.compile(
        r'\b(?:createAnthropicRequestAudit|ANTHROPIC_WIRE_RECORD_MAX_BYTES|OMP_PAYLOAD_ARCHIVE_OFF)\b|'
        r'anthropic-wire|\.body\.json|\.thread\.json|\.history\.json|\brequestPurpose\b'),
}
EVIDENCE = Path(__file__).resolve().parent / f'rebase-evidence-{NEW_VERSION}.json'


def load(path):
    return json.loads(path.read_text())


def save(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, indent=2) + '\n')


def data(path):
    return path.read_bytes() if path.exists() else b''


def command(args, **kwargs):
    result = subprocess.run(args, capture_output=True, **kwargs)
    if result.returncode:
        raise RuntimeError(f'{args}: {result.stdout.decode()}\n{result.stderr.decode()}')
    return result.stdout


def oracle():
    spec = importlib.util.spec_from_file_location('release_oracle', REPO / 'patches/verify-release-family-plan.py')
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def archive_path(version, package):
    """The pinned official archive from the local cache; a miss is reported, never fetched."""
    for name in (f'{package}-{version}.tgz', f'oh-my-pi-{package}-{version}.tgz'):
        path = ARCHIVE_CACHE / name
        if path.is_file():
            return path
    raise RuntimeError(f'pinned archive missing, nothing is downloaded (offline-only harness): {ARCHIVE_CACHE}/'
                       f'{{{package}-,oh-my-pi-{package}-}}{version}.tgz; stage it in OMP_PLAN_TARBALLS or --tgz-cache')


def extract(version, destination):
    """Unpack the release's pinned package set and canonicalize directory modes."""
    manifest = load(BASELINE if version == OLD_VERSION else TARGET / 'manifest.json')
    destination.mkdir(parents=True)
    for archive in manifest['archives']:
        source = archive_path(version, archive['package'])
        if hashlib.sha256(source.read_bytes()).hexdigest() != archive['sha256']:
            raise RuntimeError(f'archive digest mismatch: {archive["package"]}-{version}')
        unpack = destination.parent / f'unpack-{archive["package"]}-{version}-{os.getpid()}'
        unpack.mkdir(parents=True)
        with tarfile.open(source) as bundle:
            bundle.extractall(unpack, filter='data')
        shutil.move(str(unpack / 'package'), destination / archive['package'])
        shutil.rmtree(unpack)
    oracle().canonicalize_extracted(destination)


def pristine_tree(target=None):
    """Extract the new release's pinned package set as the rebase pristine input."""
    target = target or ROOT / 'pristine'
    if target.exists():
        raise RuntimeError(f'{target} exists')
    extract(NEW_VERSION, target)
    digest = oracle().tree_digest(target)
    if digest != load(TARGET / 'manifest.json')['pristine_tree_sha256']:
        raise RuntimeError('pristine tree identity')
    print(json.dumps({'pristine': str(target), 'digest': digest}))
    return target


def init(pristine=None):
    if (ROOT / 'state.json').exists():
        raise RuntimeError('already initialized')
    ROOT.mkdir(parents=True, exist_ok=True)
    baseline = load(BASELINE)
    old = ROOT / 'old-pristine'
    if not old.exists():
        extract(OLD_VERSION, old)
    if oracle().tree_digest(old) != baseline['pristine_tree_sha256']:
        raise RuntimeError('old pristine identity')
    historical = ROOT / 'old-work'
    if historical.exists():
        shutil.rmtree(historical)
    shutil.copytree(old, historical)
    for family in baseline['families']:
        snapshots = ROOT / 'history' / family['id']
        for path in family['paths']:
            source = historical / path
            if source.exists():
                target = snapshots / 'before' / path
                target.parent.mkdir(parents=True, exist_ok=True)
                shutil.copy2(source, target)
        patch = REPO / 'patches' / family['patch']
        if hashlib.sha256(patch.read_bytes()).hexdigest() != family['sha256']:
            raise RuntimeError(f'retired baseline patch digest drifted: {family["patch"]}')
        command(['patch', '-p1', '--batch', '--forward', '--fuzz=0', '--no-backup-if-mismatch', '--remove-empty-files'], cwd=historical / ROOTS[family['root']], input=patch.read_bytes())
        for path in family['paths']:
            source = historical / path
            if source.exists():
                target = snapshots / 'after' / path
                target.parent.mkdir(parents=True, exist_ok=True)
                shutil.copy2(source, target)
    if oracle().tree_digest(historical) != baseline['candidate_tree_sha256']:
        raise RuntimeError('old chain identity')
    if pristine is None:
        print('historical inputs ready', historical)
        return
    if oracle().tree_digest(pristine) != load(TARGET / 'manifest.json')['pristine_tree_sha256']:
        raise RuntimeError('new pristine identity')
    shutil.copytree(pristine, ROOT / 'work')
    families, union = registry()
    baseline_union = ({capability for family in baseline['families'] for capability in family['capabilities']}
                      | {row['capability'] for row in baseline['upstream_adoptions']})
    expected = baseline_union - RETIRED_CAPABILITIES
    if union != expected:
        raise RuntimeError(f'registry union drifted: {sorted(union ^ expected)}')
    save(ROOT / 'state.json', {'next': 0, 'pristine': str(pristine.resolve()), 'families': families, 'completed': []})
    print('initialized', ROOT / 'work')


def registry():
    """The 18.20.0 chain: plan.tsv order, row identity and paths from its manifest."""
    manifest = load(TARGET / 'manifest.json')
    rows = [line.split('\t') for line in (TARGET / 'plan.tsv').read_text().splitlines()]
    expected = [[entry['patch'], entry['root'], ','.join(entry['capabilities'])] for entry in manifest['families']]
    if rows != expected:
        raise RuntimeError('plan.tsv differs from the manifest family order')
    retired_present = {entry['id'] for entry in manifest['families']} & RETIRED_ROWS
    if retired_present:
        raise RuntimeError(f'retired family still in the registry: {sorted(retired_present)}')
    families = [{'id': entry['id'], 'root': entry['root'], 'capabilities': entry['capabilities'],
                 'paths': list(entry['paths'])} for entry in manifest['families']]
    union = {capability for family in families for capability in family['capabilities']}
    union |= {row['capability'] for row in manifest['upstream_adoptions']}
    return families, union


HUNK_HEADER = re.compile(r'^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@')
CONFLICT_MARKER = re.compile(rb'^(?:<{7}|\|{7}|>{7})(?: .*)?$', re.MULTILINE)


def patch_hunks(family, patch):
    """Parse hunks with their complete preimages and exact changed-line occurrences."""
    hunks, paths = [], []
    path = hunk = None
    old_left = new_left = 0
    old_line = new_line = 0
    old_path = None
    prefix = ROOTS[family['root']]
    for number, raw in enumerate(patch.decode().split('\n'), 1):
        if old_left or new_left:
            if raw.startswith('\\'):
                continue
            side, text = raw[:1], raw[1:]
            if side not in {' ', '+', '-'}:
                raise RuntimeError(f'{family["id"]}: malformed hunk at patch line {number}')
            if side != '+':
                hunk['before'].append(text)
            if side in {'+', '-'}:
                hunk['changes'].append({'path': path, 'side': side, 'line': new_line if side == '+' else old_line,
                                        'anchor': old_line, 'text': text, 'patch_line': number})
            if side != '+':
                old_line += 1
                old_left -= 1
            if side != '-':
                new_line += 1
                new_left -= 1
            if min(old_left, new_left) < 0:
                raise RuntimeError(f'{family["id"]}: hunk length mismatch at patch line {number}')
            continue
        if raw.startswith('--- '):
            old_path = raw[4:].split('\t', 1)[0]
        elif raw.startswith('+++ '):
            name = raw[4:].split('\t', 1)[0]
            name = old_path if name == '/dev/null' else name
            if not name or not name.startswith(('a/', 'b/')):
                raise RuntimeError(f'{family["id"]}: unsafe patch path {name!r}')
            relative = Path(name[2:])
            if relative.is_absolute() or '..' in relative.parts:
                raise RuntimeError(f'{family["id"]}: unsafe patch path {name!r}')
            path = str(Path(prefix) / relative)
            paths.append(path)
        elif match := HUNK_HEADER.match(raw):
            if path is None:
                raise RuntimeError(f'{family["id"]}: hunk without a path')
            old_line, new_line = int(match[1]), int(match[3])
            old_left = int(match[2]) if match[2] is not None else 1
            new_left = int(match[4]) if match[4] is not None else 1
            hunk = {'path': path, 'old_start': old_line, 'before': [], 'changes': []}
            hunks.append(hunk)
    if old_left or new_left:
        raise RuntimeError(f'{family["id"]}: truncated patch hunk')
    return hunks, list(dict.fromkeys(paths))


def patch_lines(family, patch):
    """Flatten parsed hunks without losing their source and preimage locations."""
    hunks, paths = patch_hunks(family, patch)
    return [change for hunk in hunks for change in hunk['changes']], paths


def frozen_seed(family, fragments=None):
    """Freeze the narrowed registry seed before export can replace it with an accepted diff."""
    directory = fragments or ROOT / 'fragments' / family['id']
    path = directory / 'seed.patch'
    if not path.exists():
        source = TARGET / f'{family["id"]}-v{NEW_VERSION}.patch'
        directory.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(source, path)
    return path.read_bytes()


def seed_proposals(family, current_tree, fragments):
    """Merge only this seed's hunks into target files; historical snapshots are never inputs."""
    seed = frozen_seed(family, fragments)
    _, paths = patch_lines(family, seed)
    if not paths or set(paths) - set(family['paths']):
        raise RuntimeError(f'{family["id"]}: seed paths differ from registered ownership')
    stage = fragments / 'seed-work'
    if stage.exists():
        shutil.rmtree(stage)
    stage.mkdir(parents=True)
    for path in paths:
        current = current_tree / path
        fragment = fragments / path
        fragment.mkdir(parents=True, exist_ok=True)
        (fragment / 'before').write_bytes(data(current))
        if current.exists():
            target = stage / path
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(current, target)
    patch_root = stage / ROOTS[family['root']]
    patch_root.mkdir(parents=True, exist_ok=True)
    result = subprocess.run(
        ['patch', '-p1', '--batch', '--forward', '--fuzz=0', '--merge=diff3',
         '--no-backup-if-mismatch', '--remove-empty-files'],
        cwd=patch_root, input=seed, capture_output=True)
    (fragments / 'merge.log').write_bytes(result.stdout + result.stderr)
    residue = [str(path) for path in stage.rglob('*') if path.name.endswith(('.orig', '.rej'))]
    if result.returncode not in (0, 1) or residue:
        raise RuntimeError(f'{family["id"]}: seed merge failed: {result.stdout.decode()}'
                           f'{result.stderr.decode()}; residue={residue}')
    records = []
    for path in paths:
        proposed = stage / path
        fragment = fragments / path
        proposal = fragment / 'proposal'
        proposal.write_bytes(data(proposed))
        record = {'path': path, 'before_exists': (current_tree / path).exists(),
                  'after_exists': proposed.exists(), 'conflict': bool(CONFLICT_MARKER.search(data(proposed))),
                  'proposal': str(proposal)}
        save(fragment / 'exists.json', record)
        records.append(record)
    if result.returncode and not any(record['conflict'] for record in records):
        raise RuntimeError(f'{family["id"]}: seed merge skipped a hunk without a conflict: {result.stdout.decode()}')
    return records


def prepare():
    state = load(ROOT / 'state.json')
    if state.get('pending'):
        raise RuntimeError('accept pending family first')
    family = state['families'][state['next']]
    records = seed_proposals(family, ROOT / 'work', ROOT / 'fragments' / family['id'])
    state['pending'] = {'id': family['id'], 'records': records}
    save(ROOT / 'state.json', state)
    print(json.dumps(state['pending'], indent=2))


def classify():
    """Dry run of the narrowed seeds; state.json is never written."""
    state = load(ROOT / 'state.json')
    work = ROOT / 'classify'
    if work.exists():
        shutil.rmtree(work)
    shutil.copytree(state['pristine'], work)
    rows = []
    for family in state['families']:
        records = seed_proposals(family, work, ROOT / 'classify-fragments' / family['id'])
        for record in records:
            current = work / record['path']
            if not record['after_exists']:
                current.unlink(missing_ok=True)
            else:
                current.parent.mkdir(parents=True, exist_ok=True)
                current.write_bytes(Path(record['proposal']).read_bytes())
        conflicted = [record['path'] for record in records if record['conflict']]
        rows.append({'id': family['id'], 'root': family['root'], 'capabilities': family['capabilities'],
                     'paths': len(records), 'clean': not conflicted, 'conflicted': conflicted})
    summary = {'version': NEW_VERSION, 'families': len(rows),
               'clean_families': sum(1 for row in rows if row['clean']),
               'conflict_families': sum(1 for row in rows if not row['clean']),
               'conflicted_paths': sum(len(row['conflicted']) for row in rows),
               'work_tree': str(work), 'report': rows}
    print(json.dumps(summary, indent=2))
    return summary


def register(path):
    state = load(ROOT / 'state.json')
    family = state['families'][state['next']]
    if state['pending']['id'] != family['id']:
        raise RuntimeError('pending family is not the next one')
    if path in family['paths']:
        raise RuntimeError(f'already registered: {path}')
    if Path(path).is_absolute() or '..' in Path(path).parts:
        raise RuntimeError(f'must be a repository-relative path inside the runtime: {path}')
    current = ROOT / 'work' / path
    fragment = ROOT / 'fragments' / family['id'] / path
    fragment.mkdir(parents=True)
    for name in ('before', 'proposal'):
        (fragment / name).write_bytes(data(current))
    record = {'path': path, 'before_exists': current.exists(),
              'after_exists': current.exists(), 'conflict': False,
              'proposal': str(fragment / 'proposal'), 'target_native_path': True}
    save(fragment / 'exists.json', record)
    family['paths'].append(path)
    state['pending']['records'].append(record)
    save(ROOT / 'state.json', state)
    print('registered', family['id'], path)


def accept():
    state = load(ROOT / 'state.json')
    family = state['families'][state['next']]
    pending = state['pending']
    if family['id'] != pending['id']:
        raise RuntimeError('pending family is not the next one')
    for record in pending['records']:
        if CONFLICT_MARKER.search(data(ROOT / 'work' / record['path'])):
            raise RuntimeError(f'unresolved conflict markers: {record["path"]}')
    audit_family(family, live=True)
    for record in pending['records']:
        path = record['path']
        source = ROOT / 'work' / path
        if source.exists() and not record['before_exists']:
            source.chmod(0o644)
        content = data(source)
        fragment = ROOT / 'fragments' / family['id'] / path
        (fragment / 'after').write_bytes(content)
        record['after_exists'] = source.exists()
        save(fragment / 'exists.json', record)
    state['completed'].append(family['id'])
    state['next'] += 1
    del state['pending']
    save(ROOT / 'state.json', state)
    print('accepted', family['id'])


def propagate_amend(state, index, path):
    """Apply one work-tree repair atomically across its accepted ownership chain."""
    owners = [family for family in state['families'][index:state['next']] if path in family['paths']]
    if not owners or owners[0]['id'] != state['families'][index]['id']:
        raise RuntimeError('propagation requires an existing source-family path')
    work = ROOT / 'work' / path
    latest = ROOT / 'fragments' / owners[-1]['id'] / path / 'after'
    if not work.is_file() or not latest.is_file():
        raise RuntimeError('propagation requires existing work and snapshot files')
    # A neighbouring later-family change is not part of this repair; require its own
    # changed lines plus one exact context line, still with patch fuzz forbidden.
    result = subprocess.run(['diff', '-U1', '--label', path, '--label', path, str(latest), str(work)],
                            capture_output=True)
    if result.returncode not in (0, 1):
        raise RuntimeError(f'cannot derive repair: {result.stderr.decode()}')
    snapshots = []
    for owner in owners:
        fragment = ROOT / 'fragments' / owner['id'] / path
        for side in (('after',) if owner is owners[0] else ('before', 'after')):
            snapshot = fragment / side
            if not snapshot.is_file():
                raise RuntimeError(f'propagation requires an existing snapshot: {snapshot}')
            snapshots.append(snapshot)
    updates = []
    with tempfile.TemporaryDirectory(prefix='amend-propagate-', dir=ROOT) as directory:
        for number, snapshot in enumerate(snapshots):
            staged = Path(directory) / str(number)
            staged.write_bytes(snapshot.read_bytes())
            if result.stdout:
                try:
                    command(['patch', '--batch', '--forward', '--fuzz=0', '--no-backup-if-mismatch', str(staged)],
                            input=result.stdout)
                except RuntimeError as error:
                    raise RuntimeError(f'repair does not apply cleanly to {snapshot}: {error}') from error
            updates.append((snapshot, staged.read_bytes()))
    # No accepted snapshot changes until every owner has accepted exactly the same repair.
    for snapshot, content in updates:
        snapshot.write_bytes(content)
    print('amended with propagation', owners[0]['id'], path, 'through', [owner['id'] for owner in owners[1:]])


def amend(family_id, path, propagate=False):
    """Capture an explicit post-resolution repair in its existing source owner."""
    state = load(ROOT / 'state.json')
    pending = state.get('pending')
    if pending and path in {record['path'] for record in pending['records']}:
        raise RuntimeError('pending family owns this path')
    index = next(i for i, family in enumerate(state['families']) if family['id'] == family_id)
    family = state['families'][index]
    if family_id not in state['completed']:
        raise RuntimeError(f'{family_id} is not accepted yet')
    # Only an already-accepted later owner froze a snapshot of this path; an unprepared one
    # will read the repaired work file as its TARGET when it is prepared.
    if any(path in later['paths'] for later in state['families'][index + 1:state['next']]):
        if not propagate:
            raise RuntimeError('shared repair needs explicit snapshot propagation (--propagate)')
        propagate_amend(state, index, path)
        return
    fragment = ROOT / 'fragments' / family_id / path
    if path not in family['paths']:
        fragment.mkdir(parents=True)
        before = Path(state['pristine']) / path
        before_exists = before.exists()
        # An added path still starts after every earlier accepted owner, not pristine.
        for prior in reversed(state['families'][:index]):
            if path in prior['paths']:
                prior_fragment = ROOT / 'fragments' / prior['id'] / path
                before = prior_fragment / 'after'
                before_exists = load(prior_fragment / 'exists.json')['after_exists']
                break
        (fragment / 'before').write_bytes(data(before))
        save(fragment / 'exists.json', {'path': path, 'before_exists': before_exists, 'target_native_path': True})
        family['paths'].append(path)
    existence = load(fragment / 'exists.json')
    source = ROOT / 'work' / path
    (fragment / 'after').write_bytes(data(source))
    existence['after_exists'] = source.exists()
    save(fragment / 'exists.json', existence)
    save(ROOT / 'state.json', state)
    print('amended', family_id, path)


def take():
    """Write every pending proposal into the work tree; conflicted ones keep their diff3 markers for in-place resolution."""
    state = load(ROOT / 'state.json')
    pending = state['pending']
    conflicted = []
    for record in pending['records']:
        current = ROOT / 'work' / record['path']
        proposal = Path(record['proposal']).read_bytes()
        if not record['after_exists'] and not proposal:
            current.unlink(missing_ok=True)
            continue
        current.parent.mkdir(parents=True, exist_ok=True)
        current.write_bytes(proposal)
        if record['conflict']:
            conflicted.append(record['path'])
    print(json.dumps({'id': pending['id'], 'written': len(pending['records']), 'conflicted': conflicted}))


def family_patch(original, live=False):
    """Real diff of frozen inputs against accepted output, or live output before accept."""
    chunks = []
    paths = []
    for path in original['paths']:
        fragment = ROOT / 'fragments' / original['id'] / path
        existence = load(fragment / 'exists.json')
        prefix = ROOTS[original['root']]
        relative = path[len(prefix) + 1:] if prefix else path
        after = ROOT / 'work' / path if live else fragment / 'after'
        after_exists = after.exists() if live else existence['after_exists']
        result = subprocess.run(['diff', '-u', '--label', f'a/{relative}' if existence['before_exists'] else '/dev/null',
                                 '--label', f'b/{relative}' if after_exists else '/dev/null',
                                 str(fragment / 'before'), str(after) if after.exists() else '/dev/null'],
                                capture_output=True)
        if result.returncode not in (0, 1):
            raise RuntimeError(result.stderr.decode())
        if result.stdout:
            chunks.append(result.stdout)
            paths.append(path)
    return b''.join(chunks), paths


def line_key(change, location=False):
    fields = ('path', 'side', 'line', 'text') if location else ('path', 'side', 'anchor', 'text')
    return tuple(change[field] for field in fields)


def mapped_seed_changes(family, seed):
    """Map a seed hunk only when its entire preimage has one exact location.

    Numeric offsets alone do not identify repeated blocks. Conflicted, partial,
    or ambiguous preimages deliberately need a reviewed record-resolution.
    Added lines use their old-side insertion boundary, so unrelated preceding
    additions cannot move a seed allowance to another block.
    """
    hunks, _ = patch_hunks(family, seed)
    mapped, files = [], {}
    for hunk in hunks:
        path = hunk['path']
        if path not in files:
            files[path] = data(ROOT / 'fragments' / family['id'] / path / 'before').decode().splitlines()
        before = files[path]
        preimage = hunk['before']
        if preimage:
            starts = [index for index in range(len(before) - len(preimage) + 1)
                      if before[index:index + len(preimage)] == preimage]
        else:
            starts = [0] if not before and hunk['old_start'] == 0 else []
        if len(starts) != 1:
            continue
        start = starts[0]
        mapped.append((hunk, start, start + len(preimage)))
    for hunk, start, end in mapped:
        # Distinct source hunks cannot both borrow one surviving target block.
        if any(other is not hunk and other['path'] == hunk['path']
               and ((start, end) == (other_start, other_end) or max(start, other_start) < min(end, other_end))
               for other, other_start, other_end in mapped):
            continue
        offset = start + (1 if hunk['before'] else 0) - hunk['old_start']
        for change in hunk['changes']:
            yield {**change, 'anchor': change['anchor'] + offset}


def seed_trace(family, live=False):
    seed = frozen_seed(family)
    available = defaultdict(deque)
    for change in mapped_seed_changes(family, seed):
        available[line_key(change)].append(change['patch_line'])
    actual, _ = patch_lines(family, family_patch(family, live)[0])
    trace, extras = [], []
    for change in actual:
        origins = available[line_key(change)]
        if origins:
            trace.append({'path': change['path'], 'side': change['side'], 'line': change['line'],
                          'seed_line': origins.popleft()})
        else:
            extras.append(change)
    return seed, trace, extras


def record_resolution(family_id, path, reason):
    state = load(ROOT / 'state.json')
    family = next(family for family in state['families'] if family['id'] == family_id)
    live = (state.get('pending') or {}).get('id') == family_id
    if not live and family_id not in state['completed']:
        raise RuntimeError('record a resolution only for a pending or accepted family')
    if path not in family['paths'] or not reason.strip():
        raise RuntimeError('record-resolution requires an owned --path and a nonempty --reason')
    seed, _, extras = seed_trace(family, live)
    selected = [change for change in extras if change['path'] == path]
    if not selected:
        raise RuntimeError(f'{path}: no non-seed changes to record')
    directory = ROOT / 'fragments' / family_id
    record_path = directory / 'resolutions.json'
    records = load(record_path) if record_path.exists() else {}
    after = ROOT / 'work' / path if live else directory / path / 'after'
    records[path] = {'reason': reason, 'seed_sha256': hashlib.sha256(seed).hexdigest(),
                     'after_sha256': hashlib.sha256(data(after)).hexdigest(), 'changes': selected}
    save(record_path, records)
    print(json.dumps({'family': family_id, 'path': path, 'recorded_lines': len(selected), 'reason': reason}))


def audit_family(family, live=False):
    seed, trace, extras = seed_trace(family, live)
    additions, _ = patch_lines(family, family_patch(family, live)[0])
    retired = [f'{change["path"]}:{change["line"]}: retired addition {change["text"][:160]}'
               for change in additions if change['side'] == '+'
               and any(denied.search(change['text']) for denied in RETIRED_ADDITIONS.values())]
    if retired:
        raise RuntimeError(f'{family["id"]}: retired additions are not certifiable:\n' + '\n'.join(retired))
    directory = ROOT / 'fragments' / family['id']
    record_path = directory / 'resolutions.json'
    records = load(record_path) if record_path.exists() else {}
    allowed = defaultdict(deque)
    for path, record in records.items():
        after = ROOT / 'work' / path if live else directory / path / 'after'
        if (record.get('reason', '').strip() and record['seed_sha256'] == hashlib.sha256(seed).hexdigest()
                and record['after_sha256'] == hashlib.sha256(data(after)).hexdigest()):
            for change in record['changes']:
                allowed[line_key(change, True)].append(record['reason'])
    failures = []
    for change in extras:
        reasons = allowed[line_key(change, True)]
        if reasons:
            trace.append({'path': change['path'], 'side': change['side'], 'line': change['line'],
                          'resolution': reasons.popleft()})
        else:
            failures.append(f'{change["path"]}:{change["line"]}: untraced {change["side"]}{change["text"][:160]}')
    if failures:
        raise RuntimeError(f'{family["id"]}: seed provenance audit failed; use record-resolution only for reviewed rewrites:\n'
                           + '\n'.join(failures))
    return {'family': family['id'], 'seed_sha256': hashlib.sha256(seed).hexdigest(),
            'seed_lines': len(trace) - len(extras), 'resolution_lines': len(extras), 'trace': trace}


def audit():
    state = load(ROOT / 'state.json')
    rows = [audit_family(family) for family in state['families'][:state['next']]]
    save(ROOT / 'audit.json', rows)
    print(json.dumps({'audit': 'PASS', 'families': [{key: value for key, value in row.items() if key != 'trace'}
                                                 for row in rows]}))
    return rows


def check():
    """Replay every accepted family's emitted patch on fresh pristine at fuzz 0; must equal the work tree."""
    state = load(ROOT / 'state.json')
    audit()
    replay = ROOT / 'check'
    if replay.exists():
        shutil.rmtree(replay)
    shutil.copytree(state['pristine'], replay)
    for original in state['families'][:state['next']]:
        patch, _ = family_patch(original)
        if patch:
            command(['patch', '-p1', '--batch', '--forward', '--fuzz=0', '--no-backup-if-mismatch', '--remove-empty-files'], cwd=replay / ROOTS[original['root']], input=patch)
    residue = [str(path) for path in replay.rglob('*') if path.name.endswith(('.orig', '.rej'))]
    if residue:
        raise RuntimeError(f'patch residue: {residue}')
    replayed, work = oracle().tree_digest(replay), oracle().tree_digest(ROOT / 'work')
    through = state['families'][state['next'] - 1]['id'] if state['next'] else None
    print(json.dumps({'through': through, 'accepted': state['next'], 'replay_equals_work': replayed == work, 'digest': work}))
    if replayed != work:
        raise RuntimeError('emitted patches do not reproduce the work tree')


def snapshot(through, out):
    """Fresh pristine + accepted families' emitted patches up to and including `through`, at fuzz 0, into `out`."""
    state = load(ROOT / 'state.json')
    ids = [family['id'] for family in state['families'][:state['next']]]
    if through not in ids:
        raise RuntimeError(f'{through} is not accepted')
    if out.exists():
        raise RuntimeError(f'{out} exists')
    shutil.copytree(state['pristine'], out)
    for original in state['families'][:ids.index(through) + 1]:
        patch, _ = family_patch(original)
        if patch:
            command(['patch', '-p1', '--batch', '--forward', '--fuzz=0', '--no-backup-if-mismatch', '--remove-empty-files'], cwd=out / ROOTS[original['root']], input=patch)
    residue = [str(path) for path in out.rglob('*') if path.name.endswith(('.orig', '.rej'))]
    if residue:
        raise RuntimeError(f'patch residue: {residue}')
    print(json.dumps({'through': through, 'out': str(out), 'digest': oracle().tree_digest(out)}))


def export(archives=None):
    state = load(ROOT / 'state.json')
    audit()
    # Rows not accepted yet (new capabilities authored later) keep their registered skeleton row.
    if (state.get('pending') or {}).get('records'):
        raise RuntimeError('a prepared family with proposals must be accepted first')
    TARGET.mkdir(exist_ok=True)
    for path in (ROOT / 'work').rglob('*'):
        if path.name.endswith(('.orig', '.rej')):
            raise RuntimeError(f'patch residue: {path}')
        if path.is_file() and path.suffix in {'.ts', '.json', '.kdl', '.py', '.rs', '.md'}:
            if CONFLICT_MARKER.search(path.read_bytes()):
                raise RuntimeError(f'unresolved conflict markers: {path}')
    families = []
    registered = {row['id']: row for row in load(TARGET / 'manifest.json')['families']}
    for original in state['families'][state['next']:]:
        families.append(registered[original['id']])
    for original in reversed(state['families'][:state['next']]):
        patch, paths = family_patch(original)
        if not patch:
            raise RuntimeError(f'empty family patch: {original["id"]}')
        filename = f"{original['id']}-v{NEW_VERSION}.patch"
        (TARGET / filename).write_bytes(patch)
        families.insert(0, {**original, 'patch': f'.{NEW_VERSION}-families/' + filename, 'sha256': hashlib.sha256(patch).hexdigest(), 'paths': paths})
    if archives is None:
        existing = load(TARGET / 'manifest.json')['archives']
        packages = {path.name for path in Path(state['pristine']).iterdir() if path.is_dir()}
        if {row['package'] for row in existing} != packages:
            raise RuntimeError('manifest archive rows differ from the pristine package set')
        selected_archives = existing
    else:
        archive_input = load(archives)
        archive_rows = archive_input['archives'] if isinstance(archive_input, dict) else archive_input
        packages = {path.name for path in Path(state['pristine']).iterdir() if path.is_dir()}
        selected_archives = [{**row, 'package': row.get('package', row.get('name', '').split('/')[-1])} for row in archive_rows
                             if row.get('package', row.get('name', '').split('/')[-1]) in packages]
        if len(selected_archives) != len(packages) or {row['package'] for row in selected_archives} != packages:
            raise RuntimeError('archive rows do not cover the pristine package set')
    # The approved adoption list is the 18.18.6 contract (each row keeps its own
    # durable record under `patches/.retired/`), minus anything retired with its
    # family; nothing new was adopted in the 18.20.0 rotation.
    adoptions = [{**row} for row in load(BASELINE)['upstream_adoptions']
                 if row['capability'] not in RETIRED_CAPABILITIES]
    local = [capability for family in families for capability in family['capabilities']]
    union = local + [row['capability'] for row in adoptions]
    expected = (({capability for family in load(BASELINE)['families'] for capability in family['capabilities']}
                 | {row['capability'] for row in adoptions}) - RETIRED_CAPABILITIES)
    if len(union) != len(set(union)) or set(union) != expected or '0097' in union:
        raise RuntimeError('capability union drifted')
    # Plan fields this tool does not derive (companion sets, native policy) carry over unchanged.
    carried = {key: value for key, value in load(TARGET / 'manifest.json').items()
               if key not in {'schema_version', 'version', 'upstream_commit', 'archives', 'families',
                              'upstream_adoptions', 'pristine_tree_sha256', 'candidate_tree_sha256'}}
    manifest = {'schema_version': 1, 'version': NEW_VERSION, 'upstream_commit': UPSTREAM_COMMIT,
                'archives': selected_archives, 'families': families, 'upstream_adoptions': adoptions,
                **carried,
                'pristine_tree_sha256': oracle().tree_digest(Path(state['pristine'])),
                'candidate_tree_sha256': oracle().tree_digest(ROOT / 'work')}
    save(TARGET / 'manifest.json', manifest)
    (TARGET / 'plan.tsv').write_text(''.join(f"{f['patch']}\t{f['root']}\t{','.join(f['capabilities'])}\n" for f in families))
    evidence = load(EVIDENCE) if EVIDENCE.exists() else {}
    evidence.update({'status': 'candidate-exported-unverified', 'behavioral_checks_run': False,
                     'candidate': str(ROOT / 'work'), 'candidate_tree_sha256': manifest['candidate_tree_sha256'],
                     'pristine_tree_sha256': manifest['pristine_tree_sha256'], 'family_count': len(families),
                     'local_capability_count': len(local), 'upstream_adoptions': adoptions,
                     'generation': 'Narrowed seed-only diff3 proposals, explicit line-provenance resolutions, audited accept snapshots, real diff -u before/after export; no behavioral verification.',
                     'owners': [{'id': family['id'], 'capabilities': family['capabilities'], 'paths': family['paths'],
                                 'declarations': [path for path in family['paths'] if path.endswith('.d.ts')],
                                 'source': [path for path in family['paths'] if '/src/' in path],
                                 'sha256': family['sha256']} for family in families]})
    save(EVIDENCE, evidence)
    print(json.dumps({'candidate': str(ROOT / 'work'), 'manifest': str(TARGET / 'manifest.json'), 'digest': manifest['candidate_tree_sha256']}))


HUNK_FAILED = re.compile(r'^Hunk #(\d+) FAILED at (\d+)', re.MULTILINE)
HUNK_OFFSET = re.compile(r'^Hunk #(\d+) succeeded at (\d+)(?: with fuzz \d+)? \(offset (-?\d+) lines?\)', re.MULTILINE)


def replay(tgz_cache=None):
    """Read-only: apply every registry patch at fuzz 0, in plan.tsv order, to fresh pristine."""
    global ARCHIVE_CACHE
    if tgz_cache is not None:
        ARCHIVE_CACHE = tgz_cache
    manifest = load(TARGET / 'manifest.json')
    if manifest['version'] != NEW_VERSION:
        raise RuntimeError('registry manifest version mismatch')
    work = ROOT / 'replay'
    if work.exists():
        shutil.rmtree(work)
    extract(NEW_VERSION, work)
    digest = oracle().tree_digest(work)
    if digest != manifest['pristine_tree_sha256']:
        raise RuntimeError('replay pristine identity')
    report = []
    failed_families = failed_hunks = 0
    for entry in manifest['families']:
        patch = (TARGET.parent / entry['patch']).read_bytes()
        result = subprocess.run(['patch', '-p1', '--batch', '--forward', '--fuzz=0', '--no-backup-if-mismatch', '--remove-empty-files'],
                                cwd=work / ROOTS[entry['root']], input=patch, capture_output=True)
        output = result.stdout.decode(errors='replace') + result.stderr.decode(errors='replace')
        failures, current, missing = [], None, []
        for line in output.splitlines():
            target = re.match(r'(?:patching file|checking file) (.+)$', line)
            if target:
                current = target.group(1)
                continue
            if "can't find file" in line:
                missing.append(current or line)
                continue
            for number, at in HUNK_FAILED.findall(line):
                failures.append({'file': current, 'hunk': int(number), 'at': int(at)})
        offsets = [{'hunk': int(number), 'at': int(at), 'offset': int(offset)} for number, at, offset in HUNK_OFFSET.findall(output)]
        large = [item for item in offsets if abs(item['offset']) > 50]
        if result.returncode or failures:
            failed_families += 1
            failed_hunks += len(failures)
        report.append({'id': entry['id'], 'root': entry['root'], 'capabilities': entry['capabilities'],
                       'applied': result.returncode == 0 and not failures,
                       'failed_hunks': len(failures), 'failures': failures, 'missing_files': missing,
                       'failed_by_file': {name: sum(1 for item in failures if item['file'] == name)
                                          for name in sorted({item['file'] for item in failures if item['file']})},
                       'max_offset': max((abs(item['offset']) for item in offsets), default=0),
                       'offsets_over_50': large})
    residue = sorted({str(path.relative_to(work)) for path in work.rglob('*') if path.name.endswith(('.rej', '.orig'))})
    summary = {'version': NEW_VERSION, 'families': len(report), 'applied_families': len(report) - failed_families,
               'failed_families': failed_families, 'failed_hunks': failed_hunks,
               'pristine_tree_sha256': digest, 'residue_files': len(residue),
               'order': [entry['id'] for entry in report], 'report': report}
    print(json.dumps(summary, indent=2))
    return summary


if __name__ == '__main__':
    os.umask(0o022)
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('command', choices=['old-inputs', 'pristine', 'init', 'prepare', 'take', 'register', 'accept', 'amend', 'audit', 'record-resolution', 'check', 'snapshot', 'export', 'replay', 'classify'])
    parser.add_argument('--through')
    parser.add_argument('--out', type=Path)
    parser.add_argument('--pristine', type=Path)
    parser.add_argument('--archives', type=Path)
    parser.add_argument('--tgz-cache', type=Path)
    parser.add_argument('--path')
    parser.add_argument('--family')
    parser.add_argument('--reason', help='reviewed explanation for exact non-seed lines recorded by record-resolution')
    parser.add_argument('--propagate', action='store_true', help='amend --family/--path through later owner snapshots')
    args = parser.parse_args()
    if args.propagate and (args.command != 'amend' or not args.family or not args.path):
        parser.error('--propagate requires amend --family SOURCE --path PATH')
    if args.command == 'record-resolution' and not (args.family and args.path and args.reason):
        parser.error('record-resolution requires --family, --path and --reason')
    if args.command == 'pristine':
        pristine_tree()
    elif args.command in {'old-inputs', 'init'}:
        init(args.pristine if args.command == 'init' else None)
    elif args.command == 'prepare':
        prepare()
    elif args.command == 'take':
        take()
    elif args.command == 'register':
        register(args.path)
    elif args.command == 'accept':
        accept()
    elif args.command == 'amend':
        amend(args.family, args.path, args.propagate)
    elif args.command == 'record-resolution':
        record_resolution(args.family, args.path, args.reason)
    elif args.command == 'audit':
        audit()
    elif args.command == 'check':
        check()
    elif args.command == 'snapshot':
        snapshot(args.through, args.out)
    elif args.command == 'replay':
        replay(args.tgz_cache)
    elif args.command == 'classify':
        classify()
    else:
        export(args.archives)
