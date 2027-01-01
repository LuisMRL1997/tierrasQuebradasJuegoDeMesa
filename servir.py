"""Static preview for machines that associate .mjs with text/plain."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path


class GameFiles(SimpleHTTPRequestHandler):
    extensions_map = {
        **SimpleHTTPRequestHandler.extensions_map,
        ".mjs": "text/javascript",
        ".glb": "model/gltf-binary",
        ".gltf": "model/gltf+json",
        ".mp3": "audio/mpeg",
        ".ogg": "audio/ogg",
    }

    def send_head(self):
        # El servidor de prueba no debe servir credenciales ni metadatos de Git.
        try:
            root = Path(self.directory).resolve()
            def public_target(path):
                target = path.resolve()
                relative = target.relative_to(root)
                if any(part.startswith(".") for part in relative.parts):
                    raise ValueError("private path")
                return target

            requested = Path(self.translate_path(self.path))
            target = public_target(requested)
            if target.is_dir():
                # SimpleHTTPRequestHandler abre index.html/index.htm implícitamente.
                for name in ("index.html", "index.htm"):
                    candidate = requested / name
                    if candidate.is_file():
                        public_target(candidate)
                        break
        except (ValueError, OSError, RuntimeError):
            self.send_error(404)
            return None
        return super().send_head()

    def list_directory(self, path):
        self.send_error(404)
        return None

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()


if __name__ == "__main__":
    handler = partial(GameFiles, directory=Path(__file__).resolve().parent)
    with ThreadingHTTPServer(("127.0.0.1", 8000), handler) as server:
        print("Tierras Quebradas: http://127.0.0.1:8000", flush=True)
        server.serve_forever()
