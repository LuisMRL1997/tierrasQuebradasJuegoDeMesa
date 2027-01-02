"""Playable Cazal slice in Chromium, on desktop and with touch."""
import os
import threading
from functools import partial
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

from expedition import Handler, Server

ROOT = Path(__file__).resolve().parents[2]
SHOTS = os.getenv("TQ_RT_SCREENSHOTS")


def check_camera_shake(page):
    page.evaluate("""async () => {
        const THREE = await import('three');
        const { createView } = await import('/js/scenarios3d/view.mjs');
        const viewport = document.createElement('div');
        const view = createView(viewport);
        const raycast = () => {
            const ray = new THREE.Raycaster();
            ray.setFromCamera(new THREE.Vector2(0.2, -0.3), view.camera);
            return ray.ray;
        };
        try {
            view.setZoom(view.zoom);
            view.camera.updateMatrixWorld();
            const before = raycast();
            const originalX = view.camera.position.x;
            const offset = 0.1;
            let renderedX;
            view.renderer.render = (_scene, camera) => { renderedX = camera.position.x; };
            view.render(0, undefined, { cameraOffsetX: offset });
            if (Math.abs(renderedX - originalX - offset) > 1e-9 || renderedX === undefined) {
                throw new Error('La cámara no se sacudió al dibujar');
            }
            const after = raycast();
            if (!after.origin.equals(before.origin) || !after.direction.equals(before.direction)
                || view.camera.position.x !== originalX || view.focus.x !== 0) {
                throw new Error('La sacudida desvió el rayo del ratón');
            }
        } finally {
            view.dispose();
        }
    }""")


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
        check_camera_shake(page)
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
    panel = page.get_by_role("dialog", name="Equipo, talentos y reliquias")
    page.locator("#open-loadout").click()
    expect(panel).to_be_visible()
    panel.get_by_label("Talento").select_option("acSky")
    panel.get_by_label("Arma", exact=True).select_option("3")
    panel.get_by_label("Amuleto de la Voluntad").check()
    expect(panel.get_by_label("Talento")).to_have_value("acSky")
    if SHOTS:
        page.screenshot(path=str(Path(SHOTS) / f"rt3-equipo-{name}.png"), timeout=60000)
    assert panel.evaluate("""panel => {
        const action = panel.querySelector('[type=submit]').getBoundingClientRect();
        return action.bottom <= innerHeight && action.right <= innerWidth;
    }""")
    panel.get_by_role("button", name="Aplicar equipo").click()
    expect(panel).not_to_be_visible()
    page.wait_for_function("""() => {
        const kit = JSON.parse(localStorage.getItem('tq:realtime:cazal:1'))?.loadout;
        return kit?.weapon === 3 && kit.talent === 'acSky' && kit.relics.includes('willAmulet');
    }""")
    if not mobile:
        page.reload()
        page.wait_for_function("() => !document.querySelector('footer').inert", timeout=90000)
        page.locator("#open-loadout").click()
        expect(panel.get_by_label("Arma", exact=True)).to_have_value("3")
        expect(panel.get_by_label("Talento")).to_have_value("acSky")
        expect(panel.get_by_label("Amuleto de la Voluntad")).to_be_checked()
    assert not errors, errors
    context.close()


def mystic(browser, origin):
    context = browser.new_context(viewport={"width": 1440, "height": 900})
    page = context.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(origin)
    page.get_by_role("button", name="En solitario").click()
    page.get_by_role("button", name="Elegir otra clase").click()
    page.get_by_role("button", name="Místico").click()
    page.wait_for_url("**/realtime.html?clase=mistico")
    page.wait_for_function("() => !document.querySelector('footer').inert", timeout=90000)
    expect(page.locator("#class-name")).to_have_text("Místico")
    page.keyboard.press("Digit1")
    expect(page.locator("#class-resource")).to_have_text("Eco: 3/3")
    if SHOTS:
        page.screenshot(path=str(Path(SHOTS) / "rt3-mistico-combate.png"), timeout=60000)
    page.keyboard.press("Digit2")
    expect(page.locator("#skills button").nth(1)).to_have_attribute("data-wait", "true")
    expect(page.locator("#class-resource")).to_have_text("Eco: 3/3")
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
            mystic(browser, origin)
            browser.close()
    finally:
        server.shutdown()
        server.server_close()
    print("RT-3: Cazal, un héroe, equipo persistente, Místico y controles en escritorio y táctil OK")


if __name__ == "__main__":
    main()
