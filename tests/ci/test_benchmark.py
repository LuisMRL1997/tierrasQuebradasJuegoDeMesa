import sys
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch
import importlib.util

spec = importlib.util.spec_from_file_location(
    "benchmark_regression", Path(__file__).resolve().parents[2] / "scripts/dev/benchmark-regression.py"
)
benchmark = importlib.util.module_from_spec(spec)
spec.loader.exec_module(benchmark)


class BenchmarkTest(unittest.TestCase):
    def test_median_and_comparison(self):
        base = dict(schema=1, name="equivalenciaTurnos32", node="v22", platform="Linux",
                    machine="x86_64", processor="", cpuCount=2,
                    samples=[dict(exitCode=0, wallMs=100, cpuMs=80, peakProcessRssKiB=500)])
        current = {**base, "samples": [dict(exitCode=0, wallMs=80, cpuMs=60, peakProcessRssKiB=200)]}
        self.assertEqual(benchmark.compare(current, base), {
            "wallMs": -20.0, "cpuMs": -25.0, "peakProcessRssKiB": -60.0
        })
        with self.assertRaises(ValueError):
            benchmark.compare({**current, "node": "v24"}, base)
        with self.assertRaises(ValueError):
            benchmark.compare({**current, "samples": [dict(exitCode=1)]}, base)

    def test_zero_matching_tests_are_a_failure(self):
        result = SimpleNamespace(returncode=0, stdout="# tests 0\n# pass 0\n", stderr="")
        with patch.object(benchmark.subprocess, "run", return_value=result), patch("sys.stderr"):
            self.assertEqual(benchmark.sample("equivalenciaTurnos32")["exitCode"], 1)
