"""Exploración libre y combate sobre el mismo escenario. Launches servir.py itself."""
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
CAMPAIGNS = "Object.keys(localStorage).filter(key => key.startsWith('tq:campaign:')).length"

SEED_CAMPAIGN = """async () => {
  const { createCommandSession } = await import('./js/engine/command-session.mjs');
  const { DEMO_HEROES } = await import('./js/exploration/party-members.mjs');
  const { SaveRepository } = await import('./js/storage/saves.mjs');
  const session = createCommandSession();
  const result = session.dispatch({ type: 'game.create', party: DEMO_HEROES.slice(0, 1).map(hero => ({ ...hero })) });
  if (!result.ok) throw new Error(result.code);
  new SaveRepository(window.localStorage).write('prueba', result.snapshot, 'Grupo de prueba');
}"""


def shot(page, name):
    if SHOTS:
        Path(SHOTS).mkdir(parents=True, exist_ok=True)
        page.screenshot(path=str(Path(SHOTS) / f"{name}.png"))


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
    entered(page, "albrecht-office")
    assert [item["id"] for item in story(page)["participants"]] == ["p1", "p2", "p3"]
    page.wait_for_timeout(1500)
    shot(page, "01-oficina")
    place(page, 1.4, -0.9, "hablar-albrecht")
    page.keyboard.press("KeyE")
    dialog = page.locator("#dialog")
    expect(dialog).to_contain_text("desaparecido un niño")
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


def battle(page):
    saved = page.evaluate(CAMPAIGNS)
    page.evaluate("() => { window.heard = [];"
                  " for (const type of ['combatStart', 'combatEnd']) window.scenarioEvents.on(type, () => window.heard.push(type)); }")
    page.evaluate("() => window.scenarioExplorer.teleport(2.2, 1.4)")
    page.wait_for_function("() => window.scenarioExplorer.state().grid > 0")
    origin = story(page)["combat"]["returnTo"]
    page.wait_for_timeout(1100)
    shot(page, "07-transicion-combate")
    page.wait_for_selector("iframe.combat-frame.is-ready", timeout=60000)
    frame = page.frame_locator("iframe.combat-frame")
    inner = page.query_selector("iframe.combat-frame").content_frame()
    inner.wait_for_function("() => window.tqExploreCombat.snapshot?.().phase === 'battle'", timeout=60000)
    expect(frame.locator(".combat3d-viewport canvas")).to_be_visible(timeout=60000)
    combat = inner.evaluate("() => window.tqExploreCombat.snapshot()")
    assert combat["practice"] and len(combat["party"]) == 3 and combat["walls"]
    walls = {(wall["x"], wall["y"]) for wall in combat["walls"]}
    units = [(unit["x"], unit["y"]) for unit in combat["party"] + combat["enemies"]]
    assert len(set(units)) == len(units) and not walls & set(units), units
    assert inner.evaluate("() => document.documentElement.dataset.combatScenario") == "cazal-streets"
    page.wait_for_timeout(5000)
    shot(page, "08-combate-en-la-calle")
    # Fuerza el desenlace por las reglas del motor: la prueba cubre el regreso, no la partida.
    inner.evaluate("() => window.tqExploreCombat.finishForTest()")
    frame.get_by_role("button", name="Volver a explorar").click(timeout=30000)
    page.wait_for_selector("iframe.combat-frame", state="detached")
    page.wait_for_function("() => !window.scenarioExplorer.state().fighting")
    after = story(page)
    assert after["combat"] is None and after["encounters"] == ["acecho-cazal"], after
    assert state(page)["grid"] == 0
    for place_ in origin:
        now = next(item for item in after["participants"] if item["id"] == place_["id"])
        assert abs(now["x"] - place_["x"]) < 0.8 and abs(now["z"] - place_["z"]) < 0.8, (now, place_)
    assert page.evaluate("() => window.heard") == ["combatStart", "combatEnd"]
    assert page.evaluate(CAMPAIGNS) == saved
    page.wait_for_timeout(800)
    shot(page, "09-regreso-exploracion")
    # El progreso y la posición sobreviven a recargar la página.
    page.reload()
    entered(page, "cazal-streets")
    again = story(page)
    assert again["encounters"] == ["acecho-cazal"] and again["quests"] and again["items"]
    switch_party(page, again)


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
    page.select_option("#map-select", "shipwreck-beach")
    entered(page, "shipwreck-beach")
    place(page, 2, 4.8, "huellas")
    page.keyboard.press("KeyE")
    page.locator("#dialog").get_by_role("button", name="Enfrentarse a quien sea.").click()
    page.wait_for_selector("iframe.combat-frame.is-ready", timeout=60000)
    frame = page.frame_locator("iframe.combat-frame")
    frame.get_by_role("button", name="Abandonar combate").click(timeout=60000)
    page.wait_for_selector("iframe.combat-frame", state="detached")
    assert "saqueadores-playa" not in story(page)["encounters"]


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
            battle(page)
            others(page)
            mobile(browser, errors)
            browser.close()
            assert not errors, errors
    finally:
        server.terminate()
    print("Exploración: movimiento, diálogos, misión, pistas, combate en la calle, regreso, escenarios y móvil OK")


if __name__ == "__main__":
    main()
