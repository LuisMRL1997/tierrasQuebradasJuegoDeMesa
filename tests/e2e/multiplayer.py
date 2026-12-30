"""Two independent browsers against a real HTTP/SSE server on loopback."""
import json
import os
import subprocess
import threading
import time
from functools import partial
from pathlib import Path

from playwright.sync_api import expect, sync_playwright
from expedition import Handler, Server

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


def synchronized(pages, revision=None):
    if revision:
        for page in pages:
            expect(page.locator("#room-revision")).to_have_text(
                f"Revisión {revision} · {len(pages)}/4 jugadores"
            )


def shot(page, name):
    if os.environ.get("SHOTS"):
        page.screenshot(path=f"{os.environ['SHOTS']}/{name}.png")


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
    shot(page, f"mp-creador-{cls}")
    creator.locator("#start").click()
    expect(page.locator(".creator-frame")).to_have_count(0)


def explorer(page):
    page.wait_for_function("""() => [...document.querySelectorAll('.combat-frame')]
        .some(frame => frame.contentWindow.scenarioExplorer)""", timeout=30000)
    return next(frame for frame in page.frames if frame.url.endswith("online-explore.html"))


def entered(frames, name):
    for frame in frames:
        frame.wait_for_function(
            f"() => window.scenarioExplorer.state().map === '{name}' && !window.scenarioExplorer.state().busy",
            timeout=30000)


def place(frame, x, z, trigger):
    frame.evaluate(f"() => window.scenarioExplorer.teleport({x}, {z})")
    try:
        frame.wait_for_function(f"() => window.scenarioExplorer.state().trigger === '{trigger}'", timeout=8000)
    except Exception:
        print("DEBUG", frame.evaluate("() => JSON.stringify([window.scenarioExplorer.state(), document.querySelector('#status').textContent, document.querySelector('#dialog').hidden, document.hidden])"))
        frame.page.screenshot(path="/tmp/phase9e2-screenshots/debug.png")
        raise


def seen(frame, participant, x, z):
    frame.wait_for_function(f"""() => window.scenarioExplorer.state().party
        .some(p => p.id === '{participant}' && Math.hypot(p.x - ({x}), p.z - ({z})) < 0.3)""", timeout=15000)


def combat(page):
    # Tras recargar en pleno combate la vista táctica se abre sin montar antes el explorador.
    deadline = time.monotonic() + 30
    while time.monotonic() < deadline:
        for frame in page.frames:
            if frame.url.endswith("online-combat.html") and frame.evaluate("() => !!window.tqOnlineCombat?.snapshot?.()"):
                return frame
        page.wait_for_timeout(200)
    raise AssertionError("No se abrió el combate compartido")


def explore(pages):
    frames = [explorer(page) for page in pages]
    entered(frames, "alveric-office")
    for frame in frames:
        frame.wait_for_function(f"() => window.scenarioExplorer.state().party.length === {len(pages)}")
    host, guest = frames[0], frames[1]
    place(host, 1.4, -0.4, "hablar-alveric")
    seen(guest, "p1", 1.4, -0.4)
    host.locator("#action").click()
    shot(pages[0], f"mp-oficina-dialogo-{len(pages)}")
    host.get_by_role("button", name="Aceptamos el encargo.").click()
    for frame in frames:
        expect(frame.locator("#journal")).to_contain_text("nino desaparecido (aceptada)")
    host.get_by_role("button", name="En marcha.").click()
    shot(pages[1], f"mp-oficina-{len(pages)}")
    place(host, 0, 3.0, "puerta-calle")
    host.locator("#action").click()
    entered(frames, "cazal-streets")
    shot(pages[0], f"mp-cazal-movil-{len(pages)}")
    shot(pages[1], f"mp-cazal-{len(pages)}")
    host.evaluate("() => window.scenarioExplorer.teleport(3, 1.4)")
    fights = [combat(page) for page in pages]
    shot(pages[0], f"mp-combate-movil-{len(pages)}")
    shot(pages[1], f"mp-combate-{len(pages)}")
    return frames, fights


def turns(pages, fights):
    """Cada ventana solo puede terminar su propio turno; el servidor avanza para todas."""
    def mine():
        texts = [fight.locator("#turn-status").inner_text() for fight in fights]
        owners = [i for i, text in enumerate(texts) if text.startswith("Tu turno")]
        return owners[0] if len(owners) == 1 else None
    for fight in fights:
        fight.wait_for_function("() => /turno/i.test(document.querySelector('#turn-status').textContent)")
    actor = mine()
    assert actor is not None
    before = fights[actor].evaluate("() => window.tqOnlineCombat.snapshot()")
    fights[actor].locator("[data-confirm-end]").click()
    fights[actor].wait_for_function(
        f"() => JSON.stringify(window.tqOnlineCombat.snapshot()) !== {json.dumps(json.dumps(before, ensure_ascii=False, separators=(',', ':')))}")


def run(browser, origin, backend, players):
    sizes = [{"width": 390, "height": 844}] + [{"width": 1366, "height": 768}] * (players - 1)
    contexts = [browser.new_context(viewport=size) for size in sizes]
    try:
        pages = [context.new_page() for context in contexts]
        errors = []
        for page in pages:
            page.on("pageerror", lambda error: errors.append(str(error)))
            page.goto(origin)
            page.get_by_role("button", name="Online").click()
            page.get_by_role("button", name="Combate cooperativo").click()
            expect(page.locator("#entry")).to_be_visible()
        host, guests = pages[0], pages[1:]
        for page in pages:
            page.locator("#choose-create" if page is host else "#choose-join").click()
            page.locator("#advanced summary").click()
            page.locator("#server-url").fill(backend)
        host.locator("#create-room").click()
        expect(host.locator("#player-name-error")).to_contain_text("nombre")
        host.locator("#player-name").fill("Luis <prueba>")
        host.locator("#create-room").click()
        expect(host.locator("#online-message")).to_contain_text("clave privada")
        host.locator("#server-access-key").fill("K" * 43)
        host.locator("#create-room").click()
        expect(host.locator("#connection")).to_have_text("Sincronizado")
        expect(host.locator("#invite-code")).to_be_visible()
        assert host.locator("#server-access-key").input_value() == ""
        assert host.evaluate("""() => !Object.values(sessionStorage).some(v => v.includes('K'.repeat(43)))""")
        code = host.locator("#invite-code").input_value()
        assert code
        guests[0].locator("#player-name").fill("John")
        guests[0].locator("#invite-input").fill("XXXXXXXXXX")
        guests[0].locator("#join-room").click()
        expect(guests[0].locator("#online-message")).to_contain_text("no existe")
        for index, page in enumerate(guests):
            if page.locator("#new-session").is_visible():
                page.locator("#new-session").click()
                page.locator("#choose-join").click()
                page.locator("#advanced summary").click()
                page.locator("#server-url").fill(backend)
            page.locator("#player-name").fill(f"Invitado {index + 1}")
            page.locator("#invite-input").fill(code)
            page.locator("#join-room").click()
            expect(page.locator("#connection")).to_have_text("Sincronizado")
        revision = players
        synchronized(pages, revision)
        host.reload()
        expect(host.locator("#connection")).to_have_text("Sincronizado")
        expect(host.locator("#invite-code")).to_have_value(code)
        for index, page in enumerate(pages):
            create_hero(page, ["barbaro", "conjurador"][index % 2], ["Ada", "Zoe", "Bru", "Iris"][index])
            revision += 1
            synchronized(pages, revision)
        expect(host.locator("#start-room")).to_be_disabled()
        shot(host, f"mp-sala-movil-{players}")
        shot(guests[0], f"mp-sala-escritorio-{players}")
        for page in pages:
            page.locator("#ready").click()
            revision += 1
            synchronized(pages, revision)
        host.locator("#start-room").click()
        frames, fights = explore(pages)
        turns(pages, fights)
        pages[1].reload()
        fights[1] = combat(pages[1])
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
                for players in map(int, os.environ.get("PLAYERS", "2,4").split(",")):
                    run(browser, origin, url, players)
            finally:
                browser.close()
        print("Campaña cooperativa con 2 y 4 navegadores: sala, fichas, exploración, combate y recarga OK")
    finally:
        backend.terminate()
        try:
            backend.wait(timeout=5)
        except subprocess.TimeoutExpired:
            backend.kill()
            backend.wait()
        server.shutdown()
        server.server_close()
