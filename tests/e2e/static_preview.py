"""Regresión de servidor estático, sin credenciales reales ni navegador."""
from functools import partial
from http.server import ThreadingHTTPServer
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Thread
from urllib.error import HTTPError
from urllib.request import urlopen
import sys
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[2]))
from servir import GameFiles


class StaticPreviewTest(unittest.TestCase):
    def test_public_assets_but_no_hidden_files_or_directory_listing(self):
        with TemporaryDirectory() as folder, TemporaryDirectory() as outside:
            root = Path(folder)
            (root / "index.html").write_text("public test", encoding="utf-8")
            (root / ".env.local").write_text("FAKE_TEST_SECRET", encoding="utf-8")
            (root / ".git").mkdir()
            (root / ".git" / "config").write_text("fake git")
            (root / "assets").mkdir()
            (root / "assets" / "test.mjs").write_text("export const ok=true")
            other = Path(outside) / "outside.txt"
            other.write_text("outside")
            links = False
            try:
                (root / "escape.txt").symlink_to(other)
                (root / "hidden.txt").symlink_to(root / ".env.local")
                (root / "nested").mkdir()
                (root / "nested" / "index.html").symlink_to(other)
                links = True
            except OSError:
                # Windows puede impedir enlaces simbólicos sin privilegios.
                pass
            handler = partial(GameFiles, directory=folder)
            with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server:
                thread = Thread(target=server.serve_forever, daemon=True)
                thread.start()
                base = f"http://127.0.0.1:{server.server_port}"
                try:
                    with urlopen(base + "/") as response:
                        self.assertEqual(response.read(), b"public test")
                    with urlopen(base + "/assets/test.mjs") as response:
                        self.assertIn("javascript", response.headers["Content-Type"])
                    paths = ["/.env.local", "/%2eenv.local", "/.git/config",
                             "/assets/../.env.local", "/assets/"]
                    if links:
                        paths.extend(["/escape.txt", "/hidden.txt", "/nested/"])
                    for path in paths:
                        with self.subTest(path=path):
                            with self.assertRaises(HTTPError) as raised:
                                urlopen(base + path)
                            self.assertEqual(raised.exception.code, 404)
                            self.assertNotIn(b"FAKE_TEST_SECRET", raised.exception.read())
                finally:
                    server.shutdown()
                    thread.join()


if __name__ == "__main__":
    unittest.main()
