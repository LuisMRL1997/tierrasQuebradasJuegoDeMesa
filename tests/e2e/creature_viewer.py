import json
import os
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

URL = "http://127.0.0.1:8000/creature-viewer.html"
CASES = [
    ("lobo_gris", "Lobo gris", "canine_wolf"),
    ("tigre_dorado", "Tigre dorado", "feline_tiger"),
    ("oso_pardo", "Oso pardo", "ursid_bear"),
    ("ciervo_albo", "Ciervo albo", "ungulate_deer"),
    ("lobo_hielo", "Lobo de hielo", "canine_wolf"),
]


def paint(page):
    page.evaluate("() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))")


def verify_assembly(page):
    page.evaluate("""async () => {
      const { createCreatureAssembler } = await import('./js/creatures3d/assembler.mjs');
      const view = await createCreatureAssembler();
      const { skeleton, animations } = view;
      const first = await view.apply({ id: 'solo', species: 'canine_wolf' });
      const second = await view.apply({
        id: 'oso_glacial', species: 'ursid_bear', elemental: 'ice_crystals',
        elementalColor: '#3B82F6', eyeColor: '#EAB980', size: 1.4, build: 'heavy',
      });
      const meshes = [];
      view.model.traverse(node => { if (node.isSkinnedMesh) meshes.push(node); });
      if (first.meshes >= second.meshes || second.bones !== 26 ||
          skeleton !== view.skeleton || animations !== view.animations ||
          meshes.some(mesh => mesh.skeleton !== skeleton) ||
          Math.abs(view.model.scale.x - 1.31 * 1.4 * 1.15) > 1e-6 ||
          !meshes.some(mesh => mesh.material.name === 'iris' && mesh.material.color.getHexString() === 'eab980') ||
          !meshes.some(mesh => mesh.material.name === 'ice_edge' && mesh.material.color.getHexString() === '3b82f6')) {
        throw Error('La especie y el elemento deben compartir rig, respetar escala y aplicar los tintes.');
      }
    }""")


def verify_viewer(page, screenshots):
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("console", lambda message: errors.append(message.text) if message.type == "error" else None)
    page.on("requestfailed", lambda request: errors.append(f"{request.url}: {request.failure}"))

    page.goto(URL, wait_until="load")
    status = page.locator("#status")
    expect(status).to_have_text("Criatura lista.", timeout=30000)
    expect(page.locator("#stats")).to_contain_text("26 huesos")
    canvas = page.locator("#viewport canvas")
    expect(canvas).to_be_visible()
    assert canvas.evaluate("(canvas) => !!canvas.getContext('webgl2')")
    expect(page.locator("#camera")).to_have_value("isometric")
    expect(page.get_by_role("link", name="Personajes 3D")).to_have_attribute("href", "./character-viewer.html")
    page.locator("#play").click()
    expect(page.locator("#play")).to_have_text("Reproducir")

    views = []
    for index, (preset, name, species) in enumerate(CASES, 1):
        page.locator("#preset").select_option(preset)
        expect(page.locator("#creature-name")).to_have_text(name)
        expect(page.locator("#species")).to_have_value(species)
        paint(page)
        views.append(canvas.screenshot())
        if screenshots:
            page.screenshot(path=screenshots / f"{index:02}_{preset}_isometrica.png")
    assert len(set(views)) == len(CASES), "Las cinco apariencias deben renderizarse de forma distinta."

    page.locator("#species").select_option("feline_tiger")
    expect(page.locator("#creature-name")).to_have_text("Tigre dorado")
    page.locator("#camera").select_option("side")
    paint(page)
    pose = canvas.screenshot()
    page.locator("#skeleton").check()
    paint(page)
    assert pose != canvas.screenshot(), "Activar el esqueleto debe cambiar la imagen."
    page.locator("#skeleton").uncheck()
    for camera in ["front", "back", "closeup", "isometric"]:
        page.locator("#camera").select_option(camera)
        paint(page)
    animation = page.locator("#animation")
    expect(animation.locator("option")).to_have_count(7)
    for clip in ["idle", "walk", "run", "attack_bite", "attack_claw", "hit", "death"]:
        animation.select_option(clip)
        paint(page)
        before = canvas.screenshot()
        page.locator("#play").click()
        paint(page)
        assert before != canvas.screenshot(), f"{clip}: la malla no se movió."
        if clip != "death":
            page.locator("#play").click()
            expect(page.locator("#play")).to_have_text("Reproducir")
    expect(page.locator("#play")).to_have_text("Reproducir")

    bounds = canvas.bounding_box()
    x = bounds["x"] + bounds["width"] / 2
    y = bounds["y"] + bounds["height"] / 2
    initial = canvas.screenshot()
    page.mouse.move(x, y)
    page.mouse.down()
    page.mouse.move(x + 85, y - 25, steps=4)
    page.mouse.up()
    page.mouse.wheel(0, -232)
    paint(page)
    assert initial != canvas.screenshot(), "La órbita y el zoom deben cambiar el encuadre."

    page.locator("#json-panel summary").click()
    editor = page.locator("#config-json")
    for text, message in [("{", "El texto no es JSON válido."), ("{}", "El id debe contener")]:
        editor.fill(text)
        page.locator("#apply").click()
        expect(status).to_contain_text(message)
        expect(page.locator("#creature-name")).to_have_text("Tigre dorado")

    imported = {"id": "vigilante", "name": "Vigilante", "species": "ursid_bear",
                "size": 1.4, "build": "heavy", "pattern": "dorsal", "eyeColor": "#aaff44",
                "horns": "ram_horns", "accessory": "runic_harness", "elemental": "ice_crystals"}
    page.locator("#import-file").set_input_files({
        "name": "criatura.json", "mimeType": "application/json", "buffer": json.dumps(imported).encode(),
    })
    expect(page.locator("#creature-name")).to_have_text("Vigilante")
    expect(page.locator("#size")).to_have_value("1.4")
    expect(page.locator("#elemental")).to_have_value("ice_crystals")
    assert json.loads(editor.input_value())["eyeColor"] == "#AAFF44"
    with page.expect_download() as download:
        page.locator("#export").click()
    assert download.value.suggested_filename == "vigilante.json"
    assert json.loads(download.value.path().read_text(encoding="utf-8")) == json.loads(editor.input_value())
    page.locator("#copy").click()
    expect(status).to_have_text("Ficha JSON copiada.")
    assert json.loads(page.evaluate("navigator.clipboard.readText()"))["id"] == "vigilante"
    verify_assembly(page)

    for width, height in [(390, 844), (844, 390), (1440, 1000)]:
        page.set_viewport_size({"width": width, "height": height})
        paint(page)
        assert page.evaluate("document.documentElement.scrollWidth === innerWidth"), "Hay desbordamiento horizontal."
        assert canvas.bounding_box()["width"] <= width
    page.locator("#preset").focus()
    page.keyboard.press("Tab")
    expect(page.locator("#species")).to_be_focused()
    assert not errors, "\n".join(errors)
    print("Visor de criaturas: cuatro familias y lobo de hielo, cámara, siete clips, esqueleto y JSON; 0 errores de consola o página.")


if __name__ == "__main__":
    output = os.environ.get("TQ_CREATURE_SCREENSHOTS")
    screenshots = Path(output) if output else None
    if screenshots:
        screenshots.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(args=["--enable-unsafe-swiftshader"])
        context = browser.new_context(
            viewport={"width": 1440, "height": 1000},
            permissions=["clipboard-read", "clipboard-write"],
        )
        verify_viewer(context.new_page(), screenshots)
        browser.close()
