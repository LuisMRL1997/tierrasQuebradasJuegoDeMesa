"""Prueba del tutorial de Cazal en Chromium; capturas opcionales en TQ_TUTORIAL_SCREENSHOTS."""
import os
import re
import threading
from functools import partial
from pathlib import Path

from playwright.sync_api import expect, sync_playwright
from expedition import Handler, Server
from multiplayer import entered, place

CAPTURES = os.getenv("TQ_TUTORIAL_SCREENSHOTS")


def capture(page, name):
    if CAPTURES:
        page.screenshot(path=str(Path(CAPTURES) / f"{name}.png"))


def panel(page, title):
    guide = page.locator(".tq-guide--open")
    expect(guide.locator("strong")).to_have_text(title)
    expect(guide.locator("button").last).to_be_visible()
    viewport = page.evaluate("() => ({ width: innerWidth, height: innerHeight, scroll: document.documentElement.scrollWidth })")
    box = guide.bounding_box()
    assert box["x"] >= 0 and box["x"] + box["width"] <= viewport["width"] + 1, box
    assert box["y"] >= 0 and box["y"] + box["height"] <= viewport["height"] + 1, box
    assert viewport["scroll"] <= viewport["width"], viewport
    return guide


def run(page, origin):
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(origin + "/index.html")
    page.get_by_role("button", name="Tutorial").click()
    expect(page.get_by_role("heading", name="Las siete clases")).to_be_visible()
    page.get_by_role("button", name="Activar tutorial interactivo").click()
    page.get_by_role("button", name="Ir a Campaña").click()
    page.locator("#newGame").click()
    guide = panel(page, "Identidad y clase")
    expect(page.locator("[data-pick-class].tq-guide-target")).to_have_count(1)
    capture(page, "creador")
    guide.get_by_role("button", name="Entendido").focus()
    page.keyboard.press("Enter")
    page.locator('[data-jump-step="1"]').first.click()
    panel(page, "Atributos")
    page.set_viewport_size({"width": 390, "height": 844})
    panel(page, "Atributos")
    capture(page, "movil")
    page.set_viewport_size({"width": 844, "height": 390})
    panel(page, "Atributos").get_by_role("button", name="Omitir tutorial").click()
    page.set_viewport_size({"width": 1280, "height": 800})
    page.goto(origin + "/explore.html")
    entered([page], "alveric-office")
    expect(page.locator(".tq-guide--open")).to_have_count(0)
    page.locator(".tq-guide").get_by_role("button", name="Ayuda", exact=True).click()
    guide = panel(page, "Moverse y mirar")
    capture(page, "exploracion")
    guide.get_by_role("button", name="Siguiente").click()
    place(page, 1.4, -0.4, "hablar-alveric")
    panel(page, "Hablar e investigar")
    page.locator("#action").click()
    page.get_by_role("button", name="Aceptamos el encargo.").click()
    page.get_by_role("button", name="En marcha.").click()
    guide.get_by_role("button", name="Siguiente").click()
    page.set_viewport_size({"width": 390, "height": 844})
    guide = panel(page, "Minimapa, mapa y diario")
    for control, tab in [("#map-open", "#tab-map"), ("#journal-open", "#tab-journal")]:
        button = page.locator(control)
        card_box, button_box = guide.bounding_box(), button.bounding_box()
        assert (card_box["x"] + card_box["width"] <= button_box["x"]
                or card_box["y"] + card_box["height"] <= button_box["y"]
                or button_box["y"] + button_box["height"] <= card_box["y"]), (card_box, button_box)
        button.click()
        expect(page.locator("#navigation")).to_be_visible()
        expect(page.locator(tab)).to_have_attribute("aria-pressed", "true")
        page.locator("#navigation-close").click()
    page.set_viewport_size({"width": 1280, "height": 800})
    place(page, 0, 3.0, "puerta-calle")
    page.locator("#action").click()
    entered([page], "cazal-streets")
    page.evaluate("() => { window.scenarioExplorer.startEncounter('acecho-cazal'); }")
    combat = page.frame_locator(".combat-frame.is-ready")
    guide = combat.locator(".tq-guide")
    expect(guide.locator("strong")).to_have_text("Movimiento", timeout=60000)
    if CAPTURES:
        expect(combat.locator(".combat3d-viewport canvas")).to_be_visible(timeout=60000)
        expect(combat.get_by_text("Cargando 3D…")).to_have_count(0, timeout=60000)
        guide.get_by_role("button", name="Omitir tutorial").click(trial=True)
        capture(page, "combate")
    for title in ("Ataque normal", "Usar una habilidad", "Acciones, PS y FV", "Alcance y objetivos",
                  "Finalizar turno", "Descanso y consumibles", re.compile("Aura interna|Radiancia|Éter")):
        guide.get_by_role("button", name="Siguiente").click()
        expect(guide.locator("strong")).to_have_text(title)
    guide.get_by_role("button", name="Entendido").click()
    guide.get_by_role("button", name="Ayuda").click()
    expect(guide.locator("strong")).to_have_text("Movimiento")
    guide.get_by_role("button", name="Omitir tutorial").click()
    expect(guide.get_by_role("button", name="Ayuda")).to_be_visible()
    expect(combat.locator("[data-confirm-end]")).to_be_enabled()
    assert page.evaluate("JSON.parse(localStorage.getItem('tq:tutorial')).mode === 'skipped'")
    assert not errors, errors


if __name__ == "__main__":
    root = Path(__file__).resolve().parents[2]
    with Server(("127.0.0.1", 0), partial(Handler, directory=root)) as server:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            with sync_playwright() as pw:
                browser = pw.chromium.launch(channel=os.getenv("PW_CHANNEL"), args=["--enable-unsafe-swiftshader"])
                try:
                    run(browser.new_page(viewport={"width": 1280, "height": 800}, reduced_motion="reduce"),
                        f"http://127.0.0.1:{server.server_port}")
                finally:
                    browser.close()
        finally:
            server.shutdown()
    print("Tutorial: creador, Cazal, combate, persistencia y tres tamaños de pantalla OK")
