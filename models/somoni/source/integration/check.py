from pathlib import Path
from playwright.sync_api import sync_playwright
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
import subprocess, threading, json, shutil


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


Path("work").mkdir(exist_ok=True)
subprocess.run(
    [
        "node_modules/.bin/esbuild",
        "integration/check-loader.js",
        "--bundle",
        "--format=esm",
        "--outfile=work/check-loader.js",
    ],
    check=True,
)
Path("work/loader.html").write_text(
    '<!doctype html><link rel="icon" href="data:,"><script type=module src="check-loader.js"></script>'
)
server = ThreadingHTTPServer(("127.0.0.1", 0), Quiet)
threading.Thread(target=server.serve_forever, daemon=True).start()
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=shutil.which("chromium"), headless=True)
    page = b.new_page()
    page.on("pageerror", lambda err: print(err))
    page.goto(f"http://127.0.0.1:{server.server_port}/work/loader.html")
    data = page.evaluate("window.check")
    print(json.dumps(data, indent=2))
    assert len(data) == 5
    b.close()
server.shutdown()
