import json
import os
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

URL = "http://127.0.0.1:8000/character-viewer.html"


def verify_assembly(page):
    page.evaluate("""async () => {
      const { createCharacterAssembler } = await import('/js/characters3d/assembler.mjs');
      const view = await createCharacterAssembler();
      const { skeleton, animations } = view;
      const first = await view.apply({ id: 'sin_prendas', body: 'humanoid_male' });
      if (first.meshes !== first.totalMeshes || first.bones !== 20) {
        throw Error('La ficha sin prendas no muestra todo el cuerpo.');
      }
      const second = await view.apply({
        id: 'con_prendas', body: 'humanoid_female', build: 'slim', shirt: 'long_sleeve',
        shirtColor: '#54AA78',
      });
      const meshes = [];
      view.model.traverse(node => { if (node.isSkinnedMesh) meshes.push(node); });
      if (second.meshes >= second.totalMeshes || skeleton !== view.skeleton ||
          animations !== view.animations || meshes.some(mesh => mesh.skeleton !== skeleton) ||
          view.model.scale.x !== 0.91 ||
          !meshes.some(mesh => mesh.material.name === 'cloth' && mesh.material.color.getHexString() === '54aa78')) {
        throw Error('El cambio de vestuario no conserva el rig o no aplica la escala, el tinte o la cobertura.');
      }
    }""")


def verify_viewer(page, screenshots):
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("console", lambda message: errors.append(message.text) if message.type == "error" else None)
    page.on("requestfailed", lambda request: errors.append(f"{request.url}: {request.failure}"))

    page.goto(URL, wait_until="load")
    expect(page.locator("#status")).to_have_text("Personaje listo.", timeout=30000)
    expect(page.locator("#stats")).to_contain_text("20 huesos")
    canvas = page.locator("#viewport canvas")
    expect(canvas).to_be_visible()
    assert canvas.evaluate("(canvas) => canvas.width > 0 && canvas.height > 0 && !!canvas.getContext('webgl2')")

    cases = [
        ("herrero_cazal", "Herrero de Cazal", "isometric", "idle", False, "01_herrero_isometric.png"),
        ("exploradora_alba", "Alba, exploradora", "closeup", "walk", False, "02_exploradora_closeup.png"),
        ("guardia_norte", "Guardia del Norte", "isometric", "attack_melee", True, "03_guardia_skeleton.png"),
    ]
    for preset, name, camera, animation, skeleton, filename in cases:
        page.locator("#preset").select_option(preset)
        expect(page.locator("#character-name")).to_have_text(name)
        page.locator("#camera").select_option(camera)
        page.locator("#animation").select_option(animation)
        page.locator("#skeleton").set_checked(skeleton)
        page.evaluate("() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))")
        if animation != "idle":
            initial_pose = canvas.screenshot()
            assert initial_pose != canvas.screenshot(), "La pose animada no cambia entre fotogramas."
        if screenshots:
            page.screenshot(path=screenshots / filename)

    page.locator("#play").click()
    expect(page.locator("#play")).to_have_text("Reproducir")
    page.locator("#play").click()
    expect(page.locator("#play")).to_have_text("Pausar")
    page.locator("#json-panel summary").click()
    editor = page.locator("#config-json")
    editor.fill("{")
    page.locator("#apply").click()
    expect(page.locator("#status")).to_contain_text("El texto no es JSON válido.")
    editor.fill("{}")
    page.locator("#apply").click()
    expect(page.locator("#status")).to_contain_text("El id debe contener")
    expect(page.locator("#character-name")).to_have_text("Guardia del Norte")
    editor.fill(json.dumps({"id": "viajera", "body": "humanoid_female", "name": "La viajera"}))
    page.locator("#apply").click()
    expect(page.locator("#character-name")).to_have_text("La viajera")
    page.locator("#copy").click()
    expect(page.locator("#status")).to_have_text("Ficha JSON copiada.")
    verify_assembly(page)
    assert not errors, "\n".join(errors)
    print("Visor 3D: tres presets, animación, esqueleto compartido, tinte, cobertura y JSON OK; 0 errores de consola o página.")


if __name__ == "__main__":
    output = os.environ.get("TQ_CHARACTER_SCREENSHOTS")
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
