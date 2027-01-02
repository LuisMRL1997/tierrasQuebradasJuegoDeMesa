"""Exploración libre y combate sobre el mismo escenario. Launches servir.py itself."""
import os
import re
import subprocess
import sys
import time
from pathlib import Path
from urllib.request import urlopen

from playwright.sync_api import TimeoutError, expect, sync_playwright

ROOT = Path(__file__).resolve().parents[2]
BASE = "http://127.0.0.1:8000"
SHOTS = os.getenv("TQ_SCENARIO_SCREENSHOTS")
NEW_SHOTS = os.getenv("TQ_PHASE9E1_SCREENSHOTS")

SEED_CAMPAIGN = """async ({ slot = 'prueba', size = 1, stage = 0 } = {}) => {
  const { createCommandSession } = await import('./js/engine/command-session.mjs');
  const { DEMO_HEROES } = await import('./js/exploration/party-members.mjs');
  const { SaveRepository } = await import('./js/storage/saves.mjs');
  const session = createCommandSession();
  const result = session.dispatch({ type: 'game.create', party: DEMO_HEROES.slice(0, size).map(hero => ({ ...hero })) });
  if (!result.ok) throw new Error(result.code);
  new SaveRepository(window.localStorage).write(slot, { ...result.snapshot, stage }, 'Grupo de prueba');
}"""


def shot(page, name):
    if SHOTS:
        Path(SHOTS).mkdir(parents=True, exist_ok=True)
        page.screenshot(path=str(Path(SHOTS) / f"{name}.png"))


def evidence(page, name):
    if NEW_SHOTS:
        Path(NEW_SHOTS).mkdir(parents=True, exist_ok=True)
        page.screenshot(path=str(Path(NEW_SHOTS) / f"{name}.png"))


def campaign(page):
    return page.evaluate("() => JSON.parse(localStorage.getItem('tq:campaign:exploracion-demo'))?.game ?? null")


def combat_frame(page):
    page.wait_for_selector("iframe.combat-frame.is-ready", timeout=60000)
    inner = page.query_selector("iframe.combat-frame").content_frame()
    inner.wait_for_function("() => window.tqExploreCombat.snapshot?.().phase === 'battle'", timeout=60000)
    return inner


def win(page, inner):
    inner.evaluate("() => window.tqExploreCombat.finishForTest()")
    # Sin pasar por el refugio: los resultados aparecen sobre el escenario.
    page.wait_for_selector("iframe.combat-frame", state="detached", timeout=30000)
    page.wait_for_function("() => !window.scenarioExplorer.state().fighting")
    results = page.locator("#results")
    expect(results).to_contain_text("Experiencia: +100 para cada personaje")
    expect(results).to_contain_text("al fondo común")
    evidence(page, "01-resultados")
    loot = results.locator("select[data-loot]")
    if loot.count():
        loot.first.select_option("p1")
        expect(loot.first).to_be_disabled()
        evidence(page, "02-botin-asignado")
    results.get_by_role("button", name="Volver a explorar").click()
    expect(results).to_be_hidden()
    assert all(entry["seen"] for entry in campaign(page)["spoils"].values())


def panel(page):
    page.wait_for_selector("iframe.manage-frame.is-ready", timeout=60000)
    return page.frame_locator("iframe.manage-frame")


def close_panel(page, frame):
    frame.get_by_role("button", name="Volver a explorar").click()
    page.wait_for_selector("iframe.manage-frame", state="detached")


def management(page):
    button = page.locator("#manage")
    expect(button).to_have_class("pending")
    evidence(page, "03-exploracion-aviso")
    button.click()
    frame = panel(page)
    tabs = frame.get_by_role("tab")
    expect(tabs).to_have_count(8)
    for chrome in ("#console > header", "#controls"):
        expect(frame.locator(chrome)).to_be_hidden()
    for index, key in enumerate(("gear", "stats", "known", "learn", "talents", "traits", "relics", "inventory")):
        tabs.nth(index).click()
        expect(tabs.nth(index)).to_have_attribute("aria-selected", "true")
        expect(frame.locator("#campbody section").first).to_be_visible()
        page.wait_for_timeout(200)
        evidence(page, f"04-escritorio-{index + 1}-{key}")
        if key == "gear":
            # Las mejoras del refugio, con su misma disponibilidad.
            expect(frame.locator("[data-gearup]")).to_have_count(2)
    before = campaign(page)["party"][0]
    tabs.nth(1).click()
    frame.locator("#manage-character").select_option("p0")
    frame.locator("[data-up='p0,0']").click()
    after = campaign(page)["party"][0]
    assert after["upgrade"] == before["upgrade"] - 1 and after["attrs"][0] == before["attrs"][0] + 1
    frame.locator("#manage-character").select_option("p1")
    expect(frame.locator("[data-up='p1,0']")).to_be_visible()
    stored = campaign(page)["exploration"]
    close_panel(page, frame)
    assert campaign(page)["exploration"]["participants"] == stored["participants"]

    # El comerciante está en la calle; no hay tienda en el panel.
    page.evaluate("() => window.scenarioExplorer.teleport(8, -0.6)")
    page.wait_for_function("() => !document.querySelector('#action').hidden")
    page.keyboard.press("KeyE")
    page.locator("#dialog").get_by_role("button", name="Ver la mercancía").click()
    frame = panel(page)
    gold = campaign(page)["gold"]
    frame.locator("#buyFor").select_option("p1")
    frame.locator("[data-buy='item,bread']").click()
    assert campaign(page)["gold"] < gold
    evidence(page, "05-comerciante")
    close_panel(page, frame)


def resting(page):
    page.select_option("#map-select", "alveric-office")
    entered(page, "alveric-office")
    place(page, -3, 2.4, "descanso")
    page.keyboard.press("KeyE")
    page.locator("#dialog").get_by_role("button", name="Descansar y reponer fuerzas").click()
    page.wait_for_function("() => document.querySelector('#status').textContent.includes('descansa')")
    assert all(unit["hp"] > 0 for unit in campaign(page)["party"])
    expect(page.locator("#journal")).not_to_contain_text("Caídos")
    page.keyboard.press("Escape")
    page.select_option("#map-select", "cazal-streets")
    entered(page, "cazal-streets")


def state(page):
    return page.evaluate("() => window.scenarioExplorer.state()")


def entered(page, name):
    page.wait_for_function(
        f"() => window.scenarioExplorer?.state().map === '{name}' && !window.scenarioExplorer.state().busy",
        timeout=60000)


def place(page, x, z, trigger):
    page.evaluate(f"() => window.scenarioExplorer.teleport({x}, {z})")
    page.wait_for_function(f"() => window.scenarioExplorer.state().trigger === '{trigger}'")


def story(page):
    return page.evaluate("() => window.scenarioExplorer.story")


def office(page):
    page.goto(f"{BASE}/explore.html")
    entered(page, "alveric-office")
    assert [item["id"] for item in story(page)["participants"]] == ["p1", "p2", "p3"]
    page.wait_for_timeout(1500)
    shot(page, "01-oficina")
    place(page, 1.4, -0.9, "hablar-alveric")
    page.keyboard.press("KeyE")
    dialog = page.locator("#dialog")
    expect(dialog).to_contain_text("un niño ha sido secuestrado")
    shot(page, "02-oficina-dialogo")
    dialog.get_by_role("button", name="Aceptamos el encargo.").click()
    assert story(page)["quests"] == {"nino-desaparecido": "accepted"}
    expect(page.locator("#journal")).to_contain_text("nino desaparecido (aceptada)")
    shot(page, "03-oficina-mision")
    dialog.get_by_role("button", name="En marcha.").click()
    expect(dialog).to_be_hidden()
    place(page, 0, 3.2, "puerta-calle")
    page.keyboard.press("KeyE")
    entered(page, "cazal-streets")


def streets(page):
    page.wait_for_timeout(1500)
    shot(page, "04-cazal-calle")
    # Clic sobre el suelo y giro de cámara.
    before = state(page)
    box = page.locator("#viewport canvas").bounding_box()
    page.mouse.click(box["x"] + box["width"] * 0.62, box["y"] + box["height"] * 0.62)
    page.wait_for_function(f"() => Math.hypot(window.scenarioExplorer.state().x - {before['x']},"
                           f" window.scenarioExplorer.state().z - {before['z']}) > 0.3")
    page.click("#rotate-right")
    assert state(page)["yaw"] > 0
    page.click("#rotate-left")
    # Tab sigue recorriendo los controles; C cambia de personaje.
    page.focus("#rotate-left")
    page.keyboard.press("Tab")
    assert page.evaluate("() => document.activeElement.id") == "rotate-right"
    assert story(page)["controlled"] == "p1"
    page.evaluate("() => document.activeElement.blur()")
    page.keyboard.press("Tab")
    assert page.evaluate("() => document.activeElement !== document.body")
    assert story(page)["controlled"] == "p1"
    page.keyboard.press("KeyC")
    assert story(page)["controlled"] == "p2"
    page.evaluate("() => document.activeElement.blur()")
    place(page, -5.5, -0.8, "obrera")
    page.keyboard.press("KeyE")
    page.locator("#dialog").get_by_role("button", name="Buscamos a un niño.").click()
    expect(page.locator("#dialog")).to_contain_text("junto a las cajas")
    shot(page, "05-cazal-npc")
    page.keyboard.press("Escape")
    place(page, -5, 2.2, "nota-barriles")
    assert "cazal-streets/nota-barriles" in story(page)["discovered"]
    page.keyboard.press("KeyE")
    expect(page.locator("#dialog")).to_contain_text("hollín")
    page.wait_for_timeout(600)
    shot(page, "06-cazal-pista")
    assert story(page)["items"] == ["nota-con-hollin"]
    page.keyboard.press("Escape")


def walking(page):
    # Una ruta larga rodea lo que haya en medio; al pulsar un objeto se acerca y lo usa.
    page.evaluate("() => window.scenarioExplorer.teleport(-6, 2)")
    page.evaluate("() => window.scenarioExplorer.walkTo({ x: -2.6, z: -3 })")
    page.wait_for_function("() => !document.querySelector('#dialog').hidden", timeout=30000)
    assert "cazal-streets/bando" in story(page)["used"]
    page.wait_for_timeout(1500)
    spots = [(item["x"], item["z"]) for item in story(page)["participants"]]
    assert all(((a - c) ** 2 + (b - d) ** 2) ** 0.5 > 0.4
               for i, (a, b) in enumerate(spots) for c, d in spots[i + 1:]), spots
    page.keyboard.press("Escape")


def battle(page):
    assert campaign(page) is None
    page.evaluate("() => { window.heard = [];"
                  " for (const type of ['combatStart', 'combatEnd']) window.scenarioEvents.on(type, () => window.heard.push(type)); }")
    page.evaluate("() => window.scenarioExplorer.teleport(2.2, 1.4)")
    page.wait_for_function("() => window.scenarioExplorer.state().grid > 0")
    origin = story(page)["combat"]["returnTo"]
    page.wait_for_timeout(1100)
    shot(page, "01-transicion-combate")
    inner = combat_frame(page)
    frame = page.frame_locator("iframe.combat-frame")
    expect(frame.locator(".combat3d-viewport canvas")).to_be_visible(timeout=60000)
    combat = inner.evaluate("() => window.tqExploreCombat.snapshot()")
    assert not combat.get("practice") and len(combat["party"]) == 3 and combat["walls"]
    walls = {(wall["x"], wall["y"]) for wall in combat["walls"]}
    units = [(unit["x"], unit["y"]) for unit in combat["party"] + combat["enemies"]]
    assert len(set(units)) == len(units) and not walls & set(units), units
    assert inner.evaluate("() => document.documentElement.dataset.combatScenario") == "cazal-streets"
    page.wait_for_timeout(5000)
    shot(page, "02-combate-en-la-calle")

    # Recargar no revierte el combate: se retoma el mismo encuentro de la campaña.
    encounter = campaign(page)["encounterId"]
    page.reload()
    inner = combat_frame(page)
    assert campaign(page)["encounterId"] == encounter and story(page)["combat"]["encounterId"] == encounter

    # Un consumible usado y una baja, anotados en el motor antes del último golpe.
    bread = inner.evaluate("() => window.tqExploreCombat.consumeForTest()")
    win(page, inner)
    game = campaign(page)
    assert game["phase"] == "victory" and game["gold"] >= 24 + 18, game["gold"]
    assert all(unit["level"] == 2 for unit in game["party"])
    # La baja se levanta con la salud completa; lo consumido no vuelve.
    assert game["party"][2]["hp"] > 0 and game["party"][0]["inventory"].get("bread", 0) == bread
    after = story(page)
    assert after["combat"] is None and after["encounters"] == ["acecho-cazal"], after
    assert game["exploration"]["encounters"] == ["acecho-cazal"]
    assert state(page)["grid"] == 0 and after["controlled"] != "p3"
    moved = [abs(now["x"] - old["x"]) + abs(now["z"] - old["z"])
             for now in after["participants"] for old in origin if now["id"] == old["id"]]
    assert max(moved) > 0.5, moved
    expect(page.locator("#journal")).not_to_contain_text("Caídos")
    page.wait_for_timeout(1800)
    shot(page, "03-consecuencias")
    # El progreso, la posición y las recompensas sobreviven a recargar, sin repetirse.
    page.reload()
    entered(page, "cazal-streets")
    again = story(page)
    assert again["encounters"] == ["acecho-cazal"] and again["quests"] and again["items"]
    assert again["visited"] == ["alveric-office", "cazal-streets"]
    assert campaign(page)["gold"] == game["gold"] and not page.query_selector("iframe.combat-frame")
    # Los resultados ya vistos no reaparecen ni se conceden otra vez.
    expect(page.locator("#results")).to_be_hidden()
    assert campaign(page)["spoils"] == game["spoils"]
    for saved, now in zip(after["participants"], again["participants"]):
        assert abs(saved["x"] - now["x"]) < 0.8 and abs(saved["z"] - now["z"]) < 0.8, (saved, now)
    game = campaign(page)
    management(page)
    resting(page)
    game = campaign(page)
    again = story(page)
    switch_party(page, again)
    return game


def continuation(page, first):
    def approach_beach():
        if state(page)["map"] != "shipwreck-beach":
            page.select_option("#map-select", "shipwreck-beach")
            entered(page, "shipwreck-beach")
        place(page, 2, 4.8, "huellas")
        page.keyboard.press("KeyE")
        page.locator("#dialog").get_by_role("button", name="Enfrentarse a quien sea.").click()

    page.goto(f"{BASE}/index.html")
    # «Campaña» vuelve al escenario guardado sin perder la exploración.
    stored = campaign(page)["exploration"]
    page.get_by_role("button", name="En solitario").click()
    page.get_by_role("button", name="Archivo por turnos").click()
    page.get_by_role("button", name="Continuar última expedición").click()
    page.wait_for_url("**/explore.html?group=*")
    page.wait_for_timeout(1000)
    shot(page, "04-campana-retomada")
    assert campaign(page)["exploration"] == stored
    page.goto(f"{BASE}/explore.html?map=shipwreck-beach")
    entered(page, "shipwreck-beach")
    approach_beach()
    combat_frame(page)
    assert campaign(page)["stage"] == 1
    page.frame_locator("iframe.combat-frame").get_by_role("button", name="Salir (el combate queda guardado)").click()
    page.wait_for_url("**/index.html")
    assert campaign(page)["phase"] == "battle"
    # Si el combate no llega a cargar, sigue enlazado y se retoma en la siguiente recarga.
    broken = "**/explore-combat.html"
    page.route(broken, lambda route: route.fulfill(status=200, content_type="text/html", body="<p>caído</p>"))
    page.goto(f"{BASE}/explore.html")
    expect(page.locator("#dialog")).to_contain_text("sigue pendiente", timeout=60000)
    assert story(page)["combat"]["encounterId"] == campaign(page)["encounterId"]
    assert campaign(page)["exploration"]["combat"]["encounterId"] == campaign(page)["encounterId"]
    page.unroute(broken)
    page.reload()
    win(page, combat_frame(page))
    game = campaign(page)
    assert game["stage"] == 1 and game["phase"] == "victory" and game["gold"] > first["gold"]
    assert story(page)["encounters"] == ["acecho-cazal", "saqueadores-playa"]
    page.wait_for_timeout(1500)
    shot(page, "05-segundo-encuentro")
    # Al tercer nivel el grupo elige un rasgo desde el panel.
    page.locator("#manage").click()
    frame = panel(page)
    frame.get_by_role("tab", name="Rasgos").click()
    evidence(page, "07-rasgo-pendiente")
    frame.locator("[data-trait-choice]").first.click()
    expect(frame.locator("[data-trait-choice]")).to_have_count(0)
    assert campaign(page)["traitChoices"] == [] and len(campaign(page)["traits"]) == 1
    close_panel(page, frame)


def switch_party(page, demo):
    # Cada grupo conserva su aventura al alternar entre ellos.
    page.evaluate(SEED_CAMPAIGN)
    page.reload()
    entered(page, "cazal-streets")
    page.select_option("#party-select", "prueba")
    page.wait_for_function("() => window.scenarioExplorer.story?.participants.length === 1")
    assert story(page)["encounters"] == [] and story(page)["items"] == []
    page.select_option("#party-select", "demo")
    page.wait_for_function("() => window.scenarioExplorer.story?.participants.length === 3")
    for key in ("encounters", "quests", "items"):
        assert story(page)[key] == demo[key], (key, story(page)[key])


def others(page):
    for index, (name, spot) in enumerate(
            (("academy-classroom", (-2, 0)), ("shipwreck-beach", (-2, -1)), ("desert-outpost", (4, 1))), 10):
        page.select_option("#map-select", name)
        entered(page, name)
        page.evaluate(f"() => window.scenarioExplorer.teleport({spot[0]}, {spot[1]})")
        page.wait_for_timeout(1500)
        shot(page, f"{index}-{name}")


def mobile(browser, errors):
    page = browser.new_page(viewport={"width": 390, "height": 780}, has_touch=True, is_mobile=True)
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(f"{BASE}/explore.html?map=cazal-streets")
    entered(page, "cazal-streets")
    before = state(page)
    box = page.locator("#stick").bounding_box()
    page.mouse.move(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)
    page.mouse.down()
    page.mouse.move(box["x"] + box["width"] * 0.95, box["y"] + box["height"] / 2)
    page.wait_for_function(f"() => Math.abs(window.scenarioExplorer.state().x - {before['x']}) > 0.3")
    page.mouse.up()
    assert page.evaluate("() => document.documentElement.scrollWidth <= window.innerWidth")
    shot(page, "13-movil")
    page.tap("#manage")
    frame = panel(page)
    tabs = frame.get_by_role("tab")
    for index in (0, 1, 3, 7):
        tabs.nth(index).tap()
        page.wait_for_timeout(200)
        evidence(page, f"06-movil-{index + 1}")
        assert page.query_selector("iframe.manage-frame").content_frame().evaluate(
            "() => document.querySelector('#console').scrollWidth <= window.innerWidth"), index
    close_panel(page, frame)
    page.close()


def mobile_victories(browser, errors):
    for name, encounter, spot in (
            ("cazal-streets", "acecho-cazal", (2.2, 1.4)),
            ("cazal-sewers", "serpientes", (-14, 2)),
            ("cazal-warehouse", "banda-almacen", (0, 0))):
        page = browser.new_page(viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=True)
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.goto(f"{BASE}/explore.html?map={name}")
        entered(page, name)
        if name == "cazal-warehouse":
            page.evaluate(SEED_CAMPAIGN, {"slot": "exploracion-demo", "size": 3, "stage": 1})
            page.reload()
            entered(page, name)
        page.evaluate("([x, z]) => window.scenarioExplorer.teleport(x, z)", spot)
        inner = combat_frame(page)
        expect(inner.locator(".combat3d-viewport canvas")).to_be_visible(timeout=60000)
        page.wait_for_function("() => window.scenarioExplorer.state().renderMode === 'covered'")
        frames = state(page)["renderedFrames"]
        # El tablero de combate no debe dibujar también el escenario que queda debajo.
        page.evaluate("() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))")
        assert state(page)["renderedFrames"] == frames
        inner.evaluate("() => window.tqExploreCombat.finishForTest()")
        expect(page.locator("iframe.combat-frame")).to_have_count(0, timeout=30000)
        expect(page.locator("#results")).to_be_visible()
        page.locator("#results").get_by_role("button", name="Volver a explorar").tap()
        expect(page.locator("#results")).to_be_hidden()
        assert encounter in story(page)["encounters"]
        before = state(page)
        assert not before["fighting"] and not before["busy"]
        touch = page.context.new_cdp_session(page)
        box = page.locator("#stick").bounding_box()
        for fraction, direction in ((.95, "derecha"), (.05, "izquierda")):
            touch.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [
                {"x": box["x"] + box["width"] * fraction, "y": box["y"] + box["height"] / 2}]})
            try:
                page.wait_for_function(
                    "({x,z}) => Math.hypot(window.scenarioExplorer.state().x-x, window.scenarioExplorer.state().z-z) > .2",
                    arg=before, timeout=1800)
                break
            except TimeoutError:
                if direction == "izquierda":
                    raise
            finally:
                touch.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
        page.locator("#manage").tap()
        panel(page).get_by_role("button", name="Volver a explorar").tap()
        expect(page.locator("iframe.manage-frame")).to_have_count(0)
        page.close()


def main():
    server = subprocess.Popen([sys.executable, "servir.py"], cwd=ROOT,
                              stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        for _ in range(50):
            try:
                urlopen(BASE, timeout=1)
                break
            except OSError:
                time.sleep(0.2)
        with sync_playwright() as playwright:
            channel = os.getenv("PW_CHANNEL")
            browser = playwright.chromium.launch(channel=channel, args=["--enable-unsafe-swiftshader"])
            page = browser.new_page(viewport={"width": 1280, "height": 800})
            errors = []
            page.on("pageerror", lambda error: errors.append(str(error)))
            page.on("console", lambda message: errors.append(message.text) if message.type == "error" else None)
            office(page)
            streets(page)
            walking(page)
            first = battle(page)
            others(page)
            continuation(page, first)
            mobile(browser, errors)
            mobile_victories(browser, errors)
            browser.close()
            assert not errors, errors
    finally:
        server.terminate()
    print("Exploración: movimiento, diálogos, misión, pistas, combate en la calle, regreso, escenarios y móvil OK")


if __name__ == "__main__":
    main()
