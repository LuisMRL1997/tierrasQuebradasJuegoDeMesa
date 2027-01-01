"""Run with Python + Playwright Chromium; launches servir.py itself."""
import json
import os
import subprocess
import sys
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[2]
URL = "http://127.0.0.1:8000/vfx-lab.html"
CLASSES = ["aruspice", "conjurador", "evocador", "arcanista", "barbaro", "encantador", "mistico"]


def counts(page):
    quality, active, persistent = page.locator("#viewport").get_attribute("data-vfx").split(":")
    return quality, int(active), int(persistent)


def wait_for(page, condition):
    page.wait_for_function(f"""() => {{
        const [quality, active, persistent] = document.querySelector('#viewport').dataset.vfx.split(':');
        return {condition};
    }}""", timeout=30000)


def run(page):
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("console", lambda message: errors.append(message.text) if message.type == "error" else None)
    page.goto(URL)
    expect(page.locator("#status")).to_have_text("Listo", timeout=60000)
    for cls in CLASSES:
        page.select_option("#class", cls)
        expect(page.locator("#anchor-list li").first).to_be_visible()
        page.locator("#play").click()
        wait_for(page, "+active > 0")
        wait_for(page, "+active === 0")

    page.select_option("#class", "arcanista")
    for skill in ("acTeleport", "teleport"):
        page.select_option("#skill", skill)
        page.locator("#play").click()
        expect(page.locator("#viewport")).to_have_attribute("data-target", "caster")
    wait_for(page, "+active === 0")

    page.select_option("#class", "evocador")
    for skill, receiver in [("evDivine", "caster"), ("evAegis", "caster"), ("evwave", "target")]:
        page.select_option("#skill", skill)
        page.locator("#play").click()
        assert page.locator("#viewport").get_attribute("data-target") == receiver, skill
    wait_for(page, "+active === 0")

    page.wait_for_timeout(500)
    geometries = []
    for _ in range(3):
        page.check("#anchors")
        page.wait_for_timeout(500)
        geometries.append(int(page.locator("#viewport").get_attribute("data-geometries")))
        page.uncheck("#anchors")
        page.wait_for_timeout(200)
    assert len(set(geometries)) == 1, f"Los anclajes acumulan recursos: {geometries}"

    page.locator("#play").click()
    page.locator("#pause").click()
    held = counts(page)[1]
    page.wait_for_timeout(1500)
    assert counts(page)[1] == held > 0, "La pausa no detuvo los efectos"
    page.locator("#pause").click()
    wait_for(page, "+active === 0")

    page.select_option("#state", "burn")
    wait_for(page, "+persistent === 1")
    page.select_option("#shape", "square")
    wait_for(page, "+persistent === 11")
    page.select_option("#state", "")
    page.select_option("#shape", "")
    wait_for(page, "+persistent === 0")

    page.select_option("#quality", "off")
    page.locator("#play").click()
    page.wait_for_timeout(300)
    assert counts(page) == ("off", 0, 0)
    page.select_option("#quality", "high")

    page.locator("summary", has_text="Configuración JSON").click()
    effect = json.loads(page.locator("#json").input_value())[0]
    effect["palette"] = "hielo"
    page.fill("#json", json.dumps(effect))
    page.locator("#import").click()
    expect(page.locator("#status")).to_contain_text("Importado")
    with page.expect_download() as download:
        page.locator("#export").click()
    assert json.loads(Path(download.value.path()).read_text())[0]["palette"] == "hielo"
    effect["id"] = "efecto_nuevo"
    page.fill("#json", json.dumps(effect))
    page.locator("#import").click()
    expect(page.locator("#skill")).to_have_value("efecto_nuevo")
    page.locator("#play").click()
    wait_for(page, "+active > 0")
    with page.expect_download() as download:
        page.locator("#export").click()
    assert json.loads(Path(download.value.path()).read_text())[0]["id"] == "efecto_nuevo"
    page.fill("#json", '{"id":"roto"}')
    page.locator("#import").click()
    expect(page.locator("#status")).to_contain_text("No se importó nada")

    for width, height in [(360, 740), (844, 390), (1280, 800)]:
        page.set_viewport_size({"width": width, "height": height})
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), (width, height)
        expect(page.locator("#viewport canvas")).to_be_visible()
    assert not errors, errors


if __name__ == "__main__":
    with subprocess.Popen([sys.executable, "-u", "servir.py"], cwd=ROOT, stdout=subprocess.PIPE,
                          stderr=subprocess.PIPE, text=True) as server:
        try:
            assert "127.0.0.1:8000" in server.stdout.readline(), server.stderr.read()
            with sync_playwright() as playwright:
                browser = playwright.chromium.launch(channel=os.getenv("PW_CHANNEL"),
                                                     args=["--enable-unsafe-swiftshader"])
                run(browser.new_page(viewport={"width": 1280, "height": 800}))
                browser.close()
        finally:
            server.terminate()
    print("Laboratorio de efectos: siete clases, pausa, estados, áreas, calidad, JSON y vista móvil OK")
