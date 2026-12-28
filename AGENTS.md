# Trabajar en Tierras Quebradas

Juego táctico por turnos en el navegador: módulos ES nativos, sin compilación, sin backend y sin dependencias de ejecución. Las partidas se guardan en `localStorage` mientras dura el desarrollo. Textos de interfaz y documentación en español.

Este documento dice **cómo trabajar**. Qué hace cada módulo está en [docs/architecture.md](docs/architecture.md); cómo debe verse y comportarse la interfaz, en [guia_visual.md](guia_visual.md). Enlazar esos documentos en vez de copiar su contenido aquí.

## Comandos

| Para | Comando |
| --- | --- |
| Abrir el juego | `python servir.py` y abrir `http://127.0.0.1:8000` |
| Pruebas de módulos y regresiones (atajo compatible) | `node pruebas.cjs` |
| Pruebas de módulos | `node --test tests/unit/*.test.mjs tests/integration/*.test.mjs` |
| Recorrido en navegador | `python tests/e2e/expedition.py` |
| Archivos sobre el límite | ver [Tamaño de archivos](#tamaño-de-archivos) |

- El recorrido en navegador necesita Playwright para Python: `python -m pip install playwright` y `python -m playwright install chromium`. Para usar Edge ya instalado: `PW_CHANNEL=msedge` (Bash) o `$env:PW_CHANNEL='msedge'` (PowerShell). Levanta su propio servidor y usa un perfil vacío: no toca partidas reales.
- No usar `python -m http.server`: en Windows puede servir `.mjs` como `text/plain` y el navegador rechaza los módulos sin mostrar el juego.

## Dónde va cada cambio

| Si el cambio trata de… | Empezar en | Prueba que lo cubre |
| --- | --- | --- |
| Coordinar guardado, carga, apertura e importación de campañas | `js/systems/save-session.mjs` | `tests/integration/save-session.test.mjs` |
| Guardar, leer o listar campañas | `js/storage/saves.mjs` | `tests/integration/saves.test.mjs` |
| Inicializar campañas y aplicar migraciones en orden | `js/systems/save-initialization.mjs` | `tests/integration/campaign-persistence-regression.test.mjs` |
| Validar importaciones, héroes, inventario e iniciativa | `js/systems/save-validation.mjs` | `tests/unit/save-validation.test.mjs` y equivalencia 3.5 |
| Migrar habilidades, talentos y estados propios de clase | `js/systems/save-class-migrations.mjs` | `tests/unit/save-migrations.test.mjs` y equivalencia 3.5 |
| Migrar equipo, encantamientos y estadísticas históricas de enemigos | `js/systems/save-equipment-migrations.mjs` | `tests/unit/save-migrations.test.mjs` y equivalencia 3.5 |
| Navegación y coordinación de vistas | `js/ui/navigation.mjs` | `tests/unit/navigation.test.mjs` y `tests/e2e/expedition.py` |
| Menú principal, modos y tutorial | `js/ui/home-menu.mjs`, `css/home-menu.css` | `tests/unit/home-menu.test.mjs`, `tests/e2e/expedition.py` |
| API de sesión, consultas y acciones del motor | `js/systems/game-session-api.mjs`, `createGame(platform)` en `js/game.mjs` | `tests/unit/game-session-api.test.mjs`, `tests/integration/game-api.test.mjs` |
| Composición del contexto de combate y delegados de clase | `js/systems/combat-context.mjs` | `tests/unit/combat-context.test.mjs`, `tests/integration/combat-equivalence.test.mjs` |
| Efectos del navegador y almacenamiento inyectado | `js/ui/browser-platform.mjs` | `tests/unit/browser-platform.test.mjs` |
| Composición y controles especializados de combate | `js/ui/battle-render-pipeline.mjs`, `battle-*-controls.mjs`, `battle-scene.mjs` | `tests/unit/battle-render-pipeline.test.mjs`, `tests/integration/combat-actions-regression.test.mjs` |
| Creador histórico sin servicios de escritorio | `js/ui/legacy-creator-view.mjs` | `tests/integration/character-campaign-regression.test.mjs` y `tests/integration/campaign-persistence-regression.test.mjs` |
| Regresiones de persistencia y progresión contra sesiones reales | `tests/helpers/combat-session.mjs`, `js/systems/game-session-api.mjs` | `tests/integration/campaign-persistence-regression.test.mjs`, `tests/integration/character-campaign-regression.test.mjs` |
| Regresiones de combate contra sesiones reales | `tests/helpers/combat-session.mjs`, `js/systems/game-session-api.mjs` | `tests/integration/combat-session.test.mjs`, `tests/integration/combat-actions-regression.test.mjs`, `tests/integration/enemy-combat-regression.test.mjs`, `tests/integration/combat-equivalence.test.mjs` |
| Archivo de campañas (crear, abrir, importar) | `js/ui/library.mjs` | `tests/unit/library.test.mjs`, `tests/e2e/expedition.py` |
| Coordinación de sesión y presentación de campañas (archivo, creador, refugio y montaje) | `js/ui/session-presentation.mjs` | `tests/unit/session-presentation.test.mjs`, `tests/e2e/expedition.py` |
| Estado mutable por instancia y proyecciones para combate, persistencia, jugador e interfaz | `js/systems/session-state.mjs` | `tests/unit/session-state.test.mjs`, `tests/integration/session-context.test.mjs` |
| Composición de tuberías, efectos y servicios de combate | `js/systems/combat-pipeline-composition.mjs`, `js/systems/combat-support-composition.mjs` | `tests/unit/system-composition.test.mjs`, `tests/integration/game-api.test.mjs` |
| Composición de vistas y eventos de personajes y refugio | `js/ui/character-view-composition.mjs`, `js/ui/camp-view-composition.mjs` | `tests/unit/system-composition.test.mjs`, `tests/integration/character-campaign-regression.test.mjs` |
| Fuente aleatoria por sesión y ejecución reproducible | `js/systems/random-source.mjs`, inyectada desde `createGame(platform)` | `tests/unit/random-source.test.mjs`, `tests/integration/deterministic-random.test.mjs` y equivalencias históricas |
| Creación de héroes por pasos | `js/ui/creator.mjs`, `js/ui/creator-steps.mjs`, `js/ui/creator-cards.mjs`, `css/creator.css`, `css/creator-steps.css` | `tests/unit/creator.test.mjs`, `tests/e2e/expedition.py` |
| Marco, paginación, cabecera y mensajes | `js/ui/shell.mjs`, `css/shell.css` | `tests/e2e/expedition.py` |
| Menú global (guardar, tema, fuente, idioma, salir) | `js/ui/menu.mjs`, `css/menu.css` | `tests/unit/menu.test.mjs`, `tests/e2e/expedition.py` |
| Turno libre, panel de acciones y tablero 2.5D de estatuas | `js/ui/battle.mjs`, `js/ui/battle-phases.mjs`, `js/ui/battle-board.mjs`, `js/ui/miniature-art.mjs` | `tests/unit/battle-phases.test.mjs`, `tests/unit/miniatures.test.mjs`, `tests/e2e/expedition.py` |
| Códice y paleta compartida de clases y unidades sin clase | `js/data/class-catalog.mjs`, `js/data/class-themes.mjs` | `tests/unit/class-themes.test.mjs`, `tests/unit/creator.test.mjs` |
| Casillas tácticas, coordenadas y eventos de selección | `js/ui/combat-tiles.mjs`, `js/ui/battle-targets.mjs` | `tests/unit/combat-board.test.mjs`, `tests/e2e/expedition.py` |
| Contornos, áreas y estados visuales sobre el tablero | `js/ui/combat-overlays.mjs`, `js/ui/combat-markers.mjs` | `tests/unit/combat-board.test.mjs` |
| Manual de campaña | `js/ui/manual.mjs` | `tests/unit/information-views.test.mjs`, `tests/e2e/expedition.py` |
| Fichas de aliados, iniciativa, información de enemigos y paneles de estado | `js/ui/unit-card.mjs`, `js/ui/combat-info.mjs`, `js/ui/combat-panels.mjs` | `tests/unit/information-views.test.mjs` |
| Catálogo de miniaturas y escenarios por capítulo | `js/data/miniatures.mjs`, `assets/arenas/` | `tests/unit/miniatures.test.mjs` |
| Qué se registra de cada acción (origen, objetivo, PS) | `js/combat/playback.mjs` | `tests/unit/playback.test.mjs` |
| Colores, espaciado y tipografía compartidos | `css/tokens.css` | — |
| Catálogos estáticos de clases, habilidades, talentos, atributos, equipo, mapas, enemigos, reliquias y objetos | `js/data/` | `tests/unit/catalog-data.test.mjs` |
| IA enemiga y decisiones tácticas | `js/systems/enemy-ai.mjs` | `tests/integration/enemy-combat-regression.test.mjs` |
| Invocaciones, objetivos, impactos y mantenimiento enemigo | `js/systems/enemy-units.mjs`, `js/systems/enemy-strikes.mjs`, `js/systems/enemy-turn-effects.mjs` | `tests/unit/enemy-support.test.mjs`, `tests/integration/combat-equivalence.test.mjs` |
| Iniciativa, rondas y composición de turnos de las clases | `js/systems/combat-turns.mjs` | `tests/unit/combat-turn-cycle.test.mjs`, `tests/integration/game-api.test.mjs`, `tests/integration/enemy-combat-regression.test.mjs` |
| Preparación de encuentros, reinicios y generación inicial de enemigos | `js/systems/combat-encounter.mjs` | `tests/unit/combat-encounter.test.mjs`, `tests/integration/game-api.test.mjs`, `tests/integration/enemy-combat-regression.test.mjs` |
| Resolución de encuentros, limpieza de invocaciones y entrega de recompensas | `js/systems/combat-outcome.mjs` | `tests/unit/combat-outcome.test.mjs`, `tests/integration/game-api.test.mjs`, `tests/integration/character-campaign-regression.test.mjs` |
| Daño, defensas y protección | `js/systems/combat-damage.mjs` | `tests/integration/combat-equivalence.test.mjs` |
| Curación y recuperación de PS | `js/systems/combat-healing.mjs` | `tests/integration/combat-equivalence.test.mjs` |
| Daño periódico, quemaduras, veneno y hemorragias | `js/systems/combat-periodic.mjs` | `tests/integration/combat-equivalence.test.mjs` |
| Estados, cargas y ciclo de efectos | `js/systems/combat-status.mjs` | `tests/integration/combat-equivalence.test.mjs` y `tests/unit/combat-effects.test.mjs` |
| Purga, disipación y opciones de eliminación | `js/systems/combat-dispel.mjs` | `tests/integration/combat-equivalence.test.mjs` y `tests/unit/combat-effects.test.mjs` |
| Atributos y estadísticas de jugadores | `js/systems/player-attributes.mjs`, `js/systems/player-stats.mjs` | `tests/integration/character-model.test.mjs`, `tests/integration/combat-actions-regression.test.mjs` |
| Consultas de combate: acciones disponibles, alcance, rutas, objetivos y acciones reservadas | `js/systems/combat-query-pipeline.mjs`, `js/systems/combat-query-layers.mjs` | `tests/unit/combat-query-pipeline.test.mjs`, equivalencia 7.2 |
| Operaciones de combate: acciones personales y despacho base de habilidades avanzadas | `js/systems/combat-personal-actions.mjs`, `js/systems/combat-action-resolution.mjs` | `tests/unit/combat-personal-actions.test.mjs`, `tests/unit/combat-action-resolution.test.mjs`, `tests/unit/combat-action-pipeline.test.mjs`, `tests/integration/combat-actions-regression.test.mjs` |
| Repertorio, rangos, reserva y coste de habilidades | `js/systems/character-learning.mjs` | `tests/unit/character-rules.test.mjs`, `tests/integration/character-model.test.mjs` |
| Metadatos de aprendizaje, familias y especializaciones | `js/data/character-rule-definitions.mjs` | `tests/integration/character-model.test.mjs` |
| Requisitos de talentos y especializaciones | `js/systems/character-talents.mjs` | Las mismas pruebas de reglas de personajes y equivalencia |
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
| Dispositivos, pulsos, robots, equipo, encantamientos y Sobremarcha del encantador | `js/systems/enchanter-*.mjs` vía `aura-combat.mjs` | `tests/unit/aura-combat.test.mjs`, `tests/integration/combat-actions-regression.test.mjs` |
| Radiancia: habilidades, sacrificio, maestría, sufrimiento, Herbal y control | `js/systems/radiance-*.mjs` vía `radiance-combat.mjs` | `tests/unit/radiance-combat.test.mjs`, `tests/integration/game-api.test.mjs` |
| Barión: escuelas, riesgo, familiares y Tempestad | `js/systems/baryon-*.mjs` vía `baryon-combat.mjs` | `tests/unit/baryon-combat.test.mjs`, `tests/integration/game-api.test.mjs`, `tests/integration/enemy-combat-regression.test.mjs` |
| Éter: técnicas, escudos, Resonancia, nigromancia, Senda y Entumecimiento | `js/systems/ether-*.mjs` vía `ether-combat.mjs` | `tests/unit/ether-combat.test.mjs`, `tests/integration/game-api.test.mjs`, `tests/integration/combat-equivalence.test.mjs` |
| Arcano: técnicas, proyectiles, críticos, control, turnos y Desvanecimiento | `js/systems/arcane-*.mjs` vía `arcane-combat.mjs` | `tests/unit/arcane-combat.test.mjs`, `tests/integration/game-api.test.mjs`, `tests/integration/combat-actions-regression.test.mjs` |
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

- **`pruebas.cjs` es un lanzador compatible de las pruebas de módulos.** Las pruebas importan los módulos de producción. No evaluar el código fuente del motor con `new Function` ni eliminar sus imports; usar módulos de dominio o una sesión real aislada mediante `tests/helpers/combat-session.mjs`. El acceso interno de integración es transitorio y no amplía la API pública.
- **Los servicios de interfaz, almacenamiento y reproducción llegan al motor mediante `startApp(services, platform)`** desde `js/main.mjs`. Cada instancia mantiene su propia sesión; la plataforma inyecta los efectos externos. La composición visual heredada consulta el contexto vigente y conserva todavía algunos efectos de las reglas previos al render. Los sistemas de dominio pueden importarse directamente desde `js/systems/`. En las pruebas heredadas los servicios visuales pueden estar ausentes; su uso debe tolerarlo (`desktop?.…`). Los sistemas de dominio no deben depender del DOM ni de los servicios visuales.
- **Algunas pruebas de integración usan un DOM simulado.** Que pasen no demuestra que el navegador cargue los módulos: tras cambiar imports o `index.html`, ejecutar también el recorrido en navegador.
- **No añadir redefiniciones encadenadas** (`const anterior = render; render = function () { anterior(); … }`) a `setup`, `render`, `endTurn`, `damage` ni similares. El motor ya acumula cientos y el orden en que se aplican es parte de su comportamiento. Tampoco añadir identificadores con sufijo de versión (`algo51`, `algo62`).
- **Los índices de armas y armaduras y las claves de habilidades, talentos y reliquias están dentro de las partidas guardadas.** No reordenar, renumerar ni borrar; añadir al final o escribir una migración con su prueba. Detalle en [docs/architecture.md](docs/architecture.md).

## Equivalencia y refactorización del motor

- Una refactorización no debe modificar las reglas, el balance ni el formato de las partidas sin autorización explícita.
- Mantener las pruebas deterministas de equivalencia existentes. Cuando se extraiga una responsabilidad nueva, comparar estados, resultados y secuencia de números aleatorios con la versión anterior.
- No actualizar hashes esperados simplemente para ocultar una regresión. Cualquier cambio intencional de comportamiento debe justificarse y probarse.
- Fase 3.1: 708 estados y 6411 tiradas idénticas a la fase 2.8.
- Fase 3.2: 1101 estados y 5331 tiradas idénticas a la fase 3.1.
- Fase 3.3: 2980 estados y 40 tiradas idénticas a la fase 3.2.
- Fase 3.4: 1193 estados idénticos a la fase 3.3, sin tiradas en los escenarios específicos de efectos.
- Fase 3.5: 1522 estados y 692 tiradas idénticas a la fase 3.4.
- Fase 4.1: navegación y coordinación de vistas separadas; 26 pruebas de módulos aprobadas, recorrido E2E correcto y huellas de equivalencia anteriores sin cambios.
- Fase 5.1: la equivalencia por la API real conserva 37 entradas de objetivos/acciones/estados, 26 tiradas y todos los registros de guardado de la fase 4.6.
- Fase 5.2: 97 entradas de objetivos/acciones/estados, 32 tiradas y huellas de estado, azar y guardados idénticas a la fase 5.1 en un combate de bárbaro y encantador.
- Fase 5.3: 87 entradas de objetivos/acciones/estados, 27 tiradas y huellas de estado, azar y guardados idénticas a la fase 5.2 en un combate de Radiancia.
- Fase 5.4: 334 entradas de objetivos/acciones/estados, 168 tiradas y huellas de estado, azar y guardados idénticas a la fase 5.3 en siete combates de Barión.
- Fase 5.5: 114 entradas de objetivos/acciones/estados, 77 tiradas y huellas de estado, azar y guardados idénticas a la fase 5.4 en tres combates de Éter.
- Fase 5.6: 137 entradas de objetivos/acciones/estados, 88 tiradas y huellas de estado, azar y guardados idénticas a la fase 5.5 en cinco combates de Arcano.
- Fase 5.7: 137 entradas de acciones/objetivos/estados, 63 tiradas y huellas idénticas a 5.6 en tres combates de Eco.
- Fase 6.1: 12 estados antes/después de turnos, 40 tiradas y huellas de estado, guardados y orden de actores idénticas a 5.7.
- Fase 6.2: 10 instantáneas de preparación de los cinco mapas, 162 tiradas y huellas idénticas de estado, azar, guardados y actores a 6.1.
- Fase 6.3: 8 instantáneas de victoria, derrota, práctica y cierre de campaña, 20 tiradas y huellas idénticas de estado, azar y guardados a 6.2.
- Fase 6.4: 23 estados y 97 tiradas de maestrías, impactos, invocaciones y dispositivos enemigos idénticos a 6.3.
- Fase 6.5: 12 entradas de estados, navegación y objetivos, 31 tiradas y huellas idénticas de estado, azar y guardados a 6.4 en dos sesiones.
- Fase 6.6: 13 entradas de estados de reliquias, 1 tirada y huellas idénticas a 6.5 de estado, azar y guardados.
- Fase 6.7: 31 entradas, 2 tiradas y huellas idénticas a 6.6 de estado, azar y guardados. Las cinco cadenas de acciones se componen una vez por sesión en orden histórico.
- Fase 6.8: 825 consultas de definición y descripción, huellas idénticas a 6.7 de textos y estados y ninguna tirada. Las dos cadenas se componen una vez por sesión.
- Fase 7.1: 150 casos de repertorio, rangos, talentos y equipo con huella idéntica a 6.8 y sin tiradas.
- Fase 7.2: 63 escenarios de consultas de combate, resultados y estados idénticos a 7.1 sin tiradas.
- Fase 7.3: descanso, reparación, recogida de munición y despacho base de habilidades avanzadas delegados a operaciones de combate; se conservan las capas de clase y reliquias.
- Fase 8.5: todas las regresiones importan módulos reales; 453 pruebas aprobadas y equivalencias históricas conservadas. `pruebas.cjs` es un lanzador, no evalúa código fuente.
- La reproducción visual observa el combate ya resuelto. Pausar, avanzar u omitir una animación no debe alterar el estado jugable ni consumir azar adicional.
- En Windows, si `python` no está disponible en PATH, se puede utilizar el lanzador `py` para ejecutar el servidor y las pruebas E2E.

## Guardado local (etapa actual)

- Claves de `localStorage`: `tq:campaign:<id>` guarda cada campaña junto con su portada en un único registro (la biblioteca se deriva de esos registros, sin índice aparte) y `tq-cazal-v5` es el guardado anterior a la biblioteca, que se copia una vez y **nunca se borra**.
- Toda lectura y escritura de campañas pasa por `SaveRepository`. `js/main.mjs` inyecta el repositorio de la biblioteca y `save-session.mjs` coordina la sesión. El motor solo inyecta el acceso al almacenamiento heredado cuando no hay servicios, como en las pruebas de sesión con almacenamiento en memoria.
- Los guardados pertenecen al navegador y al origen, puerto incluido. Cambiar de puerto parece «perder» las partidas: usar siempre el de `servir.py` y, para mover una partida, exportar e importar su JSON.
- Las pruebas usan almacenamiento en memoria o un perfil vacío, con datos ficticios. No leer, modificar ni borrar partidas reales del usuario.
- Un cambio en la forma del estado guardado necesita migración en la carga, validación en la importación y una prueba con un guardado de la forma anterior.

## Cómo entregar un cambio

1. **Ubicar.** Buscar la fila en «Dónde va cada cambio» e identificar una entrada, la regla que decide y su efecto observable.
2. **Fijar el comportamiento.** Escribir primero la prueba: una por regla nueva y una regresión por fallo corregido. Probar resultados (estado, PS, lo que se guardó), no el HTML generado. Fijar azar y reloj cuando el escenario dependa de ellos.
3. **Cambiar lo mínimo.** Un cambio por entrega: no mezclar una extracción de código con una regla nueva ni con un rediseño.
4. **Verificar.** Ejecutar las tres suites y la comprobación de tamaño. Para interfaz, revisar además móvil vertical, apaisado y escritorio; foco con teclado; estados vacío y de error; y que no haya scroll **ni controles recortados**.
5. **Actualizar el mapa.** Tabla de este documento, [docs/architecture.md](docs/architecture.md) y [guia_visual.md](guia_visual.md) si cambian módulos, dueños de reglas o patrones visuales.
6. **Informar con exactitud.** Decir qué se ejecutó y qué no. Lo comprobado solo en emulación (teclado virtual, áreas seguras, zoom nativo) se declara pendiente de dispositivo real.
7. **No hacer commit, tag ni push** sin autorización explícita. Dejar los cambios en el árbol de trabajo y resumir qué cambió.

## Fase 9.4 — Aleatoriedad por sesión y motor sin DOM

`createGame(platform)` acepta `platform.random` como fuente aleatoria o
`platform.randomSeed` como semilla numérica o textual. Sin ambas opciones,
la sesión delega dinámicamente en `Math.random`, conservando el comportamiento
heredado. La secuencia sembrada vive dentro de la sesión y no se guarda en la
campaña.

Los sorteos de enemigos, Barión, reliquias, recompensas y rasgos reciben la
fuente de la sesión en sus operaciones. No se cambia el orden de sus llamadas.
`createGame` puede construirse y consultarse sin `document` si no se monta una
interfaz; los efectos visuales siguen llegando por la plataforma al montar.

Verificación de la fase: 472 pruebas aprobadas; equivalencias históricas sin
cambios; E2E y límite de líneas aprobados.

## Trabajo pendiente priorizado

Quitar cada punto de la lista en la entrega que lo resuelva.

1. **Dos pestañas pueden sobrescribirse la misma campaña.** Guardar una revisión por campaña y, si cambió desde que se abrió, ofrecer recargar o guardar como copia.
2. **Sin espacio para guardar no se puede volver al Archivo.** Ofrecer reintentar, exportar copia o salir sin guardar.
3. **Validar en un móvil físico** teclado virtual, áreas seguras y zoom al 200 %.

## Mantener este documento

Añadir una regla solo cuando evite un error que ya ocurrió o que es fácil cometer, y explicar su motivo en una línea. Retirar las que dejen de aplicar. Si una sección crece, moverla a `docs/` y dejar aquí el enlace.
