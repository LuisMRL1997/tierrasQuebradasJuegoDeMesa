# Trabajar en Tierras Quebradas

Juego táctico por turnos en el navegador: módulos ES nativos, sin compilación ni dependencias de ejecución. El modo individual no necesita backend; el prototipo multijugador usa un servidor Node separado. Las partidas individuales se guardan en `localStorage`. Textos de interfaz y documentación en español.

Este documento dice **cómo trabajar** y a dónde va cada cambio. Enlazar los documentos especializados en vez de copiar su contenido aquí; abrir solo lo que corresponda a la tarea.

## Documentación

| Documento | Cuándo consultarlo |
| --- | --- |
| [AGENTS.md](AGENTS.md) | Reglas de trabajo, mapa de cambios, límites, guardado y trabajo pendiente. |
| [docs/architecture.md](docs/architecture.md) | Arquitectura vigente tras la fase 10.4, composición de la sesión y módulos por responsabilidad. |
| [docs/testing.md](docs/testing.md) | Comandos, suites, requisitos de Playwright, determinismo, persistencia, integración continua y criterios de interfaz. |
| [docs/refactoring-history.md](docs/refactoring-history.md) | Registro histórico de las fases 2.4–9.5, decisiones, recuentos y huellas de equivalencia. Consultar solo si la tarea necesita ese antecedente. |
| [guia_visual.md](guia_visual.md) | Sistema visual, patrones de interfaz y criterios de presentación. |
| [docs/characters-3d.md](docs/characters-3d.md) | Forja 3D independiente, ficha JSON, catálogo modular y regeneración de humanoides. |
| [docs/exploration.md](docs/exploration.md) | Exploración libre, NPC, diálogos, conexiones, encuentros y combate sobre el mismo escenario. |
| [docs/creatures-3d.md](docs/creatures-3d.md) | Forja de cuadrúpedos, ficha JSON, rig compartido, piezas y efectos elementales. |
| [docs/scenarios-3d.md](docs/scenarios-3d.md) | Escenarios 3D modulares, formato JSON de mapas, editor, prefabs, validador, guía para crear mapas y exploración. |
| [docs/monsters-3d.md](docs/monsters-3d.md) | Monstruos, construcciones, jefes y arquetipos: fichas, piezas, rigs y cobertura. |
| [docs/animations-3d.md](docs/animations-3d.md) | Biblioteca de animaciones 3D, laboratorio, sincronización y extensión de anatomías. |
| [docs/vfx-3d.md](docs/vfx-3d.md) | Efectos visuales 3D: componentes, configuración, laboratorio, cobertura y limitaciones. |
| [docs/audio.md](docs/audio.md) | Sistema de audio, catálogo, cómo añadir sonidos y pistas, procedencia y límites. |
| [docs/music-direction.md](docs/music-direction.md) | Identidad musical y referencias estéticas por clase. |
| [docs/combat-3d.md](docs/combat-3d.md) | Combate en 3D, proyección de unidades y reproducción. |
| [docs/unificacion-3d.md](docs/unificacion-3d.md) | Presentación exclusivamente 3D: cambios, legacy conservado, pruebas y limitaciones. |
| [docs/multiplayer-design.md](docs/multiplayer-design.md) | Plan de multijugador online y trabajo pendiente de interfaz, persistencia y despliegue. |
| [docs/command-session-api.md](docs/command-session-api.md) | Contrato headless del motor (10.1). |
| [docs/room-service-api.md](docs/room-service-api.md) | Contrato de salas, permisos y secuencias en memoria (10.2). |
| [docs/multiplayer-server-api.md](docs/multiplayer-server-api.md) | Servidor local HTTP/SSE, identidad y límites (10.3). |
| [docs/multiplayer-security.md](docs/multiplayer-security.md) | Perfiles de red, clave de alta privada, confianza del proxy, límites y requisitos previo al despliegue (10.6A). |
| [docs/multiplayer-railway.md](docs/multiplayer-railway.md) | Railway desde main, releases manuales, frontera aislada y smoke remoto. |
| [docs/multiplayer-deployment.md](docs/multiplayer-deployment.md) | Perfil Render Free, lease de escritor, migraciones y verificación remota (10.6C). |
| [docs/multiplayer-operations.md](docs/multiplayer-operations.md) | Preflight, liveness/readiness, logs privados, métricas agregadas y cierre controlado (10.6B). |
| [docs/multiplayer-client.md](docs/multiplayer-client.md) | Cliente web 10.4, prueba cooperativa privada y límites. |
| [docs/multiplayer-persistence.md](docs/multiplayer-persistence.md) | Recuperación privada de motor y salas (10.5A/B), commit transaccional (10.5C) y trabajo pendiente. |
| [docs/supabase-profiles.md](docs/supabase-profiles.md) | Cuentas, perfiles, resultados del test y nombres comunitarios con Supabase (10.7A). |
| [docs/classes/arcanista-progression.md](docs/classes/arcanista-progression.md) | Desbloqueos de habilidades y talentos, ofensiva inicial, recomendaciones y Ráfaga. |
| [docs/classes/arcanista-art.md](docs/classes/arcanista-art.md) | Dirección artística y terminología visual del Arcanista. |
| [docs/classes/barbaro-art.md](docs/classes/barbaro-art.md) | Dirección artística, flavor y valores provisionales de Ira y Frenesíes. |
| [docs/classes/teurgo-progression.md](docs/classes/teurgo-progression.md) | Niveles, apoyos iniciales, recomendaciones, nuevos rangos y migración de Furia del Teurgo. |
| [docs/classes/teurgo-design.md](docs/classes/teurgo-design.md) | Poder del sacrificio, Forma de ciervo, Consagración, Campo de hierba y reglas del Teurgo. |
| [docs/progression-metadata.md](docs/progression-metadata.md) | Categorías, niveles, sinergias y recomendaciones de habilidades y talentos. |
| [docs/classes/hechicero-progression.md](docs/classes/hechicero-progression.md) | Progresión de Éter, rangos y umbrales globales de definitivas y especializaciones. |
| [docs/classes/barbaro-progression.md](docs/classes/barbaro-progression.md) | Progresión de Aura interna, Frenesíes, talentos y migración de Golpe de Aura. |
| [docs/classes/encantador-progression.md](docs/classes/encantador-progression.md) | Progresión de Aura externa, artilugios, encantamientos, forja y rangos de talentos. |
| [docs/classes/mistico-progression.md](docs/classes/mistico-progression.md) | Desbloqueos de talentos del Eco, Vínculo e Imitar de rango único y compatibilidad. |
| [Catalogo.md](Catalogo.md) | Catálogo de clases, habilidades y talentos. |

## Comandos

| Para | Comando |
| --- | --- |
| Abrir el juego | `python servir.py` y abrir `http://127.0.0.1:8000` |
| Arrancar servidor multijugador local | `node server/start.mjs` (puerto 8080; Online → Combate cooperativo) |
| Pruebas de módulos y regresiones (atajo compatible) | `node pruebas.cjs` |
| Pruebas de módulos | `node --test tests/unit/*.test.mjs tests/integration/*.test.mjs` |
| Recorrido en navegador | `python tests/e2e/expedition.py` |
| Recorrido cooperativo en dos navegadores | `python tests/e2e/multiplayer.py` |
| Archivos sobre el límite | `node scripts/ci/check-line-limits.mjs` o ver [Tamaño de archivos](#tamaño-de-archivos) |

- Instalación de Playwright, uso de Edge con `PW_CHANNEL=msedge`, perfil vacío del E2E y alternativas de Windows están en [docs/testing.md](docs/testing.md).
- No usar `python -m http.server`: en Windows puede servir `.mjs` como `text/plain` y el navegador rechaza los módulos sin mostrar el juego.

## Dónde va cada cambio

| Si el cambio trata de… | Empezar en | Prueba que lo cubre |
| --- | --- | --- |
| Atributos de especialización y Adaptabilidad del Zahorí | `js/systems/baryon-affinity.mjs`, `js/systems/player-attributes.mjs` | `tests/integration/baryon-affinity.test.mjs` |
| Encuentros, contenedores, puestos, recompensas, señales y salida de una región | `js/exploration/region-encounters.mjs`, `containers-page.mjs`, `js/engine/campaign-region.mjs`, `js/campaign/rewards.mjs` | `tests/integration/campaign-region-block3.test.mjs` |
| Coordinar guardado, carga, apertura e importación de campañas | `js/systems/save-session.mjs` | `tests/integration/save-session.test.mjs` |
| Guardar, leer o listar campañas | `js/storage/saves.mjs` | `tests/integration/saves.test.mjs` |
| Inicializar campañas y aplicar migraciones en orden | `js/systems/save-initialization.mjs` | `tests/integration/campaign-persistence-regression.test.mjs` |
| Validar importaciones, héroes, inventario e iniciativa | `js/systems/save-validation.mjs` | `tests/unit/save-validation.test.mjs` y equivalencia 3.5 |
| Migrar habilidades, talentos y estados propios de clase | `js/systems/save-class-migrations.mjs` | `tests/unit/save-migrations.test.mjs` y equivalencia 3.5 |
| Migrar equipo, encantamientos y estadísticas históricas de enemigos | `js/systems/save-equipment-migrations.mjs` | `tests/unit/save-migrations.test.mjs` y equivalencia 3.5 |
| Navegación y coordinación de vistas | `js/ui/navigation.mjs` | `tests/unit/navigation.test.mjs` y `tests/e2e/expedition.py` |
| Menú principal, modos y tutorial | `js/ui/home-menu.mjs`, `css/home-menu.css` | `tests/unit/home-menu.test.mjs`, `tests/e2e/expedition.py` |
| Visor, ficha JSON y activos modulares de personajes 3D | `character-viewer.html`, `js/characters3d/`, `scripts/characters3d/` | `tests/unit/characters3d-schema.test.mjs`, `tests/integration/characters3d-assets.test.mjs`, `tests/e2e/character_viewer.py` |
| Apariencia cosmética de héroes y proyección del equipo jugable | `js/characters3d/appearance-contract.mjs`, `js/combat3d/unit-mapper.mjs` | `tests/unit/appearance-contract.test.mjs`, `tests/integration/appearance-persistence.test.mjs`, `tests/unit/combat3d-projection.test.mjs` |
| Catálogo visual, anclajes y GLB de equipamiento modular | `js/characters3d/equipment-catalog.mjs`, `scripts/characters3d/build-equipment-assets.mjs` | `tests/unit/characters3d-schema.test.mjs`, `tests/integration/characters3d-assets.test.mjs` |
| Visor, ficha JSON, rigs y piezas de criaturas 3D | `creature-viewer.html`, `js/creatures3d/`, `scripts/characters3d/build-creatures-assets.mjs`, `scripts/characters3d/{quadruped,rigs,components}/` | `tests/unit/creatures3d-schema.test.mjs`, `tests/integration/creatures3d-assets.test.mjs`, `tests/e2e/creature_viewer.py` |
| Fichas, piezas y rigs de monstruos y construcciones 3D | `js/monsters3d/`, `scripts/characters3d/build-monster-assets.mjs`, `scripts/characters3d/monsters/` | `tests/unit/monsters3d-catalog.test.mjs`, `tests/integration/monsters3d-assets.test.mjs`, `tests/e2e/creature_viewer.py` |
| Catálogo, reproducción de animaciones 3D y laboratorio | `animation-lab.html`, `js/animations3d/`, `css/animation-lab.css` | `tests/unit/animations3d-*.test.mjs`, `tests/e2e/animation_lab.py` |
| Escenarios 3D, mapas JSON, editor y exploración libre | `explore.html`, `map-editor.html`, `js/scenarios3d/`, `assets/scenarios/`, `css/scenarios-3d.css` | `tests/unit/scenarios3d-*.test.mjs`, `tests/e2e/scenarios_3d.py`, `tests/e2e/map_editor.py` |
| Registrar mapas, prefabs y validación de escenarios (sin tocar código; validar con `node scripts/scenarios/validate.mjs`) | `assets/scenarios/{registry,prefabs}.json`, `js/scenarios3d/{registry,prefabs,validator}.mjs`, `scripts/scenarios/` | `tests/unit/scenarios3d-authoring.test.mjs` |
| Escenarios en combate, región de batalla y registro por campaña | `js/scenarios3d/{battle-region,battle-composition,registry,editor-combat}.mjs`, `js/combat3d/{scenery,board-camera,scene-toolbar}.mjs`, `assets/scenarios/combat/` | `tests/unit/scenarios3d-battle.test.mjs`, `tests/e2e/combat_scenarios.py` |
| Recompensas, reparto, gestión de personajes y comercio al explorar | `js/campaign/`, `js/exploration/{results-panel,manage-host,campaign-session}.mjs`, `js/ui/manage-*.mjs`, `manage.html`, `css/manage.css` | `tests/integration/campaign-rewards.test.mjs`, `tests/e2e/exploration.py` |
| Exploración libre, historia declarativa y paso a combate (crear contenido solo con JSON) | `js/exploration/`, `js/scenarios3d/{exploration,explore-app}.mjs`, `explore-combat.html` (copia de `index.html`: mantener su estructura) | `tests/unit/exploration.test.mjs`, `tests/unit/exploration-pointer.test.mjs`, `tests/integration/exploration-combat.test.mjs`, `tests/e2e/exploration.py` |
| Pausa y cadencia de dibujo del explorador | `js/scenarios3d/exploration-render-clock.mjs`, `js/scenarios3d/{exploration,view}.mjs` | `tests/unit/exploration-render-clock.test.mjs`, `tests/e2e/multiplayer.py` |
| API de sesión, consultas y acciones del motor | `js/systems/game-session-api.mjs`, `createGame(platform)` en `js/game.mjs` | `tests/unit/game-session-api.test.mjs`, `tests/integration/game-api.test.mjs` |
| Comandos de dominio sin navegador y fichas de creación | `js/engine/command-session.mjs`, `js/engine/command-character.mjs` | `tests/integration/command-session.test.mjs` |
| Campaña compartida en el servidor (exploración, combate y checkpoint por estado) | `js/engine/campaign-command-session.mjs`, `campaign-exploration.mjs`, `js/exploration/begin-combat.mjs`, `server/campaign-game.mjs`, `session-factory.mjs`, `scenario-maps.mjs` | `tests/integration/multiplayer-campaign.test.mjs` |
| Salas en memoria, permisos y protocolo de comandos | `js/multiplayer/room-service.mjs`, `room.mjs`, `room-protocol.mjs` | `tests/unit/room-protocol.test.mjs`, `tests/integration/multiplayer-room.test.mjs` |
| Checkpoints privados y recuperación reproducible del motor | `server/game-checkpoint.mjs` | `tests/integration/game-checkpoint.test.mjs` |
| Checkpoints privados de salas, asientos, invitaciones y recibos | `server/room-checkpoint.mjs`, `js/multiplayer/room-checkpoint-state.mjs` | `tests/integration/room-checkpoint.test.mjs` |
| Commit privado antes de ACK/SSE (10.5C) | `server/durable-room-service.mjs`, `server/supabase-room-repository.mjs`, `server/room-persistence-config.mjs`, migración `20261229000100_multiplayer_registry.sql` | `tests/integration/durable-room-service.test.mjs`, `tests/unit/supabase-room-repository.test.mjs`, `supabase/tests/multiplayer_registry_test.sql` |
| Identidad durable y recuperación (10.5D) | `server/durable-guest-registry.mjs`, `js/multiplayer/room-session.mjs`, migración `20261229000200_multiplayer_guests.sql` | `tests/integration/multiplayer-reconnection.test.mjs`, `tests/unit/room-session.test.mjs`, `supabase/tests/multiplayer_guests_test.sql` |
| Seguridad de red y alta privada (10.6A) | `server/server-security.mjs`, `server/request-limits.mjs`, `server/multiplayer-server.mjs`, `servir.py` | `tests/unit/server-security.test.mjs`, `tests/integration/multiplayer-server.test.mjs`, `tests/e2e/static_preview.py` |
| Despliegue Railway aislado (10.6C) | server/railway-config.mjs, railway.json, Dockerfile.railway | tests/unit/railway-deployment.test.mjs, tests/integration/render-deployment.test.mjs, tests/unit/deployment-smoke.test.mjs |
| Despliegue Render Free y escritor exclusivo (10.6C) | `server/render-config.mjs`, `server/writer-lease.mjs`, `render.yaml`, migración `20261230000100_multiplayer_writer_lease.sql`, `scripts/multiplayer/verify-deployment.mjs` | `tests/unit/render-deployment.test.mjs`, `tests/integration/render-deployment.test.mjs`, `tests/unit/deployment-smoke.test.mjs`, `supabase/tests/multiplayer_writer_lease_test.sql` |
| Operación del servidor multijugador (10.6B) | `server/server-operation-config.mjs`, `server/server-lifecycle.mjs`, `server/server-telemetry.mjs`, `server/start.mjs` | `tests/unit/server-operations.test.mjs`, `tests/integration/server-operations.test.mjs` |
| Servidor de red, identidad invitada, eventos y límites | `server/multiplayer-server.mjs`, `guest-registry.mjs`, `room-events.mjs`, `request-limits.mjs` | `tests/integration/multiplayer-server.test.mjs`, `tests/unit/server-guards.test.mjs` |
| Transporte del cliente, sala y tablero cooperativo | `js/multiplayer/room-client.mjs`, `room-event-stream.mjs`, `server-config.mjs`, `js/ui/multiplayer-*.mjs`, `multiplayer.html`, `css/multiplayer.css` |
| Creador completo del personaje de una sala | `room-creator.html`, `js/ui/room-creator.mjs`, `css/room-creator.css`, `js/engine/command-character.mjs` | `tests/unit/room-client.test.mjs`, `tests/unit/multiplayer-board.test.mjs`, `tests/integration/multiplayer-client.test.mjs`, `tests/e2e/multiplayer.py` |
| Campaña compartida: órdenes, exploración autoritativa, economía y votos | `js/engine/campaign-*.mjs`, `js/exploration/begin-combat.mjs`, `server/{campaign-game,session-factory,scenario-maps}.mjs` | `tests/integration/multiplayer-campaign.test.mjs`, `tests/integration/campaign-manage.test.mjs` |
| Campaña compartida en el navegador: exploración, combate, resultados y personaje | `online-{explore,combat,manage}.html`, `js/scenarios3d/online-app.mjs`, `js/exploration/{online-*,peers,combat-overlay,shared-fight}.mjs`, `js/multiplayer/host-session.mjs` | `tests/unit/online-link.test.mjs`, `tests/unit/shared-fight.test.mjs`, `tests/e2e/multiplayer.py` |
| Cuentas, perfiles, resultados del test, preferencias y nombres comunitarios (Supabase 10.7A) | `js/accounts/*.mjs`, `supabase/migrations/*.sql`, `.env.example` | `tests/unit/supabase-config.test.mjs`, `tests/unit/profile-validation.test.mjs`, `tests/unit/supabase-migrations.test.mjs`, `tests/integration/profile-service.test.mjs` |
| Composición del contexto de combate y delegados de clase | `js/systems/combat-context.mjs` | `tests/unit/combat-context.test.mjs`, `tests/integration/combat-equivalence.test.mjs` |
| Efectos del navegador y almacenamiento inyectado | `js/ui/browser-platform.mjs` | `tests/unit/browser-platform.test.mjs` |
| Composición y controles especializados de combate | `js/ui/battle-render-pipeline.mjs`, `battle-*-controls.mjs`, `battle-scene.mjs` | `tests/unit/battle-render-pipeline.test.mjs`, `tests/integration/combat-actions-regression.test.mjs` |
| Creador histórico sin servicios de escritorio | `js/ui/legacy-creator-view.mjs` | `tests/integration/character-campaign-regression.test.mjs` y `tests/integration/campaign-persistence-regression.test.mjs` |
| Regresiones de persistencia y progresión contra sesiones reales | `tests/helpers/combat-session.mjs`, `js/systems/game-session-api.mjs` | `tests/integration/campaign-persistence-regression.test.mjs`, `tests/integration/character-campaign-regression.test.mjs` |
| Regresiones de combate contra sesiones reales | `tests/helpers/combat-session.mjs`, `js/systems/game-session-api.mjs` | `tests/integration/combat-session.test.mjs`, `tests/integration/combat-actions-regression.test.mjs`, `tests/integration/enemy-combat-regression.test.mjs`, `tests/integration/combat-equivalence.test.mjs` |
| «Campaña» del menú hacia la exploración (`?modo=expedicion` abre el refugio clásico) | `js/ui/campaign-entry.mjs`, `js/ui/session-presentation.mjs` | `tests/unit/campaign-screens.test.mjs`, `tests/e2e/campaign.py` |
| Victoria que repone al grupo y derrota definitiva de la campaña explorada | `js/systems/combat-outcome.mjs`, `clearCombatStates` en `combat-encounter.mjs`, `js/engine/campaign-command-session.mjs`, `js/ui/game-over.mjs` | `tests/integration/campaign-defeat.test.mjs`, `tests/unit/online-game-over.test.mjs`, `tests/e2e/campaign.py` |
| Color de las barras de vida (tablero 3D y fichas) | `js/ui/health-color.mjs` | `tests/unit/campaign-screens.test.mjs` |
| Archivo de campañas (crear, abrir, importar) | `js/ui/library.mjs` | `tests/unit/library.test.mjs`, `tests/e2e/expedition.py` |
| Coordinación de sesión y presentación de campañas (archivo, creador, refugio y montaje) | `js/ui/session-presentation.mjs` | `tests/unit/session-presentation.test.mjs`, `tests/e2e/expedition.py` |
| Estado mutable por instancia y proyecciones para combate, persistencia, jugador e interfaz | `js/systems/session-state.mjs` | `tests/unit/session-state.test.mjs`, `tests/integration/session-context.test.mjs` |
| Composición de tuberías, efectos y servicios de combate | `js/systems/combat-pipeline-composition.mjs`, `js/systems/combat-support-composition.mjs` | `tests/unit/system-composition.test.mjs`, `tests/integration/game-api.test.mjs` |
| Composición de vistas y eventos de personajes y refugio | `js/ui/character-view-composition.mjs`, `js/ui/camp-view-composition.mjs` | `tests/unit/system-composition.test.mjs`, `tests/integration/character-campaign-regression.test.mjs` |
| Fuente aleatoria por sesión y ejecución reproducible | `js/systems/random-source.mjs`, inyectada desde `createGame(platform)` | `tests/unit/random-source.test.mjs`, `tests/integration/deterministic-random.test.mjs` y equivalencias históricas |
| Creación de héroes por pasos | `js/ui/creator.mjs`, `js/ui/creator-steps.mjs`, `js/ui/creator-cards.mjs`, `css/creator.css`, `css/creator-steps.css` | `tests/unit/creator.test.mjs`, `tests/e2e/expedition.py` |
| Controles cosméticos y vista previa en Identidad y Equipo | `js/ui/creator-appearance.mjs`, `js/ui/creator-preview.mjs`, `js/characters3d/creator-preview-scene.mjs`, `css/creator-appearance.css` | `tests/unit/creator-appearance.test.mjs`, `tests/e2e/creator_3d.py` |
| Marco, paginación, cabecera y mensajes | `js/ui/shell.mjs`, `css/shell.css` | `tests/e2e/expedition.py` |
| Menú global (guardar, tema, fuente, idioma, salir) | `js/ui/menu.mjs`, `css/menu.css` | `tests/unit/menu.test.mjs`, `tests/e2e/expedition.py` |
| Turno libre, panel de acciones y rejilla de órdenes (oculta bajo el 3D) | `js/ui/battle.mjs`, `js/ui/battle-phases.mjs`, `js/ui/battle-board.mjs` | `tests/unit/battle-phases.test.mjs`, `tests/e2e/expedition.py` |
| Audio: motor, catálogo, música adaptativa, ambiente y sonidos de combate, exploración e interfaz | `js/audio/`, `js/ui/audio-settings.mjs`, `js/exploration/{footsteps,combat-replay}.mjs`, `css/audio.css`; ver [docs/audio.md](docs/audio.md) | `tests/unit/audio-*.test.mjs`, `tests/integration/audio-*.test.mjs`, `tests/e2e/audio.py` |
| Presentación 3D del combate (única; sin selector 2.5D) | `js/ui/battle-representation.mjs`, `js/combat3d/`, `css/combat-3d.css` | `tests/unit/combat3d-*.test.mjs`, `tests/e2e/combat_3d.py` |
| Retratos 3D de héroes (fichas, archivo, sala, gestión) | `js/ui/hero-portraits.mjs`, `js/characters3d/portrait-renderer.mjs` | `tests/unit/hero-portraits.test.mjs`, `tests/e2e/creator_3d.py` |
| Atajos de teclado del creador | `js/ui/creator-keys.mjs` | `tests/unit/creator-keys.test.mjs`, `tests/e2e/creator_3d.py` |
| Efectos visuales 3D de habilidades, estados y zonas, y su laboratorio | `js/vfx3d/`, `js/combat3d/vfx-bridge.mjs`, `vfx-lab.html`, `css/vfx-lab.css`, `scripts/vfx3d/` | `tests/unit/vfx3d-*.test.mjs`, `tests/e2e/vfx_lab.py`, `tests/e2e/combat_3d.py` |
| Códice y paleta compartida de clases y unidades sin clase | `js/data/class-catalog.mjs`, `js/data/class-themes.mjs` | `tests/unit/class-themes.test.mjs`, `tests/unit/creator.test.mjs` |
| Casillas tácticas, coordenadas y eventos de selección | `js/ui/combat-tiles.mjs`, `js/ui/battle-targets.mjs` | `tests/unit/combat-board.test.mjs`, `tests/e2e/expedition.py` |
| Menú de combate (cuatro acciones, paginación, teclado, favoritas y confirmaciones) | `js/ui/action-menu-model.mjs`, `js/ui/action-menu.mjs`, `css/action-menu.css` | `tests/unit/action-menu.test.mjs`, `tests/e2e/expedition.py` |
| Ataque normal contextual, munición, preferencias de combate y cuchillo de turno | `js/systems/combat-basic-attack.mjs`, `ammunition.mjs`, `combat-preferences.mjs`, `turn-knife.mjs` | `tests/integration/ammo-attack.test.mjs`, `tests/integration/multiplayer-campaign.test.mjs` |
| Contornos, áreas y estados visuales sobre el tablero | `js/ui/combat-overlays.mjs`, `js/ui/combat-markers.mjs` | `tests/unit/combat-board.test.mjs` |
| Manual de campaña | `js/ui/manual.mjs` | `tests/unit/information-views.test.mjs`, `tests/e2e/expedition.py` |
| Fichas de aliados, iniciativa, información de enemigos y paneles de estado | `js/ui/unit-card.mjs`, `js/ui/combat-info.mjs`, `js/ui/combat-panels.mjs` | `tests/unit/information-views.test.mjs` |
| Catálogo de miniaturas (legacy, no visible) y escenarios por capítulo | `js/data/miniatures.mjs`, `assets/arenas/` | `tests/unit/miniatures.test.mjs` |
| Qué se registra de cada acción (origen, objetivo, PS) | `js/combat/playback.mjs` | `tests/unit/playback.test.mjs` |
| Colores, espaciado y tipografía compartidos | `css/tokens.css` | — |
| Catálogos estáticos de clases, habilidades, talentos, atributos, equipo, mapas, enemigos, reliquias y objetos | `js/data/` | `tests/unit/catalog-data.test.mjs` |
| IA enemiga y decisiones tácticas | `js/systems/enemy-ai.mjs` | `tests/integration/enemy-combat-regression.test.mjs` |
| Invocaciones, objetivos, impactos y mantenimiento enemigo | `js/systems/enemy-units.mjs`, `js/systems/enemy-strikes.mjs`, `js/systems/enemy-turn-effects.mjs` | `tests/unit/enemy-support.test.mjs`, `tests/integration/combat-equivalence.test.mjs` |
| Iniciativa, rondas y composición de turnos de las clases | `js/systems/combat-turns.mjs` | `tests/unit/combat-turn-cycle.test.mjs`, `tests/integration/game-api.test.mjs`, `tests/integration/enemy-combat-regression.test.mjs` |
| Preparación de encuentros, reinicios y generación inicial de enemigos | `js/systems/combat-encounter.mjs` | `tests/unit/combat-encounter.test.mjs`, `tests/integration/game-api.test.mjs`, `tests/integration/enemy-combat-regression.test.mjs` |
| Resolución de encuentros, limpieza de invocaciones y entrega de recompensas | `js/systems/combat-outcome.mjs` | `tests/unit/combat-outcome.test.mjs`, `tests/integration/game-api.test.mjs`, `tests/integration/character-campaign-regression.test.mjs` |
| Región semiabierta: piezas únicas, enemigos propios, escalado, tablas de botín y contenedores | `js/data/{unique-gear,region-foes,encounter-scaling,loot-tables}.mjs`, `js/systems/{encounter-scaling,region-foe-strikes,serpent-dagger,snake-venom,unique-gear}.mjs`, `js/campaign/containers.mjs` | `tests/integration/campaign-region-block1.test.mjs` |
| Región de Cazal: subzonas, comerciantes, misiones y señales sobre los PNJ | `js/data/{quests.mjs,regions/}`, `js/exploration/{quest-progress,quest-indicators,indicator-sprites}.mjs`, `assets/scenarios/cazal-*.json` | `tests/integration/campaign-region-block2.test.mjs` |
| Daño, defensas y protección | `js/systems/combat-damage.mjs`, `js/systems/damage-balance.mjs` | `tests/unit/damage-balance.test.mjs`, `tests/integration/attribute-damage-balance.test.mjs`, `tests/integration/combat-equivalence.test.mjs` |
| Curación y recuperación de PS | `js/systems/combat-healing.mjs` | `tests/integration/combat-equivalence.test.mjs` |
| Daño periódico, quemaduras, veneno y hemorragias | `js/systems/combat-periodic.mjs` | `tests/integration/combat-equivalence.test.mjs` |
| Estados, cargas y ciclo de efectos | `js/systems/combat-status.mjs` | `tests/integration/combat-equivalence.test.mjs` y `tests/unit/combat-effects.test.mjs` |
| Purga, disipación y opciones de eliminación | `js/systems/combat-dispel.mjs` | `tests/integration/combat-equivalence.test.mjs` y `tests/unit/combat-effects.test.mjs` |
| Atributos y estadísticas de jugadores | `js/systems/player-attributes.mjs`, `js/systems/player-stats.mjs` | `tests/integration/character-model.test.mjs`, `tests/integration/combat-actions-regression.test.mjs` |
| Consultas de combate: acciones disponibles, alcance, rutas, objetivos y acciones reservadas | `js/systems/combat-query-pipeline.mjs`, `js/systems/combat-query-layers.mjs` | `tests/unit/combat-query-pipeline.test.mjs`, equivalencia 7.2 |
| Operaciones de combate: acciones personales y despacho base de habilidades avanzadas | `js/systems/combat-personal-actions.mjs`, `js/systems/combat-action-resolution.mjs` | `tests/unit/combat-personal-actions.test.mjs`, `tests/unit/combat-action-resolution.test.mjs`, `tests/unit/combat-action-pipeline.test.mjs`, `tests/integration/combat-actions-regression.test.mjs` |
| Repertorio, rangos, reserva y coste de habilidades | `js/systems/character-learning.mjs` | `tests/unit/character-rules.test.mjs`, `tests/integration/character-model.test.mjs` |
| Metadatos de aprendizaje, familias y especializaciones | `js/data/character-rule-definitions.mjs` | `tests/integration/character-model.test.mjs` |
| Categorías, niveles, sinergias y afinidades por clase | `skillMetadata` y `talentMetadata` en `js/data/classes/`, `js/data/progression-metadata.mjs` | `tests/unit/progression.test.mjs` |
| Clasificación de la build, descartes y requisitos de creación | `js/systems/build-*.mjs`, `progression-rules.mjs`, `creation-requirements.mjs` | `tests/unit/progression.test.mjs`, `tests/integration/progression-session.test.mjs` |
| Bordes, avisos, descartar y repertorio completo | `js/ui/build-advice.mjs`, `css/build-advice.css` | `tests/e2e/expedition.py` |
| Requisitos de talentos y especializaciones | `js/systems/character-talents.mjs` | Las mismas pruebas de reglas de personajes y equivalencia |
| Catálogo inicial y filtros por Fuerza del creador (incluida la sala) | `js/data/equipment-progression.mjs`, `js/ui/equipment.mjs`, `js/engine/command-character.mjs` | `tests/unit/equipment.test.mjs`, `tests/unit/character-rules.test.mjs`, `tests/e2e/creator_3d.py` |
| Armaduras de jugador y rotura de ultraligera | `js/data/armor.mjs`, `js/systems/armor-break.mjs` | `tests/integration/equipment-redesign.test.mjs` |
| Efectos y recargas del equipamiento nuevo, reservas de arrojadizas y catálogo visible | `js/data/equipment-effects.mjs`, `js/systems/equipment-combat.mjs` | `tests/integration/equipment-redesign.test.mjs` |
| Restricciones, normalización, costes históricos y potencia del equipo | `js/systems/character-equipment.mjs` | Las mismas pruebas de reglas de personajes y equivalencia |
| Progresión y subida de nivel | `js/systems/player-progression.mjs` | `tests/unit/legacy-domain-regression.test.mjs`, `tests/integration/character-campaign-regression.test.mjs` |
| Generación y estadísticas enemigas | `js/systems/enemy-generation.mjs`, `js/systems/enemy-stats.mjs`, `js/systems/enemy-equipment.mjs` | `tests/integration/enemy-combat-regression.test.mjs` |
| Repertorios enemigos | `js/systems/enemy-repertoires.mjs` | `tests/unit/legacy-domain-regression.test.mjs`, `tests/integration/enemy-combat-regression.test.mjs` |
| Atribución del daño, eventos de reliquias, críticos y bonos de combate | `js/systems/relic-combat.mjs`, `js/systems/relic-effects.mjs` | `tests/unit/relic-combat.test.mjs`, `tests/integration/combat-equivalence.test.mjs` |
| Orden de validación, gasto y ejecución de habilidades | `js/systems/combat-action-pipeline.mjs` | `tests/unit/combat-action-pipeline.test.mjs`, `tests/integration/combat-equivalence.test.mjs` |
| Definición, descripción, coste mostrado y alcance de habilidades | `js/systems/skill-text-pipeline.mjs`, `js/systems/skill-definition-layers.mjs` | `tests/unit/skill-text-pipeline.test.mjs`, `tests/integration/combat-equivalence.test.mjs` |
| Descanso, objetos, munición, reparación, Surf y excavación | `js/systems/combat-action-layers.mjs`, `js/systems/baryon-travel.mjs` | Las mismas pruebas de acciones y equivalencia |
| Reliquias, libros, rasgos y recompensas | `js/systems/` (módulo correspondiente) | `tests/unit/legacy-domain-regression.test.mjs`, `tests/integration/character-campaign-regression.test.mjs` |
| Refugio, diario, avance y entrenamiento | `js/ui/camp.mjs`, `js/systems/camp-actions.mjs` | `tests/unit/camp-actions.test.mjs`, `tests/unit/camp-views.test.mjs` |
| Fichas y controles del grupo en el refugio | `js/ui/camp-party.mjs`, `js/ui/character-events.mjs` | `tests/unit/character-events.test.mjs`, `tests/e2e/expedition.py` |
| Tienda, bolsas e inventarios individuales | `js/ui/camp-shop.mjs`, `js/systems/camp-actions.mjs` | `tests/unit/camp-actions.test.mjs`, `tests/unit/camp-views.test.mjs` |
| Páginas de reliquias, libros y rasgos | `js/ui/camp-inventory.mjs` | `tests/unit/camp-views.test.mjs`, `tests/e2e/expedition.py` |
| Geometría, ocupación, alcance y rutas tácticas | `js/systems/combat-geometry.mjs` | `tests/unit/combat-geometry.test.mjs` |
| Validación de objetivos, estados enemigos y acciones de reliquias | `js/systems/combat-targeting.mjs` | `tests/unit/combat-targeting.test.mjs` |
| Gasto de acciones, FV y reservas especiales | `js/systems/combat-action-cost.mjs` | `tests/unit/combat-action-cost.test.mjs` |
| Resolución base, despacho de habilidades y finalización de la acción | `js/systems/combat-action-resolution.mjs` vía `combat-actions.mjs` | `tests/unit/combat-action-resolution.test.mjs`, `tests/integration/game-api.test.mjs` |
| Agotamiento de Aura, Ira, técnicas, talentos y guardia del bárbaro | `js/systems/aura-rules.mjs`, `barbarian-*.mjs` vía `aura-combat.mjs` | `tests/unit/aura-combat.test.mjs`, `tests/integration/game-api.test.mjs` |
| Capacidad de Ira del Bárbaro y sus reglas provisionales | `js/data/classes/barbaro/rules.mjs`, `js/systems/barbarian-techniques.mjs` | `tests/unit/aura-combat.test.mjs`, `tests/integration/game-api.test.mjs` |
| Dispositivos, pulsos, robots, equipo, encantamientos y Sobremarcha del encantador | `js/systems/enchanter-*.mjs` vía `aura-combat.mjs` | `tests/unit/aura-combat.test.mjs`, `tests/integration/combat-actions-regression.test.mjs` |
| Poder del sacrificio, Entereza y sanación basada en Poder de habilidad | `js/systems/player-stats.mjs`, `player-attributes.mjs`, `radiance-techniques.mjs` | `tests/integration/teurgo-power.test.mjs` |
| Consagración, Campo de hierba, Última voluntad y reservas del Teurgo | `js/systems/radiance-expansion.mjs`, `combat-action-cost.mjs` | `tests/integration/teurgo-expansion.test.mjs` |
| Radiancia: habilidades, sacrificio, maestría, sufrimiento, Herbal y control | `js/systems/radiance-*.mjs` vía `radiance-combat.mjs` | `tests/unit/radiance-combat.test.mjs`, `tests/integration/class-mastery-balance.test.mjs`, `tests/integration/game-api.test.mjs` |
| Barión: escuelas, riesgo, familiares y Tempestad | `js/systems/baryon-*.mjs` vía `baryon-combat.mjs` | `tests/unit/baryon-combat.test.mjs`, `tests/integration/game-api.test.mjs`, `tests/integration/enemy-combat-regression.test.mjs`, `tests/integration/baryon-expansion.test.mjs` |
| Éter: técnicas, escudos, Resonancia innata, nigromancia, Senda y Entumecimiento | `js/systems/ether-*.mjs` vía `ether-combat.mjs` | `tests/unit/ether-combat.test.mjs`, `tests/integration/ether-innate-resonance.test.mjs`, `tests/integration/game-api.test.mjs`, `tests/integration/combat-equivalence.test.mjs` |
| Arcano: técnicas, Maestría de daño directo, críticos, control, turnos, Desvanecimiento y sobrecarga taquiónica | `js/systems/arcane-*.mjs` vía `arcane-combat.mjs` | `tests/unit/arcane-combat.test.mjs`, `tests/integration/class-mastery-balance.test.mjs`, `tests/integration/game-api.test.mjs`, `tests/integration/combat-actions-regression.test.mjs`; arte en [docs/classes/arcanista-art.md](docs/classes/arcanista-art.md) |
| Eco: préstamo, Vínculo, Imitar, maestría, reacciones y turnos | `js/systems/echo-*.mjs` vía `echo-combat.mjs` | `tests/unit/echo-combat.test.mjs`, `tests/integration/game-api.test.mjs`, `tests/integration/combat-equivalence.test.mjs` |
| Composición de los sistemas de clase de cada sesión | `js/systems/combat-class-composition.mjs` | `tests/unit/session-context.test.mjs`, `tests/integration/combat-equivalence.test.mjs` |
| Dependencias compartidas entre combate y vistas | `js/ui/view-context.mjs` | `tests/unit/session-context.test.mjs`, `tests/integration/session-context.test.mjs` |
| Golpes de héroes, reservas adicionales, consumibles, munición, hemorragias, desplazamiento y familiares automáticos | `js/systems/combat-damage.mjs`, `combat-action-cost.mjs`, `combat-personal-actions.mjs`, `combat-periodic.mjs`, `combat-geometry.mjs`, `combat-turns.mjs`, `combat-targeting.mjs` | `tests/unit/combat-base-rules.test.mjs`, `tests/integration/base-combat-equivalence.test.mjs` |
| Raíz de composición de dominio y conexión de la API | `js/engine/create-game-session.mjs`, fachada `js/game.mjs` | `tests/integration/engine-composition.test.mjs`, `tests/integration/combat-equivalence.test.mjs` |
| Proyección de catálogos y estado vigente para combate | `js/engine/session-combat-context.mjs` | `tests/unit/session-composition-ports.test.mjs` |
| Inicio de campaña, atributos y operaciones de progresión sobre la sesión | `js/systems/campaign-session-operations.mjs` | `tests/unit/session-composition-ports.test.mjs`, `tests/integration/campaign-persistence-regression.test.mjs` |
| Composición y montaje de la presentación de una sesión | `js/ui/game-presentation.mjs` | `tests/integration/engine-composition.test.mjs`, `tests/e2e/expedition.py` |
| Conectar un módulo nuevo con el motor | `js/engine/create-game-session.mjs` (dominio), `js/ui/game-presentation.mjs` (presentación), `js/main.mjs` (arranque del navegador) | las tres suites |

Seguir siempre el recorrido **entrada → módulo que decide → efecto observable**, y corregir el módulo dueño de la regla en vez de duplicarla en la vista. Si se crea un módulo o una regla cambia de dueño, añadir su fila a esta tabla en la misma entrega.

## Reglas de código

1. **Un módulo, una responsabilidad.** Nombrar archivos, clases y pruebas por lo que hacen. Nada de `utils`, `helpers` o `misc` como cajón general. A partir de unas 250 líneas, revisar si el módulo mezcla dos responsabilidades.
2. **Dependencias en un solo sentido:** vista → motor → datos. `js/data/` no importa el motor ni toca el DOM. Los módulos de `js/ui/`, `js/storage/` y `js/combat/` no importan `game.mjs`: reciben por parámetro lo que necesitan. Sin dependencias circulares.
3. **Clases para lo que tiene estado y ciclo de vida** (repositorio de guardados, asistente de creación, paginador, registrador de combate). **Funciones puras** para cálculos, validación y proyecciones. No crear jerarquías de clases para las entidades guardadas: una partida es JSON plano.
4. **Inyectar dependencias externas** (almacenamiento, reloj, azar, DOM raíz) por constructor o parámetro. Es lo que permite probar un módulo sin navegador.
5. **Una única fuente del estado jugable.** La vista puede recordar página, pestaña, selección y cursor de reproducción; nunca vuelve a ejecutar un ataque, sorteo, gasto o recompensa para mostrarlo ni para previsualizarlo.
6. **La vista no calcula reglas.** Probabilidades, costes, iniciativa, daño y recompensas se piden al motor.
7. **Todo dato externo es texto no fiable:** nombres de personajes, títulos de campaña y JSON importado. Usar `textContent` o escapar antes de insertar HTML. Validar un JSON antes de asignarle una ranura.
8. **Errores visibles y recuperables.** Si algo falla al guardar, importar o leer, decir qué falló y qué se conservó. No capturar una excepción para ignorarla ni anunciar un guardado que no ocurrió.
9. **Sin dependencias nuevas de ejecución,** frameworks ni pasos de compilación. Las herramientas de desarrollo se documentan en la tabla de comandos.
10. **Código legible antes que compacto:** una sentencia por línea en código nuevo, nombres completos, y comentarios solo para explicar un porqué que el código no muestra.

## Tamaño de archivos

- Ningún archivo de código propio (módulos, pruebas, scripts, estilos, HTML) puede superar **1.000 líneas físicas**, contando comentarios y líneas en blanco. Un archivo que hoy está dentro del límite no puede cruzarlo.
- Desde la fase 9.5 no existen excepciones heredadas al límite de 1.000 líneas. `js/game.mjs` es la fachada pública: no añadirle reglas ni presentación. La funcionalidad nueva va en su módulo responsable y las pruebas nuevas en `tests/`.
- Si un módulo necesita crecer, extraer la responsabilidad afectada con su prueba, sin reescribir lo que no forma parte del cambio.
- No dividir por cuota ni comprimir líneas para pasar el límite: se divide por responsabilidad.

Comprobación (funciona en Bash y PowerShell; no debe listar ningún archivo):

```
node -e "const {execSync:x}=require('node:child_process'),fs=require('node:fs');for(const f of x('git ls-files -co --exclude-standard').toString().split('\n').filter(f=>['.mjs','.cjs','.js','.css','.py','.html'].some(e=>f.endsWith(e)))){const s=fs.readFileSync(f,'utf8'),n=s.split('\n').length-(s.endsWith('\n')?1:0);if(n>1000)console.log(n,f)}"
```

## Trampas del código heredado

- **El arte y tablero 2D/2.5D son legacy.** No ofrecer selector ni respaldo que los muestre; la rejilla 2.5D oculta solo recibe las órdenes del 3D.
- **`pruebas.cjs` es un lanzador compatible de las pruebas de módulos.** Las pruebas importan los módulos de producción. No evaluar el código fuente del motor con `new Function` ni eliminar sus imports; usar módulos de dominio o una sesión real aislada mediante `tests/helpers/combat-session.mjs`. El acceso interno de integración es transitorio y no amplía la API pública.
- **Los servicios de interfaz, almacenamiento y reproducción llegan al motor mediante `startApp(services, platform)`** desde `js/main.mjs`. Cada instancia mantiene su propia sesión; la plataforma inyecta los efectos externos. La composición visual heredada consulta el contexto vigente y conserva todavía algunos efectos de las reglas previos al render. Los sistemas de dominio pueden importarse directamente desde `js/systems/`. En las pruebas heredadas los servicios visuales pueden estar ausentes; su uso debe tolerarlo (`desktop?.…`). Los sistemas de dominio no deben depender del DOM ni de los servicios visuales.
- **Algunas pruebas de integración usan un DOM simulado.** Que pasen no demuestra que el navegador cargue los módulos: tras cambiar imports o `index.html`, ejecutar también el recorrido en navegador.
- **No añadir redefiniciones encadenadas** (`const anterior = render; render = function () { anterior(); … }`) a `setup`, `render`, `endTurn`, `damage` ni similares. El motor ya acumula cientos y el orden en que se aplican es parte de su comportamiento. Tampoco añadir identificadores con sufijo de versión (`algo51`, `algo62`).
- **Los índices de armas y armaduras y las claves de habilidades, talentos y reliquias están dentro de las partidas guardadas.** No reordenar, renumerar ni borrar; añadir al final o escribir una migración con su prueba. Detalle en [docs/architecture.md](docs/architecture.md).

## Equivalencia y refactorización del motor

- Una refactorización no debe modificar las reglas, el balance ni el formato de las partidas sin autorización explícita.
- Mantener las pruebas deterministas de equivalencia existentes. Cuando se extraiga una responsabilidad nueva, comparar estados, resultados y secuencia de números aleatorios con la versión anterior.
- No actualizar hashes esperados simplemente para ocultar una regresión. Cualquier cambio intencional de comportamiento debe justificarse y probarse.
- La reproducción visual observa el combate ya resuelto. Pausar, avanzar u omitir una animación no debe alterar el estado jugable ni consumir azar adicional.
- El registro detallado de fases, recuentos, decisiones y huellas de equivalencia está en [docs/refactoring-history.md](docs/refactoring-history.md). Los criterios de prueba y determinismo están en [docs/testing.md](docs/testing.md).

## Guardado local (etapa actual)

- Claves de `localStorage`: `tq:campaign:<id>` guarda cada campaña junto con su portada en un único registro (la biblioteca se deriva de esos registros, sin índice aparte) y `tq-cazal-v5` es el guardado anterior a la biblioteca, que se copia una vez y **nunca se borra**.
- Una campaña puede llevar `exploration` (campo opcional, [docs/exploration.md](docs/exploration.md)): conservarlo al reescribir el registro.
- Toda lectura y escritura de campañas pasa por `SaveRepository`. `js/main.mjs` inyecta el repositorio de la biblioteca y `save-session.mjs` coordina la sesión. El motor solo inyecta el acceso al almacenamiento heredado cuando no hay servicios, como en las pruebas de sesión con almacenamiento en memoria.
- Los guardados pertenecen al navegador y al origen, puerto incluido. Cambiar de puerto parece «perder» las partidas: usar siempre el de `servir.py` y, para mover una partida, exportar e importar su JSON.
- Las pruebas usan almacenamiento en memoria o un perfil vacío, con datos ficticios. No leer, modificar ni borrar partidas reales del usuario.
- Un cambio en la forma del estado guardado necesita migración en la carga, validación en la importación y una prueba con un guardado de la forma anterior.

## Cómo entregar un cambio

1. **Ubicar.** Buscar la fila en «Dónde va cada cambio» e identificar una entrada, la regla que decide y su efecto observable.
2. **Fijar el comportamiento.** Escribir primero la prueba: una por regla nueva y una regresión por fallo corregido. Probar resultados (estado, PS, lo que se guardó), no el HTML generado. Fijar azar y reloj cuando el escenario dependa de ellos.
3. **Cambiar lo mínimo.** Un cambio por entrega: no mezclar una extracción de código con una regla nueva ni con un rediseño.
4. **Verificar.** Ejecutar las tres suites y la comprobación de tamaño según [docs/testing.md](docs/testing.md). Para interfaz, revisar además móvil vertical, apaisado y escritorio; foco con teclado; estados vacío y de error; y que no haya scroll **ni controles recortados**.
5. **Actualizar el mapa.** Tabla de este documento, [docs/architecture.md](docs/architecture.md), [guia_visual.md](guia_visual.md) si cambian patrones visuales y [docs/testing.md](docs/testing.md) si cambian comandos o criterios de prueba.
6. **Informar con exactitud.** Decir qué se ejecutó y qué no. Lo comprobado solo en emulación (teclado virtual, áreas seguras, zoom nativo) se declara pendiente de dispositivo real.
7. **No hacer commit, tag ni push** sin autorización explícita. Dejar los cambios en el árbol de trabajo y resumir qué cambió.

## Trabajo pendiente priorizado

Quitar cada punto de la lista en la entrega que lo resuelva.

1. **Dos pestañas pueden sobrescribirse la misma campaña.** Guardar una revisión por campaña y, si cambió desde que se abrió, ofrecer recargar o guardar como copia.
2. **Sin espacio para guardar no se puede volver al Archivo.** Ofrecer reintentar, exportar copia o salir sin guardar.
3. **Validar en un móvil físico** teclado virtual, áreas seguras y zoom al 200 %.

## Mantener este documento

Añadir una regla solo cuando evite un error que ya ocurrió o que es fácil cometer, y explicar su motivo en una línea. Retirar las que dejen de aplicar. Si una sección crece, moverla a `docs/` y dejar aquí el enlace.
