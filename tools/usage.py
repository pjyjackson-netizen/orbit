"""Optional helper: show your AI usage limits in Orbit. Python 3.9+, nothing to install.

    python usage.py              ask for permission, then update once
    python usage.py --watch      keep updating every 5 minutes until you close it
    python usage.py --status     show what is allowed and where it writes
    python usage.py --revoke     withdraw permission and delete the readings
    --lang zh | en               language of the questions

Works with plan limits of three products only: Codex, Claude Code and Antigravity.
It cannot read ChatGPT or Gemini on the web, or pay-as-you-go API usage.

Every source is off until you say yes. Only percentages, reset times and the time of the
reading are written, to Shared/ai-quota-local.json in your Orbit workspace.
Your choices are kept in .orbit-usage in your home folder. No scheduled task is installed.
"""
import argparse, json, locale, os, re, shutil, subprocess, sys, tempfile, time
from datetime import datetime, timedelta, timezone
from pathlib import Path

HOME = Path(os.environ.get('ORBIT_USAGE_HOME') or Path.home() / '.orbit-usage')
CONFIG = HOME / 'config.json'
OUT = 'ai-quota-local.json'
WATCH_SECONDS = 300
zh = False


def T(a, b):
    return a if zh else b


class Unavailable(Exception):
    """A source cannot give a reading right now. The message is shown to the user."""


def iso(seconds):
    return datetime.fromtimestamp(seconds, timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')


def window_name(minutes):
    return {300: '5 hours', 10080: 'Weekly'}.get(minutes) or f'{round(minutes / 60)} hours'


# ---- Codex: local files only -------------------------------------------------

def codex_home():
    return Path(os.environ.get('CODEX_HOME') or Path.home() / '.codex') / 'sessions'


def codex_event(path, tail=4_000_000):
    with open(path, 'rb') as f:
        f.seek(max(0, path.stat().st_size - tail))
        lines = f.read().split(b'\n')
    for line in reversed(lines):
        if b'"rate_limits"' not in line:
            continue
        try:
            event = json.loads(line)
            limits = event['payload']['rate_limits']
            if limits.get('limit_id', 'codex') != 'codex':
                continue
            at = datetime.fromisoformat(event['timestamp'].replace('Z', '+00:00')).timestamp()
            windows = []
            for w in (limits.get('primary'), limits.get('secondary')):
                if w and type(w.get('used_percent')) in (int, float) and w.get('window_minutes'):
                    item = {'name': window_name(w['window_minutes']), 'used': min(100, max(0, w['used_percent']))}
                    if w.get('resets_at'):
                        item['resetsAt'] = iso(w['resets_at'])
                    windows.append(item)
            if windows:
                return at, windows
        except (ValueError, KeyError, TypeError, AttributeError):
            continue
    return None


def read_codex():
    files = sorted(codex_home().rglob('*.jsonl'), key=lambda p: p.stat().st_mtime, reverse=True)[:5]
    found = [e for e in map(codex_event, files) if e]
    if not found:
        raise Unavailable(T('还没有额度记录，先用一次 Codex', 'no reading yet, use Codex once first'))
    return max(found, key=lambda e: e[0])


# ---- Command line tools ------------------------------------------------------

def cli_file(name, text):
    """A program location typed by the user: the file itself or the folder it is in."""
    p = Path(text.strip().strip('"\'')).expanduser()
    if p.is_dir():
        p = next((p / f for f in ((name + '.exe', name + '.cmd') if os.name == 'nt' else (name,)) if (p / f).is_file()), p)
    return str(p) if p.is_absolute() and p.is_file() and p.stem.lower() == name else None


def find_cli(name):
    chosen = ((load_config() or {}).get('programs') or {}).get(name)
    if chosen:
        return cli_file(name, chosen)
    found = shutil.which(name)
    if found and Path(found).resolve().parent == Path.cwd().resolve():
        found = None  # never run a program just because it sits in the current folder
    if not found:
        local = Path.home() / '.local' / 'bin' / (name + ('.exe' if os.name == 'nt' else ''))
        found = str(local) if local.is_file() else None
    return found


def ask_cli(name, args):
    cli = find_cli(name)
    if not cli:
        raise Unavailable(T(f'找不到 {name} 命令', f'{name} command not found'))
    empty = HOME / 'empty'
    empty.mkdir(parents=True, exist_ok=True)
    try:
        done = subprocess.run([cli, *args], cwd=empty, stdin=subprocess.DEVNULL, stdout=subprocess.PIPE,
                              stderr=subprocess.DEVNULL, timeout=45, check=True,
                              creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0))
        return json.loads(done.stdout)
    except subprocess.TimeoutExpired:
        raise Unavailable(T('没有及时回应', 'did not answer in time'))
    except (subprocess.CalledProcessError, OSError, ValueError):
        raise Unavailable(T('没有给出可用结果，可能需要登录或更新', 'gave no usable result, it may need a sign-in or an update'))


def clock_zone(name):
    if name in ('UTC', 'Etc/UTC', 'GMT'):
        return timezone.utc
    m = re.fullmatch(r'Etc/GMT([+-])(\d{1,2})', name)
    if m:  # the sign is reversed by convention
        return timezone(timedelta(hours=int(m[2]) * (-1 if m[1] == '+' else 1)))
    try:
        from zoneinfo import ZoneInfo
        return ZoneInfo(name)
    except Exception:
        return None  # Claude Code prints the computer's own time zone


def claude_windows(reply, now):
    # /usage is built in and free. Anything that took a model turn is not a usage reading.
    if reply.get('subtype') != 'success' or reply.get('num_turns') != 0 or reply.get('total_cost_usd') != 0:
        raise Unavailable(T('这个版本不支持读取额度，请更新 Claude Code', 'this version cannot report limits, update Claude Code'))
    months = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split()
    windows = []
    for title, name, days in (('Current session', '5 hours', 1), ('Current week (all models)', 'Weekly', 8)):
        m = re.search('^' + re.escape(title) + r':\s*(\d+(?:\.\d+)?)% used(.*)$', str(reply.get('result')), re.M)
        if not m or float(m[1]) > 100:
            continue
        item = {'name': name, 'used': float(m[1])}
        r = re.search(r'resets ([A-Z][a-z]{2}) (\d{1,2}),(?: (?P<year>\d{4}),)? (?P<hour>\d{1,2})(?::(?P<minute>\d{2}))?\s*(?P<half>[ap]m) \((?P<zone>[^)]+)\)', m[2])
        if r and r[1] in months:
            zone = clock_zone(r['zone'])
            today = datetime.fromtimestamp(now, zone) if zone else datetime.fromtimestamp(now)
            year = int(r['year'] or today.year + (today.month == 12 and r[1] == 'Jan'))  # the year is shown when it differs
            try:
                end = datetime(year, months.index(r[1]) + 1, int(r[2]), int(r['hour']) % 12 + 12 * (r['half'] == 'pm'),
                               int(r['minute'] or 0), tzinfo=zone).timestamp()
                if 0 < end - now <= days * 86400:
                    item['resetsAt'] = iso(end)
            except ValueError:
                pass
        windows.append(item)
    if not windows:
        raise Unavailable(T('这个账号没有显示套餐额度', 'this account shows no plan limits'))
    return windows


def read_claude():
    reply = ask_cli('claude', ['--safe-mode', '--no-session-persistence', '--tools', '',
                               '-p', '/usage', '--output-format', 'json'])
    now = time.time()
    return now, claude_windows(reply, now)


def agy_windows(reply, now):
    windows = []
    try:
        if reply['status'] != 'SUCCESS':
            raise KeyError
        for group in reply['command']['data']['groups']:
            label = {'Gemini Models': 'Gemini', 'Claude and GPT models': 'Claude/GPT'}.get(group['name'])
            for b in group['buckets'] if label else ():
                unit, left = {'weekly': 'Weekly', '5h': '5 hours'}.get(b.get('window')), b.get('remaining_fraction')
                if b.get('disabled') or not unit or type(left) not in (int, float) or not 0 <= left <= 1:
                    continue
                item = {'name': f'{label} · {unit}', 'used': round((1 - left) * 100, 2)}
                if b.get('reset_time'):
                    end = datetime.fromisoformat(b['reset_time'].replace('Z', '+00:00')).timestamp()
                    if end <= now:
                        continue
                    item['resetsAt'] = iso(end)
                windows.append(item)
    except (KeyError, TypeError, ValueError, AttributeError):
        windows = []
    if not windows:
        raise Unavailable(T('没有给出可识别的额度', 'gave no limits this tool understands'))
    return windows[:4]


def read_agy():
    reply = ask_cli('agy', ['usage', '--json'])
    now = time.time()
    return now, agy_windows(reply, now)


SOURCES = {
    'Codex': (read_codex, 'codex', lambda: codex_home().is_dir(), lambda: T(
        f'读取 {codex_home()} 里最近几份记录末尾的额度数字。这些记录含有对话，工具只取额度，不保存也不显示对话。不联网。',
        f'Reads the limit figures at the end of recent files in {codex_home()}. Those files contain your chats. Only the figures are used, chats are never stored or shown. No network.')),
    'Claude': (read_claude, 'usage', lambda: bool(find_cli('claude')), lambda: T(
        '运行您已登录的 Claude Code 自带的 /usage。Claude Code 会联网向 Anthropic 查询，不产生对话。',
        'Runs the built-in /usage of the Claude Code you are signed in to. Claude Code contacts Anthropic. No chat is created.')),
    'Antigravity': (read_agy, 'agy', lambda: bool(find_cli('agy')), lambda: T(
        '运行您已登录的 agy usage 命令。它会联网向 Google 查询。',
        'Runs agy usage, which you are signed in to. It contacts Google.')),
}


# ---- Settings, consent, output -----------------------------------------------

def save_json(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp = tempfile.mkstemp(prefix='.' + path.stem, suffix='.tmp', dir=path.parent)
    try:
        with os.fdopen(fd, 'w', encoding='utf-8', newline='\n') as f:
            f.write(json.dumps(value, ensure_ascii=False, indent=2) + '\n')
        for left in range(4, -1, -1):
            try:
                return os.replace(tmp, path)
            except PermissionError:  # a sync tool or the browser is reading it
                if not left:
                    raise
                time.sleep(.4)
    finally:
        Path(tmp).unlink(missing_ok=True)


def load_config():
    try:
        c = json.loads(CONFIG.read_text(encoding='utf-8'))
        return c if isinstance(c, dict) and isinstance(c.get('allow'), dict) and isinstance(c.get('workspace'), str) else None
    except (OSError, ValueError):
        return None


def workspace_ok(text):
    p = Path(text.strip().strip('"\'')).expanduser()
    return p if p.is_absolute() and all((p / d).is_dir() for d in ('Shared', 'Projects')) else None


def ask_consent(workspace=''):
    if not sys.stdin.isatty():
        sys.exit(T('还没有获得同意。请在终端里运行一次并回答问题。', 'No permission yet. Run this once in a terminal and answer the questions.'))
    print(T('Orbit 额度工具。每一项都由您决定，直接按回车表示不同意。\n', 'Orbit usage helper. You decide on each source. Pressing Enter means no.\n'))
    folder = workspace_ok(workspace) if workspace else None
    while not folder:
        folder = workspace_ok(input(T('Orbit 工作区的完整路径（里面有 Shared 和 Projects）：', 'Full path of your Orbit workspace (it contains Shared and Projects): ')))
        if not folder:
            print(T('这里没有找到 Orbit 工作区，请再试一次。', 'No Orbit workspace there. Try again.'))
    allow, programs = {}, {}
    known = ((load_config() or {}).get('programs') or {})
    for name, (_, _, present, about) in SOURCES.items():
        command = {'Claude': 'claude', 'Antigravity': 'agy'}.get(name)
        if command and command in known and present():
            programs[command] = known[command]
        if not present():
            if not command:
                print(f'\n{name}: ' + T('没有找到本机记录，跳过。', 'no local records found, skipped.'))
                continue
            print(f'\n{name}: ' + T(f'系统命令路径里没有 {command}。如果装在别处，可以粘贴它的完整路径。', f'{command} is not on the system path. If it is installed elsewhere, paste its full path.'))
            while command not in programs:
                text = input(T('  程序位置（直接回车跳过）：', '  Program location (Enter to skip): '))
                if not text.strip():
                    break
                found = cli_file(command, text)
                if found:
                    programs[command] = found
                else:
                    print(T(f'  那里没有 {command} 程序，请再试一次。', f'  No {command} program there. Try again.'))
            if command not in programs:
                continue
        print(f'\n{name}\n  {about()}')
        allow[name] = input(T('  允许吗？[y/N] ', '  Allow? [y/N] ')).strip().lower() in ('y', 'yes', '是')
    config = {'workspace': str(folder), 'allow': allow, 'programs': programs}
    save_json(CONFIG, config)
    print(T(f'\n已记住您的选择：{CONFIG}\n随时可用 --revoke 撤回。\n', f'\nChoices saved in {CONFIG}\nUse --revoke to withdraw at any time.\n'))
    return config


def read_output(path):
    if not path.exists():
        return {}
    try:
        doc = json.loads(path.read_text(encoding='utf-8'))
        if doc['format'] == 'quota-1' and doc['by'] == 'orbit-usage' and isinstance(doc['ai'], dict):
            return doc['ai']
    except (ValueError, KeyError, TypeError):
        pass
    sys.exit(T(f'{path} 不是本工具写的，没有改动它。', f'{path} was not written by this tool. Left as it is.'))


def update(config):
    folder = workspace_ok(config['workspace'])
    if not folder:
        sys.exit(T('找不到工作区，可能已移动。请用 --setup 重新设置。', 'Workspace not found, it may have moved. Run --setup again.'))
    out = folder / 'Shared' / OUT
    old = read_output(out)
    new = {k: v for k, v in old.items() if config['allow'].get(k)}  # withdrawn sources disappear
    for name, (read, via, _, _) in SOURCES.items():
        if config['allow'].get(name) is not True:
            continue
        try:
            at, windows = read()
            new[name] = {'at': iso(at), 'via': via, 'windows': windows}
            print(f'{name}: ' + ', '.join(T(f"{w['name'].replace('5 hours', '5 小时').replace('Weekly', '每周')} 剩 {round(100 - w['used'])}%", f"{w['name']} {round(100 - w['used'])}% left") for w in windows))
        except Unavailable as e:
            print(f'{name}: {e}')
        except OSError:
            print(f'{name}: ' + T('读取失败', 'could not be read'))
    if new != old:
        save_json(out, {'format': 'quota-1', 'by': 'orbit-usage', 'ai': new})


def revoke():
    config = load_config()
    if config and workspace_ok(config['workspace']):
        out = workspace_ok(config['workspace']) / 'Shared' / OUT
        if out.exists():
            read_output(out)  # stops here if the file is not ours
            out.unlink()
    CONFIG.unlink(missing_ok=True)
    print(T('已撤回同意，并删除了本工具写下的额度。', 'Permission withdrawn and the readings from this tool deleted.'))


def main(argv=None):
    global zh
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    for flag, text in (('watch', 'update every 5 minutes until closed'), ('setup', 'ask the questions again'),
                       ('status', 'show current permissions'), ('revoke', 'withdraw permission and delete readings')):
        a.add_argument('--' + flag, action='store_true', help=text)
    a.add_argument('--workspace', default='', help='Orbit workspace folder')
    a.add_argument('--lang', choices=('zh', 'en'))
    o = a.parse_args(argv)
    for stream in (sys.stdout, sys.stderr):
        if hasattr(stream, 'reconfigure'):
            stream.reconfigure(errors='replace')
    zh = o.lang == 'zh' if o.lang else bool(re.match('zh|chinese', str(locale.getlocale()[0]), re.I))
    if o.revoke:
        return revoke()
    config = load_config()
    if o.status:
        if not config:
            return print(T('还没有允许任何来源。', 'Nothing is allowed yet.'))
        print(T('工作区：', 'Workspace: ') + config['workspace'])
        for name in SOURCES:
            print(f'{name}: ' + (T('已允许', 'allowed') if config['allow'].get(name) is True else T('未允许', 'not allowed')))
        return
    if o.setup or not config:
        config = ask_consent(o.workspace or (config or {}).get('workspace', ''))
    if not any(v is True for v in config['allow'].values()):
        read = workspace_ok(config['workspace'])
        if read and (read / 'Shared' / OUT).exists():
            update(config)
        return print(T('没有允许任何来源，什么也没有读取。', 'No source is allowed, so nothing was read.'))
    update(config)
    if o.watch:
        print(T('每 5 分钟更新一次。按 Ctrl+C 或关闭窗口即可停止。', 'Updating every 5 minutes. Press Ctrl+C or close the window to stop.'))
        while True:
            time.sleep(WATCH_SECONDS)
            config = load_config()  # --revoke in another window takes effect here
            if not config:
                return print(T('同意已撤回，停止更新。', 'Permission withdrawn, stopped.'))
            update(config)


if __name__ == '__main__':
    try:
        main()
    except (KeyboardInterrupt, EOFError):
        print()
