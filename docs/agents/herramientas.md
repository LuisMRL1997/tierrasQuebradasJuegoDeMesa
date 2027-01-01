# Herramientas de desarrollo y CI

Consultar [productividad de desarrollo](../dev-productivity.md), [pruebas y verificación](../testing.md#ciclo-rápido-de-desarrollo) y [reglas generales](../../AGENTS.md).

| Si el cambio trata de… | Empezar en | Prueba que lo cubre |
| --- | --- | --- |
| Archivos Git y base común | `scripts/dev/repository-files.mjs` | `tests/unit/devtools.test.mjs` |
| Dependencias, inspección y mapa de pruebas | `scripts/dev/module-graph.mjs`, `scripts/dev/module-routes.mjs`, `scripts/dev/inspect-module.mjs` | `tests/unit/devtools.test.mjs` |
| Selección, ejecución local y resumen TAP | `scripts/ci/test-selection.mjs`, `scripts/ci/test-changed.mjs`, `scripts/ci/test-report.mjs` | `tests/unit/devtools.test.mjs` |
| Límites de archivos y CI completa | `scripts/ci/check-line-limits.mjs`, `.github/workflows/ci.yml` | Todas las suites de CI |
| Escenarios ficticios individuales, guardado y navegador aislado | `scripts/dev/scenario-state.mjs`, `scripts/dev/scenarios.mjs`, `scripts/dev/open-scenario.py` | `tests/integration/dev-scenarios.test.mjs` |
| Sala cooperativa de desarrollo, servidor temporal | `scripts/dev/scenario-room.mjs`, `scripts/dev/scenario-room-process.mjs` | `tests/integration/dev-scenarios.test.mjs` |
| Validación de catálogos, regiones y recursos | `scripts/dev/validate-content.mjs`, `scripts/dev/content-*.mjs` | `tests/unit/dev-productivity.test.mjs`, `tests/integration/dev-scenarios.test.mjs` |
| Diagnóstico y preparación de entorno | `scripts/dev/doctor.mjs`, `scripts/dev/setup.mjs`, `scripts/dev/development-environment.mjs` | `tests/unit/dev-productivity.test.mjs` |
| Tiempos y auditoría de recursos | `scripts/dev/test-timings.mjs`, `scripts/dev/timing-analysis.mjs`, `scripts/ci/test-report.mjs`, `scripts/dev/asset-audit.mjs`, `scripts/dev/asset-inventory.mjs` | `tests/unit/dev-productivity.test.mjs` |

| Preparación reproducible Chromium, métricas y diagnóstico E2E | `requirements-e2e.txt`, `scripts/ci/prepare-browser.mjs`, `scripts/ci/measure-command.mjs`, `scripts/dev/ci-metrics.mjs`, `tests/e2e/diagnostics.py` | `tests/unit/ci-productivity.test.mjs`, `python -m unittest discover -s tests/ci` |
| Benchmark de equivalencia de combate | `scripts/dev/benchmark-regression.py`, `tests/helpers/json-array-digest.mjs` | `tests/integration/enemy-combat-regression.test.mjs` |

El grafo no importa ni ejecuta los módulos del juego. En cambio, los escenarios y validadores usan el motor y los catálogos reales con datos ficticios. Ninguna herramienta es parte del runtime ni sustituye las pruebas de CI.
