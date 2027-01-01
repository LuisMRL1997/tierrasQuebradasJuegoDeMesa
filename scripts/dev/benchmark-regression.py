"""Benchmark optativo de regresiones de combate; no cambia la selección de CI."""
import argparse
import json
import os
import platform
import re
import statistics
import subprocess
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
TESTS = ("equivalenciaTurnos32", "equivalenciaIA31", "conjuradores63", "checksEnemy58")
FILE = "tests/integration/enemy-combat-regression.test.mjs"


def sample(name):
    start = time.perf_counter()
    try:
        result = subprocess.run(
            ["node", "--test", "--test-reporter=tap", f"--test-name-pattern=^{name}$", FILE],
            cwd=ROOT, capture_output=True, text=True, encoding="utf-8", errors="replace",
        )
    except OSError as error:
        print(error, file=sys.stderr)
        return {"exitCode": 1, "wallMs": round((time.perf_counter() - start) * 1000)}
    wall = round((time.perf_counter() - start) * 1000)
    # Evita comparar un nombre inexistente o una prueba omitida que devuelve 0.
    valid = bool(re.search(r"^# tests 1\s*$", result.stdout, re.M)
                 and re.search(r"^# pass 1\s*$", result.stdout, re.M))
    if result.returncode or not valid:
        print(result.stdout, result.stderr, file=sys.stderr)
    record = {"wallMs": wall, "exitCode": result.returncode or (0 if valid else 1),
              "cpuMs": None, "peakProcessRssKiB": None}
    try:
        import resource
        usage = resource.getrusage(resource.RUSAGE_CHILDREN)
        record["cpuMs"] = round((usage.ru_utime + usage.ru_stime) * 1000)
        if sys.platform.startswith("linux"):
            record["peakProcessRssKiB"] = usage.ru_maxrss
        elif sys.platform == "darwin":
            record["peakProcessRssKiB"] = round(usage.ru_maxrss / 1024)
    except ImportError:
        pass  # Windows: solo pared.
    return record


def medians(samples):
    successful = [x for x in samples if x["exitCode"] == 0]
    return {key: statistics.median(values) if (values := [s[key] for s in successful if s.get(key) is not None]) else None
            for key in ("wallMs", "cpuMs", "peakProcessRssKiB")}


def shell_text(*arguments):
    result = subprocess.run(arguments, cwd=ROOT, capture_output=True, text=True)
    return result.stdout.strip() if result.returncode == 0 else ""


def compare(current, baseline):
    keys = ("schema", "name", "node", "platform", "machine", "processor", "cpuCount")
    if any(current.get(key) != baseline.get(key) for key in keys):
        raise ValueError("Los entornos o pruebas no coinciden; no comparar resultados.")
    if any(s["exitCode"] for x in (current, baseline) for s in x["samples"]):
        raise ValueError("No se comparan benchmarks con fallos.")
    previous = medians(baseline["samples"])
    return {key: round((value - previous[key]) / previous[key] * 100, 1)
            for key, value in medians(current["samples"]).items()
            if value is not None and previous[key] is not None and previous[key] > 0}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--name", choices=TESTS, default=TESTS[0])
    parser.add_argument("--repeat", type=int, choices=range(1, 6), default=1)
    parser.add_argument("--baseline", type=Path)
    parser.add_argument("--out", type=Path)
    parser.add_argument("--sample", action="store_true", help=argparse.SUPPRESS)
    args = parser.parse_args()
    if args.sample:
        print(json.dumps(sample(args.name)))
        return 0
    # Cada muestra usa un proceso Python distinto: ru_maxrss no arrastra muestras previas.
    samples = []
    for index in range(args.repeat):
        result = subprocess.run(
            [sys.executable, __file__, "--sample", "--name", args.name],
            cwd=ROOT, capture_output=True, text=True,
        )
        if result.returncode or not result.stdout.strip():
            print(result.stderr, file=sys.stderr)
            return 1
        if result.stderr:
            print(result.stderr, file=sys.stderr)
        record = json.loads(result.stdout)
        samples.append(record)
        print(f"Muestra {index + 1}: {record}", flush=True)
        if record["exitCode"]:
            break
    report = {"schema": 1, "name": args.name, "node": shell_text("node", "--version"),
              "platform": platform.system(), "machine": platform.machine(), "processor": platform.processor(),
              "cpuCount": os.cpu_count(), "revision": shell_text("git", "rev-parse", "HEAD"),
              "dirty": bool(shell_text("git", "status", "--porcelain")), "samples": samples}
    out = args.out or ROOT / ".devtools" / "benchmarks" / f"{args.name}-{time.time_ns()}.json"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
    print("Medianas:", medians(samples))
    print("Registro:", out)
    if args.baseline:
        try:
            print("Variaciones porcentuales:", compare(report, json.loads(args.baseline.read_text(encoding="utf-8"))))
            print("Orientativo: confirmar en la misma máquina y carga, con varias repeticiones.")
        except (ValueError, OSError, KeyError, TypeError) as error:
            print(f"No comparable: {error}", file=sys.stderr)
            return 1
    return 1 if any(s["exitCode"] for s in samples) else 0


if __name__ == "__main__":
    sys.exit(main())
