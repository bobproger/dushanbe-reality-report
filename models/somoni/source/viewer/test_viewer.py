"""End-to-end test on the standalone viewer with networking disabled."""

from pathlib import Path
from playwright.sync_api import sync_playwright
import shutil, json, time, hashlib, sys

p = Path("deliver/Somoni-viewer.html").resolve()
models = json.loads(Path("deliver/models.json").read_text())
fast = "--quick" in sys.argv
out = Path("work/screens")
out.mkdir(parents=True, exist_ok=True)
t = time.time()


def info(*a):
    print(round(time.time() - t, 2), *a, flush=True)


with sync_playwright() as pw:
    browser = pw.chromium.launch(
        headless=True,
        executable_path=shutil.which("chromium"),
        args=["--enable-unsafe-swiftshader", "--use-angle=swiftshader", "--no-sandbox"],
    )
    ctx = browser.new_context(
        viewport={"width": 1320, "height": 864},
        offline=True,
        accept_downloads=True,
        device_scale_factor=0.75,
    )
    page = ctx.new_page()
    errors = []
    page.on("pageerror", lambda m: (errors.append(str(m)), info("page", m)))
    page.on(
        "console",
        lambda m: (errors.append(m.text), info("console", m.text[:500])) if m.type == "error" else None,
    )
    page.on(
        "request",
        lambda req: errors.append(req.url[:150]) if req.url.startswith(("http:", "https:")) else None,
    )
    page.set_default_timeout(120000)
    page.set_content(p.read_text(encoding="utf-8"))

    def wait(type):
        page.wait_for_function(
            """tag=>document.querySelector('#loading').classList.contains('invalid')||(document.querySelector('#loading').hidden&&document.querySelector('main').dataset.model===tag)""",
            arg=type,
        )
        assert not errors, errors
        data = page.locator("main").evaluate("n=>Object.assign({},n.dataset)")
        info("loaded", data)
        assert data["model"] == type
        assert not page.locator("#loading").is_visible()

    def shot(s):
        page.evaluate("()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))")
        page.screenshot(path=out / (s + ".png"))
        assert page.evaluate("document.documentElement.scrollWidth<=window.innerWidth"), page.evaluate(
            "[document.documentElement.scrollWidth,window.innerWidth]"
        )
        info("captured", s)

    def choose(k):
        page.locator(f'[data-shot="{k}"]').click()

    def dl(button):
        with page.expect_download() as req:
            page.locator("#" + button).click()
        download = req.value
        return download.suggested_filename, download.path().read_bytes()

    wait("game")
    shot("desktop")
    page.locator("#help").click()
    assert page.locator("dialog").is_visible()
    page.keyboard.press("Escape")
    if not fast:
        fn, raw = dl("download")
        assert fn == "Somoni-game.glb" and raw == Path("deliver/" + fn).read_bytes()
        info("GLB download identical", len(raw))
        choose("high")
        fn, raw = dl("photo")
        assert raw.startswith(b"\x89PNG") and len(raw) > 15000
        info("PNG export", fn, len(raw))
        info("light")
        page.locator("#light").click()
        info("zoom")
        page.locator("#closer").click()
        page.locator("#further").click()
        info("mesh")
        page.locator("#wire").click()
        assert page.locator("#wire").get_attribute("aria-pressed") == "true"
        page.locator("#wire").click()
        info("spin")
        page.locator("#spin").click()
        assert page.locator("#spin").get_attribute("aria-pressed") == "true"
        page.locator("#spin").click()
        page.keyboard.press("0")
        page.mouse.move(621, 362)
        page.mouse.down()
        page.mouse.move(720, 417)
        page.mouse.up()
        assert page.locator("#view-name").inner_text() == "Свободный вид"
        page.locator("#reset").click()
    info("mobile QA")
    page.set_viewport_size({"width": 390, "height": 844})
    shot("mobile")
    choose("detail")
    shot("mobile-detail")
    page.set_viewport_size({"width": 1060, "height": 788})
    page.locator("#quality").select_option("far")
    wait("far")
    choose("front")
    shot("far")
    page.locator("#quality").select_option("HD")
    wait("HD")
    choose("face")
    shot("hd-face")
    if not fast:
        choose("back")
        shot("hd-back")
        page.locator("#quality").select_option("game")
        wait("game")
        for n in ["arch", "crown", "side", "lion"]:
            choose(n)
            assert page.locator(f'[data-shot="{n}"]').get_attribute("aria-pressed") == "true"
        info("all angle presets")
    assert not errors, errors
    info("PASS")
    ctx.close()
    browser.close()
