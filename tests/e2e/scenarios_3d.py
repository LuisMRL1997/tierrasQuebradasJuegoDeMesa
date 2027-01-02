"""Run with Python + Playwright Chromium; launches servir.py itself."""
import base64
import json
import os
import struct
import subprocess
import sys
import time
from pathlib import Path
from urllib.request import urlopen

from playwright.sync_api import expect, sync_playwright

from exploration import SEED_CAMPAIGN

ROOT = Path(__file__).resolve().parents[2]
BASE = "http://127.0.0.1:8000"
MODEL = "assets/characters3d/monsters/parts/acid_sacs.glb"
SHOTS = os.getenv("TQ_SCENARIO_SCREENSHOTS")


def shot(page, name):
    if SHOTS:
        Path(SHOTS).mkdir(parents=True, exist_ok=True)
        page.screenshot(path=str(Path(SHOTS) / f"{name}.png"))


def watch(page, errors):
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("console", lambda message: errors.append(message.text) if message.type == "error" else None)


def state(page):
    return page.evaluate("() => window.scenarioExplorer.state()")


def entered(page, name):
    page.wait_for_function(
        f"() => window.scenarioExplorer.state().map === '{name}' && !document.querySelector('#status').textContent",
        timeout=60000)


def place(page, x, z, trigger):
    page.evaluate(f"() => window.scenarioExplorer.teleport({x}, {z})")
    page.wait_for_function(f"() => window.scenarioExplorer.state().trigger === '{trigger}'")


def hold(page, key, condition):
    page.keyboard.down(key)
    try:
        page.wait_for_function(f"() => {{ const s = window.scenarioExplorer.state(); return {condition}; }}",
                               timeout=30000)
    finally:
        page.keyboard.up(key)


def explore(page):
    page.goto(f"{BASE}/explore.html")
    entered(page, "alveric-office")
    page.wait_for_function("() => window.scenarioExplorer.state().animation === 'idle'")
    page.wait_for_timeout(1500)
    shot(page, "office")

    start = state(page)
    hold(page, "KeyD", f"s.animation === 'walk' && s.x > {start['x'] + 0.4}")
    page.keyboard.down("Shift")
    hold(page, "ArrowRight", "s.animation === 'run'")
    page.keyboard.up("Shift")
    page.wait_for_function("() => window.scenarioExplorer.state().animation === 'idle'")
    # La pared sur detiene al personaje antes del borde del mapa.
    page.evaluate("() => window.scenarioExplorer.teleport(-3, 3)")
    hold(page, "KeyS", "s.z > 3.5")
    page.wait_for_timeout(1200)
    assert state(page)["z"] <= 3.7, state(page)

    place(page, 1.4, -0.9, "hablar-alveric")
    page.keyboard.press("KeyE")
    expect(page.locator("#dialog")).to_contain_text("un niño ha sido secuestrado")
    page.wait_for_timeout(800)
    shot(page, "npc-interaction")
    page.keyboard.press("Escape")
    expect(page.locator("#dialog")).to_be_hidden()

    place(page, 0, 3.2, "puerta-calle")
    shot(page, "transition-before")
    page.locator("#action").click()
    entered(page, "cazal-streets")
    assert page.evaluate("""async () => {
        const [{ cazalPresentation }, map] = await Promise.all([
            import('/js/scenarios3d/cazal-pilot/presentation.mjs'),
            fetch('/assets/scenarios/cazal-streets.json').then(response => response.json())
        ]);
        const presentation = cazalPresentation(map);
        const braziers = map.objects.filter(object => object.type === 'brazier');
        try {
            return braziers.length > 0 && braziers.every(object => {
                const group = { visible: true, userData: { light: { visible: true } } };
                presentation.decorate(object, group);
                return group.visible && group.userData.light.visible;
            });
        } finally {
            presentation.dispose();
        }
    }""")
    page.wait_for_timeout(2000)
    street_resources = state(page)["resources"]
    shot(page, "streets")
    place(page, 3.4, -5.2, "cofre-callejon")
    page.wait_for_timeout(1500)
    page.locator("#action").click()
    expect(page.locator("#dialog")).to_contain_text("Cofre escondido")
    shot(page, "object-interaction")
    page.locator("#dialog button").click()
    # Detrás de la fila sur el edificio se atenúa.
    page.evaluate("() => window.scenarioExplorer.teleport(-3, 3.9)")
    page.wait_for_function("() => window.scenarioExplorer.state().faded > 0")
    page.wait_for_timeout(1500)
    shot(page, "occlusion")
    page.select_option("#effects", "off")
    place(page, -1, -2.6, "puerta-oficina")
    page.keyboard.press("KeyE")
    entered(page, "alveric-office")
    # Ir y volver varias veces no acumula geometrías ni texturas.
    resources = []
    for _ in range(3):
        place(page, 0, 3.2, "puerta-calle")
        page.keyboard.press("KeyE")
        entered(page, "cazal-streets")
        place(page, -1, -2.6, "puerta-oficina")
        page.keyboard.press("KeyE")
        entered(page, "alveric-office")
        page.wait_for_timeout(1500)
        resources.append(state(page)["resources"])
    assert resources[-1]["geometries"] <= resources[0]["geometries"], resources
    assert resources[-1]["textures"] <= resources[0]["textures"], resources
    assert resources[-1]["textures"] < street_resources["textures"], (resources, street_resources)


def switch_party_in_caves(page):
    page.goto(f"{BASE}/explore.html?map=cazal-streets")
    entered(page, "cazal-streets")
    page.evaluate(SEED_CAMPAIGN, {})
    page.reload()
    entered(page, "cazal-streets")
    place(page, 28.3, -20, "derrumbe-cuevas")
    page.locator("#action").click()
    entered(page, "cazal-rat-caves")
    assert page.locator("#map-select option[value='cazal-rat-caves']").count() == 0
    page.select_option("#party-select", "prueba")
    entered(page, "alveric-office")
    assert page.evaluate("() => window.scenarioExplorer.story.participants.length") == 1
    page.select_option("#party-select", "demo")
    entered(page, "cazal-rat-caves")
    assert page.evaluate("() => window.scenarioExplorer.story.participants.length") == 3
    assert page.evaluate("""async () => {
        const [{ loadMap }, { buildMap }, { explorationPresentation }] = await Promise.all([
            import('/js/scenarios3d/registry.mjs'), import('/js/scenarios3d/builder.mjs'),
            import('/js/scenarios3d/exploration-presentation.mjs')
        ]);
        const map = await loadMap('cazal-rat-caves');
        const plain = await buildMap(map);
        const presentation = explorationPresentation(map);
        const dressed = await buildMap(map, { presentation });
        try {
            if (plain.root.getObjectByName('cave-ground') || presentation.lighting.sky !== '#000000') return false;
            const motes = dressed.root.getObjectByName('cave-motes');
            presentation.update(0.1, 'full');
            if (!motes.visible || motes.geometry.drawRange.count !== 72) return false;
            presentation.update(0.1, 'reduced');
            if (!motes.visible || motes.geometry.drawRange.count >= 72) return false;
            presentation.update(0.1, 'off');
            if (motes.visible) return false;
            const wall = dressed.occluders[0];
            dressed.fade(wall, true);
            if (!wall.group.children[0].material.transparent) return false;
            dressed.fade(wall, false);
            return !wall.group.children[0].material.transparent;
        } finally {
            plain.dispose();
            dressed.dispose();
        }
    }""")


def textured_model():
    """glTF mínimo con textura, para vigilar la memoria de la GPU."""
    buffer = struct.pack("<15f", 0, 0, 0, 1, 0, 0, 0, 1, 1, 0, 0, 1, 0, 0, 1)
    png = ("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4"
           "z8DwHwAFAAH/iZk9HQAAAABJRU5ErkJggg==")
    return json.dumps({
        "asset": {"version": "2.0"}, "scene": 0, "scenes": [{"nodes": [0]}], "nodes": [{"mesh": 0}],
        "meshes": [{"primitives": [{"attributes": {"POSITION": 0, "TEXCOORD_0": 1}, "material": 0}]}],
        "materials": [{"pbrMetallicRoughness": {"baseColorTexture": {"index": 0}}}],
        "textures": [{"source": 0}], "images": [{"uri": "data:image/png;base64," + png}],
        "buffers": [{"byteLength": 60, "uri": "data:application/octet-stream;base64,"
                     + base64.b64encode(buffer).decode()}],
        "bufferViews": [{"buffer": 0, "byteLength": 36}, {"buffer": 0, "byteOffset": 36, "byteLength": 24}],
        "accessors": [{"bufferView": 0, "componentType": 5126, "count": 3, "type": "VEC3",
                       "min": [0, 0, 0], "max": [1, 1, 0]},
                      {"bufferView": 1, "componentType": 5126, "count": 3, "type": "VEC2"}]})


def editor(page):
    page.goto(f"{BASE}/map-editor.html")
    page.wait_for_function("() => window.scenarioEditor?.view.built")
    doc = "window.scenarioEditor.doc"
    count = lambda key: page.evaluate(f"() => {doc}.map.{key}.length")
    canvas = page.locator("#viewport canvas")
    box = canvas.bounding_box()
    center = (box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)
    page.select_option("#camera", "top")
    page.select_option("#resource", "crate")
    page.select_option("#tool", "place")
    page.mouse.click(*center)
    assert count("objects") == 1
    page.fill("#item-rotation", "45")
    page.press("#item-rotation", "Tab")
    page.fill("#item-scale", "1.5")
    page.press("#item-scale", "Tab")
    page.fill("#color", "#3366cc")
    page.click("#duplicate")
    assert count("objects") == 2
    page.click("#remove")
    assert count("objects") == 1
    page.click("#undo")
    assert count("objects") == 2
    page.click("#redo")
    assert count("objects") == 1
    page.select_option("#tool", "select")
    page.mouse.move(*center)
    page.mouse.down()
    page.mouse.move(center[0] + 120, center[1], steps=5)
    page.mouse.up()
    page.wait_for_function(f"() => {doc}.map.objects[0].x > 0.5")
    page.select_option("#tool", "colliders")
    page.mouse.move(center[0] - 120, center[1] - 60)
    page.mouse.down()
    page.mouse.move(center[0] - 60, center[1] - 30, steps=3)
    page.mouse.up()
    assert count("colliders") == 1
    for tool, key in (("spawns", "spawns"), ("npcs", "npcs")):
        before = count(key)
        page.select_option("#tool", tool)
        page.mouse.click(center[0] - 80, center[1] + 80)
        assert count(key) == before + 1
    page.check("#weather-rain")
    page.fill("#map-title", "Patio de prueba")
    page.press("#map-title", "Tab")
    page.uncheck("#grid")
    page.check("#grid")

    with page.expect_download() as download:
        page.click("#export")
    exported = json.loads(Path(download.value.path()).read_text(encoding="utf-8"))
    assert exported["name"] == "Patio de prueba" and exported["atmosphere"]["effects"] == ["rain"]
    page.click("#new")
    assert count("objects") == 0
    page.fill("#json-map", json.dumps(exported))
    page.click("#import")
    assert page.evaluate(f"() => {doc}.map")["objects"] == exported["objects"]
    page.fill("#json-map", '{"version": 1}')
    page.click("#import")
    expect(page.locator("#status")).to_contain_text("falta")
    assert count("objects") == 1

    external = dict(exported, id="modelo-externo", objects=[{"id": "m", "type": "pieza", "x": 2, "z": 2}],
                    models={"pieza": {"url": MODEL, "size": [1, 1, 1]}})
    page.fill("#json-map", json.dumps(external))
    page.click("#import")
    page.wait_for_function(
        "() => window.scenarioEditor.view.built.objects[0]?.children.length > 0 "
        "&& window.scenarioEditor.doc.map.id === 'modelo-externo'")
    page.click("#undo")

    broken = dict(exported, id="modelo-roto", objects=[{"id": "m", "type": "rota", "x": 0, "z": 0}],
                  models={"rota": {"url": "assets/roto.glb", "size": [1, 1, 1]}})
    page.route("**/assets/roto.glb", lambda route: route.fulfill(body="roto"))
    page.fill("#json-map", json.dumps(broken))
    page.click("#import")
    expect(page.locator("#status")).to_contain_text("No se pudo mostrar")
    assert page.evaluate("() => window.scenarioEditor.view.built") is None
    page.click("#undo")
    page.wait_for_function("() => window.scenarioEditor.view.built?.objects.length === 1")

    page.click("#new")
    page.select_option("#camera", "top")
    page.select_option("#tool", "terrain")
    page.mouse.click(center[0] + 90, center[1] + 60)
    assert count("terrain") == 1
    page.select_option("#tool", "select")
    page.mouse.click(center[0], center[1] - 90)
    expect(page.locator("#inspector")).to_be_hidden()
    page.mouse.click(center[0] + 90, center[1] + 60)
    expect(page.locator("#selected-name")).to_contain_text("terrain")
    page.select_option("#tool", "erase")
    page.mouse.click(center[0] + 90, center[1] + 60)
    assert count("terrain") == 0

    blocked = dict(exported, id="bloqueado", objects=[{"id": "c", "type": "crate", "x": 0, "z": 0}],
                   spawns=[{"id": "inicio", "x": 0, "z": 0}], colliders=[], npcs=[])
    page.fill("#json-map", json.dumps(blocked))
    page.click("#import")
    page.click("#test")
    expect(page.locator("#status")).to_contain_text("bloqueada", timeout=60000)
    assert page.evaluate("() => Math.hypot(window.scenarioEditor.playtest.state().x, "
                         "window.scenarioEditor.playtest.state().z)") > 0.3
    page.click("#test")
    page.click("#undo")

    page.select_option("#tool", "spawns")
    page.mouse.click(center[0] + 40, center[1] - 100)
    for draft in ('{"id": ', '{"id": "x", "x": 999, "z": 0}'):
        page.locator("#inspector details").evaluate("node => node.open = true")
        page.fill("#json-item", draft)
        page.click("#apply-item")
        expect(page.locator("#status")).not_to_be_empty()
        expect(page.locator("#json-item")).to_have_value(draft)
    page.click("#undo")

    textured = dict(exported, id="textura", objects=[{"id": "t", "type": "tex", "x": 0, "z": 0}],
                    models={"tex": {"url": "assets/textura.gltf", "size": [2, 2, 1]}})
    page.route("**/assets/textura.gltf", lambda route: route.fulfill(body=textured_model()))
    page.fill("#json-map", json.dumps(textured))
    page.click("#import")
    textures = []
    for index in range(4):
        page.fill("#map-title", f"Textura {index}")
        page.press("#map-title", "Tab")
        page.wait_for_timeout(1500)
        textures.append(page.evaluate("() => window.scenarioEditor.view.renderer.info.memory.textures"))
    assert len(set(textures)) == 1, f"Las texturas se acumulan: {textures}"
    page.click("#new")

    edges = dict(exported, id="bordes", objects=[], colliders=[], spawns=[{"id": "inicio", "x": -3, "z": 0}], npcs=[],
                 terrain=[{"type": kind, "x": x, "z": 0.5, "width": 1, "depth": 1}
                          for kind, x in (("stone", 0.5), ("sand", 1.5))])
    page.fill("#json-map", json.dumps(edges))
    page.click("#import")
    page.wait_for_function("() => window.scenarioEditor.view.built.objects.length === 0")
    page.select_option("#camera", "top")
    page.select_option("#tool", "erase")
    near_edge = page.evaluate("""() => {
        const { camera, renderer } = window.scenarioEditor.view;
        camera.updateMatrixWorld();
        const point = camera.position.clone().set(0.95, 0, 0.5).project(camera);
        const box = renderer.domElement.getBoundingClientRect();
        return [box.left + (point.x + 1) / 2 * box.width, box.top + (1 - point.y) / 2 * box.height];
    }""")
    page.mouse.click(*near_edge)
    assert [rect["type"] for rect in page.evaluate(f"() => {doc}.map.terrain")] == ["sand"]
    page.click("#new")

    page.click("#test")
    page.wait_for_function("() => window.scenarioEditor.playtest.state().x !== undefined", timeout=60000)
    start = page.evaluate("() => window.scenarioEditor.playtest.state().x")
    page.locator("#viewport").click()
    page.keyboard.down("KeyD")
    page.wait_for_function(f"() => window.scenarioEditor.playtest.state().x > {start} + 0.3", timeout=30000)
    page.keyboard.up("KeyD")
    page.click("#test")

    page.select_option("#camera", "isometric")
    page.select_option("#builtin", "cazal-streets")
    page.wait_for_function(f"() => {doc}.map.id === 'cazal-streets' && window.scenarioEditor.view.built.objects.length > 10")
    assert not page.evaluate("""() => window.scenarioEditor.view.built.root.children.some(
        node => node.name.startsWith('cazal-ground:'))""")
    page.wait_for_timeout(2000)
    shot(page, "editor")
    page.select_option("#camera", "perspective")
    page.wait_for_timeout(800)
    shot(page, "editor-perspective")
    page.select_option("#builtin", "cazal-sewers")
    page.wait_for_function(f"() => {doc}.map.id === 'cazal-sewers' && window.scenarioEditor.view.built.objects.length > 100")
    assert not page.evaluate("() => window.scenarioEditor.view.built.root.getObjectByName('sewer-ground')")


def sewer_effects(page):
    page.goto(f"{BASE}/explore.html?map=cazal-sewers")
    entered(page, "cazal-sewers")
    page.evaluate("""async () => {
        const { createView } = await import('/js/scenarios3d/view.mjs');
        const { explorationPresentation } = await import('/js/scenarios3d/exploration-presentation.mjs');
        const { loadMap } = await import('/js/scenarios3d/registry.mjs');
        const { segmentHitsBox } = await import('/js/scenarios3d/collision.mjs');
        const { Box3 } = await import('three');
        const view = createView(document.createElement('div'), { presentationFor: explorationPresentation });
        try {
            for (const id of ['cazal-sewers', 'alcantarillado']) {
                await view.show(await loadMap(id));
                view.render(0.016);
                const root = view.built.root;
                const ground = root.getObjectByName('sewer-ground');
                const effects = root.getObjectByName('sewer-effects');
                const grate = root.getObjectByName('sewer-grates');
                const grateWater = root.getObjectByName('sewer-grate-water');
                if (view.scene.background.getHex() !== 0) throw Error('El exterior no es negro');
                if (id === 'alcantarillado') {
                    if (!grate?.isInstancedMesh || grateWater?.count !== 7) throw Error('Faltan rejillas sobre agua');
                } else if (!grate?.isInstancedMesh || grateWater?.count !== 2) throw Error('Faltan rejillas nuevas de Cazal');
                const occluder = view.built.occluders.find(item => item.group.getObjectByName('sewer-vault-rib'));
                const rib = occluder.group.getObjectByName('sewer-vault-rib');
                const tip = new Box3().setFromObject(rib);
                const [x, , z] = tip.getCenter(rib.position.clone()).toArray();
                const y = tip.max.y - 0.03;
                view.built.fade(occluder, segmentHitsBox([x, y + 1, z], [x, y, z], occluder.min, occluder.max));
                if (!rib.material.transparent) throw Error('Nervio sobresaliente sin atenuación');
                if (!ground || !effects?.visible || !view.scene.fog) throw Error('Presentación incompleta: ' + id);
                const fullCounts = effects.children.map(mesh => mesh.count);
                view.setEffects('reduced');
                view.render(0.016);
                const [bubbles, ripples, drips, flies, vapor] = effects.children.map(mesh => mesh.count);
                if (!effects.visible || !bubbles || bubbles >= fullCounts[0] || ripples !== bubbles
                    || drips || flies || !vapor || vapor >= fullCounts[4]) throw Error('Efectos no reducidos: ' + id);
                view.setEffects('off');
                view.render(0.016);
                if (effects.visible || view.scene.fog || !ground.visible) throw Error('Sin efectos: ' + id);
                view.setEffects('full');
                view.render(0.016);
                if (!effects.visible || !view.scene.fog) throw Error('Efectos no restaurados: ' + id);
                if (effects.children.some((mesh, i) => mesh.count !== fullCounts[i])) throw Error('Faltan efectos: ' + id);
                let disposed = false;
                ground.geometry.addEventListener('dispose', () => { disposed = true; });
                view.clear();
                if (!disposed || view.scene.getObjectByName('sewer-effects')) throw Error('Recursos sin liberar: ' + id);
            }
        } finally {
            view.dispose();
        }
    }""")


def mobile(browser, errors):
    context = browser.new_context(viewport={"width": 390, "height": 780}, has_touch=True, is_mobile=True)
    page = context.new_page()
    watch(page, errors)
    page.goto(f"{BASE}/explore.html")
    entered(page, "alveric-office")
    start = state(page)["x"]
    stick = page.locator("#stick").bounding_box()
    page.mouse.move(stick["x"] + stick["width"] / 2, stick["y"] + stick["height"] / 2)
    page.mouse.down()
    page.mouse.move(stick["x"] + stick["width"] * 0.95, stick["y"] + stick["height"] / 2)
    page.wait_for_function(f"() => window.scenarioExplorer.state().x > {start} + 0.3", timeout=30000)
    page.mouse.up()
    page.wait_for_timeout(1000)
    shot(page, "mobile-explore")
    for url in ("explore.html", "map-editor.html"):
        page.goto(f"{BASE}/{url}")
        page.wait_for_timeout(1500)
        assert page.evaluate("() => document.documentElement.scrollWidth <= innerWidth"), url
    shot(page, "mobile-editor")
    context.close()


def rendering_lifecycle(page):
    page.goto(f"{BASE}/map-editor.html")
    page.evaluate("""async () => {
        const { buildMap } = await import('/js/scenarios3d/builder.mjs');
        const { createView } = await import('/js/scenarios3d/view.mjs');
        const { parseMap } = await import('/js/scenarios3d/schema.mjs');
        const { Group } = await import('three');
        const object = x => ({ id: 'crate-' + x, type: 'crate', x, z: 0 });
        const raw = { version: 1, id: 'batch', name: 'Prueba', size: { width: 32, depth: 12 },
            spawns: [{ id: 'a', x: 0, z: 0 }] };
        const map = parseMap(JSON.stringify({ ...raw, objects: [object(1), object(2),
            { ...object(3), occludes: true }, object(4), object(12)] }));
        const built = await buildMap(map, { floor: false, batchProps: true, pickable: new Set([3]) });
        const batches = built.root.children.filter(mesh => mesh.isInstancedMesh);
        if (!batches.length || batches.some(mesh => mesh.count % 2 !== 0)
            || !built.objects[2].children.length || !built.objects[3].children.length
            || !built.objects[4].children.length || built.occluders.length !== 1) {
            throw Error('Agrupación perdió un objeto seleccionable, aislado u oclusor');
        }
        let disposed = 0;
        for (const mesh of batches) mesh.addEventListener('dispose', () => disposed++);
        built.dispose();
        if (disposed !== batches.length) throw Error('Instancias sin liberar');
        const empty = await buildMap(parseMap(JSON.stringify(raw)), { floor: false, batchProps: true });
        if (empty.root.children.length) throw Error('Un mapa vacío produjo lotes');
        empty.dispose();
        const view = createView(document.createElement('div'));
        try {
            view.camera.updateMatrixWorld();
            const near = new Group();
            const far = new Group();
            far.position.set(1000, 0, 0);
            let animated = 0;
            view.animateAmbient([], view.camera, 0.01);
            view.animateAmbient([{ root: near, update: () => animated++ },
                { root: far, update: () => { throw Error('NPC fuera de cámara animado'); } }], view.camera, 0.01);
            if (animated !== 1 || !near.visible || !far.visible) throw Error('Descarte cambió visibilidad');
        } finally {
            view.dispose();
        }
    }""")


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
            for flow in (explore, editor, sewer_effects, switch_party_in_caves, rendering_lifecycle):
                page = browser.new_page(viewport={"width": 1366, "height": 768})
                watch(page, errors)
                flow(page)
                page.close()
            mobile(browser, errors)
            browser.close()
            assert not errors, errors
        print("Escenarios 3D: exploración, colisiones, interacciones, transición, editor, JSON y vista móvil OK")
    finally:
        server.terminate()


if __name__ == "__main__":
    main()
