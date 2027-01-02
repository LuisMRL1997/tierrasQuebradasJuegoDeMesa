# Interfaz y presentación

Consultar también [las reglas generales](../../AGENTS.md), [arquitectura](../architecture.md) y [pruebas](../testing.md).

Documentos del área: [Guía visual](../../guia_visual.md), [criterios de interfaz](../testing.md#recorrido-e2e-y-criterios-de-interfaz).

| Si el cambio trata de… | Empezar en | Prueba que lo cubre |
| --- | --- | --- |
| Navegación y coordinación de vistas | `js/ui/navigation.mjs` | `tests/unit/navigation.test.mjs` y `tests/e2e/expedition.py` |
| Menú principal, modos y tutorial | `js/ui/home-menu.mjs`, `css/home-menu.css` | `tests/unit/home-menu.test.mjs`, `tests/e2e/expedition.py` |
| [Ayudas interactivas](../tutorial.md) y progreso local del tutorial | `js/tutorial/`, `css/tutorial.css` | `tests/unit/tutorial-*.test.mjs`, `tests/e2e/tutorial.py`, `tests/e2e/multiplayer.py` |
| Efectos del navegador y almacenamiento inyectado | `js/ui/browser-platform.mjs` | `tests/unit/browser-platform.test.mjs` |
| Composición y controles especializados de combate | `js/ui/battle-render-pipeline.mjs`, `battle-*-controls.mjs`, `battle-scene.mjs` | `tests/unit/battle-render-pipeline.test.mjs`, `tests/integration/combat-actions-regression.test.mjs` |
| [Atajos, cancelación y ritmo del combate](../fase-11-1a-combate.md) | `js/ui/battle.mjs`, `battle-targets.mjs`, `js/combat/playback-timing.mjs` | `tests/unit/combat-board.test.mjs`, `tests/integration/combat-playback-speed.test.mjs`, `tests/e2e/expedition.py` |
| [HUD, favoritos y previsualización táctica](../fase-11-1b-interfaz-combate.md) | `js/ui/battle.mjs`, `js/ui/battle-resources.mjs`, `js/systems/combat-preview.mjs`, `combat-targeting.mjs` (motivos de bloqueo compartidos) | `tests/unit/combat-preview.test.mjs`, `tests/unit/action-menu.test.mjs`, `tests/e2e/combat_3d.py` |
| Avisos breves de combate (vida crítica, FV, armadura rota y derrotas) | `js/combat/combat-notices.mjs`, `js/ui/combat-notice-view.mjs`, `js/exploration/online-combat.mjs` | `tests/unit/combat-notices.test.mjs` |
| Creador histórico sin servicios de escritorio | `js/ui/legacy-creator-view.mjs` | `tests/integration/character-campaign-regression.test.mjs` y `tests/integration/campaign-persistence-regression.test.mjs` |
| Diálogos contextuales de enemigos humanos (personalidad, clase y concordancia) | `js/data/combat-barks.mjs`, `js/combat/combat-barks.mjs`, `js/ui/combat-notice-view.mjs` | `tests/unit/combat-barks.test.mjs`, `tests/unit/combat-notices.test.mjs` |
| Color de las barras de vida (tablero 3D y fichas) | `js/ui/health-color.mjs` | `tests/unit/campaign-screens.test.mjs` |
| Creación de héroes por pasos | `js/ui/creator.mjs`, `js/ui/creator-steps.mjs`, `js/ui/creator-cards.mjs`, `css/creator.css`, `css/creator-steps.css` | `tests/unit/creator.test.mjs`, `tests/e2e/expedition.py` |
| Controles cosméticos y vista previa en Identidad y Equipo | `js/ui/creator-appearance.mjs`, `js/ui/creator-preview.mjs`, `js/characters3d/creator-preview-scene.mjs`, `css/creator-appearance.css` | `tests/unit/creator-appearance.test.mjs`, `tests/e2e/creator_3d.py` |
| Marco, paginación, cabecera y mensajes | `js/ui/shell.mjs`, `css/shell.css` | `tests/e2e/expedition.py` |
| Menú global (guardar, tema, fuente, idioma, salir) | `js/ui/menu.mjs`, `css/menu.css` | `tests/unit/menu.test.mjs`, `tests/e2e/expedition.py` |
| Turno libre, panel de acciones y rejilla de órdenes (oculta bajo el 3D) | `js/ui/battle.mjs`, `js/ui/battle-phases.mjs`, `js/ui/battle-board.mjs` | `tests/unit/battle-phases.test.mjs`, `tests/e2e/expedition.py` |
| Atajos de teclado del creador | `js/ui/creator-keys.mjs` | `tests/unit/creator-keys.test.mjs`, `tests/e2e/creator_3d.py` |
| Casillas tácticas, coordenadas y eventos de selección | `js/ui/combat-tiles.mjs`, `js/ui/battle-targets.mjs` | `tests/unit/combat-board.test.mjs`, `tests/e2e/expedition.py` |
| Menú de combate (cuatro acciones, paginación, teclado, favoritas y confirmaciones) | `js/ui/action-menu-model.mjs`, `js/ui/action-menu.mjs`, `css/action-menu.css` | `tests/unit/action-menu.test.mjs`, `tests/e2e/expedition.py` |
| Contornos, áreas y estados visuales sobre el tablero | `js/ui/combat-overlays.mjs`, `js/ui/combat-markers.mjs` | `tests/unit/combat-board.test.mjs` |
| Fichas de aliados, iniciativa, información de enemigos y paneles de estado | `js/ui/unit-card.mjs`, `js/ui/combat-info.mjs`, `js/ui/combat-panels.mjs` | `tests/unit/information-views.test.mjs` |
| Colores, espaciado y tipografía compartidos | `css/tokens.css` | — |
| Bordes, avisos, descartar y repertorio completo | `js/ui/build-advice.mjs`, `css/build-advice.css` | `tests/e2e/expedition.py` |
| Páginas de reliquias, libros y rasgos | `js/ui/camp-inventory.mjs` | `tests/unit/camp-views.test.mjs`, `tests/e2e/expedition.py` |
| Dependencias compartidas entre combate y vistas | `js/ui/view-context.mjs` | `tests/unit/session-context.test.mjs`, `tests/integration/session-context.test.mjs` |
| Composición y montaje de la presentación de una sesión | `js/ui/game-presentation.mjs` | `tests/integration/engine-composition.test.mjs`, `tests/e2e/expedition.py` |
| Composición de vistas y eventos de personajes y refugio | `js/ui/character-view-composition.mjs`, `js/ui/camp-view-composition.mjs` | `tests/unit/system-composition.test.mjs`, `tests/integration/character-campaign-regression.test.mjs` |
| Manual de campaña | `js/ui/manual.mjs` | `tests/unit/information-views.test.mjs`, `tests/e2e/expedition.py` |
