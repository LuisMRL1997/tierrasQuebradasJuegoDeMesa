"""Fight on the modular scenarios with the real engine, and edit their tactical data."""
import json
import os
import re
import subprocess
import sys
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

from combat_3d import (ACTIVE_3D, CANVAS, CLASSIC, ROOT, URL, create_encounter, import_encounter, pick, point,
                       snapshot, start_3d)

SCENARIO = 'select[aria-label="Escenario de combate"]'
GRID = 'select[aria-label="Cuadrícula táctica"]'
VIEWPORT = ".combat3d-viewport"
CHAPTERS = [("entorno-natural", 0), ("calle-cazal", 1), ("interior", 2), ("fundicion-cazal", 3)]


def shot(page, name):
    folder = os.getenv("TQ_SCENARIO_SCREENSHOTS")
    if folder:
        page.wait_for_timeout(900)
        page.screenshot(path=Path(folder) / f"{name}.png")


def walls_of(page, stage):
    return page.evaluate("""async stage => (await import('/js/data/maps.mjs')).MAPS[stage].walls
        .map(([x, y]) => ({ x, y, ttl: 999 }))""", stage)


def check_units_match(page, game):
    for unit in [*game["party"], *game["enemies"]]:
        if unit["hp"] > 0:
            label = page.locator(f'[data-unit="{unit["id"]}"]')
            expect(label).to_have_attribute("data-tile", f'{unit["x"]},{unit["y"]}')


def check_release(page):
    counts = page.evaluate("""async () => {
        const THREE = await import('three');
        const { createScenery } = await import('/js/combat3d/scenery.mjs');
        const { terrainAt } = await import('/js/scenarios3d/collision.mjs');
        const renderer = new THREE.WebGLRenderer();
        const scene = new THREE.Scene();
        const camera = new THREE.OrthographicCamera(-20, 20, 20, -20, 0.1, 100);
        camera.position.set(5, 30, 5);
        camera.lookAt(5, 0, 5);
        const scenery = createScenery(scene);
        const counts = [];
        for (let round = 0; round < 3; round++) {
            for (const id of ['calle-cazal', 'interior', 'fundicion-cazal', 'entorno-natural',
                'cazal-streets', 'cazal-sewers@camara-serpientes', 'cazal-warehouse', 'cazal-mafia-house@despacho',
                'cazal-rat-caves@madriguera']) {
                await scenery.update(id, 0, [{ x: 2, y: 2 }]);
                renderer.render(scene, camera);
                const expected = {
                    'cazal-streets': 'cazal-ground:',
                    'cazal-sewers@camara-serpientes': 'sewer-ground',
                    'cazal-warehouse': 'interior-arena-floor',
                    'cazal-mafia-house@despacho': 'interior-arena-floor',
                    'cazal-rat-caves@madriguera': 'cave-ground'
                }[id];
                if (expected && !scenery.root.getObjectByProperty('name', expected)) {
                    let found = false;
                    scenery.root.traverse(object => { found ||= object.name.startsWith(expected); });
                    if (!found) throw new Error(`No se encontró el suelo de ${id}`);
                }
                if (id === 'cazal-rat-caves@madriguera') {
                    const pools = scenery.root.getObjectsByProperty('name', 'cave-pool');
                    if (pools.length !== 2) throw new Error('Faltan los charcos de la arena');
                    for (const pool of pools) {
                        const surface = new THREE.Box3().setFromObject(pool);
                        const { x, z } = pool.parent.position;
                        const floor = terrainAt(scenery.current.map, x, z).elevation;
                        if (!(surface.min.y >= floor && surface.max.y > floor && surface.max.y < floor + 0.05)) {
                            throw new Error('El charco no está a ras del suelo de la arena');
                        }
                    }
                }
            }
            counts.push([renderer.info.memory.geometries, renderer.info.memory.textures, scene.children.length]);
        }
        scenery.dispose();
        renderer.render(scene, camera);
        counts.push([renderer.info.memory.geometries, renderer.info.memory.textures, scene.children.length]);
        renderer.dispose();
        return counts;
    }""")
    assert counts[0] == counts[1] == counts[2], counts
    assert counts[3] == [0, 0, 0], counts


def check_cave_water_layers(page):
    page.evaluate("""async () => {
        const THREE = await import('three');
        const { createScenery } = await import('/js/combat3d/scenery.mjs');
        const { createTerrain } = await import('/js/combat3d/board-terrain.mjs');
        const { createUnits } = await import('/js/combat3d/board-units.mjs');
        const { terrainAt } = await import('/js/scenarios3d/collision.mjs');
        const scenery = createScenery(new THREE.Scene());
        const terrain = createTerrain();
        const actors = createUnits(new THREE.Group(), document.createElement('div'));
        const bounds = object => new THREE.Box3().setFromObject(object);
        try {
            const tiles = ['move', 'target'].map((kind, x) => {
                const button = document.createElement('button');
                button.className = kind;
                return { x, y: 0, key: `${x},0`, button };
            });
            terrain.setBoard(tiles, { wallKind: 'pillar' }, { minX: -0.5, maxX: 1.5, minY: -0.5, maxY: 0.5 },
                { themed: true });
            terrain.update(new Map(tiles.map(tile => [tile.key, tile])));
            await actors.sync([{ id: 'hero', name: 'Ada', kind: 'provisional', color: '#ffffff',
                x: 0, y: 0, hp: 5, max: 5 }]);
            const layers = [
                bounds(terrain.grid).min.y,
                ...terrain.group.children.map(tile => bounds(tile).max.y),
                bounds(actors.units.get('hero').base).min.y
            ];
            for (const region of ['bifurcacion', 'raices']) {
                await scenery.update(`cazal-rat-caves@${region}`, 0, []);
                scenery.root.updateWorldMatrix(true, true);
                const pools = scenery.root.getObjectsByProperty('name', 'cave-pool');
                if (pools.length !== 2) throw new Error(`${region}: faltan los charcos`);
                for (const pool of pools) {
                    const { x, z } = pool.parent.position;
                    const elevation = terrainAt(scenery.current.map, x, z).elevation;
                    const floor = scenery.root.localToWorld(new THREE.Vector3(x, elevation, z)).y;
                    const surface = bounds(pool).max.y;
                    if (!(surface > floor && layers.every(height => surface < height))) {
                        throw new Error(`${region}: agua ${surface}, suelo ${floor}, marcas tácticas ${layers}`);
                    }
                }
            }
        } finally {
            scenery.dispose();
            terrain.dispose();
            actors.dispose();
        }
    }""")


def check_fog(page):
    fog = page.evaluate("""async () => {
        const THREE = await import('three');
        const { createScenery } = await import('/js/combat3d/scenery.mjs');
        const scene = new THREE.Scene();
        const scenery = createScenery(scene);
        const seen = [];
        const note = () => seen.push(scene.fog && scene.fog.far > scene.fog.near);
        await scenery.update('auto', 4, []);
        note();
        scenery.setQuality('off');
        note();
        scenery.setQuality('high');
        note();
        await scenery.update('generic', 4, []);
        note();
        scenery.dispose();
        return seen;
    }""")
    assert fog == [True, None, True, None], fog


def combat(page, errors):
    page.goto(CLASSIC)
    base = create_encounter(page)
    # Una prisión espectral del enemigo dejaría al héroe sin destinos de movimiento.
    base["party"][0]["prison62"] = 0
    for name, stage in CHAPTERS:
        game = json.loads(json.dumps(base))
        game.update(stage=stage, walls=walls_of(page, stage))
        # Estados persistentes para ver los efectos dentro del escenario.
        game["party"][0]["shield"] = 3
        game["enemies"][0]["stun"] = 1
        title = f"Escenario {name}"
        import_encounter(page, game, title)
        before = snapshot(page, title)
        rng = page.evaluate("rngCalls")
        start_3d(page)
        expect(page.locator(VIEWPORT)).to_have_attribute("data-scenario", name)
        check_units_match(page, before)
        expect(page.locator(VIEWPORT)).to_have_attribute("data-vfx", re.compile(r":[1-9]\d*$"))
        shot(page, f"combat-{name}")
        assert snapshot(page, title) == before
        assert page.evaluate("rngCalls") == rng, "El escenario consumió azar del juego"

    start_3d(page)
    # Cambiar de escenario, rejilla y cámara no altera la partida.
    for choice in ["generic", "calle-cazal", "interior", "auto"]:
        page.locator(SCENARIO).select_option(choice)
        expected = "fundicion-cazal" if choice == "auto" else choice
        expect(page.locator(VIEWPORT)).to_have_attribute("data-scenario", expected)
        expect(page.locator(CANVAS)).to_have_count(1)
    for grid in ["off", "full"]:
        page.locator(GRID).select_option(grid)
    shot(page, "grid-full-movement")
    destination = point(page.locator(".tile.move:not(.wall)").first)
    pick(page, *destination)
    shot(page, "selected-destination")
    page.get_by_role("button", name="Cancelar", exact=True).click()

    page.locator(SCENARIO).select_option("interior")
    expect(page.locator(VIEWPORT)).to_have_attribute("data-scenario", "interior")
    # Las paredes entre la cámara y el tablero se atenúan.
    page.wait_for_function("+document.querySelector('.combat3d-viewport').dataset.cutaway > 0")
    shot(page, "interior-cutaway")
    page.get_by_role("button", name="Girar a la izquierda").click()
    page.get_by_role("button", name="Girar a la izquierda").click()
    expect(page.locator(VIEWPORT)).to_have_attribute("data-camera", "-90:1.00")
    shot(page, "camera-rotated")
    page.get_by_role("button", name="Enfocar la unidad activa").click()
    expect(page.locator(VIEWPORT)).to_have_attribute("data-camera", "-90:1.80")
    shot(page, "camera-focus")
    box = page.locator(CANVAS).bounding_box()
    hero = page.locator('[data-kind="hero"]').first
    old = hero.evaluate("label => label.style.left")
    page.mouse.move(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)
    page.mouse.down()
    page.mouse.move(box["x"] + box["width"] / 2 + 90, box["y"] + box["height"] / 2, steps=5)
    page.mouse.up()
    page.wait_for_function("old => document.querySelector('[data-kind=hero]').style.left !== old", arg=old)
    expect(page.locator("#battleConfirm")).not_to_be_visible()
    page.get_by_role("button", name="Vista general").click()
    expect(page.locator(VIEWPORT)).to_have_attribute("data-camera", "0:1.00")

    # El capítulo V comparte mapa con «Interior»: cambiar de ambientación rehace luz y atenuación.
    chapter = json.loads(json.dumps(base))
    chapter.update(stage=4, walls=walls_of(page, 4))
    import_encounter(page, chapter, "Escenario pozo")
    start_3d(page)
    for choice in ["auto", "interior", "auto"]:
        page.locator(VIEWPORT).evaluate("viewport => { viewport.dataset.cutaway = ''; }")
        page.locator(SCENARIO).select_option(choice)
        page.wait_for_function("+document.querySelector('.combat3d-viewport').dataset.cutaway > 0")
    import_encounter(page, {**base, "stage": 3, "walls": walls_of(page, 3)}, "Escenario final")
    start_3d(page)

    # Mover y atacar dentro del escenario usa las reglas de siempre.
    title = "Escenario final"
    page.locator(SCENARIO).select_option("auto")
    destination = point(page.locator(".tile.move:not(.wall)").first)
    pick(page, *destination)
    page.get_by_role("button", name="Confirmar", exact=True).click()
    hero_id = snapshot(page, title)["party"][0]["id"]
    expect(page.locator(f'[data-unit="{hero_id}"]')).to_have_attribute(
        "data-tile", f"{destination[0]},{destination[1]}", timeout=10000)
    moved = snapshot(page, title)
    assert (moved["party"][0]["x"], moved["party"][0]["y"]) == destination
    check_units_match(page, moved)

    for width, height, name in [(390, 844, "mobile-portrait"), (844, 390, "mobile-landscape")]:
        page.set_viewport_size({"width": width, "height": height})
        expect(page.locator(ACTIVE_3D)).to_be_visible()
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        toggle = page.get_by_role("button", name="Controles de vista")
        expect(page.locator(GRID)).not_to_be_visible()
        shot(page, name)
        toggle.click()
        expect(toggle).to_have_attribute("aria-expanded", "true")
        for control in page.locator(".combat3d-toolbar :is(select, button)").all():
            bounds = control.bounding_box()
            assert bounds["x"] >= 0 and bounds["x"] + bounds["width"] <= width, bounds
        shot(page, f"{name}-controls")
        toggle.click()
    page.set_viewport_size({"width": 1440, "height": 900})
    expect(page.get_by_role("button", name="Controles de vista")).not_to_be_visible()

    # Si el escenario no carga, se combate en el tablero genérico.
    page.route("**/assets/scenarios/combat/calle-cazal.json", lambda route: route.fulfill(status=404))
    page.locator(SCENARIO).select_option("calle-cazal")
    expect(page.locator(".combat3d-toolbar [role=status]")).to_contain_text("tablero genérico")
    expect(page.locator(VIEWPORT)).to_have_attribute("data-scenario", "generic")
    expect(page.locator(ACTIVE_3D)).to_be_visible()
    page.unroute("**/assets/scenarios/combat/calle-cazal.json")
    page.locator(SCENARIO).select_option("auto")
    check_release(page)
    check_cave_water_layers(page)
    foggy = json.loads((ROOT / "assets/scenarios/combat/interior.json").read_text())
    foggy["combat"]["variants"]["pozo"]["atmosphere"]["effects"] = ["fog"]
    page.route("**/assets/scenarios/combat/interior.json", lambda route: route.fulfill(json=foggy))
    check_fog(page)
    page.unroute("**/assets/scenarios/combat/interior.json")
    assert not errors, errors


def editor(page):
    page.goto(f"{URL}/map-editor.html")
    text = (ROOT / "assets/scenarios/combat/calle-cazal.json").read_text()
    page.fill("#json-map", text)
    page.click("#import")
    expect(page.locator("#combat-issues")).to_contain_text("Configuración coherente.")
    page.wait_for_timeout(500)
    shot(page, "editor-tactical")
    page.check("#combat-preview")
    page.wait_for_timeout(2000)
    shot(page, "editor-preview")
    page.uncheck("#combat-preview")
    page.fill("#combat-variant-name", "bruma")
    page.click("#combat-save-variant")
    count = "scenarioEditor.doc.map.combat.obstacles.length"
    before = page.evaluate(count)
    page.select_option("#camera", "top")
    page.select_option("#tool", "combatObstacle")
    page.select_option("#resource", "barrel")
    # Centro de la vista: esquina compartida de las casillas centrales; el desplazamiento entra en una.
    box = page.locator("#viewport canvas").bounding_box()
    centre = (box["x"] + box["width"] / 2 + 6, box["y"] + box["height"] / 2 + 6)
    page.mouse.click(*centre)
    assert page.evaluate(count) == before + 1
    page.mouse.click(*centre)
    assert page.evaluate(count) == before
    page.click("#export")
    exported = json.loads(page.input_value("#json-map"))
    assert "bruma" in exported["combat"]["variants"]
    page.click("#combat-remove")
    assert page.evaluate("scenarioEditor.doc.map.combat") is None
    page.select_option("#tool", "combatRegion")
    page.mouse.click(box["x"] + box["width"] / 2 - 60, box["y"] + box["height"] / 2 - 60)
    assert page.evaluate("scenarioEditor.doc.map.combat.region.columns") == 10


def variant_without_effects(page):
    plain = {"version": 1, "id": "claro", "name": "Claro", "size": {"width": 12, "depth": 12},
             "spawns": [{"id": "a", "x": 0, "z": 0}],
             "combat": {"region": {"x": -5, "z": -5, "columns": 10, "rows": 10}}}
    page.fill("#json-map", json.dumps(plain))
    page.click("#import")
    page.fill("#combat-variant-name", "despejado")
    page.click("#combat-save-variant")
    assert page.evaluate("scenarioEditor.doc.map.combat.variants.despejado.atmosphere.effects") == []


def watch(page):
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    return errors


if __name__ == "__main__":
    with subprocess.Popen([sys.executable, "-u", "servir.py"], cwd=ROOT, stdout=subprocess.PIPE,
                          stderr=subprocess.DEVNULL, text=True) as server:
        try:
            assert "127.0.0.1:8000" in server.stdout.readline(), "servir.py no arrancó"
            with sync_playwright() as playwright:
                browser = playwright.chromium.launch(channel=os.getenv("PW_CHANNEL"),
                                                     args=["--enable-unsafe-swiftshader"])
                page = browser.new_page(viewport={"width": 1440, "height": 900})
                errors = watch(page)
                page.add_init_script(r"""crypto.getRandomValues = values => { values.fill(431); return values; };
                  let seed=431; window.rngCalls=0;
                  const nativeRandom = Math.random;
                  Math.random = () => {
                    if (new Error().stack.split('\n')[2]?.includes('three@0.170.0')) return nativeRandom();
                    window.rngCalls++;
                    return ((seed = Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
                  }""")
                combat(page, errors)
                edit = browser.new_page(viewport={"width": 1440, "height": 900})
                edit_errors = watch(edit)
                editor(edit)
                variant_without_effects(edit)
                assert not edit_errors, edit_errors
                browser.close()
        finally:
            server.terminate()
    print("Combate en escenarios: ambientaciones, cámara, cuadrícula, respaldo, liberación y editor OK")
