"""Abre escenarios ficticios en un navegador temporal; no usa el perfil personal."""
import argparse
import json
import os
import queue
import re
import subprocess
import sys
import threading
from functools import partial
from http.server import ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))
from servir import GameFiles

SCENARIOS = ("arcanista-n5", "hechicero-resonancia", "jefe", "victoria", "subida-nivel", "sala-4")


class QuietFiles(GameFiles):
    def log_message(self, *_args):
        pass


def private_context(browser, allowed):
    context = browser.new_context(viewport={"width": 1366, "height": 768})

    def restrict(route):
        url = urlsplit(route.request.url)
        origin = f"{url.scheme}://{url.netloc}"
        if origin in allowed or url.scheme in ("blob", "data", "about"):
            route.continue_()
        else:
            route.abort()

    context.route("**/*", restrict)
    return context


def open_individual(browser, origin, scenario, context):
    game = json.loads(subprocess.check_output(
        ["node", "scripts/dev/scenarios.mjs", scenario], cwd=ROOT, timeout=30
    ))
    page = context.new_page()
    page.goto(origin + ("/" if scenario == "victoria" else "/?modo=expedicion"), timeout=30000)
    page.get_by_role("button", name="En solitario", exact=True).click()
    page.get_by_role("button", name="Campaña", exact=True).click()
    page.wait_for_selector("#newGame")
    page.locator("input[type=file]").set_input_files({
        "name": f"DEV-{scenario}.json", "mimeType": "application/json",
        "buffer": json.dumps(game).encode("utf-8")
    })
    page.wait_for_function("""phase => Object.keys(localStorage).some(key =>
        key.startsWith('tq:campaign:') && JSON.parse(localStorage[key]).game.phase === phase)""",
        arg=game["phase"], timeout=15000)
    if scenario == "victoria":
        page.wait_for_url(re.compile(r"/explore\.html\?group="), timeout=30000)
        page.wait_for_selector("#results[open]", timeout=30000)
    else:
        page.wait_for_selector(".board" if game["phase"] == "battle" else "#go", timeout=30000)
    print(f"Escenario {scenario} abierto ({game['phase']}).", flush=True)


def room_records(process):
    result = queue.Queue()
    threading.Thread(target=lambda: result.put(process.stdout.readline()), daemon=True).start()
    try:
        line = result.get(timeout=30)
    except queue.Empty:
        raise RuntimeError("El servidor de prueba no respondió en 30 segundos.") from None
    if not line:
        raise RuntimeError("El servidor de prueba no pudo preparar la sala.")
    return json.loads(line)


def open_room(browser, origin, records):
    contexts = []
    try:
        for record in records:
            context = private_context(browser, {origin, record["baseUrl"]})
            contexts.append(context)
            # Guardar únicamente la sesión de esta pestaña en el contexto nuevo.
            session = json.dumps(record)
            context.add_init_script(f"""if (window.top === window &&
                location.origin === {json.dumps(origin)} &&
                !sessionStorage.getItem('tq:online:session:v1')) {{
                sessionStorage.setItem('tq:online:session:v1', {json.dumps(session)});
            }}""")
            page = context.new_page()
            page.goto(origin + "/multiplayer.html", timeout=30000)
            page.wait_for_function("""() => [...document.querySelectorAll('.combat-frame')]
                .some(frame => frame.contentWindow.scenarioExplorer)""", timeout=30000)
        print("Sala de prueba: cuatro navegadores conectados a una campaña en memoria.", flush=True)
        return contexts
    except Exception:
        for context in contexts:
            context.close()
        raise


def close_backend(process):
    if process is not None:
        # El hijo también escucha EOF para permitir un apagado ordenado en Windows.
        if process.stdin:
            process.stdin.close()
        try:
            process.wait(timeout=8)
        except subprocess.TimeoutExpired:
            process.terminate()
            try:
                process.wait(timeout=5)
            except subprocess.TimeoutExpired:
                process.kill()
                process.wait()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("scenario", choices=SCENARIOS)
    parser.add_argument("--headless", action="store_true", help="Comprueba la apertura y cierra sin esperar.")
    parser.add_argument("--browser-path", help="Ejecutable de Chromium alternativo.")
    args = parser.parse_args()
    try:
        from playwright.sync_api import sync_playwright
    except ImportError:
        parser.exit(1, "Falta Playwright. Ejecuta node scripts/dev/setup.mjs --install\n")
    server = ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietFiles, directory=ROOT))
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    origin = f"http://127.0.0.1:{server.server_port}"
    backend = None
    try:
        records = None
        if args.scenario == "sala-4":
            backend = subprocess.Popen(
                ["node", "scripts/dev/scenario-room-process.mjs", origin],
                cwd=ROOT, stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True
            )
            records = room_records(backend)
        with sync_playwright() as pw:
            options = {"headless": args.headless}
            if args.browser_path:
                options["executable_path"] = args.browser_path
            elif os.environ.get("PW_CHANNEL"):
                options["channel"] = os.environ["PW_CHANNEL"]
            browser = pw.chromium.launch(**options)
            contexts = []
            try:
                if records:
                    contexts = open_room(browser, origin, records)
                else:
                    contexts = [private_context(browser, {origin})]
                    open_individual(browser, origin, args.scenario, contexts[0])
                if not args.headless:
                    input("Pulsa Enter para cerrar el escenario de desarrollo. ")
            finally:
                for context in contexts:
                    context.close()
                browser.close()
    except KeyboardInterrupt:
        print("\nEscenario cerrado.")
    finally:
        close_backend(backend)
        server.shutdown()
        server.server_close()


if __name__ == "__main__":
    main()
