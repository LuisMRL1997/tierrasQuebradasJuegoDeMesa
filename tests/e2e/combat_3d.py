"""Exercise the experimental board against the real local campaign engine."""
import json
import math
import os
import re
import subprocess
import sys
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

from expedition import enter_archive, fit, fit_control, reach, return_to_archive

ROOT = Path(__file__).resolve().parents[2]
URL = "http://127.0.0.1:8000"
MODE = 'select[aria-label="Representación experimental del combate"]'
VARIANT = 'select[aria-label="Variante de modelos"]'
EFFECTS = 'select[aria-label="Calidad de efectos visuales"]'
CANVAS = ".combat3d-viewport canvas"
ACTIVE_3D = '[data-representation="3d"]'


def snapshot(page, title):
    return page.evaluate("""title => Object.values(localStorage)
        .filter(text => text.startsWith('{')).map(text => JSON.parse(text))
        .find(save => save.cover?.title === title)?.game""", title)


def screenshot(page, name):
    folder = os.getenv("TQ_COMBAT_3D_SCREENSHOTS")
    if folder:
        page.screenshot(path=Path(folder) / f"combat-3d-{name}.png")


def skip(page):
    button = page.get_by_role("button", name="Omitir", exact=True)
    if button.is_visible():
        button.click()


def create_encounter(page):
    enter_archive(page)
    page.click("#newGame")
    page.fill("#heroName", "Ada")
    forward = page.get_by_role("button", name="Siguiente paso →")
    forward.click()
    for _ in range(5):
        page.locator('[data-alloc="0,0,1"]').click()
    forward.click()
    page.locator("[data-wisdom]:enabled").first.click()
    forward.click()
    page.locator("[data-talent]").first.click()
    forward.click()
    forward.click()
    page.click("#start")
    page.get_by_role("button", name="Misión", exact=True).click()
    reach(page, "#go").click()
    expect(page.locator(".board")).to_be_visible()
    skip(page)
    return snapshot(page, "Expedición de Cazal")


def import_encounter(page, game, title):
    return_to_archive(page)
    page.locator('input[type=file]').set_input_files({
        "name": f"{title}.json", "mimeType": "application/json", "buffer": json.dumps(game).encode()
    })
    expect(page.locator(".board")).to_be_visible()


def pick(page, x, y, *, unit=False):
    canvas = page.locator(CANVAS)
    box = canvas.bounding_box()
    aspect = box["width"] / box["height"]
    half = max(5.25, 7.4 / aspect)
    dx, dz = x - 4.5, y - 4.5
    radial = math.hypot(10, 15)
    pitch = math.atan2(15.55, radial)
    u = (15 * dx - 10 * dz) / radial
    v = (10 * dx + 15 * dz) / radial * -math.sin(pitch)
    v += ((0.35 if unit else 0) - 0.45) * math.cos(pitch)
    px = box["x"] + box["width"] / 2 + u * box["height"] / (2 * half)
    py = box["y"] + box["height"] / 2 - v * box["height"] / (2 * half)
    for ox, oy in [(0, 0), (0, 5), (0, -5), (5, 0), (-5, 0), (0, 10)]:
        page.mouse.move(px + ox, py + oy)
        if canvas.get_attribute("data-hover-tile") == f"{x},{y}":
            page.mouse.click(px + ox, py + oy)
            expect(page.locator("#battleConfirm")).to_be_visible()
            return
    raise AssertionError(f"No se pudo seleccionar la casilla 3D {(x, y)}")


def point(locator):
    return tuple(locator.evaluate("tile => [+tile.dataset.x, +tile.dataset.y]"))


def start_3d(page):
    page.locator(MODE).select_option("3d")
    expect(page.locator(ACTIVE_3D)).to_be_visible(timeout=30000)
    expect(page.locator(CANVAS)).to_be_visible()
    expect(page.locator('[data-kind="hero"]').first).to_be_visible()
    expect(page.locator('[data-kind="monster"]').first).to_be_visible()
    expect(page.locator('[data-kind="provisional"]')).to_have_count(0)


def check_reduced_figure_effects(page):
    active = page.evaluate("""async () => {
        const THREE = await import('three');
        const { createCombatVfx } = await import('/js/combat3d/vfx-bridge.mjs');
        const root = new THREE.Group();
        const vfx = createCombatVfx({ scene: new THREE.Scene(), quality: 'high', reduced: true,
            getUnit: () => ({ root, data: {} }) });
        const state = { stage: 1, party: [], enemies: [], fam: [] };
        const figure = (id, kind) => ({ id, kind, x: 1, y: 1 });
        vfx.sync(state, [figure('a', 'hero')]);
        const counts = [];
        for (const figures of [[figure('a', 'hero'), figure('b', 'hero')],
            [figure('a', 'monster'), figure('b', 'hero')], [figure('a', 'monster')]]) {
            vfx.sync(state, figures);
            vfx.update(0, 0.1);
            counts.push(vfx.stats().active);
            vfx.update(0, 2);
            counts.push(vfx.stats().active);
        }
        vfx.dispose();
        return counts;
    }""")
    # Aparece, se transforma y desaparece: visible como fotograma fijo y después se retira.
    assert all(active[::2]) and not any(active[1::2]), active


def run(page):
    errors = []
    three_requests = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("request", lambda request: three_requests.append(request.url) if "three@0.170.0" in request.url else None)
    page.add_init_script(r"""let seed=431; window.rngCalls=0;
      const nativeRandom = Math.random;
      Math.random = () => {
        const caller = new Error().stack.split('\n')[2];
        if (caller?.includes('three@0.170.0')) return nativeRandom();
        window.rngCalls++;
        return ((seed = Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
      }""")
    page.goto(URL)
    game = create_encounter(page)
    assert not three_requests, "El modo clásico descargó Three.js"
    hero = game["party"][0]
    enemy = next(unit for unit in game["enemies"] if unit["hp"] > 0)
    live = {hero["id"], enemy["id"]}
    for other in game["enemies"]:
        if other["id"] not in live:
            other["hp"] = 0
    enemy["hp"] = 1
    title = "Prueba 3D"
    import_encounter(page, game, title)
    current = point(page.locator(".tile.current"))
    goal = page.locator(".tile.move:not(.wall)").first
    destination = point(goal)
    before = snapshot(page, title)
    rng_before = page.evaluate("rngCalls")
    screenshot(page, "classic")
    start_3d(page)
    screenshot(page, "board")
    page.locator(VARIANT).select_option("original")
    expect(page.locator(VARIANT)).to_have_value("original")
    page.locator(MODE).select_option("classic")
    expect(page.locator(".board")).not_to_have_class(re.compile("board--3d-proxy"))
    assert page.evaluate("rngCalls") == rng_before, "La selección consumió azar del juego"
    assert snapshot(page, title) == before
    start_3d(page)
    assert snapshot(page, title) == before

    for width, height in [(320, 568), (844, 390), (1440, 900)]:
        page.set_viewport_size({"width": width, "height": height})
        fit(page)
        fit_control(page, MODE)
        fit_control(page, VARIANT)
        fit_control(page, EFFECTS)

    page.locator(EFFECTS).select_option("off")
    expect(page.locator(".combat3d-viewport")).to_have_attribute("data-vfx", "off:0:0")
    page.locator(EFFECTS).select_option("high")
    expect(page.locator(".combat3d-viewport")).to_have_attribute("data-vfx", re.compile("^high:"))
    check_reduced_figure_effects(page)
    assert snapshot(page, title) == before
    assert page.evaluate("rngCalls") == rng_before, "Los efectos consumieron azar del juego"

    pick(page, *destination)
    screenshot(page, "movement")
    page.get_by_role("button", name="Confirmar", exact=True).click()
    hero_label = page.locator(f'[data-unit="{hero["id"]}"]')
    expect(hero_label).to_have_attribute("data-animation", "walk")
    expect(hero_label).to_have_attribute("data-tile", f"{current[0]},{current[1]}")
    pause = page.get_by_role("button", name="Pausar", exact=True)
    pause.click()
    old_x = hero_label.evaluate("label => label.style.left")
    page.wait_for_timeout(120)
    assert hero_label.evaluate("label => label.style.left") == old_x
    page.get_by_role("button", name="Reanudar", exact=True).click()
    expect(hero_label).to_have_attribute("data-tile", f"{destination[0]},{destination[1]}", timeout=5000)
    assert point(page.locator(".tile.current")) == destination
    assert hero_label.evaluate("label => label.style.left") != old_x or destination[0] == current[0]
    moved = snapshot(page, title)
    assert (moved["party"][0]["x"], moved["party"][0]["y"]) == destination

    page.get_by_role("button", name="Fin de turno", exact=True).click()
    expect(page.locator("#battlePlayback")).to_be_visible()
    skip(page)
    assert snapshot(page, title)["round"] > moved["round"]
    expect(page.locator(ACTIVE_3D)).to_be_visible()

    # Repeat from a real encounter save with the last enemy in basic-attack range.
    strike = "Prueba de ataque 3D"
    candidate = page.locator(".tile.move:not(.wall):not(.tile--statue)").all()
    hero_pos = point(page.locator(".tile.current"))
    close = next(point(tile) for tile in candidate
                 if max(abs(a-b) for a,b in zip(point(tile), hero_pos)) == 1)
    moved = snapshot(page, title)
    target = next(unit for unit in moved["enemies"] if unit["id"] == enemy["id"])
    target.update(x=close[0], y=close[1], hp=1)
    import_encounter(page, moved, strike)
    start_3d(page)
    page.locator('[data-action-card="hit"]').click()
    pick(page, *close, unit=True)
    page.get_by_role("button", name="Confirmar", exact=True).click()
    expect(page.locator(f'[data-unit="{enemy["id"]}"]')).to_have_attribute("data-animation", "death")
    expect(page.locator("#battlePlayback")).to_be_visible()
    page.get_by_role("button", name="Pausar", exact=True).click()
    expect(hero_label).to_have_attribute("data-animation", re.compile("(^melee_|^ranged_|^attack_melee$)"))
    screenshot(page, "attack")
    skip(page)
    expect(page.get_by_text("Encuentro superado", exact=True)).to_be_visible()
    assert snapshot(page, strike)["phase"] == "victory"

    import_encounter(page, moved, "Prueba clásica")
    # Force WebGL2 initialization to fail after the library is already loaded.
    page.evaluate("""() => { const getContext = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function(kind, ...args) {
        return kind === 'webgl2' ? null : getContext.call(this, kind, ...args);
      };
    }""")
    page.locator(MODE).select_option("3d")
    expect(page.locator(".combat3d-status")).to_contain_text("Se conserva el tablero clásico")
    assert snapshot(page, "Prueba clásica")["phase"] == "battle"
    page.locator('[data-action-card="hit"]').click()
    page.locator(f'.tile[data-x="{close[0]}"][data-y="{close[1]}"]').click()
    page.get_by_role("button", name="Confirmar", exact=True).click()
    skip(page)
    assert snapshot(page, "Prueba clásica")["phase"] == "victory"
    assert not errors, errors


if __name__ == "__main__":
    with subprocess.Popen([sys.executable, "-u", "servir.py"], cwd=ROOT, stdout=subprocess.PIPE,
                          stderr=subprocess.PIPE, text=True) as server:
        try:
            assert "127.0.0.1:8000" in server.stdout.readline(), server.stderr.read()
            with sync_playwright() as playwright:
                browser = playwright.chromium.launch(channel=os.getenv("PW_CHANNEL"),
                                                     args=["--enable-unsafe-swiftshader"])
                run(browser.new_page(viewport={"width": 1440, "height": 900}))
                browser.close()
        finally:
            server.terminate()
    print("Combate 3D: carga diferida, movimiento, animación, turnos, victoria y respaldo clásico OK")
