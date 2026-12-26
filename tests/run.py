"""Run Orbit's browser tests. Needs Python 3.9+ and desktop Edge or Chrome. No packages to install.

    python tests/run.py              all tests
    python tests/run.py snapshots    one test

Each test runs in a throwaway browser profile against an in-memory workspace.
Your real folders and browser data are never touched.
"""
import http.server, os, pathlib, re, shutil, subprocess, sys, tempfile, time
from concurrent.futures import ThreadPoolExecutor

HERE = pathlib.Path(__file__).resolve().parent
PAGE = (HERE.parent / 'index.html').read_text(encoding='utf-8')

def find_browser():
    names = [os.environ.get('ORBIT_BROWSER')]
    for root in filter(None, map(os.environ.get, ('ProgramFiles(x86)', 'ProgramFiles', 'LOCALAPPDATA'))):
        names += [root + r'\Microsoft\Edge\Application\msedge.exe', root + r'\Google\Chrome\Application\chrome.exe']
    names += ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
              '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge']
    names += [shutil.which(n) for n in ('google-chrome', 'chromium', 'microsoft-edge')]
    for n in names:
        if n and os.path.exists(n):
            return n
    sys.exit('Edge or Chrome not found. Set ORBIT_BROWSER to its path.')

def run(test, browser):
    result = []
    class Receiver(http.server.BaseHTTPRequestHandler):
        def do_POST(self):
            result.append(self.rfile.read(int(self.headers['Content-Length'])).decode('utf-8'))
            self.send_response(204); self.end_headers()
        def log_message(self, *a): pass
    server = http.server.HTTPServer(('127.0.0.1', 0), Receiver)
    server.timeout = 1
    url = f'http://127.0.0.1:{server.server_port}'
    body = (HERE / 'memfs.js').read_text(encoding='utf-8') + test.read_text(encoding='utf-8')
    script = ("addEventListener('load',async()=>{const say=s=>fetch('%s',{method:'POST',mode:'no-cors',body:s});"
              "try{%s\n}catch(e){say('FAIL crashed: '+e.stack)}})" % (url, body)).replace('</script', '<\\/script')
    # The shipped page forbids all connections. Only the test copy may report to the local receiver.
    page = PAGE.replace("connect-src 'none'", 'connect-src ' + url, 1)
    end = page.rindex('</script></html>') + len('</script>')
    page = page[:end] + '<script>' + script + '</script>' + page[end:]
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as tmp:
        file = pathlib.Path(tmp) / 'test.html'
        file.write_text(page, encoding='utf-8')
        p = subprocess.Popen([browser, '--headless=new', '--disable-gpu', '--no-first-run', '--remote-debugging-port=0',
                              '--user-data-dir=' + str(pathlib.Path(tmp) / 'profile'), file.as_uri()],
                             stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        stop = time.time() + 60
        while not result and time.time() < stop:
            server.handle_request()
        if os.name == 'nt':
            subprocess.run(['taskkill', '/F', '/T', '/PID', str(p.pid)], capture_output=True)
        else:
            p.terminate()
        p.wait(10); server.server_close()
        time.sleep(.3)
    return result[0] if result else 'FAIL no result within 60 seconds'

if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    tests = sorted(HERE.glob('*.test.js'))
    if sys.argv[1:]:
        tests = [t for t in tests if t.name.split('.')[0] in sys.argv[1:]]
    if not tests:
        sys.exit('No such test.')
    browser, bad = find_browser(), 0
    with ThreadPoolExecutor(3) as pool:
        for test, text in zip(tests, pool.map(lambda t: run(t, browser), tests)):
            lines = text.splitlines(); fails = [l for l in lines if l.startswith('FAIL')]
            passed = sum(l.startswith('PASS') for l in lines)
            bad += len(fails) or not passed
            print(f'{test.name.split(".")[0]:<12} {passed} passed, {len(fails)} failed')
            for l in fails: print('   ' + l)
    sys.exit(bool(bad))
