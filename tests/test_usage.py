"""Tests for tools/usage.py. Uses temporary folders and fake replies, never your own accounts.

    python tests/test_usage.py
"""
import builtins, contextlib, io, json, os, pathlib, sys, tempfile, time, unittest
from unittest import mock

sys.dont_write_bytecode = True
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent / 'tools'))
import usage

NOW = 1798282800  # 2026-12-26 11:00 UTC


def claude(text, **extra):
    return {'subtype': 'success', 'num_turns': 0, 'total_cost_usd': 0, 'result': text, **extra}


class Usage(unittest.TestCase):
    def setUp(self):
        t = tempfile.TemporaryDirectory(); self.addCleanup(t.cleanup)
        self.dir = pathlib.Path(t.name).resolve(); self.ws = self.dir / 'My Orbit'
        for d in ('Shared', 'Projects'): (self.ws / d).mkdir(parents=True)
        self.out = self.ws / 'Shared' / usage.OUT
        for p in (mock.patch.object(usage, 'HOME', self.dir / 'home'), mock.patch.object(usage, 'CONFIG', self.dir / 'home' / 'config.json'),
                  mock.patch.dict(os.environ, {'CODEX_HOME': str(self.dir / 'codex')}), mock.patch.object(usage, 'find_cli', lambda n: 'x/' + n)):
            p.start(); self.addCleanup(p.stop)
        (self.dir / 'codex' / 'sessions').mkdir(parents=True)

    def codex(self, used=30, extra=()):
        event = {'timestamp': '2026-12-26T10:00:00Z', 'payload': {'type': 'token_count', 'rate_limits': {'limit_id': 'codex',
                 'primary': {'used_percent': used, 'window_minutes': 300, 'resets_at': NOW + 3600}, 'secondary': {'used_percent': 5, 'window_minutes': 10080, 'resets_at': NOW + 9e4}}}}
        (self.dir / 'codex' / 'sessions' / 'a.jsonl').write_text('\n'.join(['{"payload":{"text":"PRIVATE CHAT"}}', json.dumps(event), *extra]), encoding='utf-8')

    def run_tool(self, *args, answers=(), tty=True):
        said, left = io.StringIO(), list(answers)
        with mock.patch.object(sys.stdin, 'isatty', lambda: tty, create=True) if not isinstance(sys.stdin, io.TextIOWrapper) else mock.patch.object(usage.sys, 'stdin', mock.Mock(isatty=lambda: tty)), \
             mock.patch.object(builtins, 'input', lambda q='': (said.write(q), left.pop(0))[1]), contextlib.redirect_stdout(said):
            try: usage.main(['--lang', 'en', *args])
            except SystemExit as e: said.write(str(e.code))
        self.assertFalse(left, 'unused answers'); return said.getvalue()

    def ai(self): return json.loads(self.out.read_text(encoding='utf-8'))['ai']

    def test_nothing_happens_without_consent(self):
        self.codex()
        with mock.patch.object(usage.subprocess, 'run') as cli, mock.patch.object(usage, 'codex_event') as chats:
            self.assertIn('No permission', self.run_tool(tty=False))
            self.assertIn('nothing was read', self.run_tool(answers=[str(self.ws), '', '', '']))
            self.run_tool()
            cli.assert_not_called(); chats.assert_not_called()
        self.assertFalse(self.out.exists())

    def test_only_the_allowed_source_is_read(self):
        self.codex()
        with mock.patch.object(usage.subprocess, 'run') as cli:
            said = self.run_tool(answers=['"' + str(self.ws) + '"', 'y', 'n', ''])
            cli.assert_not_called()
        self.assertIn('70% left', said); self.assertEqual(list(self.ai()), ['Codex'])
        self.assertEqual([w['name'] for w in self.ai()['Codex']['windows']], ['5 hours', 'Weekly'])
        self.assertNotIn('PRIVATE', self.out.read_text(encoding='utf-8') + said)

    def test_wrong_folder_is_asked_again(self):
        self.assertIn('No Orbit workspace', self.run_tool(answers=[str(self.dir), 'relative', str(self.ws), '', '', '']))

    def test_revoke_and_partial_withdrawal(self):
        self.codex()
        with mock.patch.dict(usage.SOURCES, {'Claude': (lambda: (NOW, [{'name': 'Weekly', 'used': 1.0}]), 'usage', lambda: True, lambda: '')}):
            self.run_tool(answers=[str(self.ws), 'y', 'y', '']); self.assertEqual(set(self.ai()), {'Codex', 'Claude'})
            self.run_tool('--setup', answers=['y', '', '']); self.assertEqual(set(self.ai()), {'Codex'})
            self.run_tool('--setup', answers=['', '', '']); self.assertEqual(self.ai(), {})
        self.run_tool('--revoke'); self.assertFalse(self.out.exists()); self.assertFalse(usage.CONFIG.exists())
        self.assertIn('Nothing is allowed', self.run_tool('--status'))

    def test_other_files_are_left_alone(self):
        self.codex(); shared = self.ws / 'Shared' / 'ai-quota.json'; shared.write_text('{"mine":1}'); self.out.write_text('{"format":"quota-1","ai":{}}')
        self.assertIn('Left as it is', self.run_tool(answers=[str(self.ws), 'y', '', '']))
        self.run_tool('--revoke'); self.assertEqual(self.out.read_text(), '{"format":"quota-1","ai":{}}'); self.assertEqual(shared.read_text(), '{"mine":1}')

    def test_a_failing_source_keeps_the_last_reading(self):
        self.codex(); self.run_tool(answers=[str(self.ws), 'y', '', '']); before = self.ai()
        (self.dir / 'codex' / 'sessions' / 'a.jsonl').write_text('broken "rate_limits" {', encoding='utf-8')
        self.assertIn('no reading yet', self.run_tool()); self.assertEqual(self.ai(), before)
        self.assertEqual([p.name for p in (self.ws / 'Shared').iterdir()], [usage.OUT])

    def test_codex_skips_damaged_lines(self):
        self.codex(extra=['{"rate_limits": null', '{"payload":{"rate_limits":{"primary":{"used_percent":"9"}}}}'])
        self.assertEqual(usage.read_codex()[1][0]['used'], 30)

    def test_claude_reply(self):
        w = usage.claude_windows(claude('Current session: 21% used · resets Dec 26, 9pm (Etc/GMT-9)\nCurrent week (all models): 23.5% used · resets Jan 1, 8:30am (UTC)'), NOW)
        self.assertEqual(w, [{'name': '5 hours', 'used': 21.0, 'resetsAt': '2026-12-26T12:00:00Z'}, {'name': 'Weekly', 'used': 23.5, 'resetsAt': '2027-01-01T08:30:00Z'}])
        w = usage.claude_windows(claude('Current week (all models): 0% used · day 1 of 7 · resets Jan 1, 2027, 8am (Etc/GMT-9)'), NOW)
        self.assertEqual(w, [{'name': 'Weekly', 'used': 0.0, 'resetsAt': '2026-12-31T23:00:00Z'}])
        self.assertEqual(usage.claude_windows(claude('Current session: 0% used'), NOW), [{'name': '5 hours', 'used': 0.0}])
        self.assertNotIn('resetsAt', usage.claude_windows(claude('Current session: 3% used · resets Feb 31, 9pm (UTC)'), NOW)[0])
        for bad in (claude('Current session: 21% used', num_turns=1), claude('Current session: 21% used', total_cost_usd=.01), claude('You are using an API key'), claude('Current session: 900% used')):
            with self.assertRaises(usage.Unavailable): usage.claude_windows(bad, NOW)

    def test_antigravity_reply(self):
        reply = {'status': 'SUCCESS', 'command': {'data': {'groups': [{'name': 'Gemini Models', 'buckets': [
            {'window': 'weekly', 'remaining_fraction': .9, 'reset_time': '2027-01-01T00:00:00Z'}, {'window': '5h', 'remaining_fraction': 7}, {'window': '5h', 'remaining_fraction': 1, 'disabled': True}]}, {'name': 'New', 'buckets': None}]}}}
        self.assertEqual(usage.agy_windows(reply, NOW), [{'name': 'Gemini · Weekly', 'used': 10.0, 'resetsAt': '2027-01-01T00:00:00Z'}])
        for bad in ({}, {'status': 'ERROR'}, {'status': 'SUCCESS', 'command': None}, []):
            with self.assertRaises(usage.Unavailable): usage.agy_windows(bad, NOW)

    def test_command_problems_are_explained(self):
        for error in (usage.subprocess.TimeoutExpired('x', 1), usage.subprocess.CalledProcessError(1, 'x'), OSError()):
            with mock.patch.object(usage.subprocess, 'run', side_effect=error), self.assertRaises(usage.Unavailable): usage.read_claude()

    def test_program_in_current_folder_is_not_run(self):
        mock.patch.stopall()
        fake = self.dir / ('claude.exe' if os.name == 'nt' else 'claude'); fake.write_text('')
        here = os.getcwd(); os.chdir(self.dir)
        try:
            with mock.patch.object(usage.shutil, 'which', lambda n: str(fake)), mock.patch.object(pathlib.Path, 'home', lambda: self.dir / 'nobody'):
                self.assertIsNone(usage.find_cli('claude'))
        finally: os.chdir(here)

    def test_program_installed_elsewhere(self):
        name = 'agy.exe' if os.name == 'nt' else 'agy'; there = self.dir / 'my tools' / name; there.parent.mkdir(); there.write_text('')
        other = self.dir / 'other.exe'; other.write_text('')
        reply = json.dumps({'status': 'SUCCESS', 'command': {'data': {'groups': [{'name': 'Gemini Models', 'buckets': [{'window': '5h', 'remaining_fraction': .5}]}]}}}).encode()
        mock.patch.stopall()
        with mock.patch.object(usage, 'HOME', self.dir / 'home'), mock.patch.object(usage, 'CONFIG', self.dir / 'home' / 'config.json'), \
             mock.patch.dict(os.environ, {'CODEX_HOME': str(self.dir / 'none')}), mock.patch.object(usage.shutil, 'which', lambda n: None), \
             mock.patch.object(pathlib.Path, 'home', lambda: self.dir / 'nobody'), mock.patch.object(usage.subprocess, 'run', return_value=mock.Mock(stdout=reply)) as cli:
            said = self.run_tool(answers=[str(self.ws), '', 'agy', str(other), f'"{there.parent}"', 'y'])
            self.assertEqual(said.count('No agy program there'), 2); self.assertIn('50% left', said)
            self.assertEqual(cli.call_args[0][0], [str(there), 'usage', '--json'])
            self.run_tool('--setup', answers=['', 'y']); self.assertEqual(cli.call_args[0][0][0], str(there))
            there.unlink(); cli.reset_mock(); self.assertIn('not found', self.run_tool()); cli.assert_not_called()

    def test_watch_stops_after_revoke(self):
        self.codex(); self.run_tool(answers=[str(self.ws), 'y', '', ''])
        with mock.patch.object(usage.time, 'sleep', lambda s: usage.CONFIG.unlink()): self.assertIn('stopped', self.run_tool('--watch'))


if __name__ == '__main__':
    unittest.main()
