"""Minimapa, mapa regional y diario: en solitario, en móvil y con dos jugadores. PLAYERS no aplica."""
import os
import threading
from functools import partial
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

from expedition import Handler, Server, timed
from multiplayer import create_hero, cross, entered, explorer, place, start_backend, synchronized

ROOT = Path(__file__).resolve().parents[2]
SHOTS = os.getenv("TQ_MAP_SCREENSHOTS")
SECRETS = ("Guarida inundada", "Despacho del jefe", "Nido de serpientes", "Nido de ratas", "Contenedor", "Cofre")


def shot(page, name):
    if SHOTS:
        Path(SHOTS).mkdir(parents=True, exist_ok=True)
        page.screenshot(path=str(Path(SHOTS) / f"{name}.png"))


def talk(frame, x, z, person, answer):
    place(frame, x, z, person)
    frame.locator("#action").click()
    frame.get_by_role("button", name=answer).click()
    frame.locator("#dialog > button").click()


def no_overflow(page):
    assert page.evaluate("""() => [...document.querySelectorAll('#navigation, .navigation-body, .minimap')]
        .every(element => element.scrollWidth <= element.clientWidth + 1)""")


def inside(page, selector):
    box = page.locator(selector).bounding_box()
    size = page.viewport_size
    assert box["x"] >= 0 and box["y"] >= 0, (selector, box)
    assert box["x"] + box["width"] <= size["width"] and box["y"] + box["height"] <= size["height"], (selector, box)


def redraws(frame):
    before = frame.evaluate("() => window.scenarioExplorer.state().renderedFrames")
    frame.wait_for_function(f"() => window.scenarioExplorer.state().renderedFrames > {before + 2}", timeout=30000)


def clear_of_action(page):
    map_box, action = page.locator(".minimap").bounding_box(), page.locator("#action").bounding_box()
    assert (map_box["y"] + map_box["height"] <= action["y"] or action["x"] + action["width"] <= map_box["x"]
            or map_box["x"] + map_box["width"] <= action["x"]), (map_box, action)


def place_names(page):
    return page.locator("#navigation .map-places").inner_text()


def solo(browser, origin, errors):
    page = browser.new_page(viewport={"width": 1280, "height": 800}, reduced_motion="reduce")
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(f"{origin}/explore.html")
    entered([page], "alveric-office")
    minimap = page.locator(".minimap")
    expect(minimap).to_have_attribute("data-scenario", "alveric-office")
    expect(minimap.locator(".map-self")).to_have_count(1)

    page.keyboard.press("j")
    expect(page.locator("#navigation")).to_contain_text("No sabéis de ningún encargo pendiente.")
    page.keyboard.press("Escape")
    place(page, 1.4, -0.4, "hablar-alveric")
    page.locator("#action").click()
    page.get_by_role("button", name="Aceptamos el encargo.").click()
    page.get_by_role("button", name="En marcha.").click()
    place(page, 0, 3.0, "puerta-calle")
    page.locator("#action").click()
    entered([page], "cazal-streets")
    expect(minimap).to_have_attribute("data-scenario", "cazal-streets")
    measured = "window.scenarioExplorer.story.surveyed['cazal-streets'].length"
    initial_tiles = page.evaluate(f"() => {measured}")
    assert 0 < initial_tiles <= 9
    expect(minimap.locator(".map-unexplored")).to_have_count(1)
    expect(minimap.locator('[class*="offer-side"]')).to_have_count(0)

    # La orientación y la posición siguen al personaje.
    before = minimap.locator(".map-self").get_attribute("transform")
    page.keyboard.down("d")
    expect(minimap.locator(".map-self")).not_to_have_attribute("transform", before)
    page.keyboard.up("d")
    place(page, 9, -9.3, "barrendera")
    page.wait_for_function(f"expected => {measured} > expected", arg=initial_tiles)

    # Escape cierra solo el diario, no la conversación que queda detrás.
    page.locator("#action").click()
    expect(page.locator("#dialog")).to_be_visible()
    page.keyboard.press("j")
    expect(page.locator("#navigation")).to_be_visible()
    page.keyboard.press("Escape")
    expect(page.locator("#navigation")).to_be_hidden()
    expect(page.locator("#dialog")).to_be_visible()
    page.get_by_role("button", name="Recogeremos las bolsas.").click()
    page.locator("#dialog > button").click()
    page.locator("#journal-open").click()
    active = page.locator('.journal-group[data-status="active"]')
    expect(active.locator('[data-quest="limpieza-ciudad"]')).to_contain_text("0/10 bolsas recogidas")
    expect(active.locator('[data-quest="nino-desaparecido"]')).to_contain_text("Misión principal")
    page.locator('[data-track="limpieza-ciudad"]').focus()
    page.keyboard.press("Enter")
    expect(page.locator('[data-track="limpieza-ciudad"]')).to_have_attribute("aria-pressed", "true")
    expect(page.locator('[data-track="limpieza-ciudad"]')).to_be_focused()
    shot(page, "solo-diario")

    # Con la ventana abierta el personaje no se mueve.
    still = page.evaluate("() => window.scenarioExplorer.state().x")
    page.keyboard.down("d")
    page.wait_for_timeout(500)
    page.keyboard.up("d")
    assert page.evaluate("() => window.scenarioExplorer.state().x") == still

    page.locator("#tab-map").click()
    expect(page.locator('.regional-map .map-unexplored')).to_have_count(1)
    expect(page.locator('.regional-map [data-quest="nino-desaparecido"].marker-main')).to_have_count(0)
    names = place_names(page)
    assert "alcantarillas" not in names, names
    assert not [secret for secret in SECRETS if secret in names], names
    expect(page.locator(".map-scenarios button")).to_have_count(2)
    assert "×10" not in names, names
    shot(page, "solo-mapa")
    page.keyboard.press("m")
    expect(page.locator("#navigation")).to_be_hidden()
    redraws(page)
    shot(page, "solo-juego")
    expect(minimap.locator(".minimap-objective")).to_have_text("Limpieza de la ciudad · 0/10")

    place(page, -9, 0.6, "basura-1")
    page.locator("#action").click()
    page.locator("#dialog > button").click()
    expect(minimap.locator(".minimap-objective")).to_have_text("Limpieza de la ciudad · 1/10")
    assert minimap.locator('[data-quest="limpieza-ciudad"]').count() < 9
    explored = page.evaluate(f"() => {measured}")

    page.keyboard.press("n")
    expect(page.locator("#minimap-view")).to_be_hidden()
    page.reload()
    entered([page], "cazal-streets")
    assert page.evaluate(f"() => {measured}") == explored
    expect(page.locator("#minimap-show")).to_be_visible()
    expect(page.locator("#minimap-view")).to_be_hidden()
    page.locator("#minimap-show").click()
    expect(minimap.locator(".minimap-objective")).to_have_text("Limpieza de la ciudad · 1/10")

    # La bitácora no anticipa secretos y recuerda una pista sin necesidad de abrirla.
    page.keyboard.press("m")
    page.locator("#tab-discoveries").click()
    expect(page.locator('[data-discovery-place="cazal-streets"]')).to_be_visible()
    expect(page.locator('[data-discovery-place="cazal-rat-caves"]')).to_have_count(0)
    expect(page.locator('[data-discovery="aviso-puente"]')).to_have_count(0)
    page.locator("#navigation-close").click()
    place(page, -24, -3, "aviso-puente")
    page.keyboard.press("m")
    page.locator("#tab-discoveries").click()
    expect(page.locator('[data-discovery="aviso-puente"]')).to_contain_text("Aviso del puente")
    page.locator('[data-discovery-map="alveric-office"]').click()
    expect(page.locator("#tab-map")).to_have_attribute("aria-pressed", "true")
    expect(page.locator(".regional-map")).to_have_attribute("data-scenario", "alveric-office")
    page.locator("#navigation-close").click()

    for width, height in ((390, 844), (320, 568), (844, 390)):
        page.set_viewport_size({"width": width, "height": height})
        for selector in ("#minimap-view", "#map-open", "#journal-open", "#minimap-hide"):
            inside(page, selector)
        place(page, 9, -9.3, "barrendera")
        expect(page.locator("#action")).to_be_visible()
        clear_of_action(page)
        shot(page, f"movil-{width}-minimapa")
        page.locator("#minimap-view").click()
        for selector in ("#navigation", "#navigation-close", "#tab-journal"):
            inside(page, selector)
        no_overflow(page)
        shot(page, f"movil-{width}-mapa")
        page.locator("#tab-journal").click()
        inside(page, "#navigation-close")
        no_overflow(page)
        shot(page, f"movil-{width}-diario")
        page.locator("#tab-discoveries").click()
        inside(page, "#tab-discoveries")
        inside(page, "#navigation-close")
        no_overflow(page)
        shot(page, f"movil-{width}-descubrimientos")
        page.locator("#navigation-close").click()
    page.close()


def lobby(browser, origin, backend, errors):
    contexts = [browser.new_context(viewport=size, reduced_motion="reduce")
                for size in ({"width": 390, "height": 844}, {"width": 1280, "height": 800})]
    pages = [context.new_page() for context in contexts]
    for page in pages:
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.goto(origin)
        page.get_by_role("button", name="Online").click()
        page.get_by_role("button", name="Combate cooperativo").click()
        page.locator("#choose-create" if page is pages[0] else "#choose-join").click()
        page.locator("#advanced summary").click()
        page.locator("#server-url").fill(backend)
    host, guest = pages
    host.locator("#player-name").fill("Ana")
    host.locator("#server-access-key").fill("K" * 43)
    host.locator("#create-room").click()
    expect(host.locator("#invite-code")).to_be_visible()
    guest.locator("#player-name").fill("Beto")
    guest.locator("#invite-input").fill(host.locator("#invite-code").input_value())
    guest.locator("#join-room").click()
    expect(guest.locator("#connection")).to_have_text("Sincronizado")
    revision = 2
    synchronized(pages, revision)
    for index, page in enumerate(pages):
        create_hero(page, ["barbaro", "conjurador"][index], ["Ada", "Zoe"][index])
        revision += 1
        synchronized(pages, revision)
    for page in pages:
        page.locator("#ready").click()
        revision += 1
        synchronized(pages, revision)
    host.locator("#start-room").click()
    return contexts, pages


def together(browser, origin, backend, errors):
    contexts, pages = lobby(browser, origin, backend, errors)
    frames = [explorer(page) for page in pages]
    entered(frames, "alveric-office")
    host, guest = frames
    mates = [frame.locator(".minimap .map-mate") for frame in frames]
    for mate in mates:
        expect(mate).to_have_count(1)
    place(host, 1.4, -0.4, "hablar-alveric")
    expect(guest.locator('.minimap .map-mate[data-x="1.4"][data-z="-0.4"]')).to_have_count(1)
    host.locator("#action").click()
    host.get_by_role("button", name="Aceptamos el encargo.").click()
    host.get_by_role("button", name="En marcha.").click()

    # Cada cual sigue lo que quiere y oculta su minimapa sin afectar al otro.
    guest.locator("#journal-open").click()
    guest.locator('[data-track="nino-desaparecido"]').click()
    guest.locator("#navigation-close").click()
    expect(guest.locator(".minimap-objective")).to_contain_text("Choco ha desaparecido")
    expect(host.locator(".minimap-objective")).to_be_hidden()
    host.locator("#minimap-hide").click()
    expect(guest.locator("#minimap-view")).to_be_visible()
    host.locator("#minimap-show").click()

    cross([host], 0, 3.0, "puerta-calle", "cazal-streets")
    expect(mates[0]).to_have_count(0)
    expect(mates[1]).to_have_count(0)
    guest.locator("#map-open").click()
    expect(guest.locator("#navigation .map-scenarios button")).to_have_count(2)
    guest.locator('#navigation [data-scenario="cazal-streets"]').click()
    expect(guest.locator(".regional-map .map-unexplored")).to_have_count(1)
    expect(guest.locator(".regional-map .map-mate")).to_have_count(1)
    expect(guest.locator(".regional-map .map-self")).to_have_count(0)
    shot(pages[1], "coop-mapa-otro-escenario")
    guest.locator("#tab-discoveries").click()
    expect(guest.locator('[data-discovery-place="cazal-streets"]')).to_be_visible()
    expect(guest.locator('[data-discovery-place="cazal-rat-caves"]')).to_have_count(0)
    guest.locator("#navigation-close").click()
    cross([guest], 0, 3.0, "puerta-calle", "cazal-streets")
    for mate in mates:
        expect(mate).to_have_count(1)
    place(host, 9, -9.3, "barrendera")
    host.locator("#action").click()
    host.get_by_role("button", name="Recogeremos las bolsas.").click()
    host.locator("#dialog > button").click()
    place(host, -9.32, 0.37, "basura-1")
    host.locator("#action").click()
    guest.locator("#journal-open").click()
    expect(guest.locator('#navigation [data-quest="limpieza-ciudad"]')).to_contain_text("1/10 bolsas recogidas")
    shot(pages[1], "coop-diario")
    guest.locator("#navigation-close").click()
    redraws(guest)
    redraws(host)
    shot(pages[0], "coop-movil")
    shot(pages[1], "coop-escritorio")

    # Reconexión: la preferencia, el progreso y el compañero siguen ahí.
    pages[1].reload()
    expect(pages[1].locator("#connection")).to_have_text("Sincronizado")
    guest = explorer(pages[1])
    entered([guest], "cazal-streets")
    expect(guest.locator(".minimap-objective")).to_contain_text("Choco ha desaparecido", timeout=30000)
    expect(guest.locator(".minimap .map-mate")).to_have_count(1)
    guest.locator("#journal-open").click()
    expect(guest.locator('#navigation [data-quest="limpieza-ciudad"]')).to_contain_text("1/10 bolsas recogidas")
    for context in contexts:
        context.close()


def main():
    server = Server(("127.0.0.1", 0), partial(Handler, directory=ROOT))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    origin = f"http://127.0.0.1:{server.server_port}"
    backend = start_backend(origin)
    try:
        url = backend.stdout.readline().strip()
        assert url.startswith("http://127.0.0.1:"), "El backend de prueba no arrancó"
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch(channel=os.environ.get("PW_CHANNEL"))
            errors = []
            timed("mapa y diario en solitario", solo, browser, origin, errors)
            timed("mapa y diario cooperativos", together, browser, origin, url, errors)
            browser.close()
            assert not errors, errors
    finally:
        backend.terminate()
        backend.wait(timeout=5)
        server.shutdown()
        server.server_close()
    print("Mapa: minimapa, mapa regional, diario, seguimiento, móvil, transiciones y dos jugadores OK")


if __name__ == "__main__":
    main()
