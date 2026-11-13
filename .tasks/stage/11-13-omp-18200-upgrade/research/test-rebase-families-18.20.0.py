#!/usr/bin/env python3
"""Regression tests for seed-only merging and mandatory line provenance; entirely synthetic and offline."""
import contextlib
import importlib.util
import io
from pathlib import Path
import os
import tempfile
import unittest

SCRIPT = Path(__file__).with_name('rebase-families-18.20.0.py')
spec = importlib.util.spec_from_file_location('rebase_under_test', SCRIPT)
rebase = importlib.util.module_from_spec(spec)
spec.loader.exec_module(rebase)

OLD = 'head\nold\ntail\n'
LOCAL = 'head\nlocal\ntail\n'
PATCH = b'--- a/pkg/file.ts\n+++ b/pkg/file.ts\n@@ -1,3 +1,3 @@\n head\n-old\n+local\n tail\n'


class SeedProvenanceTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(prefix='r1-seed-test-', dir='/var/tmp')
        self.addCleanup(self.temp.cleanup)
        self.original_root, self.original_target = rebase.ROOT, rebase.TARGET
        self.previous_umask = os.umask(0o022)
        self.addCleanup(os.umask, self.previous_umask)
        self.addCleanup(self.restore_globals)
        rebase.ROOT = Path(self.temp.name) / 'state'
        rebase.TARGET = Path(self.temp.name) / 'seeds'
        rebase.TARGET.mkdir()
        self.family = {'id': 'fixture', 'root': 'NM', 'capabilities': ['fixture'], 'paths': ['pkg/file.ts']}
        self.seed = rebase.TARGET / f'fixture-v{rebase.NEW_VERSION}.patch'
        self.seed.write_bytes(PATCH)
        for directory in ('pristine', 'work'):
            file = rebase.ROOT / directory / 'pkg/file.ts'
            file.parent.mkdir(parents=True)
            file.write_text(OLD)
        rebase.save(rebase.ROOT / 'state.json', {
            'families': [self.family], 'next': 0, 'completed': [],
            'pristine': str(rebase.ROOT / 'pristine'),
        })
        self.work = rebase.ROOT / 'work/pkg/file.ts'

    def restore_globals(self):
        rebase.ROOT, rebase.TARGET = self.original_root, self.original_target

    def call(self, fn, *args):
        with contextlib.redirect_stdout(io.StringIO()) as output:
            result = fn(*args)
        return result, output.getvalue()

    def prepare_take(self):
        self.call(rebase.prepare)
        self.call(rebase.take)

    def test_seed_not_full_historical_family(self):
        for stage, text in [('before', OLD), ('after', LOCAL + 'retired-history-leak\n')]:
            path = rebase.ROOT / 'history/fixture' / stage / 'pkg/file.ts'
            path.parent.mkdir(parents=True)
            path.write_text(text)
        self.prepare_take()
        self.assertEqual(self.work.read_text(), LOCAL)
        self.call(rebase.accept)
        self.call(rebase.check)

    def test_conflict_needs_exact_explicit_resolution(self):
        self.work.write_text('head\nupstream\ntail\n')
        (rebase.ROOT / 'pristine/pkg/file.ts').write_text(self.work.read_text())
        self.prepare_take()
        self.assertIn('<<<<<<<\n', self.work.read_text())
        with self.assertRaisesRegex(RuntimeError, 'unresolved conflict markers'):
            self.call(rebase.accept)
        self.work.write_text('head\nreviewed-resolution\ntail\n')
        with self.assertRaisesRegex(RuntimeError, r'pkg/file.ts:2: untraced'):
            self.call(rebase.accept)
        self.call(rebase.record_resolution, 'fixture', 'pkg/file.ts', 'Combine upstream behavior with the local intent.')
        self.call(rebase.accept)
        self.call(rebase.check)

    def test_duplicate_seed_line_is_not_a_blanket_allowance(self):
        self.prepare_take()
        self.work.write_text(LOCAL + 'local\n')
        with self.assertRaisesRegex(RuntimeError, r'pkg/file.ts:4: untraced \+local'):
            self.call(rebase.accept)
        self.assertEqual(rebase.load(rebase.ROOT / 'state.json')['next'], 0)

    def test_seed_edit_in_another_block_requires_resolution(self):
        original = OLD + 'other\nold\nend\n'
        self.work.write_text(original)
        (rebase.ROOT / 'pristine/pkg/file.ts').write_text(original)
        self.prepare_take()
        self.work.write_text(OLD + 'other\nlocal\nend\n')
        with self.assertRaisesRegex(RuntimeError, r'pkg/file.ts:5: untraced -old'):
            self.call(rebase.accept)
        self.assertEqual(rebase.load(rebase.ROOT / 'state.json')['next'], 0)
        self.call(rebase.record_resolution, 'fixture', 'pkg/file.ts', 'Reviewed the deliberately relocated edit.')
        self.call(rebase.accept)
        self.call(rebase.check)

    def test_ambiguous_hunk_context_requires_resolution(self):
        original = OLD + OLD
        self.work.write_text(original)
        (rebase.ROOT / 'pristine/pkg/file.ts').write_text(original)
        self.prepare_take()
        with self.assertRaisesRegex(RuntimeError, r'pkg/file.ts:2: untraced -old'):
            self.call(rebase.accept)
        self.call(rebase.record_resolution, 'fixture', 'pkg/file.ts', 'Reviewed which identical block owns the edit.')
        self.call(rebase.accept)
        self.call(rebase.check)

    def test_unique_hunk_maps_across_upstream_line_offsets(self):
        original = 'upstream\n' + OLD
        self.work.write_text(original)
        (rebase.ROOT / 'pristine/pkg/file.ts').write_text(original)
        self.prepare_take()
        self.assertEqual(self.work.read_text(), 'upstream\n' + LOCAL)
        self.call(rebase.accept)
        self.call(rebase.check)

    def test_two_seed_hunks_cannot_share_one_mapped_block(self):
        self.prepare_take()
        doubled = PATCH + b'@@ -5,3 +5,3 @@\n head\n-old\n+local\n tail\n'
        self.assertEqual(list(rebase.mapped_seed_changes(self.family, doubled)), [])

    def test_unseeded_removal_is_rejected(self):
        self.prepare_take()
        self.work.write_text('local\ntail\n')
        with self.assertRaisesRegex(RuntimeError, r'pkg/file.ts:1: untraced -head'):
            self.call(rebase.accept)

    def test_resolution_hash_cannot_cover_later_changes(self):
        self.prepare_take()
        self.work.write_text(LOCAL + 'reviewed\n')
        self.call(rebase.record_resolution, 'fixture', 'pkg/file.ts', 'Reviewed additional behavior.')
        self.work.write_text(LOCAL + 'reviewed\nretired-leak\n')
        with self.assertRaisesRegex(RuntimeError, 'seed provenance audit failed'):
            self.call(rebase.accept)

    def test_check_and_export_reject_corrupted_accepted_output(self):
        self.prepare_take()
        self.call(rebase.accept)
        self.work.write_text(LOCAL + 'retired-leak\n')
        after = rebase.ROOT / 'fragments/fixture/pkg/file.ts/after'
        after.write_text(self.work.read_text())
        for command in (rebase.check, rebase.export):
            with self.assertRaisesRegex(RuntimeError, r'pkg/file.ts:4: untraced \+retired-leak'):
                self.call(command)
        self.assertEqual(self.seed.read_bytes(), PATCH)

    def test_seed_is_frozen_before_registry_export(self):
        self.prepare_take()
        self.seed.write_bytes(PATCH.replace(b'+local\n', b'+replacement\n'))
        self.assertEqual(rebase.frozen_seed(self.family), PATCH)
        self.call(rebase.accept)
        self.call(rebase.audit)

    def test_new_file_seed_has_line_provenance(self):
        self.seed.write_bytes(b'--- /dev/null\n+++ b/pkg/file.ts\n@@ -0,0 +1,2 @@\n+new\n+file\n')
        self.work.unlink()
        (rebase.ROOT / 'pristine/pkg/file.ts').unlink()
        self.prepare_take()
        self.call(rebase.accept)
        self.call(rebase.check)
        self.assertEqual(self.work.read_text(), 'new\nfile\n')

    def retired_fixture(self, family_id, added_line):
        state = rebase.load(rebase.ROOT / 'state.json')
        self.family = state['families'][0]
        self.family['id'] = family_id
        rebase.save(rebase.ROOT / 'state.json', state)
        self.seed.unlink()
        self.seed = rebase.TARGET / f'{family_id}-v{rebase.NEW_VERSION}.patch'
        self.seed.write_bytes(PATCH.replace(b'+local\n', f'+{added_line}\n'.encode()))
        self.prepare_take()

    def test_retired_advertisement_in_seed_is_not_certifiable(self):
        self.retired_fixture('family-persistent-prefix-resume', 'readPersistedAdvertisement(value);')
        with self.assertRaisesRegex(RuntimeError, 'retired additions are not certifiable'):
            self.call(rebase.accept)
        # Even forcing a historical accepted snapshot cannot bypass check/export.
        fragment = rebase.ROOT / 'fragments' / self.family['id'] / 'pkg/file.ts'
        (fragment / 'after').write_bytes(self.work.read_bytes())
        state = rebase.load(rebase.ROOT / 'state.json')
        state['completed'] = [self.family['id']]
        state['next'] = 1
        del state['pending']
        rebase.save(rebase.ROOT / 'state.json', state)
        for command in (rebase.check, rebase.export):
            with self.assertRaisesRegex(RuntimeError, 'retired additions are not certifiable'):
                self.call(command)

    def test_retired_idle_coupling_in_seed_is_not_certifiable(self):
        self.retired_fixture('0092-omp-cache-warming-idle-budget', 'session.hasIdleEphemeralReservation();')
        with self.assertRaisesRegex(RuntimeError, 'retired additions are not certifiable'):
            self.call(rebase.accept)

    def test_retired_archive_in_seed_is_not_certifiable(self):
        self.retired_fixture('0074-omp-anthropic-context-cache-boundaries', 'createAnthropicRequestAudit(options);')
        with self.assertRaisesRegex(RuntimeError, 'retired additions are not certifiable'):
            self.call(rebase.accept)

    def test_retired_audit_purpose_in_another_family_is_not_certifiable(self):
        self.retired_fixture('family-compaction', 'requestPurpose: "side",')
        with self.assertRaisesRegex(RuntimeError, 'retired additions are not certifiable'):
            self.call(rebase.accept)

    def test_retired_audit_purpose_type_is_not_certifiable(self):
        self.retired_fixture('0094-omp-anthropic-thinking-drop-resume', 'requestPurpose?: "side";')
        with self.assertRaisesRegex(RuntimeError, 'retired additions are not certifiable'):
            self.call(rebase.accept)

    def test_nonowning_family_resolution_cannot_certify_retired_additions(self):
        state = rebase.load(rebase.ROOT / 'state.json')
        family = state['families'][0]
        family['id'] = 'family-input-translation'
        path = 'pi-coding-agent/src/session/agent-session.ts'
        family['paths'] = [path]
        rebase.save(rebase.ROOT / 'state.json', state)
        self.seed.unlink()
        self.seed = rebase.TARGET / f'{family["id"]}-v{rebase.NEW_VERSION}.patch'
        self.seed.write_bytes(PATCH.replace(b'pkg/file.ts', path.encode()))
        for directory in ('pristine', 'work'):
            file = rebase.ROOT / directory / path
            file.parent.mkdir(parents=True)
            file.write_text(OLD)
        self.work = rebase.ROOT / 'work' / path
        self.prepare_take()
        self.work.write_text(LOCAL + 'session.hasIdleEphemeralReservation();\n')
        self.call(rebase.record_resolution, family['id'], path, 'A resolution cannot approve a retired symbol.')
        with self.assertRaisesRegex(RuntimeError, 'retired addition session.hasIdleEphemeralReservation'):
            self.call(rebase.accept)
        # A matching resolution hash in a forced snapshot cannot bypass check/export either.
        fragment = rebase.ROOT / 'fragments' / family['id'] / path
        (fragment / 'after').write_bytes(self.work.read_bytes())
        state = rebase.load(rebase.ROOT / 'state.json')
        state['completed'] = [family['id']]
        state['next'] = 1
        del state['pending']
        rebase.save(rebase.ROOT / 'state.json', state)
        for command in (rebase.check, rebase.export):
            with self.assertRaisesRegex(RuntimeError, 'retired addition session.hasIdleEphemeralReservation'):
                self.call(command)

    def test_retained_journal_and_upstream_surface_are_not_retired(self):
        kept = 'advertisedSurfaceSignature(ADVERTISED_SESSION_AGENTS_ENTRY_TYPE, evalToolNames);'
        self.retired_fixture('family-persistent-prefix-resume', kept)
        self.call(rebase.accept)
        self.call(rebase.check)
        denied = rebase.RETIRED_ADDITIONS[self.family['id']]
        self.assertIsNone(denied.search('perCallModelAdvertisement: PerCallModelAdvertisement;'))
        self.assertIsNone(denied.search('this.session.advertisedPerCallModel?.()'))


if __name__ == '__main__':
    unittest.main(verbosity=2)
