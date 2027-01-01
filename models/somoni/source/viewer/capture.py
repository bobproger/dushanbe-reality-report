import argparse, shutil, subprocess, threading, time, json
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from playwright.sync_api import sync_playwright


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, format, *args):
        pass


def run():
    p = argparse.ArgumentParser()
    p.add_argument("names", nargs="*", default=["front"])
    p.add_argument("--width", type=int, default=1080)
    p.add_argument("--height", type=int, default=810)
    p.add_argument("--file", default="deliver/Somoni-game.glb")
    p.add_argument("--target", default="work/")
    p.add_argument("--js")
    p.add_argument("--shadow", type=int, default=2048)
    args = p.parse_args()
    subprocess.run(
        ["node_modules/.bin/esbuild", "viewer/capture.js", "--bundle", "--outfile=work/capture.js"],
        check=True,
        stderr=subprocess.PIPE,
    )
    port = ThreadingHTTPServer(("127.0.0.1", 0), Quiet)
    threading.Thread(target=port.serve_forever, daemon=True).start()
    t = time.time()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(
            headless=True,
            executable_path=shutil.which("chromium"),
            args=[
                "--enable-unsafe-swiftshader",
                "--use-angle=swiftshader",
                "--ignore-gpu-blocklist",
                "--no-sandbox",
            ],
        )
        page = browser.new_page(viewport={"width": args.width, "height": args.height})
        page.on(
            "console",
            lambda e: (
                print(e.type, e.text[:400])
                if e.type in ("error", "warning") and "readpixels" not in e.text.lower()
                else None
            ),
        )
        page.on("pageerror", lambda e: print("PAGE ERROR", e))
        page.goto(
            "http://127.0.0.1:%d/viewer/render.html?file=/%s&res=%d&shadow=%d"
            % (port.server_port, args.file, args.shadow, args.shadow)
        )
        assert page.evaluate("window.ready")
        if args.js:
            page.evaluate(args.js)
        for name in args.names:
            desc = args.target + name.split("=")[0] + ".png"
            view = json.loads(name.split("=")[1]) if "=" in name else name
            print(desc, page.evaluate("name=>window.renderShot(name)", view), flush=True)
            page.screenshot(path=desc, timeout=100000)
            print("Captured.", round(time.time() - t, 2), "s", flush=True)
        browser.close()
    port.shutdown()


if __name__ == "__main__":
    run()
