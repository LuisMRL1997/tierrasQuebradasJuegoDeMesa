"""Audio: activación, preferencias, música, combate, silencio y archivos ausentes. Launches servir.py itself."""
import json
import subprocess
import sys
import time
from pathlib import Path
from urllib.request import urlopen

from playwright.sync_api import Error as PlaywrightError, expect, sync_playwright
from expedition import enter_archive

ROOT = Path(__file__).resolve().parents[2]
BASE = "http://127.0.0.1:8000"
UNLOCKED = "() => window.tqAudio?.engine.unlocked === true"
HEARD = "() => window.tqAudio.engine.history"


def heard(page, sound, timeout=30000):
    page.wait_for_function("id => window.tqAudio.engine.history.includes(id)", arg=sound, timeout=timeout)


def clear(page):
    page.evaluate("() => { window.tqAudio.engine.history = []; }")


def music_loaded(page, track):
    heard(page, track)
    duration = page.evaluate("""async id => {
        const { engine } = window.tqAudio;
        const [url] = engine.catalog[id].files;
        const response = await fetch(url, { method: 'HEAD' });
        if (response.headers.get('content-type') !== 'audio/mpeg') return 0;
        const buffer = await (engine.buffers.get(url) ?? engine.loading.get(url));
        return buffer?.duration ?? 0;
    }""", track)
    assert 75 <= duration <= 120, f"{track}: duración decodificada {duration} s"


def settings(page, size):
    page.set_viewport_size(size)
    page.goto(f"{BASE}/index.html")
    page.wait_for_function("() => Boolean(window.tqAudio)")
    assert page.evaluate("() => window.tqAudio.engine.unlocked") is False
    assert page.evaluate(HEARD) == []
    page.click("#menuBtn")
    page.wait_for_function(UNLOCKED)
    expect(page.locator("[data-audio-channel]")).to_have_count(5)
    page.locator("[data-audio-channel=music]").fill("20")
    page.locator("[data-audio-mute]").check()
    assert page.evaluate("() => window.tqAudio.engine.buses.general.gain.value") == 0
    overflow = page.evaluate("() => { const d = document.querySelector('#menuDialog'); return d.scrollWidth - d.clientWidth; }")
    assert overflow <= 0, f"el menú desborda {overflow}px"
    page.reload()
    page.click("#menuBtn")
    expect(page.locator("[data-audio-channel=music]")).to_have_value("20")
    expect(page.locator("[data-audio-mute]")).to_be_checked()
    page.locator("[data-audio-mute]").uncheck()
    page.click("#menuClose")
    heard(page, "ui.cancel")


def scenarios_and_combat(page):
    page.goto(f"{BASE}/explore.html?map=alveric-office")
    page.wait_for_function("() => window.scenarioExplorer?.state().map === 'alveric-office'", timeout=60000)
    page.click(".audio-fab")
    page.wait_for_function(UNLOCKED)
    expect(page.locator(".audio-dialog [data-audio-channel]")).to_have_count(5)
    page.click(".audio-dialog [data-audio-close]")
    heard(page, "amb.room")
    assert page.evaluate("() => window.tqAudio.music.track") == "music.safe"
    music_loaded(page, "music.safe")
    clear(page)
    page.select_option("#map-select", "cazal-streets")
    heard(page, "amb.wind")
    heard(page, "world.enter")
    assert page.evaluate("() => window.tqAudio.music.track") == "music.exploration.cazal"
    music_loaded(page, "music.exploration.cazal")
    page.keyboard.down("d")
    page.wait_for_function("() => window.tqAudio.engine.history.some(id => id.startsWith('step.'))", timeout=20000)
    page.keyboard.up("d")
    dialog_pauses_route(page)
    clear(page)
    page.evaluate("() => { window.scenarioExplorer.startEncounter('acecho-cazal'); }")
    page.wait_for_selector("iframe.combat-frame.is-ready", timeout=60000)
    inner = page.query_selector("iframe.combat-frame").content_frame()
    inner.wait_for_function("() => window.tqExploreCombat.snapshot?.().phase === 'battle'", timeout=60000)
    assert inner.evaluate("() => window.tqAudio === window.parent.tqAudio")
    page.wait_for_function("() => window.tqAudio.music.track === 'music.combat.default'")
    music_loaded(page, "music.combat.default")
    timing = page.evaluate("""async () => {
        const { music } = window.tqAudio;
        const base = music.voice;
        music.set('combat', { ...music.layers.combat, intensity: .8 });
        const layer = music.intense;
        const times = await Promise.all([base.started, layer.started]);
        music.set('combat', { ...music.layers.combat, intensity: .4 });
        return {
            unchanged: music.voice === base && music.intense === layer,
            started: times.every(time => time?.buffered),
        };
    }""")
    assert timing == {"unchanged": True, "started": True}
    inner.wait_for_selector(".combat3d-viewport canvas", timeout=60000)
    # Sincronía: el sonido se pide cuando el tablero 3D reproduce la acción ya resuelta.
    # Los aliados ceden el turno hasta que actúa un enemigo y el tablero lo reproduce.
    # Si el grupo cae, el combate se cierra solo.
    fight = "iframe.combat-frame"
    for _ in range(20):
        if not page.query_selector(fight):
            break
        try:
            inner.evaluate("() => document.querySelector('#end')?.click()")
        except PlaywrightError:
            break
        page.wait_for_timeout(2000)
        if any(sound.startswith(("step.", "combat.", "magic.")) for sound in page.evaluate(HEARD)):
            break
    assert any(sound.startswith(("step.", "combat.", "magic.")) for sound in page.evaluate(HEARD)), page.evaluate(HEARD)
    # Deja terminar la reproducción en curso antes de cerrar el combate.
    page.wait_for_timeout(8000)
    # El azar del encuentro puede derribar al grupo antes de que se oiga la primera acción.
    if page.query_selector(fight):
        try:
            inner.evaluate("() => window.tqExploreCombat.finishForTest()")
        except PlaywrightError:
            pass
    page.wait_for_selector(fight, state="detached", timeout=30000)
    page.wait_for_function("() => window.tqAudio.music.track !== 'music.combat.default'")


def refuge_music(page, phase):
    scenario = "subida-nivel" if phase == "camp" else "victoria"
    game = json.loads(subprocess.check_output(
        ["node", "scripts/dev/scenarios.mjs", scenario], cwd=ROOT, timeout=30
    ))
    assert game["phase"] == phase
    game.pop("exploration", None)
    page.goto(f"{BASE}/index.html?modo=expedicion")
    enter_archive(page)
    page.locator("input[type=file]").set_input_files({
        "name": "refugio.json", "mimeType": "application/json",
        "buffer": json.dumps(game).encode(),
    })
    title = "El refugio de Alveric" if phase == "camp" else "Regreso al refugio"
    expect(page.get_by_role("heading", name=title)).to_be_visible()
    assert page.evaluate("() => window.tqAudio.music.track") == "music.safe"
    if phase == "camp":
        page.click("#homeBtn")
        expect(page.get_by_role("heading", name="Tierras Quebradas")).to_be_visible()
        assert page.evaluate("() => window.tqAudio.music.track") == "music.menu"
        enter_archive(page)
        assert page.evaluate("() => window.tqAudio.music.track") == "music.menu"


def class_music(page):
    page.goto(f"{BASE}/index.html?modo=expedicion")
    enter_archive(page)
    page.locator("[data-library-music] summary").click()
    page.select_option("[data-music-class]", "mistico")
    page.select_option("[data-music-version]", "motif")
    page.click("[data-preview-play]")
    page.wait_for_function("() => window.tqAudio.music.track === 'music.class.mistico.motif'")
    assert page.evaluate("async () => Boolean((await window.tqAudio.music.voice.started)?.buffered)")
    page.locator("[data-preview-volume]").fill("35")
    assert page.evaluate("() => window.tqAudio.music.previewVolume") == .35
    page.click("[data-preview-stop]")
    assert page.evaluate("() => window.tqAudio.music.track") == "music.menu"
    page.click("#newGame")
    page.wait_for_function("() => window.tqAudio.music.track === 'music.class.barbaro.exploration'")
    page.locator("[data-pick-class=arcanista]").click()
    page.wait_for_function("() => window.tqAudio.music.track === 'music.class.arcanista.exploration'")


def archive_preview_cleanup(page):
    page.goto(f"{BASE}/index.html?modo=expedicion")
    enter_archive(page)

    def play_loop():
        page.locator("[data-library-music] summary").click()
        page.click("[data-preview-play]")
        page.wait_for_function("() => window.tqAudio.music.track === 'music.class.arcanista.exploration'")
        assert page.evaluate("async () => Boolean((await window.tqAudio.music.voice.started)?.buffered)")

    play_loop()
    page.click("#rulesBtn")
    expect(page.locator("[data-library-music]")).to_have_count(0)
    assert page.evaluate("() => window.tqAudio.music.track") == "music.menu", "Reglas dejó la escucha activa"

    page.reload()
    enter_archive(page)
    play_loop()
    campaigns = page.locator("[data-card-menu]")
    count = campaigns.count()
    assert count > 0, "La prueba necesita una campaña guardada"
    campaigns.first.evaluate("(button) => button.click()")
    page.once("dialog", lambda dialog: dialog.accept())
    page.locator("[data-delete]").evaluate("(button) => button.click()")
    expect(campaigns).to_have_count(count - 1)
    expect(page.locator("[data-library-music]")).not_to_have_attribute("open", "")
    assert page.evaluate("() => window.tqAudio.music.track") == "music.menu", "Borrar dejó la escucha activa"


def dialog_pauses_route(page):
    page.evaluate("""() => {
        const { x, z } = window.scenarioExplorer.state().party[0];
        window.scenarioExplorer.walkTo({ x: x + 3, z: z + 3 });
    }""")
    page.click(".audio-fab")
    where = "() => window.scenarioExplorer.state().party.map(p => [p.x, p.z])"
    assert page.evaluate("() => window.scenarioExplorer.route.length") > 0
    before = page.evaluate(where)[0]
    page.wait_for_timeout(1500)
    assert page.evaluate(where)[0] == before
    page.click("[data-audio-close]")
    page.wait_for_function(f"() => window.scenarioExplorer.state().party[0].x != {before[0]}")


def silent_and_missing(page):
    page.goto(f"{BASE}/index.html")
    page.wait_for_function("() => Boolean(window.tqAudio)")
    page.mouse.click(5, 5)
    page.wait_for_function(UNLOCKED)
    page.evaluate("""() => {
      const { engine } = window.tqAudio;
      engine.catalog = { ...engine.catalog,
        'ui.select': { ...engine.catalog['ui.select'], files: ['assets/audio/ui/no-existe.ogg'] } };
      window.tqAudio.play('ui.select');
    }""")
    page.wait_for_function("() => window.tqAudio.engine.missing.has('assets/audio/ui/no-existe.ogg')")
    page.evaluate("() => window.tqAudio.engine.configure({ muted: true })")
    clear(page)
    page.click("#menuBtn")
    page.click("#menuClose")
    expect(page.locator("#menuDialog")).not_to_be_visible()
    assert page.evaluate(HEARD) == []
    page.evaluate("() => window.tqAudio.engine.configure({ muted: false })")


def soundtrack_audit(page):
    result = page.evaluate("""async () => {
        const { engine } = window.tqAudio;
        const records = [];
        for (const [id, track] of Object.entries(engine.catalog)) {
            if (track.channel !== 'music' || !track.files.length) continue;
            const response = await fetch(track.files[0]);
            const buffer = await engine.context.decodeAudioData(await response.arrayBuffer());
            let squares = 0;
            let peak = 0;
            let seam = 0;
            for (let channel = 0; channel < buffer.numberOfChannels; ++channel) {
                const samples = buffer.getChannelData(channel);
                for (const sample of samples) {
                    squares += sample * sample;
                    peak = Math.max(peak, Math.abs(sample));
                }
                const jump = Math.abs(samples[0] - samples.at(-1));
                let adjacent = 0;
                for (let i = 1; i < 256; ++i) {
                    adjacent = Math.max(adjacent, Math.abs(samples[i] - samples[i - 1]),
                        Math.abs(samples.at(-i) - samples.at(-i - 1)));
                }
                if (track.loop) seam = Math.max(seam, jump / Math.max(1e-8, adjacent));
            }
            records.push({ id, frames: buffer.length, duration: buffer.duration, seam,
                peak: 20 * Math.log10(peak),
                rms: 10 * Math.log10(squares / (buffer.length * buffer.numberOfChannels)) });
        }
        return records;
    }""")
    assert len(result) == 35, result
    for track in result:
        assert track["seam"] <= 1 and track["peak"] < -6 and -26 < track["rms"] < -22, track
        if track["id"].startswith("music.class."):
            print(f"{track['id']} · {track['duration']:.2f} s · RMS {track['rms']:.2f} · "
                  f"pico {track['peak']:.2f} · junta {track['seam']:.3f}")
    frames = {track["id"]: track["frames"] for track in result}
    assert frames["music.combat.default"] == frames["music.combat.intense"], frames
    print(f"Banda sonora: {len(result)} MP3; RMS {min(t['rms'] for t in result):.2f} a "
          f"{max(t['rms'] for t in result):.2f} dBFS; pico máximo {max(t['peak'] for t in result):.2f} dBFS; "
          f"salto de bucle / salto local ≤ {max(t['seam'] for t in result):.3f}")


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
            browser = playwright.chromium.launch(args=["--autoplay-policy=user-gesture-required"])
            errors = []
            context = browser.new_context()
            page = context.new_page()
            page.on("pageerror", lambda error: errors.append(str(error)))
            settings(page, {"width": 390, "height": 844})
            settings_context = browser.new_context()
            desktop = settings_context.new_page()
            desktop.on("pageerror", lambda error: errors.append(str(error)))
            settings(desktop, {"width": 1280, "height": 800})
            for phase in ("camp", "victory"):
                refuge_music(desktop, phase)
            archive_preview_cleanup(desktop)
            class_music(desktop)
            scenarios_and_combat(desktop)
            silent_and_missing(desktop)
            soundtrack_audit(desktop)
            assert not errors, errors
            browser.close()
    finally:
        server.terminate()
        server.wait(timeout=10)
    print("Audio: activación, volumen, MP3 decodificados, escenarios, pasos, combate, silencio y archivos ausentes OK")


if __name__ == "__main__":
    main()
