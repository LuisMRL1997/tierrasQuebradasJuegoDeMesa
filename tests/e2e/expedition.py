"""Run with Python + Playwright. Set PW_CHANNEL=msedge to use installed Edge."""
import json
import os
import threading
import time
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import expect, sync_playwright
from diagnostics import capture_failure


class Handler(SimpleHTTPRequestHandler):
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map, ".mjs": "text/javascript"}

    def log_message(self, *args):
        pass


class Server(ThreadingHTTPServer):
    # Browsers open several connections at once for the class catalogs.
    request_queue_size=64


def timed(label, operation, *args):
    """Registra el tiempo real de una fase, incluso si termina con error."""
    started = time.monotonic()
    print(f"[E2E] Inicio: {label}", flush=True)
    try:
        return operation(*args)
    finally:
        print(f"[E2E] {label}: {time.monotonic() - started:.1f} s", flush=True)


def fit(page):
    # La altura visible se actualiza con el evento resize, un fotograma después de cambiar la ventana.
    page.wait_for_function("""() => document.documentElement.style.getPropertyValue('--visible-height')
      === `${visualViewport.height}px`""")
    assert page.evaluate("""() => document.documentElement.scrollHeight <= innerHeight+1
      && document.documentElement.scrollWidth <= innerWidth+1"""), "Document overflows"
    for selector in ["#console > header", "#controls:not([hidden])", "#console > footer:not([hidden])"]:
        for b in page.locator(selector).all():
            box = b.bounding_box()
            assert box and box["y"] >= -1 and box["y"] + box["height"] <= page.viewport_size["height"]+1, (selector, box, page.viewport_size)


VIEWPORTS = [(320, 568), (390, 844), (844, 390), (768, 1024), (1366, 768)]


def fit_control(page, selector, frame="#window"):
    control = page.locator(selector).first
    control.scroll_into_view_if_needed()
    assert control.evaluate("""(element, selector) => {
        const r = element.getBoundingClientRect(), f = document.querySelector(selector).getBoundingClientRect();
        return r.width > 0 && r.height > 0 && r.left >= f.left - 1 && r.right <= f.right + 1
          && r.top >= f.top - 1 && r.bottom <= f.bottom + 1;
    }""", frame), f"Control recortado: {selector} ({page.viewport_size})"
    return control


def check_build_discard(page):
    # Descartar y recuperar no toca lo aprendido; el repertorio completo sigue consultable.
    learned = page.locator(".choice-card.is-learned").count()
    card = page.locator('.choice-card[data-build="discarded"]')
    page.locator(".choice-card [data-discard]").first.click()
    # Lo descartado pasa al final del repertorio; su filtro lo reúne.
    page.locator('[data-skill-filter="discarded"]').click()
    assert card.count() == 1 and page.locator(".choice-card").count() == 1
    assert card.evaluate("element => getComputedStyle(element).borderTopColor") == "rgb(125, 125, 125)"
    screenshot(page, "creador-descartada")
    card.locator("[data-discard]").click()
    assert card.count() == 0
    page.locator('[data-skill-filter="all"]').click()
    assert page.locator(".choice-card.is-learned").count() == learned
    repertoire = page.locator(".build-repertoire")
    repertoire.locator("summary").click()
    repertoire.locator("[data-discard]").first.click()
    assert repertoire.get_attribute("open") is not None
    assert repertoire.locator('.build-entry[data-build="discarded"]').count() == 1
    repertoire.locator('.build-entry[data-build="discarded"]').scroll_into_view_if_needed()
    fit(page)
    screenshot(page, "creador-repertorio")
    repertoire.locator('.build-entry[data-build="discarded"] [data-discard]').click()
    assert repertoire.locator('.build-entry[data-build="discarded"]').count() == 0
    repertoire.locator("summary").click()


def screenshot(page, name):
    folder = os.environ.get("TQ_E2E_ARTIFACTS")
    if folder:
        page.screenshot(path=Path(folder) / f"{name}.png")


def enter_archive(page):
    page.get_by_role("button", name="En solitario").click()
    page.get_by_role("button", name="Archivo por turnos").click()
    page.wait_for_selector("#newGame")


def return_to_archive(page):
    page.click("#homeBtn")
    enter_archive(page)


def check_home(page):
    for width, height in VIEWPORTS:
        page.set_viewport_size({"width": width, "height": height})
        for destination in ("solo", "online", "tutorial"):
            fit_control(page, f'[data-home="{destination}"]')
        fit(page)
    screenshot(page, "menu-inicial")

    page.keyboard.press("Tab")
    assert page.evaluate("document.activeElement.matches(':focus-visible')")
    page.get_by_role("button", name="Online").click()
    page.get_by_role("button", name="Juego infinito").click()
    assert page.get_by_text("Próximamente", exact=True).is_visible()
    page.get_by_role("button", name="Volver a Online").click()
    page.get_by_role("button", name="Volver al menú principal").click()
    page.get_by_role("button", name="En solitario").click()
    page.get_by_role("button", name="Juego infinito").click()
    assert page.get_by_text("Próximamente", exact=True).is_visible()
    page.get_by_role("button", name="Volver a En solitario").click()
    page.get_by_role("button", name="Volver al menú principal").click()
    page.get_by_role("button", name="Tutorial").click()
    for width, height in VIEWPORTS:
        page.set_viewport_size({"width": width, "height": height})
        fit_control(page, '[data-home="manual"]')
        fit_control(page, '[data-home="archive"]')
        fit(page)
    page.locator(".home-tutorial summary").filter(has_text="Acciones libres en tu turno").click()
    assert page.get_by_text("Pulsa una casilla dorada", exact=False).is_visible()
    screenshot(page, "tutorial")
    page.get_by_role("button", name="Abrir Manual completo").click()
    assert page.locator(".rules").is_visible()
    page.get_by_role("button", name="Volver", exact=True).first.click()
    assert page.get_by_role("heading", name="Tutorial", exact=True).is_visible()
    page.get_by_role("button", name="Ir a Campaña").click()
    assert page.locator("#newGame").is_visible()
    page.get_by_role("button", name="Volver al menú principal").click()
    enter_archive(page)
    page.set_viewport_size({"width": 390, "height": 844})


def check_class_codex(page):
    for key, color in [("encantador", "#f4f7fb"), ("arcanista", "#3b82f6"), ("barbaro", "#b46a3c")]:
        page.locator(f'[data-pick-class="{key}"]').click()
        codex = page.locator(f'.class-codex[data-class-theme="{key}"]')
        codex.scroll_into_view_if_needed()
        assert codex.is_visible()
        assert codex.evaluate("(e) => getComputedStyle(e).getPropertyValue('--class-accent')") == color
        assert page.locator(f'.paper-sheet[data-class-theme="{key}"]').count() == 1
        assert page.locator(f'.roster-row[data-class-theme="{key}"]').count() == 1
        screenshot(page, f"codice-{key}")


def sheet_size(page):
    width, height = page.locator(".paper-sheet").evaluate("element => [element.offsetWidth, element.offsetHeight]")
    assert width > 0 and height > 0
    return width, height


def check_creator_layout(page):
    assert page.locator("[data-pick-class]").count() == 7
    assert page.locator(".creator-workspace .roster-card").count() == 1
    assert page.locator(".sheet-gear [data-sheet-slot]").count() == 3
    for width, height in [(320, 568), (390, 844), (844, 390), (768, 1024)]:
        page.set_viewport_size({"width": width, "height": height})
        toggle = page.locator("#toggleSidebar")
        toggle.focus()
        page.keyboard.press("Enter")
        assert toggle.get_attribute("aria-expanded") == "true"
        fit_control(page, "#creatorSheet")
        size = sheet_size(page)
        assert page.locator(".sidebar-scroll").evaluate("node => node.scrollHeight > node.clientHeight")
        if width == 390:
            page.locator(".sidebar-scroll").evaluate("(node) => node.scrollTop = 0")
            screenshot(page, "creador-ficha-390")
        page.locator(".sidebar-scroll").focus()
        page.keyboard.press("End")
        assert sheet_size(page) == size
        fit(page)
        toggle.press("Enter")
        assert toggle.get_attribute("aria-expanded") == "false"

    page.set_viewport_size({"width": 1024, "height": 677})
    page.locator(".creator-step-body").evaluate("(node) => node.scrollTop = 0")
    page.locator(".sidebar-scroll").evaluate("(node) => node.scrollTop = 0")
    assert page.locator(".roster-list").evaluate("(node) => new Set([...node.children].map(slot => slot.offsetTop)).size") == 1
    screenshot(page, "creador-referencia-1024")
    fit(page)
    return sheet_size(page)


def check_equipped_summary(page, size):
    slot = page.locator('[data-sheet-slot="armor"]')
    name = slot.locator("dd strong")
    initial = name.inner_text()
    picker = page.locator('[data-gear-open$=",armor"]')
    picker.click()
    selected = page.locator('[data-gear-pick*=",armor,"].selected').get_attribute("data-gear-pick")
    choice = page.locator('[data-gear-pick*=",armor,"]:enabled:not(.selected)').first
    expected = choice.locator("strong").inner_text()
    assert expected != initial
    choice.click()
    assert name.inner_text() == expected
    assert sheet_size(page) == size
    screenshot(page, "creador-equipo-1024")
    if picker.get_attribute("aria-expanded") != "true":
        picker.click()
    page.locator(f'[data-gear-pick="{selected}"]').click()
    assert name.inner_text() == initial


def check_free_combat(page, fixture):
    def active_hero():
        return page.evaluate("""() => {
          const key = Object.keys(localStorage).find(k => k.startsWith('tq:campaign:')
            && JSON.parse(localStorage[k]).cover.title === 'Combate libre');
          const game = JSON.parse(localStorage[key]).game;
          const tile = document.querySelector('.tile.current');
          return game.party.find(hero => hero.x === +tile.dataset.x && hero.y === +tile.dataset.y);
        }""")

    return_to_archive(page)
    page.set_viewport_size({"width": 1366, "height": 768})
    page.locator('input[type=file]').set_input_files({
        "name": "Combate libre.json", "mimeType": "application/json", "buffer": json.dumps(fixture).encode()
    })
    page.wait_for_selector(".board")
    check_action_menu(page)
    before = active_hero()
    quick = page.locator('[data-quick-skill="0"]')
    expect(quick).to_be_visible()
    for cancel in [
        lambda: page.keyboard.press("Escape"),
        lambda: page.locator(".tile.wall").first.dispatch_event("click"),
        lambda: page.locator(".board").dispatch_event("contextmenu", {"button": 2}),
    ]:
        quick.click()
        expect(page.locator(".board.is-aiming")).to_be_visible()
        cancel()
        expect(page.locator(".board.is-aiming")).to_have_count(0)
    speed = page.get_by_role("combobox", name="Velocidad de animaciones")
    speed.select_option("2")
    assert page.evaluate("localStorage.getItem('tq:combat-animation-speed')") == "2"
    assert active_hero() == before
    speed.select_option("1")
    page.locator(".tile.attack").first.dispatch_event("click")
    assert page.locator(".bp-panel #battleConfirm").count() == 0
    after_hit = active_hero()
    assert after_hit["actions"] + after_hit.get("physical59", 0) < before["actions"] + before.get("physical59", 0)
    assert page.locator(".board.is-aiming").count() == 0
    assert page.locator(".tile.move").count() > 0, f"Sin destinos de movimiento. Antes: {before}. Después: {after_hit}"
    destination = page.locator(".tile.move").first
    x, y = destination.evaluate("e => [+e.dataset.x, +e.dataset.y]")
    destination.dispatch_event("click")
    page.get_by_role("button", name="Confirmar", exact=True).click()
    if page.locator("#battlePlayback").is_visible():
        page.get_by_role("button", name="Omitir", exact=True).click()
    moved = active_hero()
    assert [moved["x"], moved["y"]] == [x, y]
    assert page.locator(".bp-summary").count() == 1
    screenshot(page, "combate-ataque-antes-de-mover")


def check_action_menu(page):
    title = page.locator("#battleActionsTitle")
    cancel = page.locator("[data-menu-cancel]")
    assert page.locator("[data-menu-option]").count() == 4
    assert cancel.count() == 0
    screenshot(page, "menu-principal")
    page.keyboard.press("1")
    assert title.inner_text() == "Habilidades"
    page.keyboard.press("2")
    assert title.inner_text() == "Ofensivas"
    cancel.click()
    assert title.inner_text() == "Acciones"
    page.keyboard.press("2")
    page.keyboard.press("3")
    assert title.inner_text() == "Armas arrojadizas"
    assert page.locator(".am-card__next").count() == 1
    screenshot(page, "menu-arrojadizas")
    page.keyboard.press("Escape")
    assert title.inner_text() == "Acciones"
    assert page.locator("[data-menu-confirm]").is_checked()
    check_menu_pages_and_favorites(page)


def check_menu_pages_and_favorites(page):
    title = page.locator("#battleActionsTitle")
    position = page.locator(".am-pager span")
    star = page.locator('[data-menu-star="0"]')
    page.keyboard.press("2")
    page.keyboard.press("3")
    assert position.inner_text() == "1 / 2"
    assert page.locator('[data-menu-page="-1"]').is_disabled()
    page.keyboard.press("d")
    assert position.inner_text() == "2 / 2"
    screenshot(page, "menu-paginacion")
    page.keyboard.press("ArrowLeft")
    assert position.inner_text() == "1 / 2"
    page.locator('[data-menu-page="1"]').click()
    assert position.inner_text() == "2 / 2"
    page.keyboard.press("a")
    page.keyboard.press("Escape")
    page.keyboard.press("1")
    page.keyboard.press("2")
    name = page.locator('[data-menu-option="0"] strong').inner_text()
    page.locator('[data-menu-option="0"]').focus()
    page.keyboard.press("f")
    assert star.get_attribute("aria-pressed") == "true"
    screenshot(page, "menu-favorita")
    page.keyboard.press("Escape")
    page.keyboard.press("1")
    page.keyboard.press("1")
    assert title.inner_text() == "Favoritas"
    assert page.locator('[data-menu-option="0"] strong').inner_text() == name
    assert page.locator("[data-menu-option]").count() == 1
    screenshot(page, "menu-habilidades-favoritas")
    star.click()
    page.keyboard.press("Escape")


def check_touch_menu(browser, url, fixture):
    context = browser.new_context(viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=True)
    page = context.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(url)
    enter_archive(page)
    page.locator('input[type=file]').set_input_files({
        "name": "Menú táctil.json", "mimeType": "application/json", "buffer": json.dumps(fixture).encode()
    })
    page.wait_for_selector(".board")

    def stored_hero():
        return page.evaluate("""() => {
          const game = Object.keys(localStorage).filter(key => key.startsWith('tq:campaign:'))
            .map(key => JSON.parse(localStorage[key]).game)[0];
          return game.party.find(hero => hero.id === game.order[game.active]);
        }""")

    def tap(selector):
        control = page.locator(selector).first
        control.scroll_into_view_if_needed()
        control.tap()

    title = page.locator("#battleActionsTitle")
    tap('[data-menu-option="1"]')
    tap('[data-menu-option="2"]')
    assert title.inner_text() == "Armas arrojadizas"
    tap('[data-menu-page="1"]')
    assert page.locator(".am-pager span").inner_text() == "2 / 2"
    screenshot(page, "movil-arrojadizas")
    box = page.locator('[data-menu-page="-1"]').bounding_box()
    assert box["y"] + box["height"] <= 844, box
    tap("[data-menu-cancel]")
    assert title.inner_text() == "Acciones"
    tap("[data-menu-confirm]")
    assert stored_hero()["combatPrefs"]["confirm"] is False
    screenshot(page, "movil-sin-confirmar")
    actions = stored_hero()["actions"]
    page.locator(".tile.attack").first.dispatch_event("click")
    assert page.locator("#battleConfirm").count() == 0
    assert stored_hero()["actions"] < actions
    assert not errors, errors
    context.close()


def reach(page, selector):
    control = page.locator(selector).first
    page.locator("#prevPage").evaluate("(b)=>{while(!b.disabled)b.click()}")
    for _ in range(150):
        inside = control.evaluate("""e=>{const r=e.getBoundingClientRect(),f=document.querySelector('#window').getBoundingClientRect();
          return r.width>0&&r.left>=f.left-1&&r.right<=f.right+1&&r.top>=f.top-1&&r.bottom<=f.bottom+1}""")
        if inside:
            return control
        if page.locator("#nextPage").is_disabled():
            break
        page.click("#nextPage")
    raise AssertionError(f"Control not reachable: {selector}")


def check_camp_repertoire(page):
    page.locator(".nav48 nav button", has_text="Habilidades").click()
    reach(page, ".build-repertoire summary").click()
    reach(page, ".build-repertoire [data-discard]").click()
    discarded = '.build-repertoire .build-entry[data-build="discarded"]'
    assert page.locator(".build-repertoire").first.get_attribute("open") is not None
    reach(page, discarded)
    screenshot(page, "refugio-repertorio-390")
    reach(page, f"{discarded} [data-discard]").click()
    assert page.locator(discarded).count() == 0


def finish_automatic_playback(page):
    # run_for ejecuta los temporizadores y fotogramas intermedios.
    # Avanzar solo hasta que acabe la reproducción ahorra renderizado 3D.
    playback = page.locator("#battlePlayback")
    expect(playback).to_be_visible()
    for _ in range(90):
        page.clock.run_for(1000)
        if not playback.is_visible():
            return
    raise AssertionError("La reproducción automática no terminó en 90 segundos virtuales")


def start_paused_playback(page):
    end_turn = page.get_by_role("button", name="Finalizar turno", exact=True)
    end_turn.evaluate("""button => {
      button.click();
      document.querySelector('#battlePlayback [data-pb-pause]').click();
    }""")
    expect(page.get_by_role("button", name="Reanudar", exact=True)).to_be_visible()


def compare_playback(page, fixture):
    page.clock.install()
    outcomes=[]
    for mode in ["automático","manual","omitir"]:
        # Recargar reinicia la semilla de la sesión: los tres modos parten del mismo azar.
        page.wait_for_load_state("networkidle")
        page.reload()
        enter_archive(page)
        name="Reproducción "+mode
        page.locator('input[type=file]').set_input_files({"name":name+".json","mimeType":"application/json","buffer":json.dumps(fixture).encode()})
        page.wait_for_selector(".board")
        if mode in ("manual", "omitir"):
            start_paused_playback(page)
        else:
            page.get_by_role("button",name="Finalizar turno",exact=True).click()
        if mode=="automático":
            finish_automatic_playback(page)
        elif mode=="manual":
            assert not page.locator("#duel").is_visible(), "La reproducción no debe abrir la modal narrativa"
            for _ in range(120):
                if not page.locator("#battlePlayback").is_visible():
                    break
                page.get_by_role("button",name="Siguiente",exact=True).click()
        else:
            page.get_by_role("button",name="Omitir",exact=True).click()
        assert not page.locator("#battlePlayback").is_visible()
        assert not page.locator("#duel").is_visible()
        outcomes.append(page.evaluate("""title=>{
            const key=Object.keys(localStorage).find(k=>k.startsWith('tq:campaign:')&&JSON.parse(localStorage[k]).cover.title===title);
            return JSON.parse(localStorage[key]).game;
        }""",name))
    assert outcomes[0]==outcomes[1]==outcomes[2], "La reproducción alteró el resultado"


def check_camp_purchases(page):
    def game():
        return page.evaluate("""() => JSON.parse(localStorage[
          Object.keys(localStorage).find(k=>k.startsWith('tq:campaign:'))]).game""")

    page.select_option("select[aria-label='Sección del refugio']", "shop")
    before = game()
    assert page.locator('[data-bag="knife"]').is_disabled()
    reach(page, '[data-buy="item,bread"]').click()
    bought = game()
    assert bought["gold"] == before["gold"] - 3
    assert bought["party"][0]["inventory"]["bread"] == before["party"][0]["inventory"].get("bread", 0) + 1
    reach(page, '[data-progression-buy="adaptMedal"]').click()
    bought = game()
    assert bought["gold"] == before["gold"] - 15
    relic = next(r for r in bought["relicInventory"] if r["key"] == "adaptMedal")

    page.select_option("select[aria-label='Sección del refugio']", "relics")
    reach(page, f'[data-relic-add="{relic["id"]}"]').click()
    assert relic["id"] in game()["party"][0]["gear"]["relics"]
    reach(page, f'[data-relic-remove="{relic["id"]}"]').click()
    after = game()
    assert relic["id"] not in after["party"][0]["gear"]["relics"]
    assert relic in after["relicInventory"]
    assert after["gold"] == bought["gold"]


def run(page, url):
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("requestfailed", lambda request: errors.append(f"{request.url}: {request.failure}"))
    page.add_init_script("crypto.getRandomValues = values => { values.fill(431); return values; };")
    page.goto(url)
    timed("menú y navegación", check_home, page)
    assert page.locator("#newGame").count(), errors or page.locator("body").inner_text()
    page.click("#newGame")
    timed("códice de clases", check_class_codex, page)
    card_size = timed("ajuste del creador", check_creator_layout, page)
    assert page.locator(".creator-shell select:not(.creator-preview select, .creator-appearance select)").count() == 0, "El creador no debe usar elementos <select>"
    fit(page)
    page.fill("#heroName", "Nombre de prueba muy largo")
    assert sheet_size(page) == card_size
    page.fill("#heroName", "Ada")
    forward = page.get_by_role("button", name="Siguiente paso →")
    forward.click()
    fit(page)
    for _ in range(5):
        page.locator('[data-alloc="0,0,1"]').click()
    assert "+" in page.locator(".paper-sheet").inner_text()
    assert sheet_size(page) == card_size
    forward.click()
    page.locator("[data-wisdom]:enabled").first.click()
    check_build_discard(page)
    forward.click()
    page.locator("[data-talent]").first.click()
    forward.click()
    fit(page)
    check_equipped_summary(page, card_size)
    forward.click()
    fit(page)
    page.locator("#start").click()
    page.set_viewport_size({"width": 390, "height": 844})
    for section in ["party","shop","journal","relics","books","traits"]:
        page.select_option("select[aria-label='Sección del refugio']",section)
        fit(page)
        assert page.locator("#campbody").is_visible()
    page.select_option("select[aria-label='Sección del refugio']", "party")
    timed("repertorio del refugio", check_camp_repertoire, page)
    timed("compras del refugio", check_camp_purchases, page)
    page.get_by_role("button",name="Misión",exact=True).click()
    reach(page, "#go").click()
    if page.locator("#battlePlayback").is_visible():
        page.get_by_text("Omitir", exact=True).click()
    if page.locator(".tile.move").count():
        before=page.evaluate("JSON.stringify(localStorage)")
        page.locator(".tile.move").first.dispatch_event("click")
        page.get_by_text("Cancelar",exact=True).click()
        assert page.evaluate("JSON.stringify(localStorage)") == before
        page.locator(".tile.move").first.dispatch_event("click")
        page.get_by_text("Confirmar",exact=True).click()
        if page.locator("#battlePlayback").is_visible():
            page.get_by_text("Omitir",exact=True).click()
    for width, height in VIEWPORTS:
        page.set_viewport_size({"width":width,"height":height})
        page.wait_for_timeout(80)
        fit(page)
        for selector in ["[data-confirm-end]", "[data-open-history]"]:
            fit_control(page, selector)
        for slot in range(4):
            fit_control(page, f'[data-menu-option="{slot}"]', ".bp-panel__body")
        screenshot(page, f"combate-{width}x{height}")
        expect(page.locator(".board")).to_have_css("opacity", "0")
        reach(page, ".combat3d-viewport")
    battle_fixture=page.evaluate("""()=>JSON.parse(localStorage[Object.keys(localStorage).find(k=>k.startsWith('tq:campaign:'))]).game""")
    close_tile = page.locator(".board").evaluate("""board => {
      const current = board.querySelector('.tile.current');
      if (!current) return null;
      const adjacent = [...board.querySelectorAll('.tile:not(.wall):not(.ally):not(.enemy):not(.current)')].find(tile =>
        Math.max(Math.abs(+tile.dataset.x - +current.dataset.x), Math.abs(+tile.dataset.y - +current.dataset.y)) === 1
        && !tile.classList.contains('tile--statue'));
      return adjacent ? [+adjacent.dataset.x, +adjacent.dataset.y] : null;
    }""")
    if close_tile:
        x, y = close_tile
        free_fixture = json.loads(json.dumps(battle_fixture))
        enemy = next(enemy for enemy in free_fixture["enemies"] if enemy["hp"] > 0)
        enemy.update(x=x, y=y)
        current = page.locator(".tile.current").evaluate("e => [Number(e.dataset.x), Number(e.dataset.y)]")
        hero = next(hero for hero in free_fixture["party"] if [hero["x"], hero["y"]] == current)
        # Con una acción de sobra el turno no avanza solo mientras se comprueba el resumen.
        hero["actions"] = max(hero["actions"], 3)
        # Una prisión espectral heredada del encuentro impediría el movimiento que se comprueba.
        hero["prison62"] = 0
    else:
        free_fixture = None
    start_paused_playback(page)
    assert not page.locator("#duel").is_visible()
    stored = page.evaluate("JSON.stringify(localStorage)")
    shown = []
    for _ in range(30):
        if page.locator(".battle-turn--enemy").count() or not page.locator("#battlePlayback").count():
            break
        shown.append(page.locator("#battlePlayback strong").inner_text())
        page.get_by_text("Siguiente",exact=True).click()
    assert page.locator(".battle-turn--enemy").is_visible(), shown
    assert page.locator(".battle-stage.is-enemy-turn").is_visible()
    screenshot(page, "turno-enemigo")
    if page.locator("#battlePlayback").is_visible():
        page.get_by_text("Omitir",exact=True).click()
    assert page.evaluate("JSON.stringify(localStorage)") == stored
    return_to_archive(page)
    game = page.evaluate("""()=>JSON.parse(localStorage[Object.keys(localStorage).find(k=>k.startsWith('tq:campaign:'))]).game""")
    page.locator('input[type=file]').set_input_files({"name":"copia.json","mimeType":"application/json","buffer":json.dumps(game).encode()})
    page.wait_for_selector(".board")
    return_to_archive(page)
    assert page.locator(".save-card").count()==2
    page.locator('input[type=file]').set_input_files({"name":"error.json","mimeType":"application/json","buffer":b"{}"})
    page.wait_for_selector("#message:not([hidden])")
    assert page.locator(".save-card").count()==2
    page.reload()
    enter_archive(page)
    page.click("#resume")
    assert page.locator(".board").count()==1
    timed("equivalencia de reproducción", compare_playback, page, battle_fixture)
    # El control «Omitir» no debe desaparecer por el reloj de reproducción mientras se pulsa.
    # La reproducción automática ya se comprueba por separado en compare_playback.
    page.emulate_media(reduced_motion="reduce")
    try:
        for phase, action in [("lost","Reintentar"),("victory","Siguiente encuentro"),("won","Volver al inicio")]:
            return_to_archive(page)
            fixture={**game,"phase":phase}
            page.locator('input[type=file]').set_input_files({"name":phase+".json","mimeType":"application/json","buffer":json.dumps(fixture).encode()})
            page.wait_for_selector("#go")
            assert action in page.locator("#go").inner_text()
            reach(page,"#go").click()
            if phase=="won":
                if not page.locator("#newGame").count():
                    enter_archive(page)
                assert page.locator("#newGame").is_visible()
            else:
                if page.locator("#battlePlayback").is_visible():
                    page.get_by_text("Omitir",exact=True).click()
                assert not page.locator("#battlePlayback").is_visible()
                assert page.locator(".board").count()==1
        assert free_fixture is not None, "La prueba necesita una casilla libre junto al héroe"
        for hero in free_fixture["party"]:
            hero["inventory"].update(shuriken=1, disc=1, tomahawk=1)
        timed("combate libre", check_free_combat, page, free_fixture)
        timed("menú táctil", check_touch_menu, page.context.browser, url, free_fixture)
    finally:
        page.emulate_media(reduced_motion="no-preference")
    return_to_archive(page)
    page.set_viewport_size({"width":320,"height":568})
    page.click("#newGame")
    for i in range(4):
        page.locator("#heroName").fill(f"Aprendiz de nombre largo {i}")
        for _ in range(5):
            forward.click()
        if i<3:
            page.locator("#addHero").click()
    assert page.locator("#addHero").is_disabled()
    assert page.locator("[data-hero]").count()==4
    page.click("#rulesBtn")
    manual = page.locator(".rules").inner_text()
    for chapter in ["Cómo jugar", "Teurgos enemigos", "Acciones físicas", "Tempestad.", "Guardado."]:
        assert chapter in manual, chapter
    fit(page)
    page.click("#rulesBtn")
    assert page.locator('[data-hero="3"][aria-pressed="true"]').count()==1
    page.locator('[data-fix="0,1"]').click()
    assert page.locator('[data-hero="0"][aria-pressed="true"]').count()==1
    fit(page)
    assert not errors, errors


if __name__ == "__main__":
    root=Path(__file__).resolve().parents[2]
    server=Server(("127.0.0.1",0),partial(Handler,directory=root))
    threading.Thread(target=server.serve_forever,daemon=True).start()
    try:
        with sync_playwright() as pw:
            browser=pw.chromium.launch(channel=os.environ.get("PW_CHANNEL"), args=["--enable-unsafe-swiftshader"])
            try:
                run(browser.new_page(viewport={"width":390,"height":844}),f"http://127.0.0.1:{server.server_port}/index.html?modo=expedicion")
            except Exception:
                capture_failure(browser.contexts, "expedition")
                raise
            finally:
                browser.close()
    finally:
        server.shutdown()
        server.server_close()
    print("Menú, tutorial, códice, expedición, combate libre y cinco ventanas OK")
