# Arquitectura actual

Estado vigente tras la fase 10.4. El juego es una aplicación de navegador con módulos ES nativos, rutas relativas, sin compilación ni dependencias de ejecución. El modo individual conserva su repositorio en `localStorage`; el servidor multijugador local es un proceso Node independiente.

La fase 10.5A añade un [adaptador privado de recuperación del motor](multiplayer-persistence.md) por reproducción verificable del historial. 10.5B añade un adaptador privado de salas que recupera miembros, secuencia, invitaciones, recibos y motor. Ninguno modifica aún el servidor que escucha en red ni los guardados locales.

Este documento describe la arquitectura actual. Las reglas para trabajar están en [AGENTS.md](../AGENTS.md) y el [mapa de responsabilidades por áreas](agents/index.md); los comandos, suites y criterios de verificación, en [docs/testing.md](testing.md); el registro histórico de fases y equivalencias, en [docs/refactoring-history.md](refactoring-history.md); el diseño visual, en [guia_visual.md](../guia_visual.md); y el plan de multijugador, en [docs/multiplayer-design.md](multiplayer-design.md).

## Entrada y arranque

`index.html` es el punto de entrada en la raíz y carga `js/main.mjs`. El servidor de desarrollo es `servir.py`; no usar `python -m http.server`, porque en Windows puede servir `.mjs` como `text/plain`.

En la rama experimental, **Campaña** abre `realtime.html`. Su simulación de paso fijo no depende de la escena 3D y guarda con un espacio de claves independiente. **Archivo por turnos** mantiene el acceso a las partidas anteriores; véase la [arquitectura y guía de RT-1](fase-rt-1-combate-tiempo-real.md).

`js/main.mjs` es el arranque del navegador:

- Crea el marco y las vistas de navegador: `Shell`, `CombatPlayback`, `BattleView`, `SettingsMenu`, `HomeMenu`, `library`, `Creator` y `SaveRepository`.
- Construye `createBrowserPlatform(window)`, que inyecta `document`, `window`, almacenamiento, UUID, diálogos, temporizadores y descarga de archivos.
- Llama a `startApp(services, platform)` importado de `js/game.mjs`.

`js/game.mjs` es la fachada pública mínima. No contiene reglas ni presentación; solo exporta:

- `createGame(platform)`: crea una sesión con `createGameSession(platform, createGamePresentation)` y la envuelve con `createGameApi`.
- `startApp(services, platform)`: crea la sesión, llama a `game.mount(services)` y devuelve la API.

## Capas y dependencias

La dirección de dependencias es **vista → motor → datos**:

- `js/main.mjs` arranca el navegador; `js/ui/` contiene la presentación y la plataforma; `js/engine/` y `js/systems/` contienen la composición y las reglas; `js/data/` contiene catálogos y definiciones estáticas; `js/storage/` posee el acceso a `localStorage`; `js/combat/` registra la reproducción visual.
- `js/data/` no importa el motor ni toca el DOM.
- `js/ui/`, `js/storage/` y `js/combat/` no importan `js/game.mjs`: reciben por parámetro lo que necesitan.
- La raíz de dominio `js/engine/create-game-session.mjs` no importa módulos de `js/ui/`. La presentación se inyecta como fábrica al final.
- Los sistemas de dominio no dependen del DOM ni de servicios visuales. Los efectos externos —DOM, almacenamiento, reloj, azar, reproducción— se inyectan por plataforma, contexto o dependencia.
- No se permiten dependencias circulares.

## Mapa de módulos por carpeta

| Ruta | Contenido y responsabilidad |
| --- | --- |
| `index.html`, `css/`, `assets/portraits/`, `assets/arenas/` | Documento de entrada, estilos compartidos por `css/tokens.css` y recursos visuales de retratos y escenarios. |
| `js/main.mjs`, `js/game.mjs` | Arranque del navegador y fachada pública de creación y montaje de la sesión. |
| `js/engine/create-game-session.mjs` | Composición del dominio de una sesión y entrega de los puertos a la presentación inyectada. |
| `js/engine/command-session.mjs`, `command-character.mjs` | Adaptador de comandos y validador de fichas iniciales sin navegador. |
| `js/multiplayer/` | Protocolo versionado, agregado por sala, membresía, permisos y deduplicación en memoria. |
| `server/` | Servidor HTTP/SSE, identidades invitadas, límites de transporte y publicación de snapshots autorizados. |
| `js/engine/session-combat-context.mjs` | Proyección de catálogos, reglas y estado vivo para los sistemas de combate. |
| `js/systems/` | Reglas, operaciones y composición: combate, clases, enemigos, personajes, reliquias, libros, rasgos, recompensas, refugio, azar, persistencia y API de sesión. |
| `js/ui/` | Navegación, archivo, creador, refugio, tienda, inventario, combate, manual, paneles, menús, adaptador de navegador y composición de vistas. |
| `js/storage/saves.mjs` | Propietario de las claves de `localStorage` y de las lecturas y escrituras de campañas. |
| `js/combat/playback.mjs` | Registrador de instantáneas escalares de una orden para la reproducción visual. |
| `explore.html`, `map-editor.html`, `js/scenarios3d/`, `assets/scenarios/` | [Escenarios 3D](scenarios-3d.md): catálogo, registro declarativo, mapas JSON, prefabs, validador, editor y exploración; no importan reglas del juego. El combate 3D los usa como decorado y el editor reutiliza sus figuras para la vista previa; el motor no depende de ellos. |
| `js/campaign/`, `manage.html` | Reglas puras de botín, reparto y progresión de campaña; el panel de grupo se monta sobre el explorador con el motor y las vistas del refugio. |
| `js/exploration/`, `explore-combat.html` | [Exploración libre](exploration.md): estado lógico, historia declarativa y paso al combate. La lógica no depende de Three.js; el combate usa el motor existente sobre la campaña local y la exploración viaja en su registro. Las cartelas de descubrimiento proyectan las diferencias confirmadas de `visited` y `discovered` sin escribir en la partida. La bitácora reutiliza ese conocimiento para consultar los hallazgos confirmados. |
| `character-viewer.html`, `creature-viewer.html`, `js/characters3d/`, `js/creatures3d/`, `scripts/characters3d/` | Forjas independientes, fichas visuales y activos GLB de [humanoides](characters-3d.md) y [cuadrúpedos](creatures-3d.md); no importan el juego. |
| `js/monsters3d/` | Fichas modulares de [monstruos y construcciones](monsters-3d.md) sobre los rigs humanoides, animales o propios. |
| `js/vfx3d/`, `vfx-lab.html` | Efectos visuales declarativos, su catálogo y [laboratorio](vfx-3d.md); solo observan el combate resuelto. |
| `js/data/` | Catálogos estáticos, definiciones de clases, habilidades, talentos, equipo, mapas, enemigos, reliquias, objetos y reglas de personaje. |
| `tests/` | Pruebas unitarias, de integración, ayudantes de sesión y recorrido E2E en navegador. |
| `scripts/ci/` y `.github/workflows/` | Comprobación de límites de líneas y ejecución continua de las suites. |
| `servir.py` | Servidor local de desarrollo con tipo MIME correcto para `.mjs`. |

## Sesión y composición

La sesión se apoya en cuatro piezas:

| Pieza | Responsabilidad |
| --- | --- |
| `js/engine/create-game-session.mjs` | Raíz de composición del dominio de una sesión: estado, contextos, sistemas de clase, tuberías, persistencia, combate, operaciones de campaña y puertos de presentación. |
| `js/engine/session-combat-context.mjs` | Proyección de catálogos, definiciones, estado vivo y permisos de escritura del contexto de combate. |
| `js/ui/game-presentation.mjs` | Montaje y composición de las vistas de creador, refugio, biblioteca, manual y batalla. Recibe los puertos de dominio; no importa la raíz de composición. |
| `js/systems/game-session-api.mjs` | Contrato público congelado de la sesión y su único canal interno de integración para pruebas. |

`createGameSession(platform, createPresentation)` crea estado y contextos nuevos por instancia:

1. `js/systems/session-state.mjs` crea el estado mutable de la sesión, su fuente aleatoria y las proyecciones por responsabilidad (combate, persistencia, jugador, efectos periódicos y presentación).
2. `js/systems/campaign-session-operations.mjs` agrupa las operaciones de inicio, atributos, inicialización temporal, libros, reliquias, rasgos y recompensas sobre la campaña vigente.
3. `js/systems/combat-class-composition.mjs` instancia los sistemas de clase de la sesión; `combat-pipeline-composition.mjs` crea las tuberías de reliquias, textos, consultas y acciones; `combat-support-composition.mjs` conecta curación, daño, efectos periódicos, estados, purga e IA enemiga.
4. `js/systems/save-session.mjs` coordina guardado, carga, apertura e importación con `SaveRepository` y los módulos de inicialización, validación y migraciones.
5. Al final se inyecta la presentación. El dominio le entrega puertos de dominio y contextos de sesión; una presentación sin DOM puede implementar `mount` y `render` para operar sobre la misma sesión.

Cada sesión conserva su propio estado, contextos, sistemas y azar; no hay estado global compartido entre instancias.

Las reglas del Bárbaro se componen en `barbarian-techniques.mjs`, `barbarian-combat-talents.mjs` y `barbarian-mastery.mjs`. Ira tiene capacidad central de 6 y vive en el estado de combate; la vista consulta Ira y Frenesí en la ficha del aliado. La documentación de los valores provisionales y del flavor está en [docs/classes/barbaro-art.md](classes/barbaro-art.md).

Los taquiones del Arcanista (`acTachions`, máximo 5) y su sobrecarga (`acOverload`, 0–2) se gestionan en `arcane-techniques.mjs`; los costes y las consultas en `arcane-rules.mjs`. Lluvia de estrellas es una habilidad aprendida de área que consume un taquión; Desvanecimiento sigue siendo independiente. La Maestría del Arcanista añade daño directo una vez por turno mediante `arcane-mastery-damage.mjs`; el Teúrgo sana automáticamente al aliado herido de menor PS actual, reevaluando cada punto de curación. El botón anterior desaparece; `tach: 0` es un marcador heredado sin efecto y los valores positivos antiguos se convierten al nuevo recurso en la migración. Véase [dirección artística del Arcanista](classes/arcanista-art.md).

### Contrato público de la sesión

`createGameApi(context, platform, getInternal)` devuelve un objeto congelado con nueve operaciones:

| Operación | Efecto |
| --- | --- |
| `mount(services)` | Monta la interfaz de la sesión. |
| `snapshot()` | Devuelve una copia independiente de la partida mediante `structuredClone`, o `null`. |
| `status()` | Devuelve `mode`, `selected` y `creating`. |
| `refresh()` | Vuelve a renderizar la vista. |
| `save()` | Guarda la partida si existe estado; devuelve el resultado. |
| `selectAction(key)` | Valida y selecciona una acción de combate. |
| `canTarget(x, y)` | Consulta si una casilla es objetivo válido en combate. |
| `act(x, y)` | Ejecuta una acción en combate si la fase y la coordenada son válidas. |
| `endTurn()` | Termina el turno actual en combate. |

`openInternalGameSession(createGame, platform)` usa un símbolo privado para entregar dependencias internas a las pruebas de integración; no amplía la API pública. `viewContext` y `attrLabel` se conservan en esa vía para las regresiones existentes.

### Puertos de plataforma y presentación

`createBrowserPlatform(window)` es el adaptador de efectos externos del navegador. Expone `document`, `window`, `getStorage`, `makeId`, `confirm`, `alert`, `schedule`, `cancelSchedule` y `download`. `js/main.mjs` lo entrega a `startApp` junto con los servicios visuales ya construidos; el motor no crea ninguno de ellos por su cuenta.

La fábrica de presentación recibe `{ platform, sessionState, sessionContexts, combatClassContext, domain }` y devuelve `mount`, `render`, `viewContext` y `attrLabel` —estos dos últimos conservados para las regresiones de integración—. El dominio le pasa las operaciones de consulta y acción que la interfaz puede pedir, sin darle acceso a los módulos internos de composición. Al montar, la presentación guarda los servicios recibidos —marco, combate, batalla, biblioteca, menú principal, menú global, creador y repositorio— en `sessionState.desktop`.

`js/ui/browser-platform.mjs` es inyectable y sustituible: en pruebas de integración se usa una plataforma mínima con almacenamiento en memoria, semilla fija y confirmación simulada; para construir y consultar una sesión sin montar interfaz no hace falta `document`. Los efectos visuales solo se invocan cuando existe una presentación montada o cuando una prueba instala un doble explícito.

### Azar reproducible

`js/systems/random-source.mjs` resuelve la fuente de cada sesión:

- `platform.random` si se inyecta una función.
- `platform.randomSeed` si se aporta una semilla numérica o textual.
- En otro caso, `Math.random` de forma dinámica para conservar el comportamiento heredado.

La secuencia sembrada es privada de la sesión, no se serializa en la campaña y se propaga a generación de enemigos, repertorios, iniciativa y familiares, riesgo de Barión, reliquias, recompensas y rasgos. El orden de las tiradas forma parte del comportamiento observable: respetar el orden de llamadas al consumir azar.

## Dominio de combate y sistemas

`combat-context.mjs` y `session-combat-context.mjs` proyectan dependencias vivas: los getters consultan siempre la partida, el grupo o el contexto vigente de la sesión; no se guarda una copia de la campaña en los módulos. Los permisos de escritura se conservan explícitamente.

Las reglas están separadas por responsabilidad:

- **Consultas y acciones**: `combat-geometry.mjs` (ocupación, alcance y rutas), `combat-targeting.mjs` (validación base, estados enemigos y objetivos de reliquias), `combat-query-layers.mjs`/`combat-query-pipeline.mjs` (disponibilidad, alcance, rutas y reservas), `combat-action-cost.mjs` (gasto de acciones, FV y reservas), `combat-action-pipeline.mjs`, `combat-action-resolution.mjs` y `combat-personal-actions.mjs` (descanso, consumibles, munición, reparación y acciones base).
- **Resolución**: `combat-damage.mjs` (daño, defensas, salvamentos, armaduras, escudos y protección), `combat-healing.mjs` (curación y Parasitación), `combat-periodic.mjs` (quemaduras, veneno, hemorragia y efectos periódicos), `combat-status.mjs` (inmunidades, cargas y ciclo de efectos), `combat-dispel.mjs` (purga y disipación).
- **Turnos y encuentros**: `combat-turns.mjs` compone el ciclo de inicio y fin de turno y la ronda enemiga; `combat-encounter.mjs` prepara encuentros, reinicios, enemigos e iniciativa; `combat-outcome.mjs` resuelve victoria, derrota, limpieza y recompensas.
- **Enemigos**: `enemy-ai.mjs` decide y ejecuta turnos enemigos; `regional-enemy-tactics.mjs` aporta preferencias puras de objetivo y desplazamiento para `foeKind`, sin persistir estado nuevo (véase [diseño de IA enemiga](diseno-ia-enemiga.md)); `enemy-units.mjs`, `enemy-strikes.mjs` y `enemy-turn-effects.mjs` resuelven invocaciones, impactos y mantenimiento; `enemy-generation.mjs`, `enemy-stats.mjs`, `enemy-equipment.mjs` y `enemy-repertoires.mjs` generan y equipan enemigos y sus repertorios.
- **Personajes**: `player-attributes.mjs` y `player-stats.mjs` calculan atributos efectivos, ficha y daño; `player-progression.mjs` gestiona niveles y puntos; `character-learning.mjs`, `character-talents.mjs` y `character-equipment.mjs` definen repertorio, talentos y equipo; `character-actions.mjs` agrupa operaciones de personaje.
- **Clases**: cada clase agrupa sus módulos en `aura-combat.mjs` (bárbaro y encantador), `radiance-combat.mjs`, `baryon-combat.mjs`, `ether-combat.mjs`, `arcane-combat.mjs` y `echo-combat.mjs`.
- **Reliquias y campaña**: `relics.mjs`, `relic-effects.mjs` y `relic-combat.mjs`; `books.mjs`, `traits.mjs`, `rewards.mjs`, `camp-actions.mjs`.
- **Textos y definiciones**: `skill-text-pipeline.mjs` y `skill-definition-layers.mjs` componen definiciones, descripciones, costes mostrados y alcance.

La composición es explícita y se realiza una vez por sesión en el orden histórico de capas. Las reglas no se duplican en la vista: costes, probabilidades, iniciativa, daño y recompensas se consultan al motor.

### Flujo de una orden de combate

1. La interfaz recibe la intención del jugador —elegir una tarjeta, pulsar una casilla o terminar el turno— y consulta la API o los controles de la sesión. No calcula reglas ni modifica PS por su cuenta.
2. Para seleccionar una técnica, `game-session-api.mjs` comprueba fase de combate, vida del actor, existencia de la técnica y disponibilidad con las consultas del motor; después actualiza la selección y refresca la vista.
3. Para apuntar, `canTarget(x, y)` valida coordenadas dentro del tablero y delega en la validación de objetivos de la sesión. La vista usa esa respuesta para marcar casillas, sin reproducir el cálculo de alcance o costes.
4. Para ejecutar, la acción entra por la tubería de acciones: valida objetivo y requisitos, prepara y gasta acciones/FV, despacha la habilidad o acción base —pasando por capas de clase, viaje y reliquias en el orden histórico—, aplica consecuencias y comprueba el resultado. Si el combate continúa, coordina el ciclo de turno; si termina, entrega recompensas mediante `combat-outcome.mjs`.
5. Las mutaciones se escriben en el estado de la sesión y se trasladan a persistencia y presentación mediante los efectos inyectados. El registrador de reproducción guarda las instantáneas escalares de la orden ya resuelta.
6. La vista pinta el resultado y la reproducción muestra los pasos con pausa, avance o omisión. Ningún paso visual vuelve a ejecutar la orden, consume azar ni modifica la partida.

### Ataque contextual y menú de acciones (9E.3)

Con «mover» seleccionado, pulsar un enemigo pasa por `combat-basic-attack.mjs`: golpea si el arma llega y, si no, lanza la primera munición utilizable según `ammunition.mjs` (orden del jugador y después potencia). Las piedras no son objetos de inventario: siempre hay una. El servidor cooperativo aplica la misma regla y elige la munición. `turn-knife.mjs` entrega un cuchillo por turno a los talentos que antes recogían piedras y marca la ronda en el héroe para no repetirlo.

El menú (`action-menu-model.mjs` decide las entradas y las órdenes de teclado; `action-menu.mjs` las dibuja) ejecuta las mismas acciones que ya validaba el motor. Sus órdenes son semánticas (opción, página, favorita, cancelar) para poder asignarlas a otros mandos.

### Presentación y reproducción

`js/ui/game-presentation.mjs` monta las vistas con `session-presentation.mjs`, `navigation.mjs`, `library.mjs`, `home-menu.mjs`, `creator.mjs`, `camp*.mjs`, `battle*.mjs`, `combat-*.mjs`, `manual.mjs` y los compositores `character-view-composition.mjs` y `camp-view-composition.mjs`. `view-context.mjs` proyecta las dependencias compartidas entre combate y vistas sin conceder permisos nuevos.

`js/combat/playback.mjs` es el registrador de la reproducción. Observa instantáneas escalares de las unidades y de la acción ya resuelta; las vistas reproducen esos resultados con pausa, avance u omisión sin escribir en los PS, sin volver a ejecutar la orden y sin consumir azar adicional. La [cadencia local de 11.1A](fase-11-1a-combate.md) acelera la presentación y solapa impactos independientes sin alterar el orden lógico. La [interfaz de 11.1B](fase-11-1b-interfaz-combate.md) mantiene bloqueada la selección cuando cambia la ocupación y usa consultas del motor para las previsualizaciones. Los motivos de bloqueo de la previsualización consultan la misma función de restricciones incondicionales que la validación de objetivos; explican recursos insuficientes sin modificar las reglas ni resolver acciones. Los avisos no bloqueantes (`combat-notices.mjs` y `combat-notice-view.mjs`) comparan únicamente proyecciones antes y después de órdenes confirmadas para vida, FV y durabilidad; las derrotas se atribuyen al origen registrado en cada golpe. En cooperativo, el rastreador fija una base por revisión y no vuelve a anunciar el historial al reconectar. Los botones de la rejilla táctica reciben las órdenes del tablero 3D; no son una representación visible.

Vistas y coordinación de interfaz:

| Módulo | Responsabilidad |
| --- | --- |
| `js/ui/shell.mjs`, `navigation.mjs`, `menu.mjs` | Marco y paginación por altura, cabecera, botones de navegación, mensajes y menú global de ajustes. |
| `js/ui/home-menu.mjs` | Menú principal, modos disponibles o «Próximamente» y tutorial desplegable. |
| `js/ui/library.mjs` | Archivo de campañas, portadas derivadas del repositorio, creación e importación de copias independientes. |
| `js/ui/session-presentation.mjs` | Coordinación de archivo, creador, refugio, montaje de navegación y transición entre vistas. |
| `js/ui/creator.mjs`, `creator-steps.mjs`, `creator-cards.mjs`, `character-events.mjs`, `attributes.mjs`, `skills.mjs`, `talents.mjs`, `equipment.mjs` | Asistente por pasos, ficha de pergamino, selección de clase, atributos, habilidades, talentos y equipo. La ficha muestra el impacto calculado por el motor sin ejecutar reglas. |
| `js/ui/creator-keys.mjs`, `hero-portraits.mjs`, `js/characters3d/portrait-renderer.mjs` | Atajos del creador y retratos renderizados desde el modelo 3D. |
| `js/ui/camp.mjs`, `camp-party.mjs`, `camp-shop.mjs`, `camp-inventory.mjs`, `character-view-composition.mjs`, `camp-view-composition.mjs` | Refugio, diario, grupo, tienda, bolsas, reliquias, libros y rasgos. |
| `js/ui/battle.mjs`, `battle-phases.mjs`, `battle-board.mjs`, `battle-scene.mjs`, `battle-render-pipeline.mjs`, `battle-*-controls.mjs`, `battle-targets.mjs`, `action-menu.mjs`, `action-menu-model.mjs`, `miniature-art.mjs` | Turno libre, panel de acciones, tablero 3D (la rejilla 2.5D queda oculta como capa de órdenes), controles especializados, objetivos y escena de combate. |
| `js/ui/combat-tiles.mjs`, `combat-overlays.mjs`, `combat-markers.mjs` | Casillas tácticas, coordenadas, selección, contornos, áreas, estados y marcadores visuales. |
| `js/ui/unit-card.mjs`, `combat-info.mjs`, `combat-panels.mjs`, `manual.mjs` | Fichas de aliados, iniciativa, información de enemigos, paneles de estado y manual de campaña. |
| `js/ui/legacy-creator-view.mjs` | Creador e importación históricos para el modo sin servicios de escritorio. |
| `js/ui/view-context.mjs` | Proyección de dependencias compartidas entre combate y vistas, conservando referencias vivas y permisos. |

Los patrones visuales, medidas, colores y criterios de disposición están en [guia_visual.md](../guia_visual.md).

## Ciclo de vida de una sesión

- **Creación**: `createGame(platform)` compone una sesión vacía, lista para `mount` o para consultas y pruebas de dominio. `startApp(services, platform)` además monta la interfaz de navegador.
- **Archivo y creación**: el modo `setup` muestra la biblioteca o el creador. Crear una campaña asigna identificador y borrador; abrir o importar una campaña carga estado independiente y lo publica en la sesión. La interfaz recuerda página, pestaña, selección y cursor de reproducción como estado de presentación.
- **Campaña y combate**: el estado guardado pasa a `battle` al iniciar un encuentro; `combat-encounter.mjs` prepara mapa, enemigos, iniciativa y primer turno. Al terminar, `combat-outcome.mjs` decide victoria, derrota o cierre y aplica progresión y recompensas; el refugio consume las operaciones de `camp-actions.mjs`.
- **Guardado y salida**: `save()` coordina las operaciones previas, escribe el registro de campaña y devuelve el resultado; los errores se muestran y no se anuncia un guardado que no ocurrió. La exportación serializa la campaña para descarga e importación como copia independiente.
- **Aislamiento**: cada instancia conserva su estado, su azar, sus sistemas y sus vistas montadas. No se comparte estado jugable global entre sesiones ni entre pruebas.

## Datos y catálogos

`js/data/` es estático y sin dependencias del motor ni del DOM. Los catálogos finales se reexportan desde `js/data/catalogs.mjs`:

- `attributes.mjs`, `player-progression.mjs` (reglas de progresión y puntos iniciales), `class-catalog.mjs` y `class-themes.mjs` (metadatos, mejoras y paleta compartida de las siete clases).
- `classes/<clase>/abilities.mjs` y `abilities.mjs`: habilidades por clase y catálogo compuesto `S` en orden histórico (270 entradas, 216 reglas de alcance y 33 clasificaciones de daño fijo; incluye 28 arúspice, 69 conjurador, 35 evocador, 49 arcanista, 33 bárbaro, 35 encantador y 8 místico).
- `common-abilities.mjs`, `talents.mjs` y `classes/<clase>/talents.mjs`: acciones compartidas y talentos compuestos; los módulos por clase conservan sus grupos y orden.
- `equipment-progression.mjs` y `equipment-generators.mjs`: tablas históricas de costes y generadores puros e idempotentes. `weapons.mjs` exporta `WEAP` (277), `WREQ`, `WEAPON_ATTRS`, `WEAPON_FAMILY`, `SPELL_ADJUSTMENT_093` y `LEGACY_WEAPON_REQUIREMENTS_55`; `armor.mjs` exporta `ARM` (217), `ARMOR_BUCKETS_55` y `LEGACY_ARMOR_REQUIREMENTS_55`; `offhands.mjs` exporta `OFFHAND` (106) y `LEGACY_OFFHAND_REQUIREMENTS_55`.
- `maps.mjs`, `portraits.mjs`, `enemies.mjs`, `enemy-stats.mjs`, `enemy-equipment.mjs` y `enemy-repertoires.mjs`.
- `relics.mjs`, `progression.mjs` (reexporta libros, rasgos y recompensas), `items.mjs`, `throwables.mjs`, `character-rule-definitions.mjs`.

Los generadores de equipamiento reciben definiciones base congeladas, no las mutan y devuelven estructuras nuevas; importar los módulos o iniciar partidas no duplica ni altera los catálogos.

### Progresión y recomendaciones

Cada catálogo declara sus metadatos (`skillMetadata`, `talentMetadata`) y `js/data/progression-metadata.mjs` los reúne. `js/systems/build-progression.mjs` los une a la sesión: requisitos de creación (compartidos por creador, inicio de campaña y servidor), nivel por rango, clasificación y repertorio. La interfaz (`js/ui/build-advice.mjs`) solo pinta el resultado. Formato en [progression-metadata.md](progression-metadata.md). Los arquetipos y sinergias de consulta son declarativos y no alteran las reglas de aprendizaje ni las recomendaciones existentes; véase [build-archetypes.md](build-archetypes.md).

### Especializaciones del Zahorí

Los atributos de las especializaciones se derivan de los talentos aprendidos
en `js/systems/baryon-affinity.mjs`, sin modificar los puntos asignados:
Fuego (Maestría), Agua (Intelecto), Aire (Agilidad), Tierra (Aguante),
Salvaje (Fuerza), Frío (Suerte), Electricidad (Astucia), Normalidad y
Disformidad (Espíritu). Cada una concede además +1 Versatilidad.

Adaptabilidad I multiplica la Versatilidad por 2; II multiplica ambos
atributos por 2; III multiplica la Versatilidad por 3 y el otro atributo por 2.
Solo cuenta el rango máximo de Adaptabilidad; no se multiplican equipo,
libros, rasgos ni puntos asignados. Tempestad no concede otra pareja de
atributos. Normalidad y Disformidad siguen siendo incompatibles.
La Fuerza de Salvaje cuenta para los presupuestos de equipo y reliquias;
el Intelecto de Agua aporta Sabiduría. Los guardados con `cjAdapt`
conservan ese identificador como rango I. La vista consulta la bonificación
derivada y no altera los atributos base.

La Pistola conserva el identificador de familia 3 y se puede equipar en
cualquier clase de jugador. No se altera el conjunto de candidatos de
equipamiento aleatorio de los enemigos: sus repertorios continúan como
antes de la ampliación. El bono de arrojadizas no se acumula con Arco
de hielo.

La auditoría de regresiones de esta ampliación está en
[Verificación del Zahorí](classes/zahori-verification.md).

## Persistencia y compatibilidad

`js/storage/saves.mjs` es el propietario de las claves y del acceso al almacenamiento. `SaveRepository` guarda cada campaña y su portada en un único registro `tq:campaign:<id>`; la biblioteca deriva las portadas de esos registros. La clave anterior `tq-cazal-v5` se copia una vez y nunca se borra.

- `js/systems/save-session.mjs` coordina guardado, carga local, apertura, importación y serialización con `serializeCampaign`. Antes de guardar mantiene el orden histórico de sincronización del aura, restauración de Eco, Resolución de Resonancia y comprobación de vínculos.
- `save-initialization.mjs`, `save-class-migrations.mjs` y `save-equipment-migrations.mjs` inicializan campañas y migran habilidades, talentos, equipo y estadísticas históricas.
- Cada héroe puede llevar `combatPrefs` (`confirm`, `favorites`, `ammo`, `uses`) y `turnKnife`; ambos son opcionales, así que las partidas anteriores cargan sin cambios. Los puntos invertidos en Recolectar (`acGather`, retirada) vuelven a quedar libres al migrar.
- `save-validation.mjs` valida importaciones sobre una copia JSON y aplica las migraciones antes de comprobar estructura, personajes, equipo, inventario, iniciativa y progresión.
- La [apariencia 3D del héroe](characters-3d.md#apariencia-de-campaña) se guarda aparte de su equipo y retrato. La validación de importaciones recupera apariencias dañadas en la copia; la inicialización aplica la misma recuperación a la partida que se va a utilizar.

Flujo de guardado, apertura e importación:

1. Al guardar se ejecutan las operaciones de preparación sobre la sesión vigente y se escribe el registro de campaña en el repositorio inyectado. Si la escritura falla, se informa del error y no se declara éxito; el estado en memoria se conserva para reintentar o exportar.
2. La biblioteca lista los registros legibles sin un índice separado; las portadas se derivan del contenido de cada campaña y los registros ilegibles se contabilizan sin ocultar el problema.
3. Abrir una campaña desde la biblioteca carga el estado local con las comprobaciones históricas de lectura; importar un JSON aplica la validación de importación sobre una copia y crea una campaña independiente con identificador nuevo. Un error de importación no ocupa ranura ni modifica la campaña activa.
4. La inicialización aplica las migraciones en orden antes de completar valores por defecto, inventarios, equipo, iniciativa, repertorios y progresión. La validación de importación reutiliza esas migraciones y restaura los contextos temporales en `finally` aunque una regla lance una excepción.
5. Un cambio en la forma del estado guardado exige migración en la carga, validación en la importación y una prueba con un guardado de la forma anterior. Los índices históricos y las claves persistidas no se reordenan ni se borran.

La compatibilidad con guardados depende de preservar el orden histórico de los catálogos:

- Los índices de `WEAP` y `ARM`, las claves de habilidades, talentos y reliquias y los identificadores internos de clase forman parte de las partidas guardadas. No reordenar, renumerar ni borrar; añadir al final o escribir una migración con prueba.
- `LEGACY_WEAPON_REQUIREMENTS_55`, `LEGACY_ARMOR_REQUIREMENTS_55` y `LEGACY_OFFHAND_REQUIREMENTS_55` se toman antes del remapeo final a `COSTS_55`; `migrate55` registra en `legacy55` las piezas antiguas cuyo coste cambió y `pieceCost55` aplica ese coste histórico.
- `ARM` conserva 83 propiedades propias `attrs: undefined` heredadas; no normalizar ni eliminar sin actualizar la forma esperada y sus pruebas.
- `wild` es la Especialización en Salvaje del conjurador. El antiguo `wild` del arúspice se migra a `wildAruspice`/`wildAruspice2`; la importación admite temporalmente `wild2` solo en arúspices para que llegue a la migración.

### Particularidades heredadas del equipamiento

Se conservan sin cambios intencionados de balance:

- `ITEMS` repite nombres y descripciones de las cinco armas arrojadizas de `THROW_ITEMS`; las bonificaciones y alcances solo viven en `THROW_ITEMS` y las pruebas comprueban que no diverjan. La descripción de `stone` dice «alcance movimiento.» sin `+0`.
- `THROW_ITEMS.tomahawk` no tiene entrada en `AMMO_BAGS`; su munición solo aparece por botín de rebuscar o en enemigos.
- Algunas familias de armadura con requisito base 1 generan `Mk II` sin `Mk I`; `Chaleco reforzado` llega a `Mk XX`, mientras armaduras y armas pueden alcanzar `Mk XXI`. Los requisitos y efectos siguen la escala `COSTS_55`.
- Las armaduras con protección base 0 conservan protección 0 en todos sus modelos `Mk`; las armas con atributos conservan su bonus base en todos los grados.
- `state.stock.weapons` se inicializa con todas las claves de `WEAP` y se conserva en guardados, pero la interfaz no lo consulta: las armas y el equipo secundario se eligen por fuerza y clase; en tienda solo se compran armaduras, consumibles y bolsas de arrojadizas.
- No hay nombres duplicados en `WEAP`, `ARM` ni `OFFHAND`, requisitos fuera de `COSTS_55`, claves de atributo inválidas ni descripciones de equipo secundario incoherentes con sus valores.

El creador de personajes (también el de las salas) ofrece únicamente los costes
existentes hasta el límite de atributos iniciales (5 F). Para una mano y
armadura son 0, 1, 3 y 5 F; dos manos y equipo auxiliar, 1, 3 y 5 F.
«Dejar mano libre» es una acción independiente del filtro de grados.
Se mantienen las restricciones de clase, manos y presupuesto compartido. Los
selectores de campaña, tienda y guardados siguen utilizando el catálogo completo.
El límite de creación se comparte desde `isStartingEquipmentCost` en
`js/data/equipment-progression.mjs`; se verifica también al recibir la ficha de sala.

### Cómo ampliar los catálogos de equipamiento

- **Armas**: añadir la fila a `BASE_WEAP` y su requisito en el mismo índice de `BASE_WREQ` en `js/data/weapons.mjs`; si concede atributos, añadir el índice de familia a `BASE_WEAPON_ATTRS`; si corresponde equilibrio 0.9.3, añadir la entrada en `WEAPON_BALANCE_093` o `BASE_SPELL_ADJUSTMENTS_093` de `equipment-progression.mjs`. El generador crea los grados `Mk`, la extensión 0.9.5 y el remapeo a `COSTS_55`.
- **Armaduras**: añadir `{ name, armor, dur, req, price }` —y opcionalmente `actions` o `attrs`— a `BASE_ARM` en `js/data/armor.mjs`; el generador crea los modelos `Mk`, conserva `actions` en las copias y deriva `ARMOR_BUCKETS_55`.
- **Objetos secundarios**: añadir la entrada base a `BASE_OFFHAND` en `js/data/offhands.mjs` con `name`, `desc` y su atributo o efecto (`block`, `knifeBonus`, etc.); ampliar `buildOffhandCatalog` si la familia no encaja en `shield`, `knife`, `focus`, `manual` o `cell`. Mantener `none` y las claves existentes.
- **Armas arrojadizas**: añadir la entrada en `THROW_ITEMS` y su habilidad en `S`/reglas de alcance; registrar `THROW_SKILLS`; añadir la homónima en `ITEMS` con `name`, `price` y `desc` coherente; añadir la bolsa en `AMMO_BAGS` si se repone en tienda (`prices` tiene longitud `counts.length - 1`) o definir su munición inicial.
- En cualquier caso, conservar longitudes e índices anteriores, actualizar las pruebas de catálogo, hashes y compatibilidad y ejecutar las suites descritas en [docs/testing.md](testing.md).

## Guardado local y trabajo pendiente

Las partidas pertenecen al navegador y al origen, incluido el puerto. Para mover una campaña entre orígenes hay que exportarla e importarla como JSON. Las pruebas usan almacenamiento en memoria o un perfil vacío con datos ficticios; nunca deben leer, modificar ni borrar partidas reales.

Las limitaciones conocidas de persistencia y de validación en dispositivo físico se mantienen en la lista priorizada de [AGENTS.md](../AGENTS.md): dos pestañas pueden sobrescribir la misma campaña, un error por falta de espacio debe permitir reintentar, exportar o salir sin guardar, y falta validar en móvil físico teclado virtual, áreas seguras y zoom al 200 %.

## Límite entre sesión local y multijugador

La fase 9.5 dejó una raíz de dominio separada de la presentación y una API pública congelada de nueve operaciones. Eso permite construir y consultar una sesión sin DOM y probar instantáneas, combate y guardado con presentación inyectada. La fase 10.1 añadió un [contrato de comandos headless](command-session-api.md)
que crea fichas validadas, inicia encuentros y resuelve diez acciones y fin de
turno. La fase 10.2 añade un [servicio de salas en memoria](room-service-api.md)
que instancia ese motor por sala, mantiene miembros y asignaciones, controla
permisos por héroe y turno, y confirma comandos versionados con secuencias y
deduplicación. Las lecturas son copias y no reciben referencias al motor.

La fase 10.3 añade un [servidor local HTTP/SSE](multiplayer-server-api.md)
que autentica invitados por token, consulta y despacha comandos al servicio
de salas, publica instantáneas confirmadas y limita solicitudes, memoria y
conexiones. El usuario puede reconectar el transporte al mismo proceso con
su token vigente; todavía no hay cuentas, renovación, recuperación tras
reiniciar ni persistencia online. El frontend sigue siendo estático y
puede alojarse separado del backend.

La fase 10.4 añade el [cliente cooperativo](multiplayer-client.md):
`multiplayer.html` se abre desde el menú Online sin montar el motor
individual. `room-client.mjs` conecta comandos y consultas HTTP a snapshots
SSE monotónicos; `room-event-stream.mjs` lee los eventos con fetch
autenticado. La interfaz proyecta sala, fichas iniciales y tablero en
`multiplayer-page.mjs`, `multiplayer-presets.mjs` y `multiplayer-board.mjs`.
El token permanece en memoria por página. Se reconecta con la identidad
vigente y se reintentan explícitamente comandos inciertos con el mismo
identificador. No hay simulación local ni escrituras de campaña compartida
desde el navegador. Los objetivos dependen de la revisión confirmada.
Las pruebas privadas no equivalen a un despliegue público ni a una campaña
online completa.

No se cambia el arranque individual ni su guardado. Véase
[el plan de multijugador](multiplayer-design.md) para el trabajo posterior.

### Campaña compartida (9E.2)

`room.createCampaign` crea una sesión autoritativa
(`js/engine/campaign-command-session.mjs`) que reutiliza el motor de combate,
la exploración, los mapas y el reparto del modo individual:
`campaign-exploration.mjs` valida posiciones y alcance y
`campaign-manage.mjs`, compras, descanso, fichas y votos. El checkpoint guarda
el estado confirmado. En el navegador, `online-{explore,combat,manage}.html`
montan las vistas habituales sobre el estado recibido: el motor local solo
responde consultas y cada acción es una orden al servidor. Las posiciones en
vivo viajan aparte y no se guardan.

### Resonancia innata del Hechicero

`js/systems/ether-innate-resonance.mjs` registra los impactos enemigos que
llegan a la resolución de daño, después de comprobar el salvamento. Cada
impacto confirmado aporta una carga (incluso si la protección absorbe todo
el daño); no aportan cargas los golpes evitados ni el daño periódico.
La habilidad innata no requiere talentos, Maestría ni un botón de consumo.

El Hechicero y cada Escudo/refuerzo activo llevan contadores independientes.
Se vacían al terminar el turno del portador; si una protección se rompe por
el impacto, libera su contador en ese momento. Un segmento de Muro de cristal
detona al romperse o al terminar el turno de su creador. Las detonaciones
afectan exclusivamente a enemigos y utilizan el daño periódico de Éter para
no generar impactos recursivos. Valores provisionales: daño igual a las
cargas más el bono de Maestría del creador; radio 1 para 1–2 cargas, 2 para
3–4 y 3 desde 5, sin límite de cargas de diseño. Escudo resonante conserva
su bonificación de daño/radio al romperse, integrada en la detonación.

Cada tres puntos efectivos de Maestría de Éter conceden +1 al daño de las
detonaciones, +1 a la protección y +1 a la durabilidad de una armadura
equipada con durabilidad. Se eliminan la reducción plana anterior y el
reflejo inmediato. La Adaptación de Eco mantiene el bono de Maestría, pero
no adopta la habilidad innata. Los cristales incrustados conservan su
detonación al final del turno enemigo y añaden el bono de Maestría al daño.
Las marcas ofensivas antiguas `evRes` no se rediseñan todavía.

`evArmorSet` deja preparado el refuerzo cristalino: protección adicional
sobre una armadura intacta y durabilidad adicional que se desgasta antes
que la armadura original. No se acumula consigo mismo; todavía no está
asociado a una habilidad aprendible. Los guardados anteriores sin cargos
se interpretan como cero, y los contadores se reinician en cada encuentro.
La armadura de partidas antiguas ya en combate recibe el nuevo bono al
preparar el siguiente encuentro; no se repara una armadura rota al cargar.

Regresiones comparadas antes y después: 2560 casos de daño, 1025 de efectos,
1018 de persistencia y 651 estados de turnos sin Hechicero conservan sus
huellas de referencia; 5331 tiradas de la equivalencia de turnos se conservan.
Las tres trazas específicamente de Éter se actualizan por las detonaciones
nuevas; Escudo puede cambiar el curso del encuentro y su consumo de azar.

### Estructuras ofensivas de Éter

`evPrison` y `evBind` conservan duración y Resonancia por lanzador.
`combat-damage.mjs` registra impactos y `combat-periodic.mjs` consume las
cargas al terminar el turno del portador, excluyéndolo de la explosión.
La marca transitoria `evSuppressStructureCharge` se comparte mediante
`session-state.mjs` entre daño y efectos periódicos, sin persistirse.
Los guardados anteriores sin cargas siguen siendo válidos. Véase
[Hechicero](classes/hechicero-art.md).

### Persistencia multijugador opt-in (10.5C)

El servidor compone 10.5B con un repositorio privado de checkpoint completo y revisión CAS en Supabase. Una cola serializa lecturas y comandos hasta confirmar el estado y los recibos; después se publican ACK/SSE. Los errores de persistencia cierran el servicio sin volver automáticamente a memoria. Ver [multiplayer-persistence.md](multiplayer-persistence.md).

### Identidad multijugador (10.5D)

El registro de invitados se confirma de forma privada antes de entregar el token. Se recupera junto a las salas en el arranque; el cliente conserva una credencial por pestaña y un sobre pendiente exacto, reconstruye la vista mediante snapshot y SSE y no recupera autoridad desde almacenamiento local. Ver [multiplayer-persistence.md](multiplayer-persistence.md).

### Límites de red y acceso privado (10.6A)

`server/server-security.mjs` concentra perfiles de escucha, orígenes, clave de alta y confianza explícita del proxy. El servidor HTTP añade presupuesto global, validación de ruta y cuerpo, y no abre streams si un registro persistente está incierto. El cliente conserva el contrato anterior de invitado; la clave de acceso no forma parte del estado guardado. `servir.py` no permite servir archivos ocultos ni salir de su raíz por enlaces simbólicos. Véase [multiplayer-security.md](multiplayer-security.md).

### Operación y cierre controlado (10.6B)

`server/server-operation-config.mjs` valida configuración sin conectar ni iniciar HTTP; `server/server-telemetry.mjs` mantiene contadores de cardinalidad fija y logs con campos acotados; `server/server-lifecycle.mjs` controla la vida del servidor y drena handlers y colas durables con plazo explícito. `/health` conserva su contrato de readiness, separado de `/health/live`. El proceso único escritor conserva la autoridad; ningún dato de operación se incorpora al estado del juego. Ver [operación](multiplayer-operations.md).

### Despliegue remoto privado (10.6C)

El perfil Render Free se valida en `server/render-config.mjs` y mantiene los límites sin confiar en cabeceras de IP. `server/writer-lease.mjs` exige adquirir un permiso temporal exclusivo antes de restaurar. Las RPC protegidas bloquean la fila de lease durante la operación durable; el prefijo render- impide que una versión anterior use el mismo registro sin lease. El cliente conserva el contrato HTTPS/SSE de 10.4. Ver [despliegue](multiplayer-deployment.md); la verificación remota real sigue siendo necesaria.

El perfil Railway se valida en server/railway-config.mjs y publica únicamente main en production. Reutiliza el lease de 10.6C, permanece separado de Render y no cambia los formatos de datos. El Dockerfile dedicado aloja solo el servidor y los módulos que importa. Los upgrades requieren parada previa y compatibilidad explícita del checkpoint (SHA Git); no migrar guardados por simple cambio de rama. Ver [Railway](multiplayer-railway.md).


### Balance de atributos y daños

Los diez atributos conservan el orden de los guardados; Pericia sustituye el
nombre visible Destreza (índice 9). Fuerza conserva requisitos de equipo y
ranuras de reliquias, sin bonificación inherente al daño.

- Agilidad: +1 durabilidad cada 3, +1 movimiento cada 5 y +1 acción cada 7.
- Intelecto: +1 FV cada 5; conserva la progresión de aprendizaje.
- Astucia: +1 poder individual cada 2, +1 poder de área cada 3 y +1 penetración
  de habilidades cada 4. No concede FV.
- Versatilidad: +2 PS y +1 daño general cada 3, +1 FV cada 4; no da movimiento.
- Pericia: +1 daño con armas cada 2, +1 salvamento cada 10.

`damage-balance.mjs` centraliza el redondeo del aporte total del arma: 100 % en
contacto, 50 % a distancia y 25 % en área (prevalece sobre contacto). Se
conservan las excepciones explícitas de daño fijo, mascotas, invocaciones y
artilugios; la sanación que usa poder de habilidad mantiene su escala, sin
aporte de arma. Los efectos con reglas propias conservan sus contratos.

En un impacto mixto, el daño directo es parte del total y no se reduce por
protección. Para la parte normal, el daño final es el mayor entre el daño que
supera la protección y la penetración, acotada al daño normal original.
La penetración no se suma al daño que ya supera la protección. Salvamentos,
escudos, absorciones y durabilidad siguen procesándose en el mismo impacto.
El argumento numérico histórico de ignorar protección no cambia de sentido;
un perfil de daño permite especificar penetración y/o daño directo.


**Maestrías de los héroes.** Cada 3 puntos de Maestría efectiva:

- Arcanista: +1 daño directo al primer ataque de habilidad individual del
  turno, incluso si el impacto es esquivado. No se activa con áreas, básicos
  ni Omnicorte. El motor registra el uso en `talTurn.acMasteryUsed`.
- Teúrgo: 1 PS base al comenzar el turno, distribuido punto por punto entre
  aliados vivos y heridos con menos PS actuales (incluye al lanzador); si
  hay empate, se sortea mediante el azar de la sesión. Se conservan el
  alcance sin transformaciones (movimiento +1) y los modificadores de curación.

Lluvia de estrellas (`acStar`) se aprende y mejora del rango 1 al 5, no es
innata: el área se selecciona, radio 1, daño base 3–7, FV 2–4, alcance
movimiento +2 (aumenta con rangos). Cuesta 1 acción y 1 taquión, no genera
taquiones ni activa la Maestría. El daño usa la fórmula estándar de área.
Las antiguas reservas de estrellas gratuitas no se convierten en la nueva
habilidad ni pueden utilizarse. No se cambian los repertorios enemigos.

## Progresión del Arcanista

Los niveles por rango y afinidades del Arcanista están en sus catálogos de habilidades y talentos. La primera ofensiva inicial se exige solo en borradores nuevos de clases que declaran esta categoría; los héroes guardados mantienen lo aprendido. El motor comparte los cálculos de Firmamento y daño por nivel entre los adaptadores arcanos. Ráfaga guarda piedras talladas de rango III en el mapa de proyectiles por lanzador: se extraen o incrustan como las armas existentes pero no agregan existencias de piedras infinitas. Véase [progresión del Arcanista](classes/arcanista-progression.md).

## Tutorial interactivo

La [guía contextual](tutorial.md) observa vistas del creador, exploración,
combate y progresión. Sus preferencias y pasos vistos son locales al navegador,
independientes de guardados de campaña y de mensajes multijugador.

## Audio

`js/audio/` es presentación: observa acontecimientos y estados ya resueltos y nunca escribe en la partida. El director elige una pista por contexto y el motor la carga bajo demanda. La banda sonora se genera fuera del navegador, en `scripts/audio/`, y se sirve desde `assets/audio/music/`. Ver [audio.md](audio.md).

## Rediseño del equipamiento

Los selectores muestran las familias nuevas y ocultan las antiguas, que siguen
siendo válidas en guardados y repertorios enemigos. Los índices anteriores
se conservan: Espada, Bastón canalizador, Pistola y Arco moderno reutilizan sus
familias históricas; las otras familias y auxiliares se añaden al final. El
presupuesto de Fuerza compartido no cambia. Los arcos y bastones
nuevos se permiten también al Encantador; no se amplía la selección de enemigos. La Varita mágica añade una familia de
una mano con daño base 1 y Maestría pasiva mediante WEAPON_ATTRS, sin activar
efectos por impacto. Sus 22 grados mantienen los índices anteriores y escalan
la Maestría por los tramos de los demás efectos de equipo.

El Encantador dispone de tres acciones base antes de modificadores, frente a dos
para las otras clases. La pistola auxiliar reserva acciones solo para las
arrojadizas normales (no habilidades, ataques básicos, movimiento ni descanso).
La reserva se pierde al terminar el turno. Los efectos con recarga guardan la
ronda de uso en el combatiente, disponibles al menos dos rondas después y
reiniciados para cada encuentro. El incienso usa la mayor bonificación del grupo,
no la suma; el medallón no resucita. Escudo, foco y armas con efectos se resuelven
en el motor de combate compartido por solitario y online.

Los efectos permanentes o por recarga crecen por tramos de Fuerza 0–7, 10–20,
22–35, 37–47, 50: 1/2/3/4/5 (moderados: 1/1/2/2/3). Los alcances de pistola,
arco y lanza son siempre +1. Los efectos de área no amplían su alcance con
lanza; el foco aplica daño directo adicional únicamente en el primer impacto
de daño de una habilidad. La daga suma progreso crítico sin cambiar el umbral.
Las arrojadizas normales avanzan el contador al atacar. Los activos de aspecto
3D actuales se reutilizan provisionalmente como aproximaciones; no se han
generado modelos nuevos para los objetos añadidos.

Las armaduras de jugador reutilizan los 217 índices históricos, con seis perfiles
visibles (estándar, pesada, ultraligera, Astucia, Pericia y Versatilidad) y ropa
sin protección. Las variantes redundantes conservan su identidad y son
equipables si ya se poseen; el mercader y el creador muestran las familias
representativas. El catálogo de enemigo permanece independiente y sin cambios.
Los escalones Mk conservan costes: +2 durabilidad por escalón, protección +1
en cada uno de los dos primeros escalones y después cada dos; la ultraligera
siempre tiene protección 0. Los tres perfiles de atributo ganan +2 de base
y +1 por escalón. La ultraligera pierde una acción disponible cuando se rompe,
aunque todavía no haya actuado; repararla manualmente recupera esa acción.

Las bonificaciones de atributos propias de las armaduras especializadas se
suprimen cuando se rompen, también fuera de combate y al recuperar la partida.
Al perder capacidad se ajustan los PS, FV y salvamentos actuales a sus nuevos
máximos sin contar ese ajuste como otro golpe. Reparar recupera el atributo,
pero no rellena los recursos; el descanso físico restaura primero la armadura
y luego calcula los máximos (individual y cooperativo). Los encantamientos
temporales mantienen sus reglas propias. Véase la tabla completa de grados
en [equipamiento rediseñado](equipment-redesign.md).

## Herramientas de desarrollo (fuera del runtime)

`scripts/dev/` consulta archivos y cambios de Git, referencias literales entre módulos y el mapa de responsabilidades; no carga el motor. `scripts/ci/test-changed.mjs` utiliza ese análisis para seleccionar pruebas locales o ejecutar toda la suite de Node, guardando un diagnóstico TAP en la carpeta ignorada `.devtools/`. Las herramientas usan solo módulos nativos de Node y Git; no alteran las dependencias de ejecución ni la CI completa. Ver [ciclo rápido de desarrollo](testing.md#ciclo-rápido-de-desarrollo).

Los escenarios de desarrollo generan fichas válidas mediante la raíz de composición del motor, invocan la progresión y el desenlace reales y comprueban la importación. Su lanzador Python usa contextos de navegador nuevos, un origen loopback temporal y, para cuatro jugadores, un servidor privado en memoria con identidades independientes. Los validadores y auditores leen los catálogos, mapas y archivos, sin editar el contenido. Ver [productividad de desarrollo](dev-productivity.md).

### Diálogo contextual de combate

La presentación consume los golpes del registrador/reproductor mediante `js/combat/combat-barks.mjs` (identidades y contexto de ataque) y `js/data/combat-barks.mjs` (voces humanas). No hay cambio de estado, RNG de partida, IA o protocolo. `CombatBarkTracker` limita las frases por tiempo y hablante; solo se considera un paso visual realmente presentado. La [guía de diálogos](diseno-dialogos-combate.md) describe cómo ampliar el catálogo.
