import json
import os
import sys
import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "e2e"))
from diagnostics import capture_failure


class Page:
    def __init__(self, url="http://127.0.0.1:8000/index.html?token=ficticio", fail=False):
        self.url = url
        self.fail = fail
        self.viewport_size = {"width": 390, "height": 844}
        self.calls = []

    def is_closed(self):
        return False

    def locator(self, selector):
        return selector

    def screenshot(self, **options):
        self.calls.append(options)
        if self.fail:
            raise RuntimeError("fallo de navegador")
        Path(options["path"]).write_bytes(b"fixture")


class DiagnosticsTest(unittest.TestCase):
    def test_disabled_does_nothing(self):
        with patch.dict(os.environ, {}, clear=True):
            page = Page()
            capture_failure([SimpleNamespace(pages=[page])], "example")
            self.assertFalse(page.calls)

    def test_limit_mask_and_local_only(self):
        external = Page("https://example.com/private")
        broken = Page(fail=True)
        pages = [Page() for _ in range(6)]
        with tempfile.TemporaryDirectory() as directory, patch.dict(os.environ, {"TQ_E2E_FAILURES": directory}):
            capture_failure([SimpleNamespace(pages=[external, broken, *pages])], "mp-4")
            output = Path(directory, "mp-4.json").read_text()
            result = json.loads(output)
            self.assertEqual(len(result["pages"]), 4)
            self.assertNotIn("ficticio", output)
            self.assertNotIn("example.com", output)
            self.assertFalse(external.calls)
            self.assertFalse(result["pages"][0]["screenshot"])
            self.assertTrue(result["pages"][1]["screenshot"])
            self.assertEqual(len(list(Path(directory).glob("*.png"))), 3)
            self.assertIn("input", pages[0].calls[0]["mask"][0])
            self.assertIn("#invite-code", pages[0].calls[0]["mask"][0])
            self.assertEqual(pages[0].calls[0]["timeout"], 3000)
            self.assertFalse(pages[3].calls)

    def test_io_failure_is_non_fatal(self):
        with tempfile.TemporaryDirectory() as directory:
            file = Path(directory, "not-a-directory")
            file.touch()
            with patch.dict(os.environ, {"TQ_E2E_FAILURES": str(file)}):
                capture_failure([SimpleNamespace(pages=[Page()])], "example")
