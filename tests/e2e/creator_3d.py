"""Exercise the expedition creator's 3D preview and classic fallback."""
import os
import threading
from functools import partial
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

from combat_3d import skip, snapshot, start_3d
from expedition import Handler, Server, enter_archive, fit, fit_control, reach, screenshot


CLASSIC = '[data-appearance-mode="classic"]'
PERSONALIZED = '[data-appearance-mode="3d"]'
PREVIEW = '.creator-preview canvas'
CAMERA = '.creator-preview select'
BODY = '[data-appearance="body"]'


def open_creator(page, url):
    page.goto(url)
    enter_archive(page)
    page.click("#newGame")
    expect(page.locator(CLASSIC)).to_have_attribute("aria-pressed", "true")


def prepare_hero(page, hero_index):
    page.locator('[data-jump-step="1"]').click()
    for _ in range(5):
        page.locator(f'[data-alloc="{hero_index},0,1"]').click()
    page.locator('[data-jump-step="2"]').click()
    page.locator("[data-wisdom]:enabled").first.click()
    page.locator('[data-jump-step="3"]').click()
    page.locator("[data-talent]").first.click()


def run(page, url):
    resources = []
    errors = []
    page.on("request", lambda request: resources.append(request.url)
            if "three@0.170.0" in request.url or request.url.endswith(".glb") else None)
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.emulate_media(reduced_motion="reduce")
    open_creator(page, url)
    page.fill("#heroName", "Ada")
    page.locator('[data-pick-portrait="3"]').click()
    expect(page.locator(PREVIEW)).to_have_count(0)
    assert not resources, resources

    page.locator(PERSONALIZED).click()
    expect(page.locator(CAMERA)).to_be_enabled(timeout=30000)
    expect(page.locator(PREVIEW)).to_be_visible()
    assert page.locator("[data-appearance]").count() == 21
    assert page.locator(PREVIEW).evaluate("canvas => !!canvas.getContext('webgl2')")
    with page.expect_response(lambda response: response.url.endswith("/humanoid_female.glb") and response.ok):
        page.locator(BODY).select_option("humanoid_female")
    page.locator('[data-appearance="hair"]').select_option("long")
    page.locator('[data-appearance="hairColor"]').fill("#663322")
    page.locator('[data-appearance="beard"]').select_option("goatee")
    page.locator('[data-appearance="beardColor"]').fill("#334455")
    with page.expect_response(lambda response: "/original/humanoid/bodies/" in response.url and response.ok):
        page.locator('[data-appearance="modelVariant"]').select_option("original")
    preview = page.locator(PREVIEW)
    box = preview.bounding_box()
    x, y = box["x"] + box["width"] / 2, box["y"] + box["height"] / 2
    page.mouse.move(x, y)
    initial = preview.screenshot()
    page.mouse.down()
    page.mouse.move(x + 40, y, steps=4)
    page.mouse.up()
    turned = preview.screenshot()
    assert turned != initial
    page.mouse.wheel(0, -240)
    assert preview.screenshot() != turned
    page.locator(CAMERA).select_option("front")
    for width, height in [(1280, 720), (768, 1024), (390, 844)]:
        page.set_viewport_size({"width": width, "height": height})
        fit(page)
        fit_control(page, CAMERA)
        fit_control(page, PREVIEW)
        fit_control(page, '[data-appearance="modelVariant"]', frame=".creator-step-body")
        fit_control(page, '[data-random-appearance]', frame=".creator-step-body")
        fit_control(page, "#nextStep")
        assert page.locator(".creator-step-body").evaluate("el => el.scrollWidth <= el.clientWidth + 1")
        page.locator(".creator-appearance").evaluate("el => el.scrollIntoView({block: 'start'})")
        screenshot(page, f"creador-3d-{width}")

    page.locator(PREVIEW).evaluate("canvas => { window.previewContext = canvas.getContext('webgl2'); }")
    page.locator(CLASSIC).click()
    expect(page.locator(PREVIEW)).to_have_count(0)
    page.wait_for_function("window.previewContext.isContextLost()")
    expect(page.locator('[data-pick-portrait="3"]')).to_have_attribute("aria-pressed", "true")
    page.locator(PERSONALIZED).click()
    expect(page.locator(CAMERA)).to_be_enabled(timeout=30000)
    expect(page.locator(BODY)).to_have_value("humanoid_female")

    prepare_hero(page, 0)
    page.locator('[data-jump-step="4"]').click()
    expect(page.get_by_role("heading", name="Paso 5: Equipamiento jugable")).to_be_visible()
    expect(page.locator(CAMERA)).to_be_enabled(timeout=30000)
    page.locator('[data-gear-open$=",armor"]').click()
    with page.expect_response(lambda response: response.url.endswith("/chest_pesado.glb") and response.ok):
        page.locator('[data-gear-pick="s0,armor,2"]').click()
    page.locator('[data-gear-open$=",weapon"]').click()
    with page.expect_response(lambda response: response.url.endswith("/pistola.glb") and response.ok):
        page.locator('[data-gear-pick="s0,weapon,3"]').click()
    page.locator('[data-gear-open$=",offhand"]').click()
    page.locator('[data-gear-cost="s0,1"]').click()
    with page.expect_response(lambda response: response.url.endswith("/escudo_antidisturbios.glb") and response.ok):
        page.locator('[data-gear-pick="s0,offhand,shield"]').click()
    expect(page.locator(CAMERA)).to_be_enabled()
    page.set_viewport_size({"width": 1280, "height": 720})
    page.locator(".gear-top-bar").evaluate("el => el.scrollIntoView({block: 'start'})")
    screenshot(page, "creador-3d-equipo")

    page.locator('[data-jump-step="5"]').click()
    page.click("#addHero")
    page.fill("#heroName", "Luz")
    expect(page.locator(CLASSIC)).to_have_attribute("aria-pressed", "true")
    expect(page.locator(PREVIEW)).to_have_count(0)
    page.locator(PERSONALIZED).click()
    expect(page.locator(CAMERA)).to_be_enabled(timeout=30000)
    page.locator("[data-random-appearance]").click()
    page.locator(BODY).select_option("humanoid_male")
    page.locator('[data-hero="0"]').click()
    expect(page.locator(BODY)).to_have_value("humanoid_female")
    expect(page.locator('[data-appearance="beardColor"]')).to_have_value("#334455")
    page.locator('[data-hero="1"]').click()
    expect(page.locator(BODY)).to_have_value("humanoid_male")
    prepare_hero(page, 1)
    page.locator('[data-jump-step="5"]').click()
    page.click("#start")
    expect(page.locator(PREVIEW)).to_have_count(0)
    ada, luz = snapshot(page, "Expedición de Cazal")["party"]
    assert ada["portrait"] == 3 and luz["portrait"] == 1
    assert ada["appearance3d"]["body"] == "humanoid_female" and luz["appearance3d"]["body"] == "humanoid_male"
    assert ada["appearance3d"]["beardColor"] == "#334455"
    assert ada["gear"]["armor"] == 2
    assert ada["weapon"] == 3 and ada["offhand"] == "shield"

    page.get_by_role("button", name="Misión", exact=True).click()
    reach(page, "#go").click()
    skip(page)
    battle = snapshot(page, "Expedición de Cazal")
    start_3d(page)
    expect(page.locator('[data-kind="hero"]')).to_have_count(2)
    assert snapshot(page, "Expedición de Cazal") == battle
    screenshot(page, "creador-3d-combate")
    assert not errors, errors


def check_landscape_navigation(page, url):
    open_creator(page, url)
    page.locator(PERSONALIZED).tap()
    expect(page.locator(CAMERA)).to_be_enabled(timeout=30000)
    fit(page)
    footer = page.locator(".creator-footer")
    assert footer.evaluate("""el => {
        const bounds = el.getBoundingClientRect();
        const workspace = el.closest(".creator-workspace").getBoundingClientRect();
        return bounds.top >= workspace.top && bounds.bottom <= Math.min(workspace.bottom, innerHeight);
    }"""), "Pie del creador recortado en móvil apaisado"
    next_step = page.locator("#nextStep")
    expect(next_step).to_be_in_viewport(ratio=1)
    screenshot(page, "creador-3d-667x375")
    next_step.tap()
    expect(page.get_by_role("heading", name="Paso 2: Atributos del personaje")).to_be_visible()


def check_fallback(page, url, unavailable):
    if unavailable:
        page.add_init_script("""const getContext = HTMLCanvasElement.prototype.getContext;
            HTMLCanvasElement.prototype.getContext = function (type, ...args) {
                return type === 'webgl2' ? null : getContext.call(this, type, ...args);
            };""")
    else:
        page.route("**/humanoid/skeleton.glb", lambda route: route.abort())
    open_creator(page, url)
    page.locator(PERSONALIZED).click()
    expect(page.get_by_text("Se conserva el retrato clásico.", exact=False)).to_be_visible(timeout=30000)
    expect(page.locator(CLASSIC)).to_have_attribute("aria-pressed", "true")
    expect(page.locator(PREVIEW)).to_have_count(0)
    page.locator('[data-pick-portrait="2"]').click()
    expect(page.locator('[data-pick-portrait="2"]')).to_have_attribute("aria-pressed", "true")


if __name__ == "__main__":
    root = Path(__file__).resolve().parents[2]
    server = Server(("127.0.0.1", 0), partial(Handler, directory=root))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    url = f"http://127.0.0.1:{server.server_port}"
    try:
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch(channel=os.getenv("PW_CHANNEL"), args=["--enable-unsafe-swiftshader"])
            landscape = browser.new_page(viewport={"width": 667, "height": 375}, has_touch=True)
            check_landscape_navigation(landscape, url)
            landscape.close()
            run(browser.new_page(viewport={"width": 1280, "height": 720}), url)
            for unavailable in [True, False]:
                page = browser.new_page()
                check_fallback(page, url, unavailable)
                page.close()
            browser.close()
    finally:
        server.shutdown()
    print("Creador 3D: carga diferida, personalización, equipo, dos héroes, cuatro ventanas y respaldo clásico OK")
