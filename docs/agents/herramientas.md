# Herramientas de desarrollo y CI

Consultar [pruebas y verificación](../testing.md#ciclo-rápido-de-desarrollo) y [reglas generales](../../AGENTS.md).

| Si el cambio trata de… | Empezar en | Prueba que lo cubre |
| --- | --- | --- |
| Archivos Git y base común | `scripts/dev/repository-files.mjs` | `tests/unit/devtools.test.mjs` |
| Dependencias, inspección y mapa de pruebas | `scripts/dev/module-graph.mjs`, `scripts/dev/module-routes.mjs`, `scripts/dev/inspect-module.mjs` | `tests/unit/devtools.test.mjs` |
| Selección, ejecución local y resumen TAP | `scripts/ci/test-selection.mjs`, `scripts/ci/test-changed.mjs`, `scripts/ci/test-report.mjs` | `tests/unit/devtools.test.mjs` |
| Límites de archivos y CI completa | `scripts/ci/check-line-limits.mjs`, `.github/workflows/ci.yml` | Todas las suites de CI |

Estas herramientas no importan ni ejecutan los módulos del juego para construir el grafo. No son parte del runtime ni sustituyen las pruebas de CI.
