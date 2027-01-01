"""Captura acotada al fallar un E2E ficticio. No guarda DOM, trazas, cookies ni storage."""
import json
import os
from pathlib import Path
from urllib.parse import urlsplit


def capture_failure(contexts, scenario):
    directory = os.environ.get("TQ_E2E_FAILURES")
    if not directory:
        return
    # Ningún error de diagnóstico debe tapar la excepción original.
    try:
        folder = Path(directory)
        folder.mkdir(parents=True, exist_ok=True)
        records = []
        for context in contexts:
            for page in context.pages:
                if len(records) >= 4:
                    break
                if page.is_closed():
                    continue
                index = len(records) + 1
                url = urlsplit(page.url)
                # Las suites de CI usan servidores ficticios en loopback; nunca fotografiar
                # páginas externas ni incluir URL, invitaciones o credenciales en el JSON.
                if url.hostname != "127.0.0.1":
                    continue
                record = {"page": index, "screenshot": False, "viewport": page.viewport_size}
                records.append(record)
                try:
                    page.screenshot(
                        path=folder / f"{scenario}-{index}.png", timeout=3000,
                        mask=[page.locator("input, textarea, #invite-code, #server-access-key, [data-secret]")],
                    )
                    record["screenshot"] = True
                except Exception:
                    print(f"[E2E] No se pudo capturar la página {index}", flush=True)
            if len(records) >= 4:
                break
        (folder / f"{scenario}.json").write_text(
            json.dumps({"scenario": scenario, "pages": records}, indent=2), encoding="utf-8"
        )
        print(f"[E2E] Diagnóstico de fallo: {len(records)} página(s)", flush=True)
    except Exception:
        print("[E2E] No se pudo guardar el diagnóstico", flush=True)
