"""Run with Python + Playwright Chromium; launches servir.py itself."""
import subprocess
import sys
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[2]
URL = "http://127.0.0.1:8000/animation-lab.html"


def slider(page, selector, value):
    page.locator(selector).evaluate(
        """(input, value) => {
          input.value = value;
          input.dispatchEvent(new Event('input', { bubbles: true }));
        }""",
        value,
    )


def play_clip(page, category, clip):
    page.locator("#category").select_option(category)
    page.locator("#animation").select_option(clip)
    page.locator("#play").click()
    expect(page.locator("#cue-log [data-cue=play]")).to_contain_text(clip)


def run_demo(page, name):
    page.locator("#demo").select_option(name)
    page.locator("#run-demo").click()
    expect(page.locator("#status")).to_contain_text("Secuencia:", timeout=30000)
    expect(page.locator("#mode")).to_have_value("demo")


def record(page, name):
    path = Path("/tmp") / f"phase5-{name}.png"
    page.evaluate("() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))")
    page.screenshot(path=path, full_page=True)
    print(f"Captura: {path}")


def verify_lab(page):
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("console", lambda message: errors.append(message.text) if message.type == "error" else None)
    page.on("requestfailed", lambda request: errors.append(f"{request.url}: {request.failure}"))

    page.goto(URL, wait_until="load")
    status = page.locator("#status")
    expect(status).to_have_text("Escenario listo.", timeout=45000)
    canvas = page.locator("#viewport canvas")
    expect(canvas).to_be_visible()
    assert canvas.evaluate("(canvas) => !!canvas.getContext('webgl2') && canvas.width > 320 && canvas.height > 200")

    weapon = page.locator("#weapon")
    expect(weapon.locator("option")).to_have_count(28)
    weapon.select_option("hacha_demolicion")
    play_clip(page, "melee", "melee_2h_heavy")
    expect(page.locator("#cue-log [data-cue=impact]")).to_contain_text("melee_2h_heavy · target")
    expect(status).to_have_attribute("data-playback", "idle")

    weapon.select_option("arco_compuesto")
    play_clip(page, "ranged", "ranged_bow_shoot")
    expect(page.locator("#cue-log [data-cue=release]")).to_contain_text("weapon_tip → socket_hand_l")
    expect(status).to_have_attribute("data-playback", "idle")

    weapon.select_option("pistola")
    play_clip(page, "ranged", "ranged_pistol_shoot")
    expect(page.locator("#cue-log [data-cue=release]")).to_contain_text("weapon_muzzle → socket_hand_r")
    expect(status).to_have_attribute("data-playback", "idle")
    page.evaluate("() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))")
    completed = canvas.screenshot()
    page.locator("#show-anchors").uncheck()
    page.evaluate("() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))")
    assert completed == canvas.screenshot(), "El marcador de lanzamiento seguía visible tras finalizar."
    page.locator("#show-anchors").check()

    play_clip(page, "magic", "cast_one_hand")
    expect(page.locator("#cue-log [data-cue=release]")).to_contain_text("cast_one_hand")
    expect(status).to_have_attribute("data-playback", "idle")

    play_clip(page, "flight", "flight_hover_arcane")
    play = page.locator("#play")
    play.click()
    expect(status).to_have_attribute("data-playback", "paused")
    lower = canvas.screenshot()
    slider(page, "#visual-height", 1.25)
    expect(page.locator("#visual-height-value")).to_have_text("1.25 m")
    page.locator("#replay").click()
    play.click()
    assert lower != canvas.screenshot(), "La altura visual no cambió el lienzo."
    play.click()
    expect(status).to_have_attribute("data-playback", "playing")
    page.locator("#skip").click()
    expect(status).to_have_attribute("data-playback", "idle")

    page.locator("#mode").select_option("creature")
    page.locator("#creature").select_option("cabeza_hidra")
    expect(page.locator("#animation option[value=hydra_attack_head_1]")).to_be_attached()
    expect(page.locator("#animation option[value=hydra_attack_head_2]")).to_have_count(0)
    expect(page.locator("#animation option[value=hydra_attack_head_3]")).to_have_count(0)
    for preset, clip in [
        ("lobo_gris", "quadruped_attack_bite"), ("halcon_aire", "avian_hit"),
        ("escarabajo_espinoso", "arthropod_run"), ("hidra_agua", "hydra_attack_breath"),
        ("dragon_neutral", "dragon_roar"),
    ]:
        page.locator("#creature").select_option(preset)
        play_clip(page, "creature", clip)
        if clip == "arthropod_run":
            page.locator("#skip").click()
        expect(status).to_have_attribute("data-playback", "idle")

    page.locator("#mode").select_option("demo")
    page.locator("#creature").select_option("esqueleto")
    expect(status).to_have_text("Escenario listo.", timeout=30000)
    play_clip(page, "creature", "attack_melee")
    expect(status).to_have_attribute("data-playback", "idle")

    slider(page, "#speed", 2)
    expect(page.locator("#speed-value")).to_have_text("2.00×")
    run_demo(page, "ranged")
    expect(page.locator("#cue-log [data-cue=release]")).to_contain_text("ranged_pistol_shoot")
    expect(status).to_have_attribute("data-playback", "idle", timeout=12000)
    run_demo(page, "tech")
    expect(page.locator("#cue-log [data-cue=complete]").filter(has_text="flight_telekinesis_suspended").first).to_be_attached(timeout=12000)
    expect(status).to_have_attribute("data-playback", "idle", timeout=12000)
    run_demo(page, "dragon")
    expect(page.locator("#cue-log [data-cue=release]")).to_contain_text("dragon_attack_breath · socket_jaw", timeout=15000)
    expect(page.locator("#cue-log [data-cue=impact]")).to_contain_text("dragon_attack_bite · target", timeout=15000)
    expect(status).to_have_attribute("data-playback", "idle", timeout=12000)
    record(page, "dragon")

    slider(page, "#speed", 0.75)
    run_demo(page, "melee")
    expect(page.locator("#cue-log [data-cue=impact]").filter(has_text="melee_1h_slash_h")).to_be_attached(timeout=15000)
    expect(page.locator("#cue-log").get_by_text("fin · quadruped_hit", exact=True)).to_be_attached(timeout=12000)
    record(page, "duelo")
    run_demo(page, "arcane")
    expect(page.locator("#cue-log [data-cue=release]")).to_contain_text("flight_cast · socket_hand_r", timeout=18000)
    play.evaluate("(button) => button.click()")
    expect(status).to_have_attribute("data-playback", "paused")
    record(page, "levitacion")

    page.set_viewport_size({"width": 320, "height": 760})
    page.locator("#show-skeleton").check()
    page.locator("#show-anchors").uncheck()
    for camera in ["isometric", "closeup", "front", "side", "duel"]:
        page.locator("#camera").select_option(camera)
    assert page.evaluate("""() => {
      const width = document.documentElement.clientWidth;
      return document.documentElement.scrollWidth === width &&
        [...document.querySelectorAll('select, button, input[type=range]')].every(node => {
          const bounds = node.getBoundingClientRect();
          return !bounds.width || (bounds.left >= 0 && bounds.right <= width);
        });
    }"""), "La vista móvil recorta controles."
    assert not errors, "\n".join(errors)
    print("Laboratorio 3D: equipo, cuatro familias humanoides, cinco anatomías, cinco secuencias, señales y vista móvil OK; 0 errores de consola o página.")


if __name__ == "__main__":
    with subprocess.Popen(
        [sys.executable, "-u", "servir.py"], cwd=ROOT, stdout=subprocess.PIPE,
        stderr=subprocess.PIPE, text=True,
    ) as server:
        try:
            assert "127.0.0.1:8000" in server.stdout.readline(), server.stderr.read()
            with sync_playwright() as playwright:
                browser = playwright.chromium.launch(args=["--enable-unsafe-swiftshader"])
                page = browser.new_page(viewport={"width": 1440, "height": 1040})
                verify_lab(page)
                browser.close()
        finally:
            server.terminate()
