# Gráficos 3D y audio

Consultar también [las reglas generales](../../AGENTS.md), [arquitectura](../architecture.md) y [pruebas](../testing.md).

Documentos del área: [Combate 3D](../combat-3d.md), [escenarios](../scenarios-3d.md), [personajes](../characters-3d.md), [criaturas](../creatures-3d.md), [monstruos](../monsters-3d.md), [animaciones](../animations-3d.md), [VFX](../vfx-3d.md), [audio](../audio.md) y [dirección musical](../music-direction.md).

| Si el cambio trata de… | Empezar en | Prueba que lo cubre |
| --- | --- | --- |
| Visor, ficha JSON y activos modulares de personajes 3D | `character-viewer.html`, `js/characters3d/`, `scripts/characters3d/` | `tests/unit/characters3d-schema.test.mjs`, `tests/integration/characters3d-assets.test.mjs`, `tests/e2e/character_viewer.py` |
| Visor, ficha JSON, rigs y piezas de criaturas 3D | `creature-viewer.html`, `js/creatures3d/`, `scripts/characters3d/build-creatures-assets.mjs`, `scripts/characters3d/{quadruped,rigs,components}/` | `tests/unit/creatures3d-schema.test.mjs`, `tests/integration/creatures3d-assets.test.mjs`, `tests/e2e/creature_viewer.py` |
| Fichas, piezas y rigs de monstruos y construcciones 3D | `js/monsters3d/`, `scripts/characters3d/build-monster-assets.mjs`, `scripts/characters3d/monsters/` | `tests/unit/monsters3d-catalog.test.mjs`, `tests/integration/monsters3d-assets.test.mjs`, `tests/e2e/creature_viewer.py` |
| Catálogo, reproducción de animaciones 3D y laboratorio | `animation-lab.html`, `js/animations3d/`, `css/animation-lab.css` | `tests/unit/animations3d-*.test.mjs`, `tests/e2e/animation_lab.py` |
| Escenarios 3D, mapas JSON, editor y exploración libre | `explore.html`, `map-editor.html`, `js/scenarios3d/`, `assets/scenarios/`, `css/scenarios-3d.css` | `tests/unit/scenarios3d-*.test.mjs`, `tests/e2e/scenarios_3d.py`, `tests/e2e/map_editor.py` |
| Registrar mapas, prefabs y validación de escenarios (sin tocar código; validar con `node scripts/scenarios/validate.mjs`) | `assets/scenarios/{registry,prefabs}.json`, `js/scenarios3d/{registry,prefabs,validator}.mjs`, `scripts/scenarios/` | `tests/unit/scenarios3d-authoring.test.mjs` |
| Escenarios en combate, región de batalla y registro por campaña | `js/scenarios3d/{battle-region,battle-composition,registry,editor-combat}.mjs`, `js/combat3d/{scenery,board-camera,scene-toolbar}.mjs`, `assets/scenarios/combat/` | `tests/unit/scenarios3d-battle.test.mjs`, `tests/e2e/combat_scenarios.py` |
| Pausa y cadencia de dibujo del explorador | `js/scenarios3d/exploration-render-clock.mjs`, `js/scenarios3d/{exploration,view}.mjs` | `tests/unit/exploration-render-clock.test.mjs`, `tests/e2e/multiplayer.py` |
| Audio: motor, catálogo, música adaptativa, ambiente y sonidos de combate, exploración e interfaz | `js/audio/`, `js/ui/audio-settings.mjs`, `js/exploration/{footsteps,combat-replay}.mjs`, `css/audio.css`; ver [docs/audio.md](../audio.md) | `tests/unit/audio-*.test.mjs`, `tests/integration/audio-*.test.mjs`, `tests/e2e/audio.py` |
| Banda sonora original e intensidad del combate | `scripts/audio/compose-soundtrack.mjs`, `assets/audio/music/`, `js/audio/{danger,music}.mjs`; ver [procedencia](../audio.md#banda-sonora-original-procedencia-y-uso) | `tests/unit/audio-{dynamic,soundtrack}.test.mjs`, `tests/e2e/audio.py` |
| Temas de las siete clases y escucha en el Archivo | `scripts/audio/{class-scores,class-arrange}.mjs`, `js/audio/{music,settings}.mjs`, `js/ui/library-music.mjs`; ver [dirección musical](../music-direction.md) | `tests/unit/audio-{director,soundtrack}.test.mjs`, `tests/integration/audio-events.test.mjs`, `tests/e2e/audio.py` |
| Presentación 3D del combate (única; sin selector 2.5D) | `js/ui/battle-representation.mjs`, `js/combat3d/`, `css/combat-3d.css` | `tests/unit/combat3d-*.test.mjs`, `tests/e2e/combat_3d.py` |
| Retratos 3D de héroes (fichas, archivo, sala, gestión) | `js/ui/hero-portraits.mjs`, `js/characters3d/portrait-renderer.mjs` | `tests/unit/hero-portraits.test.mjs`, `tests/e2e/creator_3d.py` |
| Efectos visuales 3D de habilidades, estados y zonas, y su laboratorio | `js/vfx3d/`, `js/combat3d/vfx-bridge.mjs`, `vfx-lab.html`, `css/vfx-lab.css`, `scripts/vfx3d/` | `tests/unit/vfx3d-*.test.mjs`, `tests/e2e/vfx_lab.py`, `tests/e2e/combat_3d.py` |
| Catálogo de miniaturas (legacy, no visible) y escenarios por capítulo | `js/data/miniatures.mjs`, `assets/arenas/` | `tests/unit/miniatures.test.mjs` |
| Apariencia cosmética de héroes y proyección del equipo jugable | `js/characters3d/appearance-contract.mjs`, `js/combat3d/unit-mapper.mjs` | `tests/unit/appearance-contract.test.mjs`, `tests/integration/appearance-persistence.test.mjs`, `tests/unit/combat3d-projection.test.mjs` |
| Catálogo visual, anclajes y GLB de equipamiento modular | `js/characters3d/equipment-catalog.mjs`, `scripts/characters3d/build-equipment-assets.mjs` | `tests/unit/characters3d-schema.test.mjs`, `tests/integration/characters3d-assets.test.mjs` |
