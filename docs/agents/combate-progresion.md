# Motor, combate y progresión

Consultar también [las reglas generales](../../AGENTS.md), [arquitectura](../architecture.md) y [pruebas](../testing.md).

Documentos del área: [Progresión](../progression-metadata.md), [catálogo](../../Catalogo.md) y [documentos de clase](../classes/).

| Si el cambio trata de… | Empezar en | Prueba que lo cubre |
| --- | --- | --- |
| Atributos de especialización y Adaptabilidad del Zahorí | `js/systems/baryon-affinity.mjs`, `js/systems/player-attributes.mjs` | `tests/integration/baryon-affinity.test.mjs` |
| API de sesión, consultas y acciones del motor | `js/systems/game-session-api.mjs`, `createGame(platform)` en `js/game.mjs` | `tests/unit/game-session-api.test.mjs`, `tests/integration/game-api.test.mjs` |
| Comandos de dominio sin navegador y fichas de creación | `js/engine/command-session.mjs`, `js/engine/command-character.mjs` | `tests/integration/command-session.test.mjs` |
| Composición del contexto de combate y delegados de clase | `js/systems/combat-context.mjs` | `tests/unit/combat-context.test.mjs`, `tests/integration/combat-equivalence.test.mjs` |
| Regresiones de combate contra sesiones reales | `tests/helpers/combat-session.mjs`, `js/systems/game-session-api.mjs` | `tests/integration/combat-session.test.mjs`, `tests/integration/combat-actions-regression.test.mjs`, `tests/integration/enemy-combat-regression.test.mjs`, `tests/integration/combat-equivalence.test.mjs` |
| Estado mutable por instancia y proyecciones para combate, persistencia, jugador e interfaz | `js/systems/session-state.mjs` | `tests/unit/session-state.test.mjs`, `tests/integration/session-context.test.mjs` |
| Composición de tuberías, efectos y servicios de combate | `js/systems/combat-pipeline-composition.mjs`, `js/systems/combat-support-composition.mjs` | `tests/unit/system-composition.test.mjs`, `tests/integration/game-api.test.mjs` |
| Fuente aleatoria por sesión y ejecución reproducible | `js/systems/random-source.mjs`, inyectada desde `createGame(platform)` | `tests/unit/random-source.test.mjs`, `tests/integration/deterministic-random.test.mjs` y equivalencias históricas |
| Ataque normal contextual, munición, preferencias de combate y cuchillo de turno | `js/systems/combat-basic-attack.mjs`, `ammunition.mjs`, `combat-preferences.mjs`, `turn-knife.mjs` | `tests/integration/ammo-attack.test.mjs`, `tests/integration/multiplayer-campaign.test.mjs` |
| Qué se registra de cada acción (origen, objetivo, PS) | `js/combat/playback.mjs` | `tests/unit/playback.test.mjs` |
| Catálogos estáticos de clases, habilidades, talentos, atributos, equipo, mapas, enemigos, reliquias y objetos | `js/data/` | `tests/unit/catalog-data.test.mjs` |
| IA enemiga, desvíos y provocación de Intervención | `js/systems/enemy-ai.mjs`, `js/systems/enemy-turn-targets.mjs` | `tests/unit/enemy-tactics.test.mjs`, `tests/integration/enemy-combat-regression.test.mjs` |
| [Personalidad táctica de enemigos regionales](../diseno-ia-enemiga.md) | `js/data/region-foes.mjs`, `js/systems/regional-enemy-tactics.mjs` | `tests/unit/enemy-tactics.test.mjs`, `tests/integration/regional-enemy-personality.test.mjs` |
| Invocaciones, objetivos, impactos y mantenimiento enemigo | `js/systems/enemy-units.mjs`, `js/systems/enemy-strikes.mjs`, `js/systems/enemy-turn-effects.mjs` | `tests/unit/enemy-support.test.mjs`, `tests/integration/combat-equivalence.test.mjs` |
| Iniciativa, rondas y composición de turnos de las clases | `js/systems/combat-turns.mjs` | `tests/unit/combat-turn-cycle.test.mjs`, `tests/integration/game-api.test.mjs`, `tests/integration/enemy-combat-regression.test.mjs` |
| Preparación de encuentros, reinicios y generación inicial de enemigos | `js/systems/combat-encounter.mjs` | `tests/unit/combat-encounter.test.mjs`, `tests/integration/game-api.test.mjs`, `tests/integration/enemy-combat-regression.test.mjs` |
| Resolución de encuentros, limpieza de invocaciones y entrega de recompensas | `js/systems/combat-outcome.mjs` | `tests/unit/combat-outcome.test.mjs`, `tests/integration/game-api.test.mjs`, `tests/integration/character-campaign-regression.test.mjs` |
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
| Arquetipos orientativos y sinergias entre habilidades y talentos | `js/data/build-archetypes.mjs`, `js/systems/build-archetypes.mjs` vía `build-progression.mjs` | `tests/unit/build-archetypes.test.mjs`; [diseño](../build-archetypes.md) |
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
| Arcano: técnicas, Maestría de daño directo, críticos, control, turnos, Desvanecimiento y sobrecarga taquiónica | `js/systems/arcane-*.mjs` vía `arcane-combat.mjs` | `tests/unit/arcane-combat.test.mjs`, `tests/integration/class-mastery-balance.test.mjs`, `tests/integration/game-api.test.mjs`, `tests/integration/combat-actions-regression.test.mjs`; arte en [docs/classes/arcanista-art.md](../classes/arcanista-art.md) |
| Eco: préstamo, Vínculo, Imitar, maestría, reacciones y turnos | `js/systems/echo-*.mjs` vía `echo-combat.mjs` | `tests/unit/echo-combat.test.mjs`, `tests/integration/game-api.test.mjs`, `tests/integration/combat-equivalence.test.mjs` |
| Composición de los sistemas de clase de cada sesión | `js/systems/combat-class-composition.mjs` | `tests/unit/session-context.test.mjs`, `tests/integration/combat-equivalence.test.mjs` |
| Golpes de héroes, reservas adicionales, consumibles, munición, hemorragias, desplazamiento y familiares automáticos | `js/systems/combat-damage.mjs`, `combat-action-cost.mjs`, `combat-personal-actions.mjs`, `combat-periodic.mjs`, `combat-geometry.mjs`, `combat-turns.mjs`, `combat-targeting.mjs` | `tests/unit/combat-base-rules.test.mjs`, `tests/integration/base-combat-equivalence.test.mjs` |
| Raíz de composición de dominio y conexión de la API | `js/engine/create-game-session.mjs`, fachada `js/game.mjs` | `tests/integration/engine-composition.test.mjs`, `tests/integration/combat-equivalence.test.mjs` |
| Proyección de catálogos y estado vigente para combate | `js/engine/session-combat-context.mjs` | `tests/unit/session-composition-ports.test.mjs` |
| Conectar un módulo nuevo con el motor | `js/engine/create-game-session.mjs` (dominio), `js/ui/game-presentation.mjs` (presentación), `js/main.mjs` (arranque del navegador) | las tres suites |
| Códice y paleta compartida de clases y unidades sin clase | `js/data/class-catalog.mjs`, `js/data/class-themes.mjs` | `tests/unit/class-themes.test.mjs`, `tests/unit/creator.test.mjs` |

## Diseño del botín

- [Filosofía de recompensas y equipo único](../diseno-recompensas.md): armas derivadas del catálogo base, armaduras y reliquias sin Fuerza/Intelecto y manuales por sección.
