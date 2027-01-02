# Campaña, exploración y guardados

Consultar también [las reglas generales](../../AGENTS.md), [arquitectura](../architecture.md) y [pruebas](../testing.md).

Documentos del área: [Exploración](../exploration.md), [compatibilidad de guardados](../testing.md#persistencia-y-compatibilidad).

| Si el cambio trata de… | Empezar en | Prueba que lo cubre |
| --- | --- | --- |
| Encuentros, contenedores, puestos, recompensas, señales y salida de una región | `js/exploration/region-encounters.mjs`, `containers-page.mjs`, `js/engine/campaign-region.mjs`, `js/campaign/rewards.mjs` | `tests/integration/campaign-region-block3.test.mjs` |
| Coordinar guardado, carga, apertura e importación de campañas | `js/systems/save-session.mjs` | `tests/integration/save-session.test.mjs` |
| Guardar, leer o listar campañas | `js/storage/saves.mjs` | `tests/integration/saves.test.mjs` |
| Inicializar campañas y aplicar migraciones en orden | `js/systems/save-initialization.mjs` | `tests/integration/campaign-persistence-regression.test.mjs` |
| Migrar habilidades, talentos y estados propios de clase | `js/systems/save-class-migrations.mjs` | `tests/unit/save-migrations.test.mjs` y equivalencia 3.5 |
| Migrar equipo, encantamientos y estadísticas históricas de enemigos | `js/systems/save-equipment-migrations.mjs` | `tests/unit/save-migrations.test.mjs` y equivalencia 3.5 |
| Exploración libre, historia declarativa y paso a combate (crear contenido solo con JSON) | `js/exploration/`, `js/scenarios3d/{exploration,explore-app}.mjs`, `explore-combat.html` (copia de `index.html`: mantener su estructura) | `tests/unit/exploration.test.mjs`, `tests/unit/exploration-pointer.test.mjs`, `tests/integration/exploration-combat.test.mjs`, `tests/e2e/exploration.py` |
| «Campaña» hacia Cazal en tiempo real: héroe, portales, encargos y guardado propio | `js/ui/home-menu.mjs`, `realtime.html`, `js/realtime/{app,character,campaign,campaign-rewards,store}.mjs`; [guía RT-4](../fase-rt-4-integracion-cazal.md) | `tests/unit/realtime-campaign.test.mjs`, `tests/e2e/realtime.py` |
| «Archivo por turnos» hacia la exploración anterior (`?modo=expedicion` abre el refugio clásico) | `js/ui/campaign-entry.mjs`, `js/ui/session-presentation.mjs` | `tests/unit/campaign-screens.test.mjs`, `tests/e2e/campaign.py` |
| Archivo de campañas (crear, abrir, importar) | `js/ui/library.mjs` | `tests/unit/library.test.mjs`, `tests/e2e/expedition.py` |
| Coordinación de sesión y presentación de campañas (archivo, creador, refugio y montaje) | `js/ui/session-presentation.mjs` | `tests/unit/session-presentation.test.mjs`, `tests/e2e/expedition.py` |
| Región semiabierta: piezas únicas, enemigos propios, escalado, tablas de botín y contenedores | `js/data/{unique-gear,region-foes,encounter-scaling,loot-tables}.mjs`, `js/systems/{encounter-scaling,region-foe-strikes,serpent-dagger,snake-venom,unique-gear}.mjs`, `js/campaign/containers.mjs` | `tests/integration/campaign-region-block1.test.mjs` |
| Región de Cazal: subzonas, comerciantes, misiones y señales sobre los PNJ | `js/data/{quests.mjs,regions/}`, `js/exploration/{quest-progress,quest-indicators,indicator-sprites}.mjs`, `assets/scenarios/cazal-*.json` | `tests/integration/campaign-region-block2.test.mjs` |
| Minimapa, mapa regional y diario de misiones de la exploración | `js/exploration/{map-geometry,map-knowledge,quest-journal}.mjs`, `js/ui/{minimap,navigation-dialog,map-drawing}.mjs`, `js/scenarios3d/navigation-hud.mjs`, `js/storage/navigation-preferences.mjs`, `css/exploration-map.css` | `tests/unit/exploration-map.test.mjs`, `tests/integration/exploration-map-multiplayer.test.mjs`, `tests/e2e/exploration_map.py` |
| Cartelas de lugares, mazmorras, pistas y secretos recién descubiertos | `js/exploration/{discovery-notices,discovery-banner}.mjs`, `js/scenarios3d/exploration.mjs`, `css/scenarios-3d.css` | `tests/unit/discovery-presentation.test.mjs` |
| Bitácora de lugares y secretos encontrados (sin revelar los pendientes) | `js/exploration/discovery-journal.mjs`, `js/scenarios3d/navigation-hud.mjs`, `js/ui/navigation-dialog.mjs` | `tests/unit/discovery-journal.test.mjs`, `tests/e2e/exploration_map.py` |
| [Secundarias, secretos y niebla de Cazal](../cazal-bloque-c-misiones-secretos.md) | `js/exploration/spatial-discovery.mjs`, `js/data/{quests.mjs,regions/cazal.mjs}` | `tests/integration/cazal-block-c.test.mjs`, `tests/e2e/exploration_map.py` |
| Refugio, diario, avance y entrenamiento | `js/ui/camp.mjs`, `js/systems/camp-actions.mjs` | `tests/unit/camp-actions.test.mjs`, `tests/unit/camp-views.test.mjs` |
| Fichas y controles del grupo en el refugio | `js/ui/camp-party.mjs`, `js/ui/character-events.mjs` | `tests/unit/character-events.test.mjs`, `tests/e2e/expedition.py` |
| Tienda, bolsas e inventarios individuales | `js/ui/camp-shop.mjs`, `js/systems/camp-actions.mjs` | `tests/unit/camp-actions.test.mjs`, `tests/unit/camp-views.test.mjs` |
| Inicio de campaña, atributos y operaciones de progresión sobre la sesión | `js/systems/campaign-session-operations.mjs` | `tests/unit/session-composition-ports.test.mjs`, `tests/integration/campaign-persistence-regression.test.mjs` |
| Validar importaciones, héroes, inventario e iniciativa | `js/systems/save-validation.mjs` | `tests/unit/save-validation.test.mjs` y equivalencia 3.5 |
| Regresiones de persistencia y progresión contra sesiones reales | `tests/helpers/combat-session.mjs`, `js/systems/game-session-api.mjs` | `tests/integration/campaign-persistence-regression.test.mjs`, `tests/integration/character-campaign-regression.test.mjs` |
| Victoria que repone al grupo y derrota definitiva de la campaña explorada | `js/systems/combat-outcome.mjs`, `clearCombatStates` en `combat-encounter.mjs`, `js/engine/campaign-command-session.mjs`, `js/ui/game-over.mjs` | `tests/integration/campaign-defeat.test.mjs`, `tests/unit/online-game-over.test.mjs`, `tests/e2e/campaign.py` |
| Recompensas, reparto, gestión de personajes y comercio al explorar | `js/campaign/`, `js/exploration/{results-panel,manage-host,campaign-session}.mjs`, `js/ui/manage-*.mjs`, `manage.html`, `css/manage.css` | `tests/integration/campaign-rewards.test.mjs`, `tests/e2e/exploration.py` |
