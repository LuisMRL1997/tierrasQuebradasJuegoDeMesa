"""Two independent browsers against a real HTTP/SSE server on loopback."""
import os
import subprocess
import threading
from functools import partial
from pathlib import Path

from playwright.sync_api import expect, sync_playwright
from expedition import Handler, Server, VIEWPORTS

ROOT = Path(__file__).resolve().parents[2]


def start_backend(origin):
    script = """
import {createMultiplayerServer} from './server/multiplayer-server.mjs';
const app = createMultiplayerServer({
  allowedOrigins:[process.argv[1]],accessKey:'K'.repeat(43),roomOptions:{makeSeed:()=>7}
});
const address=await app.listen({port:0});
console.log('http://127.0.0.1:'+address.port);
process.on('SIGTERM',async()=>{await app.close();process.exit(0);});
"""
    process = subprocess.Popen(
        ["node", "--input-type=module", "-e", script, origin],
        cwd=ROOT, stdout=subprocess.PIPE, text=True,
    )
    return process


def synchronized(left, right, revision):
    for page in [left, right]:
        expect(page.locator("#room-revision")).to_have_text(
            f"Revisión {revision} · 2/4 jugadores"
        )


def create_hero(page, cls, name):
    page.locator("#create-hero").click()
    creator = page.frame_locator(".creator-frame")
    creator.locator("#heroName").fill(name)
    creator.locator(f'[data-pick-class="{cls}"]').click()
    creator.locator('[data-appearance-mode="3d"]').click()
    creator.locator('[data-jump-step="1"]').first.click()
    for attribute in range(5):
        creator.locator('[data-alloc$=",1"]:not([disabled])').first.click()
    creator.locator('[data-jump-step="3"]').first.click()
    creator.locator('.creator-step-body [data-talent]:not([disabled])').first.click()
    creator.locator('[data-jump-step="2"]').first.click()
    creator.locator('.creator-step-body [data-wisdom$=",1"]:not([disabled])').first.click()
    creator.locator('[data-jump-step="5"]').first.click()
    if os.environ.get("SHOTS"):
        page.screenshot(path=f"{os.environ['SHOTS']}/mp-creador-{cls}.png")
    creator.locator("#start").click()
    expect(page.locator(".creator-frame")).to_have_count(0)


def run(browser, origin, backend):
    contexts = [
        browser.new_context(viewport={"width": 390, "height": 844}),
        browser.new_context(viewport={"width": 1366, "height": 768}),
    ]
    try:
        a, b = [context.new_page() for context in contexts]
        errors = []
        for page in (a, b):
            page.on("pageerror", lambda error: errors.append(str(error)))
            page.goto(origin)
            page.get_by_role("button", name="Online").click()
            page.get_by_role("button", name="Combate cooperativo").click()
            expect(page.locator("#entry")).to_be_visible()
        for page, choice in ((a, "#choose-create"), (b, "#choose-join")):
            page.locator(choice).click()
            page.locator("#advanced summary").click()
            page.locator("#server-url").fill(backend)
        a.locator("#create-room").click()
        expect(a.locator("#player-name-error")).to_contain_text("nombre")
        a.locator("#player-name").fill("Luis <prueba>")
        a.locator("#create-room").click()
        expect(a.locator("#online-message")).to_contain_text("clave privada")
        a.locator("#server-access-key").fill("K" * 43)
        a.locator("#create-room").click()
        expect(a.locator("#connection")).to_have_text("Sincronizado")
        expect(a.locator("#invite-code")).to_be_visible()
        assert a.locator("#server-access-key").input_value() == ""
        assert a.evaluate("""() => !Object.values(sessionStorage).some(v => v.includes('K'.repeat(43)))""")
        code = a.locator("#invite-code").input_value()
        assert code
        b.locator("#player-name").fill("John")
        b.locator("#invite-input").fill(code)
        b.locator("#join-room").click()
        expect(b.locator("#connection")).to_have_text("Sincronizado")
        synchronized(a, b, 2)
        a.reload()
        expect(a.locator("#connection")).to_have_text("Sincronizado")
        synchronized(a, b, 2)
        expect(a.locator("#invite-code")).to_have_value(code)
        expect(a.locator("#lobby-members")).to_contain_text("Luis <prueba> (tú)")
        expect(b.locator("#lobby-members")).to_contain_text("Luis <prueba>")
        for page, cls, name, revision in [
            (a, "barbaro", "Ada", 3), (b, "conjurador", "Zoe", 4)
        ]:
            create_hero(page, cls, name)
            synchronized(a, b, revision)
        expect(a.locator("#start-room")).to_be_disabled()
        if os.environ.get("SHOTS"):
            a.screenshot(path=f"{os.environ['SHOTS']}/mp-sala-movil.png")
            b.screenshot(path=f"{os.environ['SHOTS']}/mp-sala-escritorio.png")
        a.locator("#ready").click()
        synchronized(a, b, 5)
        b.locator("#ready").click()
        synchronized(a, b, 6)
        a.locator("#start-room").click()
        synchronized(a, b, 7)
        expect(b.locator("#start-encounter")).to_be_hidden()
        a.locator("#start-encounter").click()
        synchronized(a, b, 8)
        expect(a.locator("#online-board .online-cell")).to_have_count(100)
        expect(b.locator("#online-board .online-cell")).to_have_count(100)
        actor, waiting = (a, b) if a.locator("#turn-label").inner_text().startswith("Tu turno") else (b, a)
        expect(waiting.locator("#end-turn")).to_be_disabled()
        expect(waiting.locator('[data-action="move"]')).to_be_disabled()
        actor.locator('[data-action="move"]').click()
        target = actor.locator(".online-cell.legal-move").first
        expect(target).to_be_enabled()
        x, y = target.get_attribute("data-x"), target.get_attribute("data-y")
        target.click()
        expect(actor.locator("#confirm-action")).to_be_enabled()
        actor.locator("#confirm-action").click()
        synchronized(a, b, 9)
        b.reload()
        expect(b.locator("#connection")).to_have_text("Sincronizado")
        synchronized(a, b, 9)
        for page in (a, b):
            expect(page.locator(f'.online-cell[data-x="{x}"][data-y="{y}"]')).to_have_class(
                "online-cell hero current"
            )
        actor.locator("#end-turn").click()
        synchronized(a, b, 10)
        for width, height in VIEWPORTS:
            a.set_viewport_size({"width": width, "height": height})
            assert a.evaluate("""() => document.documentElement.scrollWidth <= innerWidth+1
                && document.documentElement.scrollHeight <= innerHeight+1""")
            a.locator("#end-turn").scroll_into_view_if_needed()
            box = a.locator("#end-turn").bounding_box()
            assert box and box["width"] > 0 and box["height"] > 0
            assert box["x"] >= 0 and box["x"]+box["width"] <= width+1
            assert box["y"] >= 0 and box["y"]+box["height"] <= height+1
        a.on("dialog", lambda dialog: dialog.accept())
        a.locator("#close-room").click()
        synchronized(a, b, 11)
        expect(b.locator("#room-heading")).to_have_text("Sala cerrada")
        assert not errors, errors
    finally:
        for context in contexts:
            context.close()


if __name__ == "__main__":
    server = Server(("127.0.0.1", 0), partial(Handler, directory=ROOT))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    origin = f"http://127.0.0.1:{server.server_port}"
    backend = start_backend(origin)
    try:
        url = backend.stdout.readline().strip()
        assert url.startswith("http://127.0.0.1:"), "El backend de prueba no arrancó"
        with sync_playwright() as pw:
            browser = pw.chromium.launch(channel=os.environ.get("PW_CHANNEL"))
            try:
                run(browser, origin, url)
            finally:
                browser.close()
        print("Dos navegadores: sala, fichas, turnos, tablero y cierre OK")
    finally:
        backend.terminate()
        try:
            backend.wait(timeout=5)
        except subprocess.TimeoutExpired:
            backend.kill()
            backend.wait()
        server.shutdown()
        server.server_close()
