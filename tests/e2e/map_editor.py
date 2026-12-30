"""Editor avanzado y escenarios demostrativos. Python + Playwright Chromium; arranca servir.py."""
import json
import os
import subprocess
import sys
import time
from pathlib import Path
from urllib.request import urlopen

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[2]
BASE = "http://127.0.0.1:8000"
SHOTS = os.getenv("TQ_SCENARIO_SCREENSHOTS")


def shot(page, name):
    if SHOTS:
        Path(SHOTS).mkdir(parents=True, exist_ok=True)
        page.wait_for_timeout(1200)
        page.screenshot(path=str(Path(SHOTS) / f"{name}.png"))


def watch(page, errors):
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("console", lambda message: errors.append(message.text) if message.type == "error" else None)


def doc(page, expression):
    return page.evaluate(f"() => {{ const map = window.scenarioEditor.doc.map; return {expression}; }}")


def selected(page):
    return page.evaluate("() => window.scenarioEditor.selection.refs.length")


def screen(page, x, z):
    """Coordenadas de pantalla de un punto del suelo, con la cámara actual."""
    return page.evaluate("""async ([x, z]) => {
        const THREE = await import('three');
        const { view } = window.scenarioEditor;
        view.render(0);
        const point = new THREE.Vector3(x, 0, z).project(view.camera);
        const box = view.renderer.domElement.getBoundingClientRect();
        return [box.left + (point.x + 1) / 2 * box.width, box.top + (1 - point.y) / 2 * box.height];
    }""", [x, z])


def click(page, x, z, modifier=None):
    if modifier:
        page.keyboard.down(modifier)
    page.mouse.click(*screen(page, x, z))
    if modifier:
        page.keyboard.up(modifier)


def open_map(page, identifier):
    page.select_option("#builtin", identifier)
    page.wait_for_function(
        f"() => window.scenarioEditor.doc.map.id === '{identifier}' && window.scenarioEditor.view.built "
        "&& window.scenarioEditor.view.built.objects.length === window.scenarioEditor.doc.map.objects.length",
        timeout=60000)


def editor(page):
    page.goto(f"{BASE}/map-editor.html")
    page.wait_for_function("() => document.querySelectorAll('#prefab option').length > 5 "
                           "&& document.querySelectorAll('#builtin option').length > 5", timeout=60000)
    page.select_option("#camera", "top")
    page.select_option("#time", "day")

    page.fill("#resource-search", "pupitre")
    expect(page.locator("#resource option")).to_have_count(1)
    page.fill("#resource-search", "")
    page.select_option("#resource", "chair")

    page.click("#layers-section summary")
    page.fill("#layer-name", "Mobiliario")
    page.click("#layer-add")
    page.select_option("#active-layer", "mobiliario")
    page.select_option("#tool", "place")
    click(page, -3, 2)
    click(page, -1, 2)
    assert doc(page, "map.objects.map(o => o.layer)") == ["mobiliario", "mobiliario"]

    page.select_option("#tool", "select")
    click(page, -3, 2)
    click(page, -1, 2, "Shift")
    assert selected(page) == 2
    expect(page.locator("#selected-name")).to_have_text("2 elementos")
    page.click("#rotate")
    assert doc(page, "map.objects.map(o => o.rotation)") == [45, 45]
    page.click("#undo")
    page.click("#copy")
    page.click("#paste")
    assert doc(page, "map.objects.length") == 4 and selected(page) == 2
    page.keyboard.press("Delete")
    assert doc(page, "map.objects.length") == 2
    page.click("#undo")
    page.click("#redo")
    assert doc(page, "map.objects.length") == 2
    page.select_option("#tool", "boxSelect")
    page.mouse.move(*screen(page, -4, 1))
    page.mouse.down()
    page.mouse.move(*screen(page, 0, 3))
    page.mouse.up()
    assert selected(page) == 2
    shot(page, "editor-multiseleccion")

    page.get_by_label("Bloqueada Mobiliario").check()
    assert selected(page) == 0
    page.select_option("#tool", "erase")
    click(page, -3, 2)
    assert doc(page, "map.objects.length") == 2
    page.get_by_label("Visible Mobiliario").uncheck()
    page.wait_for_function("() => window.scenarioEditor.view.built.objects.every(node => !node.visible)")
    shot(page, "editor-capas")
    page.get_by_label("Visible Mobiliario").check()
    page.get_by_label("Bloqueada Mobiliario").uncheck()

    page.click("#prefabs-section summary")
    page.select_option("#prefab", "habitacion-amueblada")
    page.select_option("#tool", "prefab")
    click(page, 3, -1)
    assert doc(page, "map.objects.length") == 8 and selected(page) == 6
    page.fill("#prefab-name", "Mi habitación")
    page.click("#prefab-save")
    expect(page.locator("#prefab")).to_have_value("mi-habitacion")
    page.fill("#prefab-name", "Mi variante")
    page.click("#prefab-variant")
    expect(page.locator("#prefab")).to_have_value("mi-variante")
    page.locator("#prefabs-section").scroll_into_view_if_needed()
    shot(page, "editor-prefabs")

    page.click("#materials-section summary")
    page.select_option("#custom-base", "cloth")
    page.fill("#custom-name", "lona_roja")
    page.fill("#custom-color", "#b02a2a")
    page.click("#custom-save")
    assert doc(page, "map.materials.lona_roja.color") == "#b02a2a"
    page.select_option("#tool", "select")
    click(page, 3, -1, "Alt")
    assert selected(page) == 1
    page.select_option("#material", "cloth")
    page.select_option("#finish", "lona_roja")
    assert doc(page, "map.objects.some(o => o.finishes?.cloth === 'lona_roja')")
    page.locator("#materials-section").scroll_into_view_if_needed()
    shot(page, "editor-materiales")

    page.click("#drafts-section summary")
    page.evaluate("() => { window.setItem = Storage.prototype.setItem; "
                  "Storage.prototype.setItem = () => { throw new Error('Sin espacio'); }; }")
    page.click("#draft-save")
    expect(page.locator("#status")).to_have_text("Sin espacio")
    page.evaluate("() => { Storage.prototype.setItem = window.setItem; }")
    page.click("#draft-save")
    page.click("#new")
    expect(page.locator("#validation li")).to_have_count(0)
    page.wait_for_function("() => window.scenarioEditor.doc.map.objects.length === 0")
    asked = []
    page.once("dialog", lambda dialog: (asked.append(dialog.message), dialog.dismiss()))
    page.click("#draft-save")
    assert asked and "mapa-nuevo" in asked[0], asked
    page.select_option("#draft-list", "mapa-nuevo")
    page.click("#draft-open")
    page.wait_for_function("() => window.scenarioEditor.doc.map.objects.length === 8")
    page.reload()
    page.wait_for_function("() => [...document.querySelectorAll('#prefab option')].some(o => o.value === 'mi-variante')",
                           timeout=60000)

    open_map(page, "desert-outpost")
    page.select_option("#camera", "top")
    page.select_option("#combat-region", "oasis")
    expect(page.locator("#combat-encounter")).to_have_value("alimanas-oasis")
    page.select_option("#tool", "combatObstacle")
    page.select_option("#resource", "boulder")
    click(page, 1.5, -1.5)
    assert doc(page, "map.combatRegions[0].obstacles.length") == 1
    assert doc(page, "map.combat.obstacles ?? []") == []
    page.fill("#combat-region-name", "Plataforma")
    page.click("#combat-region-add")
    expect(page.locator("#combat-region")).to_have_value("plataforma")
    page.click("#combat-remove")
    assert doc(page, "map.combatRegions.map(r => r.id)") == ["oasis"]
    page.select_option("#combat-region", "oasis")
    page.locator("#combat-region").scroll_into_view_if_needed()
    shot(page, "editor-regiones-combate")
    page.click("#validate")
    expect(page.locator("#validation")).to_contain_text("Aviso")
    expect(page.locator("#validation")).not_to_contain_text("Error:")

    page.select_option("#tool", "pois")
    page.select_option("#poi-kind", "chest")
    click(page, -8, 3)
    assert doc(page, "map.pois.at(-1).kind") == "chest"
    page.fill("#item-ref", "botin")
    page.locator("#item-ref").blur()
    assert doc(page, "map.pois.at(-1).ref") == "botin"

    for identifier, name in (("academy-classroom", "aula"), ("shipwreck-beach", "playa"),
                             ("desert-outpost", "desierto"), ("cazal-streets", "cazal")):
        page.select_option("#camera", "isometric")
        open_map(page, identifier)
        shot(page, f"editor-{name}")


def explorer(page):
    for identifier, name, x, z in (("academy-classroom", "aula", 0, -1), ("shipwreck-beach", "playa", -3, 1),
                                   ("desert-outpost", "desierto", 4, 1), ("cazal-streets", "cazal", -2, 0)):
        page.goto(f"{BASE}/explore.html?map={identifier}")
        page.wait_for_function(f"() => window.scenarioExplorer.state().map === '{identifier}'", timeout=60000)
        expect(page.locator("#map-select")).to_have_value(identifier)
        page.evaluate(f"() => window.scenarioExplorer.teleport({x}, {z})")
        page.click("#zoom-out")
        page.click("#zoom-out")
        page.wait_for_timeout(2500)
        shot(page, f"explorar-{name}")


def registered_ambience(page):
    def with_ambience(route):
        registry = route.fetch().json()
        registry["maps"]["cazal-streets"]["ambience"] = "atardecer"
        route.fulfill(json=registry)

    page.route("**/registry.json", with_ambience)
    page.goto(f"{BASE}/map-editor.html")
    page.wait_for_function("() => document.querySelectorAll('#builtin option').length > 5", timeout=60000)
    page.select_option("#builtin", "cazal-streets")
    expect(page.locator("#status")).to_contain_text("al exportar quedará guardada")
    page.click("#export")
    assert json.loads(page.input_value("#json-map"))["lighting"]["sky"] == "#c9785a"


def narrow(browser, errors):
    for width, height, name in ((390, 780, "vertical"), (780, 390, "horizontal")):
        page = browser.new_page(viewport={"width": width, "height": height})
        watch(page, errors)
        page.goto(f"{BASE}/map-editor.html")
        page.wait_for_function("() => document.querySelectorAll('#prefab option').length > 5", timeout=60000)
        for section in page.locator(".panel summary:visible").all():
            section.click()
        assert page.evaluate("() => document.documentElement.scrollWidth <= innerWidth"), name
        page.evaluate("() => { window.scrollTo(0, 0); document.querySelectorAll('main, .panel').forEach(n => n.scrollTo(0, 0)); }")
        shot(page, f"movil-{name}")
        page.close()


def main():
    server = subprocess.Popen([sys.executable, "servir.py"], cwd=ROOT, env={**os.environ, "BROWSER": "true"},
                              stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        for _ in range(50):
            try:
                urlopen(f"{BASE}/explore.html", timeout=1)
                break
            except OSError:
                time.sleep(0.2)
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch(channel=os.getenv("PW_CHANNEL"),
                                                 args=["--enable-unsafe-swiftshader"])
            errors = []
            for flow in (editor, explorer, registered_ambience):
                page = browser.new_page(viewport={"width": 1440, "height": 900})
                watch(page, errors)
                flow(page)
                page.close()
            narrow(browser, errors)
            browser.close()
            assert not errors, errors
        print("Editor avanzado: capas, selección, prefabs, materiales, borradores, regiones, validación y demos OK")
    finally:
        server.terminate()


if __name__ == "__main__":
    main()
