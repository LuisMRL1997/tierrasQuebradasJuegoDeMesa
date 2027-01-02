"""Playable Cazal slice in Chromium, on desktop and with touch."""
import os
import threading
from functools import partial
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

from expedition import Handler, Server

ROOT = Path(__file__).resolve().parents[2]
SHOTS = os.getenv("TQ_RT_SCREENSHOTS")


def run(browser, origin, name, viewport, mobile=False):
    context = browser.new_context(viewport=viewport, is_mobile=mobile, has_touch=mobile, device_scale_factor=1)
    page = context.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(origin)
    page.get_by_role("button", name="En solitario").click()
    page.locator('[data-home="realtime"]').click()
    page.wait_for_url("**/realtime.html")
    page.wait_for_function("""() => !document.querySelector('footer').inert ||
        document.querySelector('#callout').textContent.startsWith('No se pudo')""", timeout=90000)
    assert page.locator("footer").get_attribute("inert") is None, page.locator("#status").inner_text()
    expect(page.locator("canvas")).to_be_visible()
    expect(page.get_by_label("Clase", exact=True)).to_have_count(0)
    if mobile:
        expect(page.locator("#stick")).to_be_visible()
        expect(page.locator("#aim-stick")).to_be_visible()
        page.locator("#bar").tap()
        expect(page.locator("#bar")).to_have_text("Barra 2/3")
        page.get_by_role("button", name="Repulsión", exact=False).tap()
    else:
        page.keyboard.press("Digit1")
        expect(page.locator("#coins")).to_contain_text("2 monedas")
    page.wait_for_function("() => document.querySelector('#fv').value < document.querySelector('#fv').max - 0.5")
    if not mobile:
        page.keyboard.down("KeyS")
        page.keyboard.down("Shift")
        page.wait_for_function("""() => {
            const bar = document.querySelector('#stamina');
            return bar.value < bar.max - 1;
        }""")
        page.keyboard.up("Shift")
        page.keyboard.up("KeyS")
        page.keyboard.press("KeyQ")
        expect(page.locator("#bar")).to_have_text("Barra 2/3")
        page.wait_for_function("""() => {
            const hero = JSON.parse(localStorage.getItem('tq:realtime:cazal:1'))?.hero;
            return hero && hero.fv < document.querySelector('#fv').max - 0.5;
        }""")
        page.reload()
        page.wait_for_function("() => !document.querySelector('footer').inert", timeout=90000)
        expect(page.locator("#coins")).to_contain_text("2 monedas")
        assert page.evaluate("() => document.querySelector('#fv').value < document.querySelector('#fv').max")
    assert page.evaluate("() => document.documentElement.scrollWidth <= innerWidth")
    if SHOTS:
        page.screenshot(path=str(Path(SHOTS) / f"rt2-{name}.png"), timeout=60000)
    assert not errors, errors
    context.close()


def main():
    server = Server(("127.0.0.1", 0), partial(Handler, directory=ROOT))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    origin = f"http://127.0.0.1:{server.server_port}"
    try:
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch(channel=os.getenv("PW_CHANNEL"), args=["--enable-unsafe-swiftshader"])
            run(browser, origin, "escritorio-1440x900", {"width": 1440, "height": 900})
            run(browser, origin, "tactil-390x844", {"width": 390, "height": 844}, mobile=True)
            browser.close()
    finally:
        server.shutdown()
        server.server_close()
    print("RT-2: campaña de Cazal, un héroe, recursos, recarga y controles en escritorio y táctil OK")


if __name__ == "__main__":
    main()
