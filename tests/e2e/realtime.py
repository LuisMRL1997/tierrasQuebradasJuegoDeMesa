"""Playable Cazal slice in Chromium, on desktop and with touch."""
import os
import threading
from functools import partial
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

from expedition import Handler, Server

ROOT = Path(__file__).resolve().parents[2]
SHOTS = os.getenv("TQ_RT_SCREENSHOTS")
SAVE_KEY = "tq:realtime:cazal:2"


def ready(page):
    try:
        state = page.wait_for_function("""() => {
            if (document.querySelector('#callout')?.textContent.startsWith('No se pudo'))
                return document.querySelector('#status').textContent || 'Cazal no arrancó';
            if (document.querySelector('footer')?.inert === false) return true;
        }""", timeout=90000).json_value()
    except Exception as error:
        raise AssertionError(f"Cazal no arrancó en {page.url}") from error
    assert state is True, state


def create_hero(page, name, screenshot=False, weapon=None):
    panel = page.get_by_role("dialog", name="Crea tu personaje")
    expect(panel).to_be_visible()
    panel.get_by_label("Nombre").fill(name)
    panel.get_by_label("Color de la camisa").fill("#663399")
    if weapon is not None:
        panel.get_by_label("Arma inicial").select_option(weapon)
    if screenshot and SHOTS:
        page.screenshot(path=str(Path(SHOTS) / "rt4-creador.png"), timeout=60000)
    panel.get_by_role("button", name="Entrar en Cazal").click()
    ready(page)


def checkpoint(page, origin, scene, x, z, loot=None):
    # Seed a synthetic checkpoint without changing a live session's revision.
    slot = page.evaluate("() => new URLSearchParams(location.search).get('partida')")
    key = f"{SAVE_KEY}:partida:{slot}" if slot and slot != "anterior" else SAVE_KEY
    page.goto("about:blank")
    page.route("**/rt4-checkpoint", lambda route: route.fulfill(
        content_type="text/html", body="<!doctype html><title>Prueba RT-4</title>"))
    page.goto(f"{origin}/rt4-checkpoint")
    page.evaluate("""([key, scene, x, z, loot]) => {
        const save = JSON.parse(localStorage.getItem(key));
        save.campaign ??= {
            version: 1, scenario: scene, participants: [{ id: 'hero', x: 0, z: 0 }], controlled: 'hero',
            flags: [], items: [], unlocked: [], used: [], quests: {}, encounters: [], discovered: [],
            visited: [], surveyed: {}, combat: null
        };
        save.campaign.scenario = scene;
        save.hero = { x, z, hp: 28, fv: 16, durability: 3 };
        if (loot) {
            save.progress ??= { level: 1, upgrade: 0, tp: 0, bonuses: {}, loot: [], searched: [], talents: [] };
            save.progress.tp = 1;
            save.progress.loot = loot;
            if (save.combat) save.combat.combatUntil = 0;
        }
        localStorage.setItem(key, JSON.stringify(save));
    }""", [key, scene, x, z, loot])
    page.goto(f"{origin}/realtime.html" + (f"?partida={slot}" if slot else ""))
    ready(page)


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
    page.on("pageerror", lambda error: (errors.append(str(error)), print(error, flush=True)))
    page.goto(origin)
    page.get_by_role("button", name="En solitario").click()
    page.locator('[data-home="realtime"]').click()
    page.wait_for_url("**/realtime.html")
    create_hero(page, "Alba", screenshot=not mobile, weapon="3")
    expect(page.locator("#scenario-title")).to_have_text("Oficina de Alveric")
    checkpoint(page, origin, "cazal-streets", -2, 0)
    expect(page.locator("canvas")).to_be_visible()
    expect(page.get_by_label("Clase", exact=True)).to_be_hidden()
    if mobile:
        expect(page.locator("#stick")).to_be_visible()
        expect(page.locator("#aim-stick")).to_be_visible()
        page.locator("#bar").tap()
        expect(page.locator("#bar")).to_have_text("Barra 2/3")
        page.get_by_role("button", name="Repulsión", exact=False).tap()
    else:
        check_camera_shake(page)
        page.keyboard.press("Digit1")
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
            const hero = JSON.parse(localStorage.getItem('tq:realtime:cazal:2'))?.hero;
            return hero && hero.fv < document.querySelector('#fv').max - 0.5;
        }""")
        page.reload()
        page.wait_for_function("() => !document.querySelector('footer').inert", timeout=90000)
        expect(page.locator("#class-name")).to_have_text("Alba · Arcanista")
        assert page.evaluate("() => document.querySelector('#fv').value < document.querySelector('#fv').max")
    checkpoint(page, origin, "alveric-office", 1.4, -0.4, [{"category": "relic", "key": "willAmulet"}])
    assert page.evaluate("() => document.documentElement.scrollWidth <= innerWidth")
    panel = page.get_by_role("dialog", name="Equipo, talentos y reliquias")
    page.locator("#open-loadout").click()
    expect(panel).to_be_visible()
    panel.get_by_label("Talento").select_option("acSky")
    panel.get_by_label("Arma", exact=True).select_option("3")
    panel.get_by_label("Amuleto de la Voluntad").check()
    expect(panel.get_by_label("Talento")).to_have_value("acSky")
    assert panel.evaluate("""panel => {
        const action = panel.querySelector('[type=submit]').getBoundingClientRect();
        return action.bottom <= innerHeight && action.right <= innerWidth;
    }""")
    panel.get_by_role("button", name="Aplicar equipo").click()
    expect(panel).not_to_be_visible()
    page.wait_for_function("""() => {
        const kit = JSON.parse(localStorage.getItem('tq:realtime:cazal:2'))?.loadout;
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
    page.on("pageerror", lambda error: (errors.append(str(error)), print(error, flush=True)))
    page.goto(origin)
    page.get_by_role("button", name="En solitario").click()
    page.get_by_role("button", name="Elegir clase inicial").click()
    page.get_by_role("button", name="Místico").click()
    page.wait_for_url("**/realtime.html?nueva=1&clase=mistico")
    create_hero(page, "Bruma")
    expect(page.locator("#class-name")).to_have_text("Bruma · Místico")
    checkpoint(page, origin, "cazal-streets", 0, 1.4)
    page.keyboard.press("Digit1")
    expect(page.locator("#class-resource")).to_have_text("Eco: 3/3")
    page.keyboard.press("Digit2")
    expect(page.locator("#skills button").nth(1)).to_have_attribute("data-wait", "true")
    expect(page.locator("#class-resource")).to_have_text("Eco: 3/3")
    page.locator('a[href="?partidas=1"]').click()
    expect(page.get_by_role("button", name="Continuar última partida")).to_be_visible()
    expect(page.get_by_role("button", name="Cargar Bruma", exact=False)).to_be_visible()
    page.get_by_role("button", name="Nueva partida").click()
    create_hero(page, "Iria")
    expect(page.locator("#scenario-title")).to_have_text("Oficina de Alveric")
    page.locator('a[href="?partidas=1"]').click()
    expect(page.get_by_role("button", name="Cargar Bruma", exact=False)).to_be_visible()
    expect(page.get_by_role("button", name="Cargar Iria", exact=False)).to_be_visible()
    assert not errors, errors
    context.close()


def campaign(browser, origin):
    context = browser.new_context(viewport={"width": 1440, "height": 900})
    page = context.new_page()
    errors = []
    page.on("pageerror", lambda error: (errors.append(str(error)), print(error, flush=True)))
    page.goto(f"{origin}/realtime.html")
    create_hero(page, "Rocío")
    checkpoint(page, origin, "cazal-streets", -1, -2.4)
    page.get_by_role("button", name="Entrar en la oficina de Alveric").click()
    page.wait_for_load_state()
    expect(page.locator("#scenario-title")).to_have_text("Oficina de Alveric", timeout=90000)
    ready(page)
    checkpoint(page, origin, "alveric-office", 1.4, -0.4)
    expect(page.get_by_role("button", name="Hablar con Alveric")).to_be_visible()
    page.get_by_text("Controles y barras", exact=True).click()
    hotkey = page.get_by_label("Tecla de ranura 1")
    hotkey.fill("z")
    hotkey.blur()
    expect(hotkey).to_have_value("Z")
    hotkey.fill("e")
    hotkey.blur()
    expect(hotkey).to_have_value("Z")
    page.keyboard.press("KeyE")
    expect(page.locator("#story-text")).to_contain_text("Choco")
    if SHOTS:
        page.screenshot(path=str(Path(SHOTS) / "rt4-alveric.png"), timeout=60000)
    page.get_by_role("button", name="Aceptamos el encargo.").click()
    page.wait_for_function("""key => JSON.parse(localStorage.getItem(key))?.campaign?.quests['nino-desaparecido'] === 'accepted'""", arg=SAVE_KEY)
    checkpoint(page, origin, "cazal-sewers", 13, -16.5)
    expect(page.locator("#scenario-title")).to_have_text("Alcantarillas de Cazal")
    expect(page.locator("canvas")).to_be_visible()
    if SHOTS:
        page.screenshot(path=str(Path(SHOTS) / "rt4-cocodrilo.png"), timeout=60000)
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
            campaign(browser, origin)
            browser.close()
    finally:
        server.shutdown()
        server.server_close()
    print("RT-4: creador, equipo persistente, controles, transición a la oficina, misión de Choco y alcantarillas OK")


if __name__ == "__main__":
    main()
