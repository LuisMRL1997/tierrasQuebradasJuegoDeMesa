"""Two independent browsers against a real HTTP/SSE server on loopback."""
import json
import os
import subprocess
import threading
import time
from functools import partial
from pathlib import Path

from playwright.sync_api import expect, sync_playwright
from expedition import Handler, Server, timed
from diagnostics import capture_failure

ROOT = Path(__file__).resolve().parents[2]
HEROES = json.loads((ROOT / "tests/fixtures/multiplayer-e2e-heroes.json").read_text(encoding="utf-8"))


VIEWPORTS = [(390, 844), (844, 390), (768, 1024), (1024, 768), (1366, 768)]


def start_backend(origin):
    script = """
import {createMultiplayerServer} from './server/multiplayer-server.mjs';
const app = createMultiplayerServer({
  allowedOrigins:[process.argv[1]],accessKey:'K'.repeat(43),roomOptions:{makeSeed:()=>'semilla1'},
  // El bot prueba órdenes hasta dar con una legal: supera con creces el ritmo de una persona.
  limits:{requestsPerMinute:100000,globalRequestsPerMinute:100000,guestCommandsPerMinute:100000}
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


# Llamadas de dibujo WebGL durante unos fotogramas, tras dejar pasar los efectos puntuales.
DRAWS = """async change => {
  const viewport = document.querySelector('.combat3d-viewport');
  const next = () => new Promise(requestAnimationFrame);
  while (viewport.dataset.vfx?.split(':')[1] !== '0') await next();
  await next();
  await next();
  const proto = WebGL2RenderingContext.prototype;
  const names = ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced'];
  const originals = names.map(name => proto[name]);
  let draws = 0;
  names.forEach((name, index) => {
    proto[name] = function (...args) { draws++; return originals[index].apply(this, args); };
  });
  if (change) document.querySelector(`.combat3d-toolbar [aria-label="${change}"]`).click();
  for (let frame = 0; frame < 3; frame++) await next();
  names.forEach((name, index) => { proto[name] = originals[index]; });
  return draws;
}"""


def synchronized(pages, revision=None):
    if revision:
        for page in pages:
            expect(page.locator("#room-revision")).to_have_text(
                f"Revisión {revision} · {len(pages)}/4 jugadores"
            )


def shot(page, name):
    if os.environ.get("SHOTS"):
        page.screenshot(path=f"{os.environ['SHOTS']}/{name}.png", timeout=120000)


def choose_card(creator, selector):
    """Busca la tarjeta concreta aunque la paginación o el orden del catálogo cambien."""
    card = creator.locator(f".creator-step-body {selector}")
    previous = creator.locator("#older")
    next_page = creator.locator("#newer")
    while previous.is_enabled():
        previous.click()
    for _ in range(100):
        if card.count():
            expect(card).to_be_enabled()
            card.click()
            return
        assert next_page.is_enabled(), f"No se encontró la tarjeta {selector}"
        next_page.click()
    raise AssertionError(f"No se encontró la tarjeta {selector} después de paginar")


def create_hero(page, cls, name):
    page.locator("#create-hero").click()
    creator = page.frame_locator(".creator-frame")
    creator.locator("#heroName").fill(name)
    creator.locator(f'[data-pick-class="{cls}"]').click()
    creator.locator('[data-jump-step="1"]').first.click()
    build = HEROES[cls]
    for attribute, points in enumerate(build["attrs"]):
        for _ in range(points):
            creator.locator(f'[data-alloc$=",{attribute},1"]').first.click()
    creator.locator('[data-jump-step="3"]').first.click()
    choose_card(creator, f'[data-talent$=",{build["talents"][0]}"]')
    creator.locator('[data-jump-step="2"]').first.click()
    for skill, rank in build["learned"].items():
        for _ in range(rank):
            choose_card(creator, f'[data-wisdom$=",{skill},1"]')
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
    frame.wait_for_function(f"() => window.scenarioExplorer.state().trigger === '{trigger}'", timeout=8000)


def seen(frame, participant, x, z):
    frame.wait_for_function(f"""() => window.scenarioExplorer.state().party
        .some(p => p.id === '{participant}' && Math.hypot(p.x - ({x}), p.z - ({z})) < 0.3)""", timeout=15000)


def cross(frames, x, z, door, name):
    """Cada jugador cruza la puerta por su cuenta."""
    for frame in frames:
        place(frame, x, z, door)
        frame.locator("#action").click()
        entered([frame], name)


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
    timed("cargar oficina", entered, frames, "alveric-office")
    for frame in frames:
        frame.wait_for_function(f"() => window.scenarioExplorer.state().party.length === {len(pages)}")
    host, guest = frames[0], frames[1]
    host.locator(".tq-guide").get_by_role("button", name="Ayuda", exact=True).click()
    expect(host.locator(".tq-guide")).to_contain_text("Moverse y mirar")
    expect(guest.locator(".tq-guide")).not_to_contain_text("Moverse y mirar")
    host.locator(".tq-guide").get_by_role("button", name="Omitir tutorial").click()
    assert guest.evaluate("localStorage.getItem('tq:tutorial')") is None
    place(host, 1.4, -0.4, "hablar-alveric")
    seen(guest, "p1", 1.4, -0.4)
    host.locator("#action").click()
    shot(pages[0], f"mp-oficina-dialogo-{len(pages)}")
    host.get_by_role("button", name="Aceptamos el encargo.").click()
    for frame in frames:
        expect(frame.locator("#journal")).to_contain_text("nino desaparecido (aceptada)")
    host.get_by_role("button", name="En marcha.").click()
    for _ in range(6):
        host.locator("#zoom-in").click()
    pages[0].wait_for_timeout(1500)
    shot(pages[0], f"mp-alveric-{len(pages)}")
    for _ in range(6):
        host.locator("#zoom-out").click()
    shot(pages[1], f"mp-oficina-{len(pages)}")
    timed("cargar calles de Cazal", cross, frames, 0, 3.0, "puerta-calle", "cazal-streets")
    expect(guest.locator("#teammates")).to_contain_text("Calles de Cazal")
    host.locator("#ping").click()
    expect(guest.locator("#status")).to_contain_text("señala algo en Calles de Cazal")
    shot(pages[0], f"mp-cazal-movil-{len(pages)}")
    shot(pages[1], f"mp-cazal-{len(pages)}")
    if len(pages) == 2:
        # La ruta cruza el acecho oculto sin salir de la parcela (0,0);
        # empieza y acaba fuera del radio y no se detiene dentro.
        host.evaluate("() => window.scenarioExplorer.teleport(1.9, 2.75)")
        seen(guest, "p1", 1.9, 2.75)
        host.evaluate("() => window.scenarioExplorer.walkTo({x: 1.9, z: 0.06})")
    else:
        host.evaluate("() => window.scenarioExplorer.teleport(3, 1.4)")
    fights = [timed(f"abrir combate del jugador {index + 1}", combat, page)
              for index, page in enumerate(pages)]
    if len(pages) == 2:
        x, z = fights[0].evaluate("""() => {
            const {x, z} = window.tqOnlineCombat.snapshot().exploration.participants.find(p => p.id === 'p1');
            return [x, z];
        }""")
        assert 0 <= x < 3 and 0 <= z < 3 and (x - 3)**2 + (z - 1.4)**2 <= 1.3**2, (x, z)
    for fight in fights:
        fight.wait_for_function("() => !document.body.innerText.includes('Cargando 3D')", timeout=60000)
    pages[0].wait_for_timeout(1500)
    shot(pages[0], f"mp-combate-movil-{len(pages)}")
    shot(pages[1], f"mp-combate-{len(pages)}")
    return frames, fights


def battle(pages):
    """Juega el combate con las mismas órdenes que envía la barra: atacar, acercarse o pasar."""
    for step in range(600):
        fights = [fight for fight in map(combat_or_none, pages) if fight]
        if not fights:
            if not any(combat_or_none(page) for page in pages):
                return
        for fight in fights:
            try:
                played = fight.evaluate(PLAY_TURN)
            except Exception:
                played = False
            if played:
                break
        pages[0].wait_for_timeout(100)
    banners = [fight.locator("#turn-status").inner_text() for fight in map(combat_or_none, pages) if fight]
    raise AssertionError(f"El combate no terminó: {banners}")


PLAY_TURN = """async () => {
    const hook = window.tqOnlineCombat, state = hook.snapshot();
    if (state.phase !== 'battle') return false;
    if (!document.querySelector('#turn-status').textContent.startsWith('Tu turno')) return false;
    const accepted = async intent => (await hook.order(intent)).accepted;
    const me = state.party.find(u => u.id === hook.actor());
    const foes = state.enemies.filter(e => e.hp > 0).sort((a, b) => a.hp - b.hp);
    for (const action of [...Object.keys(me.learned ?? {}), 'hit']) {
        for (const {x, y} of foes) {
            if (await accepted({kind: 'act', action, target: {x, y}, choices: {}})) return true;
        }
    }
    const gap = (x, y) => Math.min(...foes.map(e => Math.abs(e.x - x) + Math.abs(e.y - y)));
    const cells = [];
    // Mismo desempate de casillas que en tests/helpers/campaign-room.mjs.
    for (let y = 0; y < 10; y++) for (let x = 0; x < 10; x++) if (gap(x, y) < gap(me.x, me.y)) cells.push({x, y});
    cells.sort((a, b) => gap(a.x, a.y) - gap(b.x, b.y));
    for (const target of cells.slice(0, 40)) {
        if (await accepted({kind: 'act', action: 'move', target, choices: {}})) return true;
    }
    return await accepted({kind: 'endTurn'});
}"""


def win(pages):
    """Una derrota deja el encuentro pendiente: se avisa y se puede reintentar."""
    for attempt in range(8):
        timed(f"combate, intento {attempt + 1}", battle, pages)
        frames = [explorer(page) for page in pages]
        frames[0].wait_for_selector("#results[open]", timeout=30000)
        if "Victoria" in frames[0].locator("#results-title").text_content():
            return
        for frame in frames:
            frame.locator("#results button", has_text="Volver a explorar").click(timeout=30000)
        # El acecho no vuelve a saltar hasta que alguien se aleja de él.
        frames[0].evaluate("() => window.scenarioExplorer.teleport(0, 0)")
        frames[0].wait_for_timeout(1500)
        frames[0].evaluate("() => window.scenarioExplorer.teleport(3, 1.4)")
        for page in pages:
            combat(page)
    raise AssertionError("No se ganó el combate")


def combat_or_none(page):
    for frame in page.frames:
        if frame.url.endswith("online-combat.html"):
            try:
                if frame.evaluate("() => !!window.tqOnlineCombat?.snapshot?.() && window.tqOnlineCombat.snapshot().phase === 'battle'"):
                    return frame
            except Exception:
                return None
    return None


def rendered_frames(frame):
    return frame.evaluate("() => window.scenarioExplorer.state().renderedFrames")


def wait_results(page):
    frame = explorer(page)
    frame.wait_for_selector("#results[open]", timeout=30000)
    frame.wait_for_function("() => window.scenarioExplorer.state().renderMode === 'modal'")
    return frame


def vote_loot(explorers):
    loot = explorers[0].locator("#results select[data-loot]")
    if not loot.count():
        return False
    key = loot.first.get_attribute("data-loot")
    for frame in explorers:
        frame.locator(f'#results select[data-loot="{key}"]').select_option("p0")
    for frame in explorers:
        expect(frame.locator("#results")).to_contain_text("Para ")
    return True


def manage_character(page, frame, index, players):
    frame.locator("#manage").click()
    frame.wait_for_function("() => window.scenarioExplorer.state().renderMode === 'covered'")
    before = rendered_frames(frame)
    # El localizador de iframe espera a su documento, incluso si todavía navega desde about:blank.
    panel = frame.frame_locator(".manage-frame")
    panel.locator("#manage-character").wait_for()
    shot(page, f"mp-personaje-{'movil-' if index == 0 else ''}{players}")
    timed("seleccionar ficha ajena", panel.locator("#manage-character").select_option, f"p{1 - index}")
    for tab in ("learn", "talents"):
        timed(f"abrir pestaña {tab}", panel.locator(f'[data-manage-tab="{tab}"]').click)
        assert panel.locator("#campbody button:not([disabled])").count() == 0, "Se puede editar a un compañero"
    assert rendered_frames(frame) == before, "Se dibujó el mapa bajo el panel opaco"
    panel.locator("#manage-close").click()
    expect(frame.locator(".manage-frame")).to_have_count(0)
    frame.wait_for_function(
        "(before) => window.scenarioExplorer.state().renderedFrames > before", arg=before)


def results(pages):
    explorers = [timed(f"resultados del jugador {index + 1}", wait_results, page)
                 for index, page in enumerate(pages)]
    shot(pages[0], f"mp-resultados-movil-{len(pages)}")
    shot(pages[1], f"mp-resultados-{len(pages)}")
    if timed("voto y adjudicación del botín", vote_loot, explorers):
        shot(pages[1], f"mp-botin-adjudicado-{len(pages)}")
    for index, frame in enumerate(explorers):
        timed(f"cerrar resultados del jugador {index + 1}",
              frame.locator("#results button", has_text="Volver a explorar").click)
    for index, page in enumerate(pages[:2]):
        timed(f"panel del jugador {index + 1}", manage_character, page, explorers[index], index, len(pages))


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
    # Con movimiento reducido el tablero está quieto: redibujarlo en cada ventana deja sin atender los clics.
    for fight in fights:
        expect(fight.locator(".combat3d-labels > *").first).to_be_attached(timeout=60000)
        assert fight.evaluate(DRAWS, None) == 0
    assert fights[1].evaluate(DRAWS, "Acercar") > 0
    action_menu(pages, fights, actor)
    before = fights[actor].evaluate("() => window.tqOnlineCombat.snapshot()")
    fights[actor].locator("[data-confirm-end]").click()
    fights[actor].wait_for_function(
        f"() => JSON.stringify(window.tqOnlineCombat.snapshot()) !== {json.dumps(json.dumps(before, ensure_ascii=False, separators=(',', ':')))}")


def action_menu(pages, fights, actor):
    """Los atajos funcionan en cada ventana y la preferencia de confirmar es de cada participante."""
    menu = fights[actor]
    title = menu.locator("#battleActionsTitle")
    menu.locator("body").press("1")
    expect(title).to_have_text("Habilidades")
    menu.locator("body").press("Escape")
    expect(title).to_have_text("Acciones")
    menu.locator("[data-menu-confirm]").uncheck()
    menu.wait_for_function("() => JSON.stringify(window.tqOnlineCombat.snapshot()).includes('\"confirm\":false')")
    expect(menu.locator("[data-menu-confirm]")).not_to_be_checked()
    expect(fights[(actor + 1) % len(fights)].locator("[data-menu-confirm]")).to_be_checked()
    # En el turno de un compañero sus armas se ven, pero no se pueden reordenar desde otra ventana.
    mate = fights[(actor + 1) % len(fights)]
    mate.locator("body").press("2")
    mate.locator("body").press("3")
    expect(mate.locator(".am-card").first).to_be_visible()
    expect(mate.locator("[data-menu-star]")).to_have_count(0)
    mate.locator("body").press("Escape")
    shot(pages[actor], f"mp-menu-{len(pages)}")


def warehouse(pages):
    """La puerta del edificio sospechoso se abre tras la emboscada y cada jugador la cruza."""
    frames = [explorer(page) for page in pages]
    timed("cargar almacén", cross, frames, 5.5, -2.4, "puerta-fabrica", "cazal-warehouse")
    pages[1].wait_for_timeout(1500)
    shot(pages[1], f"mp-almacen-{len(pages)}")


def fits(pages):
    """Ninguna orientación deja la exploración con desplazamiento horizontal ni sin salida."""
    page = pages[0]
    frame = explorer(page)
    original = page.viewport_size
    for width, height in VIEWPORTS:
        page.set_viewport_size({"width": width, "height": height})
        assert frame.evaluate("() => document.documentElement.scrollWidth <= innerWidth + 1"), (width, height)
        box = frame.locator("#leave").bounding_box()
        assert box and box["x"] >= 0 and box["x"] + box["width"] <= width + 1, (width, height)
    page.set_viewport_size(original)


def close_room(pages):
    for page in pages:
        explorer(page).locator("#leave").click()
        expect(page.locator(".combat-frame")).to_have_count(0)
    pages[0].on("dialog", lambda dialog: dialog.accept())
    pages[0].locator("#close-room").click()
    for page in pages:
        expect(page.locator("#room-heading")).to_have_text("Sala cerrada")


def run(browser, origin, backend, players):
    sizes = [{"width": 390, "height": 844}] + [{"width": 1366, "height": 768}] * (players - 1)
    contexts = [browser.new_context(viewport=size, reduced_motion="reduce") for size in sizes]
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
            timed(f"creación del héroe {index + 1}", create_hero, page,
                  ["barbaro", "conjurador"][index % 2], ["Ada", "Zoe", "Bru", "Iris"][index])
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
        frames, fights = timed("exploración y entrada al combate", explore, pages)
        timed("turnos, menú y renderizado 3D", turns, pages, fights)
        pages[1].reload()
        fights[1] = timed("reconexión al combate", combat, pages[1])
        # Reconectar no repite las acciones anteriores del combate.
        replayed = fights[1].evaluate(
            "() => window.tqAudio.engine.history.filter(id => /^(combat|magic)\\./.test(id))")
        assert replayed == [], replayed
        if players == 2:
            timed("victoria", win, pages)
            # Armas y magia solo suenan al reproducir lo ejecutado: comparar estados no las produce.
            struck = [explorer(page).evaluate(
                "() => window.tqAudio.engine.history.filter(id => /^(combat\\.(swing|cut|blunt|thrust|melee|impact)|magic\\.)/.test(id))")
                for page in pages]
            # La ventana recargada sigue muda hasta que alguien la toque.
            assert any(struck), struck
            timed("recompensas y panel de personajes", results, pages)
            timed("ajuste de ventanas", fits, pages)
            timed("almacén", warehouse, pages)
            timed("cierre de sala", close_room, pages)
        assert not errors, errors
    except Exception:
        capture_failure(contexts, f"multiplayer-{players}")
        raise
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
                    timed(f"campaña con {players} jugadores", run, browser, origin, url, players)
            finally:
                browser.close()
        print(f"Campaña cooperativa ({os.environ.get('PLAYERS', '2,4')} navegadores) OK")
    finally:
        backend.terminate()
        try:
            backend.wait(timeout=5)
        except subprocess.TimeoutExpired:
            backend.kill()
            backend.wait()
        server.shutdown()
        server.server_close()
