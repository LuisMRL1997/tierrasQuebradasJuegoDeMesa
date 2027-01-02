"""«Campaña» desde el menú: creador, oficina de Alveric, reanudar, victoria, Game Over. Launches servir.py itself."""
import os
import subprocess
import sys
import time
from pathlib import Path
from urllib.request import urlopen

from playwright.sync_api import expect, sync_playwright

from exploration import combat_frame, entered, place, story

ROOT = Path(__file__).resolve().parents[2]
BASE = "http://127.0.0.1:8000"
HEROES = ("Nara", "Iria", "Teo")
SHOTS = os.getenv("TQ_CAMPAIGN_SCREENSHOTS")
SAVED = """() => {
  const key = Object.keys(localStorage).find(item => item.startsWith('tq:campaign:'));
  return key ? { id: key.slice('tq:campaign:'.length), ...JSON.parse(localStorage.getItem(key)).game } : null;
}"""


def shot(page, name):
    if SHOTS:
        Path(SHOTS).mkdir(parents=True, exist_ok=True)
        page.screenshot(path=str(Path(SHOTS) / f"{name}.png"))


def saved(page):
    return page.evaluate(SAVED)


def open_campaigns(page):
    page.goto(f"{BASE}/index.html")
    page.get_by_role("button", name="En solitario").click()
    page.get_by_role("button", name="Archivo por turnos").click()
    page.wait_for_selector("#newGame")


def create(page):
    open_campaigns(page)
    page.click("#newGame")
    # Creador completo: identidad, atributos, habilidad, talento, equipo y revisión.
    # Tres héroes: uno solo puede caer antes de actuar.
    for index, name in enumerate(HEROES):
        if index:
            page.click("#addHero")
        page.fill("#heroName", name)
        forward = page.get_by_role("button", name="Siguiente paso →")
        forward.click()
        for _ in range(5):
            page.locator(f'[data-alloc="{index},0,1"]').click()
        forward.click()
        page.locator("[data-wisdom]:enabled").first.click()
        forward.click()
        page.locator("[data-talent]").first.click()
        forward.click()
        forward.click()
    page.locator("#start").click()
    page.wait_for_url("**/explore.html?group=*")
    entered(page, "alveric-office")


def mission(page):
    game = saved(page)
    assert [hero["name"] for hero in game["party"]] == list(HEROES) and game["stage"] == 0
    place(page, 1.4, -0.9, "hablar-alveric")
    page.keyboard.press("KeyE")
    dialog = page.locator("#dialog")
    expect(dialog).to_contain_text("un niño ha sido secuestrado")
    shot(page, "01-oficina-alveric")
    dialog.get_by_role("button", name="Aceptamos el encargo.").click()
    dialog.get_by_role("button", name="En marcha.").click()
    place(page, 0, 3.2, "puerta-calle")
    page.keyboard.press("KeyE")
    entered(page, "cazal-streets")


def resume(page):
    before = story(page)
    open_campaigns(page)
    page.get_by_role("button", name="Continuar partida").click()
    page.wait_for_url("**/explore.html?group=*")
    entered(page, "cazal-streets")
    again = story(page)
    assert again["quests"] == {"nino-desaparecido": "accepted"}
    for old, now in zip(before["participants"], again["participants"]):
        assert abs(old["x"] - now["x"]) < 0.8 and abs(old["z"] - now["z"]) < 0.8, (old, now)


def victory(page):
    page.evaluate("() => window.scenarioExplorer.teleport(2.2, 1.4)")
    inner = combat_frame(page)
    frame = page.frame_locator("iframe.combat-frame")
    expect(frame.locator(".combat3d-viewport canvas")).to_be_visible(timeout=60000)
    # Cada barra lleva el color de la franja que le toca a sus PS.
    meters = frame.locator(".combat3d-label meter")
    bars = meters.evaluate_all(
        "nodes => nodes.map(node => [node.value, node.max, node.style.getPropertyValue('--health-color')])")
    for hp, top, color in bars:
        expected = "#2f9bff" if hp >= top else "#39e75f" if hp > top / 2 else "#ffd426" if hp > top / 4 else "#ff3b30"
        assert color == expected, bars
    assert any(color == "#2f9bff" for *_, color in bars), bars
    print("barras", bars)
    page.wait_for_timeout(3000)
    shot(page, "02-barras-completas")
    inner.evaluate("() => window.tqExploreCombat.finishForTest()")
    page.wait_for_selector("iframe.combat-frame", state="detached", timeout=30000)
    results = page.locator("#results")
    expect(results).to_contain_text("Experiencia")
    shot(page, "03-resultados")
    results.get_by_role("button", name="Volver a explorar").click()
    # El informe se marca como visto en el evento close del diálogo, que llega después del clic.
    page.wait_for_function(f"() => Object.values(({SAVED})().spoils).every(entry => entry.seen)", timeout=5000)
    game = saved(page)
    assert game["phase"] == "victory" and all(hero["hp"] >= 5 for hero in game["party"])
    page.reload()
    entered(page, "cazal-streets")
    expect(page.locator("#results")).to_be_hidden()
    assert saved(page)["gold"] == game["gold"] and saved(page)["spoils"] == game["spoils"]


def defeat(page):
    page.select_option("#map-select", "shipwreck-beach")
    entered(page, "shipwreck-beach")
    place(page, 2, 4.8, "huellas")
    page.keyboard.press("KeyE")
    page.locator("#dialog").get_by_role("button", name="Enfrentarse a quien sea.").click()
    inner = combat_frame(page)
    inner.evaluate("() => window.tqExploreCombat.defeatForTest()")
    over = page.locator("dialog.game-over")
    expect(over).to_be_visible(timeout=30000)
    expect(over).to_contain_text("Encuentros superados: 1")
    expect(over).to_contain_text("Nara")
    page.keyboard.press("Escape")
    expect(over).to_be_visible()
    shot(page, "04-game-over")
    assert saved(page)["phase"] == "lost"

    page.reload()
    expect(over).to_be_visible(timeout=60000)
    assert saved(page)["phase"] == "lost" and not page.query_selector("iframe.combat-frame")
    over.get_by_role("button", name="Menú principal").click()
    page.wait_for_url("**/index.html")
    page.get_by_role("button", name="En solitario").click()
    page.get_by_role("button", name="Archivo por turnos").click()
    expect(page.locator(".save-card")).to_contain_text("Perdida", ignore_case=True)
    assert not page.locator("#resume").count()
    shot(page, "05-archivo-perdida")
    page.get_by_role("button", name="Ver resumen").click()
    expect(over).to_be_visible(timeout=60000)
    over.get_by_role("button", name="Nueva campaña").click()
    page.wait_for_selector("#heroName")
    assert saved(page)["phase"] == "lost", "the lost record is kept"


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
            page.add_init_script("crypto.getRandomValues = values => { values.fill(431); return values; };")
            errors = []
            page.on("pageerror", lambda error: errors.append(str(error)))
            page.on("console", lambda message: errors.append(message.text) if message.type == "error" else None)
            create(page)
            mission(page)
            resume(page)
            victory(page)
            defeat(page)
            browser.close()
            assert not errors, errors
    finally:
        server.terminate()
    print("Campaña: creador, oficina, reanudación, victoria, recompensas únicas, barras y Game Over OK")


if __name__ == "__main__":
    main()
