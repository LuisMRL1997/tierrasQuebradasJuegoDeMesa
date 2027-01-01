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
    ("leon_fuego", "León de fuego", "feline_lion"),
    ("oso_tierra", "Oso de tierra", "ursid_bear"),
    ("zorro_blanco", "Zorro blanco", "canine_fox"),
    ("lince_tormenta", "Lince de tormenta", "feline_lynx"),
    ("halcon_aire", "Halcón de aire", "avian_falcon"),
    ("escarabajo_espinoso", "Escarabajo espinoso", "arthropod_beetle"),
    ("hidra_agua", "Hidra de agua", "hydra_water"),
    ("cabeza_hidra", "Cabeza de hidra", "hydra_head"),
    ("dragon_neutral", "Dragón neutral", "dragon_neutral"),
    ("dragon_tempest", "Dragón de Tempestad", "dragon_tempest"),
    ("caballo_castano", "Caballo castaño", "equine_horse"),
    ("caballo_negro", "Caballo negro", "equine_horse"),
    ("caballo_blanco", "Caballo tordo blanco", "equine_horse"),
    ("caballo_palomino", "Caballo palomino", "equine_horse"),
    ("caballo_pinto", "Caballo pinto", "equine_horse"),
    ("rata_parda", "Rata parda", "rat"),
    ("rata_negra", "Rata negra", "rat"),
    ("raton_gris", "Ratón gris", "mouse"),
    ("serpiente_verde", "Serpiente de pradera", "snake"),
    ("serpiente_coral", "Serpiente coral", "snake"),
    ("cobra_dorada", "Cobra", "king_cobra"),
    ("cocodrilo_alcantarillas", "Cocodrilo de las alcantarillas", "crocodile"),
]


def paint(page):
    page.evaluate("() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))")


def verify_assembly(page):
    page.evaluate(r"""async () => {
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
      view.helper.visible = true;
      const quadrupedHelper = view.helper;
      const hydra = await view.apply({ id: 'hidra', species: 'hydra_water', headCount: 5 });
      const hydraSkeleton = view.skeleton;
      const heads = () => {
        const chains = new Set();
        view.model.traverse(node => {
          const prefix = node.name.match(/^hydra_chain_\d/);
          if (node.isSkinnedMesh && prefix) chains.add(prefix[0]);
        });
        return chains.size;
      };
      if (hydra.bones !== 27 || heads() !== 5 || hydraSkeleton === skeleton || !view.helper.visible ||
          quadrupedHelper.parent !== null || view.helpers.children.length !== 1) {
        throw Error('El cambio de familia no montó el rig, ayudante o cabezas esperados.');
      }
      const single = await view.apply({ id: 'cabeza', species: 'hydra_head' });
      if (heads() !== 1 || single.meshes >= hydra.meshes || view.skeleton !== hydraSkeleton) {
        throw Error('La cabeza independiente debe reutilizar el rig y montar solo una cadena.');
      }
      await view.apply({ id: 'solo', species: 'canine_wolf' });
      if (view.skeleton !== skeleton || view.helper !== quadrupedHelper || !view.helper.visible) {
        throw Error('Los cambios de familia deben reutilizar los rigs y conservar la visibilidad del ayudante.');
      }
    }""")


def verify_monsters(page):
    status = page.locator("#status")
    animation = page.locator("#animation")
    for preset, clip in [("torreta", "turret_attack"), ("robot_reparacion", "drone_repair"),
                         ("parasito", "crawler_move"), ("muro_cristal", "static_death"), ("esqueleto", "attack_melee")]:
        page.locator("#monster").select_option(preset)
        expect(status).to_have_text("Criatura lista.")
        expect(page.locator("#stats")).to_contain_text("piezas acopladas")
        animation.select_option(clip)
        paint(page)
        before = page.locator("#viewport canvas").screenshot()
        page.locator("#play").click()
        page.wait_for_timeout(350)
        assert before != page.locator("#viewport canvas").screenshot(), f"{preset}/{clip}: no se movió."
    page.locator("#skeleton").check()
    page.locator("#skeleton").uncheck()
    opacities = page.evaluate("""async () => {
        const { createMonsterAssembler } = await import("./js/monsters3d/assembler.mjs");
        const assembler = await createMonsterAssembler();
        await assembler.apply({ id: "hidra_tenue", base: "creature", opacity: 0.5,
            creature: { species: "hydra_water", headCount: 3 } });
        const values = new Set();
        assembler.model.traverse(mesh => { if (mesh.isMesh) values.add(mesh.material.opacity); });
        assembler.dispose();
        return [...values];
    }""")
    assert opacities == [0.5], f"La hidra acumuló la opacidad: {opacities}"
    page.locator("#monster").select_option("robot_aracnido")
    expect(page.locator("#creature-name")).to_have_text("Robot arácnido")
    if page.locator("#play").get_attribute("aria-pressed") == "true":
        page.locator("#play").click()
    paint(page)
    opaque = page.locator("#viewport canvas").screenshot()
    faded = json.loads(page.locator("#config-json").input_value())
    faded["opacity"] = 0.2
    page.locator("#config-json").fill(json.dumps(faded))
    page.locator("#apply").click()
    expect(status).to_have_text("Criatura lista.")
    paint(page)
    assert opaque != page.locator("#viewport canvas").screenshot(), "La opacidad no afectó al cuerpo animal."
    page.locator("#monster").select_option("esqueleto")
    expect(page.locator("#creature-name")).to_have_text("Esqueleto")
    config = json.loads(page.locator("#config-json").input_value())
    config.update(id="mi_esqueleto", name="Mi esqueleto", size=1.3)
    page.locator("#config-json").fill(json.dumps(config))
    page.locator("#apply").click()
    expect(page.locator("#creature-name")).to_have_text("Mi esqueleto")
    page.locator("#save-preset").click()
    page.reload()
    expect(status).to_have_text("Criatura lista.", timeout=30000)
    page.locator("#saved").select_option("mi_esqueleto")
    expect(page.locator("#creature-name")).to_have_text("Mi esqueleto")
    page.locator("#monster").select_option("bestia_caos")
    expect(page.locator("#creature-name")).to_have_text("Bestia del Caos")
    page.locator("#preset").select_option("lobo_gris")
    expect(page.locator("#species")).to_have_value("canine_wolf")
    expect(status).to_have_text("Criatura lista.")
    assert "idle" in animation.locator("option").evaluate_all("items => items.map(item => item.value)")


def verify_blocked_storage(browser, url):
    context = browser.new_context()
    context.add_init_script("""Object.defineProperty(window, "localStorage", {
        get() { throw new DOMException("Bloqueado", "SecurityError"); } });""")
    page = context.new_page()
    page.goto(url)
    expect(page.locator("#status")).to_have_text("Criatura lista.", timeout=30000)
    page.locator("#json-panel summary").click()
    page.locator("#save-preset").click()
    expect(page.locator("#status")).to_contain_text("No se pudo guardar el preset.")
    context.close()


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
    assert len(set(views)) == len(CASES), "Los ejemplos deben renderizarse de forma distinta."

    family = page.locator("#family")
    animation = page.locator("#animation")
    for family_id, name, clip, count in [
        ("avian", "Halcón de aire", "takeoff", 6),
        ("arthropod", "Escarabajo espinoso", "walk", 5),
        ("hydra", "Hidra de agua", "attack_head_3", 7),
        ("dragon", "Dragón neutral", "attack_breath", 9),
        ("rodent", "Rata parda", "walk", 5),
        ("serpent", "Serpiente de pradera", "walk", 5),
        ("cobra", "Cobra", "attack", 5),
    ]:
        family.select_option(family_id)
        expect(page.locator("#creature-name")).to_have_text(name)
        expect(animation.locator("option")).to_have_count(count)
        animation.select_option(clip)
        paint(page)
        before = canvas.screenshot()
        page.locator("#play").click()
        paint(page)
        assert before != canvas.screenshot(), f"{family_id}/{clip}: la malla no se movió."
        if page.locator("#play").text_content() == "Pausar":
            page.locator("#play").click()
        expect(page.locator("#play")).to_have_text("Reproducir")

    family.select_option("hydra")
    expect(page.locator("#headCount")).to_have_value("3")
    page.locator("#headCount").fill("1")
    page.locator("#headCount").press("Tab")
    expect(animation.locator("option")).to_have_count(5)
    page.locator("#headCount").fill("6")
    page.locator("#headCount").press("Tab")
    expect(status).to_contain_text("entero entre 1 y 5")
    expect(page.locator("#headCount")).to_have_value("1")
    family.select_option("quadruped")
    expect(page.locator("#headCount")).to_be_hidden()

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

    draft = '{"id":"borrador","species":"canine_wolf","name":"Sin aplicar"}'
    editor.fill(draft)
    page.locator("#size").fill("1.2")
    page.locator("#size").press("Tab")
    expect(status).to_contain_text("borrador JSON sin aplicar")
    expect(editor).to_have_value(draft)
    page.evaluate("Object.defineProperty(navigator.clipboard, 'writeText', { configurable: true, value: () => Promise.reject(new Error('Denied')) })")
    page.locator("#copy").click()
    expect(status).to_contain_text("No se pudo copiar")
    expect(editor).to_have_value(draft)
    page.evaluate("delete navigator.clipboard.writeText")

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

    verify_monsters(page)

    for width, height in [(390, 844), (844, 390), (1440, 1000)]:
        page.set_viewport_size({"width": width, "height": height})
        paint(page)
        assert page.evaluate("document.documentElement.scrollWidth === innerWidth"), "Hay desbordamiento horizontal."
        assert canvas.bounding_box()["width"] <= width
    page.locator("#preset").focus()
    page.keyboard.press("Tab")
    expect(page.locator("#species")).to_be_focused()
    assert not errors, "\n".join(errors)
    print(f"Visor de criaturas: {len(CASES)} ejemplos, cámara, clips, cabezas de hidra, esqueleto y JSON; 0 errores de consola o página.")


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
        verify_blocked_storage(browser, URL)
        browser.close()
