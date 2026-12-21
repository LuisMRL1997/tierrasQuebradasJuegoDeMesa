"""Run with Python + Playwright. Set PW_CHANNEL=msedge to use installed Edge."""
import json
import os
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import sync_playwright


class Handler(SimpleHTTPRequestHandler):
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map, ".mjs": "text/javascript"}

    def log_message(self, *args):
        pass


class Server(ThreadingHTTPServer):
    # Browsers open several connections at once for the class catalogs.
    request_queue_size=64


def fit(page):
    assert page.evaluate("""() => document.documentElement.scrollHeight <= innerHeight+1
      && document.documentElement.scrollWidth <= innerWidth+1"""), "Document overflows"
    for selector in ["header", "#controls:not([hidden])", "footer:not([hidden])"]:
        for b in page.locator(selector).all():
            box = b.bounding_box()
            assert box and box["y"] >= -1 and box["y"] + box["height"] <= page.viewport_size["height"]+1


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


def compare_playback(page, fixture):
    page.clock.install()
    outcomes=[]
    for mode in ["automático","manual","omitir"]:
        page.click("#homeBtn")
        name="Reproducción "+mode
        page.locator('input[type=file]').set_input_files({"name":name+".json","mimeType":"application/json","buffer":json.dumps(fixture).encode()})
        page.wait_for_selector(".board")
        page.evaluate("()=>{let seed=21;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)}")
        page.get_by_role("button",name="Fin de turno",exact=True).click()
        if mode=="automático":
            page.clock.run_for(90000)
        elif mode=="manual":
            page.get_by_text("Pausar",exact=True).click()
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
    page.add_init_script("let seed=431; Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)")
    page.goto(url)
    assert page.locator("#newGame").count(), errors or page.locator("body").inner_text()
    page.click("#newGame")
    assert page.locator(".creator-shell select").count() == 0, "El creador no debe usar elementos <select>"
    fit(page)
    page.fill("#heroName", "Ada")
    forward = page.get_by_role("button", name="Siguiente paso →")
    forward.click()
    fit(page)
    for _ in range(5):
        page.locator('[data-alloc="0,0,1"]').click()
    assert "+" in page.locator(".paper-sheet").inner_text()
    forward.click()
    page.locator("[data-wisdom]:enabled").first.click()
    forward.click()
    page.locator("[data-talent]").first.click()
    forward.click()
    fit(page)
    forward.click()
    fit(page)
    page.locator("#start").click()
    for section in ["party","shop","journal","relics","books","traits"]:
        page.select_option("select[aria-label='Sección del refugio']",section)
        fit(page)
        assert page.locator("#campbody").is_visible()
    check_camp_purchases(page)
    page.get_by_role("button",name="Misión",exact=True).click()
    reach(page, "#go").click()
    if page.locator("#battlePlayback").is_visible():
        page.get_by_text("Omitir", exact=True).click()
    if page.locator(".tile.move").count():
        before=page.evaluate("JSON.stringify(localStorage)")
        reach(page,".tile.move").click()
        page.get_by_text("Cancelar",exact=True).click()
        assert page.evaluate("JSON.stringify(localStorage)") == before
        reach(page,".tile.move").click()
        page.get_by_text("Confirmar",exact=True).click()
        if page.locator("#battlePlayback").is_visible():
            page.get_by_text("Omitir",exact=True).click()
    for width, height in [(320,568),(390,844),(844,390),(768,1024),(1366,768)]:
        page.set_viewport_size({"width":width,"height":height})
        page.wait_for_timeout(80)
        fit(page)
        reach(page, ".tile.current:not([hidden])") if page.locator(".tile.current:not([hidden])").count() else reach(page,".tile:not([hidden])")
    battle_fixture=page.evaluate("""()=>JSON.parse(localStorage[Object.keys(localStorage).find(k=>k.startsWith('tq:campaign:'))]).game""")
    page.get_by_role("button", name="Fin de turno", exact=True).click()
    page.get_by_role("button", name="Pausar", exact=True).click()
    assert not page.locator("#duel").is_visible()
    stored = page.evaluate("JSON.stringify(localStorage)")
    page.get_by_text("Siguiente",exact=True).click()
    if page.locator("#battlePlayback").is_visible():
        page.get_by_text("Omitir",exact=True).click()
    assert page.evaluate("JSON.stringify(localStorage)") == stored
    page.click("#homeBtn")
    game = page.evaluate("""()=>JSON.parse(localStorage[Object.keys(localStorage).find(k=>k.startsWith('tq:campaign:'))]).game""")
    page.locator('input[type=file]').set_input_files({"name":"copia.json","mimeType":"application/json","buffer":json.dumps(game).encode()})
    page.wait_for_selector(".board")
    page.click("#homeBtn")
    assert page.locator(".save-card").count()==2
    page.locator('input[type=file]').set_input_files({"name":"error.json","mimeType":"application/json","buffer":b"{}"})
    page.wait_for_selector("#message:not([hidden])")
    assert page.locator(".save-card").count()==2
    page.reload()
    page.click("#resume")
    assert page.locator(".board").count()==1
    compare_playback(page,battle_fixture)
    for phase, action in [("lost","Reintentar"),("victory","Siguiente encuentro"),("won","Volver al inicio")]:
        page.click("#homeBtn")
        fixture={**game,"phase":phase}
        page.locator('input[type=file]').set_input_files({"name":phase+".json","mimeType":"application/json","buffer":json.dumps(fixture).encode()})
        page.wait_for_selector("#go")
        assert action in page.locator("#go").inner_text()
        reach(page,"#go").click()
        if phase=="won":
            assert page.locator("#newGame").is_visible()
        else:
            if page.locator("#battlePlayback").is_visible():
                page.get_by_text("Omitir",exact=True).click()
            assert page.locator(".board").count()==1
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
    with sync_playwright() as pw:
        browser=pw.chromium.launch(channel=os.environ.get("PW_CHANNEL"))
        run(browser.new_page(viewport={"width":390,"height":844}),f"http://127.0.0.1:{server.server_port}")
        browser.close()
    server.shutdown()
    print("Expedición, biblioteca y cinco ventanas OK")
