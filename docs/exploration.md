# Exploración libre y combate sobre el mismo escenario

`explore.html` permite recorrer en tiempo real los escenarios registrados, hablar, investigar y combatir sin cambiar de mapa. Crear contenido consiste en editar JSON; no hace falta tocar el motor. El formato base de los mapas está en [scenarios-3d.md](scenarios-3d.md).

## Cómo se reparte el trabajo

| Módulo | Responsabilidad |
| --- | --- |
| `js/exploration/state.mjs` | Estado lógico versionado: participantes, posiciones, progreso y retorno del combate. Sin Three.js. |
| `js/exploration/{conditions,story}.mjs` | Condiciones, efectos, diálogos, descubrimientos y accesos. |
| `js/exploration/{deployment,encounter}.mjs` | Posiciones continuas a casillas y secuencia del encuentro. |
| `js/exploration/{combat-overlay,combat-host}.mjs`, `explore-combat.html` | Motor y vista de combate existentes, superpuestos al explorador. |
| `js/exploration/{campaign,adventure-store}.mjs` | Reglas de avance, desenlace y bajas leídas de la campaña; guardado de la exploración. |
| `js/exploration/{path,pointer}.mjs` | Rutas, sitios libres y gestos sobre el escenario. |
| `js/exploration/results-panel.mjs` | Resultados del combate, leídos de la partida guardada. |
| `js/exploration/{campaign-session,manage-host}.mjs`, `manage.html` | Motor y vistas de la campaña para gestionar al grupo y comerciar. |
| `js/campaign/` | Botín, reparto entre jugadores, decisiones pendientes, descanso y acciones de entrada. |
| `js/ui/{manage-panel,manage-inventory}.mjs` | Panel de personajes e inventario. |
| `js/exploration/{party-actors,scene-overlay,dialogue-box}.mjs` | Figuras, seguimiento, marcadores, cuadrícula y diálogo. |
| `js/exploration/events.mjs` | Contrato de sonido y ambientación. |
| `js/scenarios3d/{exploration,explore-app}.mjs` | Bucle, controles, cámara y página. |
| `js/scenarios3d/exploration-render-clock.mjs` | Cadencia de dibujo separada de las posiciones y la lógica; pausa del fondo bajo paneles y movimiento reducido. |

## Cadencia del escenario

La exploración sigue actualizando sus posiciones, entrada y estado compartido aunque el dibujo esté suspendido. La gestión de personajes y el comercio ocupan toda la pantalla y no dibujan el mapa que queda debajo. Con el resultado modal abierto se conserva un fotograma del fondo, que solo se redibuja si cambia la vista (por ejemplo, al redimensionar). Al cerrar los paneles se vuelve a dibujar sin recuperar el tiempo oculto.

Con la preferencia del dispositivo de movimiento reducido, el ambiente comienza en calidad reducida tanto en individual como en multijugador. Las figuras quietas se dibujan como máximo una vez cada 250 ms, salvo cambios de cámara o de vista; mientras caminan o corren se conserva la cadencia normal. Las animaciones, partículas y marcadores se actualizan con el reloj de dibujo; la lógica, la red y la velocidad de movimiento no dependen de esta limitación.

## Crear un escenario explorable

1. Crear `assets/scenarios/mi-mapa.json` (desde `map-editor.html` o a mano) con al menos un punto en `spawns`.
2. Registrarlo en `assets/scenarios/registry.json`:

```json
"mi-mapa": { "label": "Mi mapa", "file": "mi-mapa.json", "category": "cazal", "modes": ["exploration"] }
```

3. Comprobar con `node scripts/scenarios/validate.mjs` y abrir `explore.html?map=mi-mapa`.

Las paredes, edificios y objetos sólidos (`solid`) bloquean el paso; `colliders` añade barreras invisibles. Los objetos con `occludes` se atenúan cuando tapan al personaje y los techos se ocultan.

## Definir un NPC

```json
"npcs": [
  { "id": "guarda", "name": "Guarda", "preset": "herrero_cazal", "x": 2, "z": -1, "rotation": 90,
    "interaction": "hablar-guarda" }
]
```

`preset` es una apariencia del sistema modular (`herrero_cazal` o `exploradora_alba`) y el NPC reposa con la animación `idle`. Su papel lo determina el `kind` de la interacción enlazada.

## Diálogos e interacciones

```json
"interactions": [
  { "id": "hablar-guarda", "x": 2, "z": -0.6, "radius": 1.3, "prompt": "Hablar con el guarda",
    "title": "Guarda", "kind": "conversation", "text": "«Alto.»",
    "nodes": [
      { "id": "saludo", "text": "«¿Qué queréis?»", "options": [
        { "text": "Trabajo.", "next": "encargo", "requires": ["!quest:ronda:accepted"],
          "effects": ["quest:ronda:accepted"] },
        { "text": "Ya está hecho.", "requires": ["encounter:patio"], "effects": ["quest:ronda:done"] },
        { "text": "Nada." } ] },
      { "id": "encargo", "text": "«Revisad el patio.»", "options": [ { "text": "Vale." } ] }
    ] }
]
```

- El diálogo empieza en el primer `nodes`. Una opción sin `next` lo cierra; `encounter` inicia un combate.
- Sin `nodes`, se muestra `text`.
- `kind`: `conversation`, `merchant`, `quest`, `chest`, `door`, `pickup`, `examine`, `clue`, `hidden`, `encounter`, `rest`. `merchant` ofrece la tienda de la campaña y `rest` el descanso, solo en ese lugar. Cofres y misiones no tienen recompensas: son contratos.
- `pickup` añade su `id` a los objetos y desaparece.
- `scope`: `shared` (por defecto) o `individual` (cada participante la resuelve por separado).

| Condición (`requires`, todas; `!` niega) | Efecto (`effects`) |
| --- | --- |
| `flag:x` | `set:x` |
| `item:x` | `give:x` |
| `encounter:x` | — |
| `quest:x:accepted`, `quest:x:done` | `quest:x:accepted`, `quest:x:done` |
| — | `unlock:mapa/transicion` |

`ready:<misión>` se cumple cuando la misión está aceptada y su objetivo (en `js/data/quests.mjs`) completo.

## Conectar dos escenarios

```json
"transitions": [
  { "id": "puerta-patio", "x": 0, "z": -5, "radius": 1, "prompt": "Salir al patio",
    "target": "patio", "spawn": "desde-sala", "requires": ["item:llave"], "lockedText": "Está cerrada." }
]
```

El mapa `patio` debe tener el spawn `desde-sala` (con su orientación en `rotation`) y, para volver, otra transición hacia este. Sin `target`, el acceso muestra `lockedText`. Solo se carga el escenario actual; el anterior se descarga.

## Colocar un objeto oculto

Añadir `"hidden": true` a una interacción. Se revela cuando un personaje se acerca a `radius`. Un encuentro `hidden` con `encounter` se activa solo al acercarse.

## Definir un encuentro y asociar su región de combate

```json
"combat": {
  "region": { "x": -5, "z": -5, "columns": 10, "rows": 10 },
  "obstacles": [ { "column": 4, "row": 4, "kind": "crate" } ],
  "obstacleKind": "crate",
  "keepScenery": true
},
"encounters": [ { "id": "patio", "title": "Ronda del patio", "stage": 0 } ],
"interactions": [
  { "id": "ronda", "x": 1, "z": 1, "radius": 1.3, "prompt": "Plantar cara", "title": "Intrusos",
    "kind": "encounter", "encounter": "patio", "text": "Algo se mueve.", "hidden": true }
]
```

- La región mide 10 × 10, es llana, sin agua y cabe en el mapa. Para una región alternativa, declararla en `combatRegions` y poner su `id` en `encounters[].region`.
- `obstacles` son las paredes que aplica el motor. **Declarar cada casilla cuyo centro esté ocupado por un objeto sólido**: la geometría no bloquea en combate.
- `keepScenery: true` dibuja el decorado sólido que no tapa casillas libres en lugar de sustituirlo por una pieza genérica.
- `stage` (0–4) elige la plantilla de enemigos del capítulo; el número sigue la regla del motor según el tamaño del grupo.
- Se puede activar con una interacción `encounter` (con un NPC enlazado, es un enemigo que se encara) o con una opción de diálogo.

### Conversión a casillas

`planDeployment` es determinista y no usa azar: cada participante va a la casilla libre más cercana a su posición (`describeBattle`), dejando al menos 4 pasos hasta los enemigos. Los enemigos usan los `spawns` de bando `enemy` de la región o las posiciones por defecto. Si algo no se cumple, se muestra el motivo y la exploración no cambia. Tras vencer, cada superviviente queda en el punto libre más cercano a su última casilla, sin pisar a otro; tras una derrota el grupo vuelve a donde estaba. Solo la victoria marca el encuentro como superado.

El motor decide turnos e iniciativa: un enemigo con más agilidad puede actuar antes que el grupo.

## Crear una campaña pequeña

1. Dibujar o reutilizar dos o tres mapas y registrarlos.
2. Conectarlos con `transitions`.
3. Poner un NPC que dé el encargo (`quest:<id>:accepted`).
4. Repartir pistas (`give:`/`set:`), algunas ocultas.
5. Condicionar respuestas y puertas con `requires`.
6. Definir un encuentro y que el NPC cierre la misión con `requires: ["encounter:<id>"]`.

`alveric-office.json` y `cazal-streets.json` son el ejemplo completo y provisional. Para empezar en otro mapa, usar `?map=<id>`.

## Movimiento

- Pulsar el suelo traza una ruta que rodea los obstáculos. Pulsar cerca de un objeto, persona o puerta, además, lo usa al llegar.
- Los acompañantes siguen en fila, rodean obstáculos y se separan si se pisan.
- En táctil, la palanca regula la velocidad (a fondo, correr), un toque fija destino y dos dedos acercan o alejan.

## Entrada desde el menú

«En solitario → Campaña» abre el archivo; crear (con el creador completo), continuar o importar lleva a `explore.html?group=<ranura>`, que empieza en la oficina de Alveric o recupera escenario y posición. El refugio clásico se conserva para el futuro modo infinito en `index.html?modo=expedicion` (ahí una derrota aún admite reintento). Un combate empezado en ese refugio y sin terminar se retoma en él, y una expedición clásica sin exploración que ya haya superado el capítulo II sigue en el refugio: los escenarios no tienen los capítulos III en adelante. En línea, «Campaña» abre la sala cooperativa.

## Campaña y combate

El combate iniciado al explorar **es** un combate de la campaña local: usa el motor y sus reglas de vida, recursos, consumibles, experiencia y recompensas, y guarda en el mismo registro `tq:campaign:<id>`.

- `encounters[].stage` debe ser el capítulo pendiente de la campaña. Si ya se superó (también desde el refugio), el encuentro se anota como hecho sin repetir recompensas; si aún no toca, no empieza.
- Las decisiones de progresión pendientes no bloquean el siguiente encuentro.
- Al vencer, los caídos reviven y todo el grupo recupera el 100 % de sus PS; se limpian los estados propios del combate. Voluntad, durabilidad y rotura de armadura, munición y consumibles se arrastran (descansar en un lugar `rest` repone voluntad y armadura).
- Si cae el grupo entero, la campaña termina: se guarda como `lost`, muestra «Game Over» y ni el archivo, ni recargar, ni el servidor cooperativo permiten continuarla. El registro no se borra. Una campaña explorada que ya estuviera en `lost` cuenta como terminada.
- Recargar o salir durante un combate no lo deshace: se retoma al volver a `explore.html` o se termina desde el refugio.
- El grupo de demostración crea la campaña «Expedición de demostración» en su primer combate.

## Resultados, progresión y economía

- Al vencer no se pasa por el refugio: `#results` muestra experiencia, monedas y objetos sobre el escenario. Cada encuentro se anota una sola vez en `game.spoils`, así que recargar o volver a leer no concede nada.
- Cada victoria da 100 puntos de experiencia a cada personaje, sin dividir, y un nivel a todo el grupo. Cada tres niveles se ofrece un rasgo grupal.
- En un jugador las monedas van a un fondo común (`game.gold`) y el usuario decide quién recibe cada objeto. Lo no repartido queda en la pestaña Inventario.
- Botón «Personajes» (o **I**): selector y pestañas de equipamiento, estadísticas, habilidades, aprendizaje, talentos, rasgos, reliquias e inventario. Brilla si hay decisiones pendientes.
- No hay tienda global: se compra hablando con un comerciante del escenario.

### Contratos para el multijugador (sin red)

`js/campaign/distribution.mjs` es puro y recibe el azar: `splitCoins`/`creditWallets` (partes iguales, el resto se descarta), `tallyVotes`/`awardLoot` (un voto por jugador, sorteo uniforme solo entre empatados, sin readjudicar) y `createTraitBallot`/`voteTrait`/`resolveTraitBallot`. La interfaz actual es de un jugador y no los usa. `input-actions.mjs` traduce teclas a acciones con nombre e índice de jugador, para añadir mandos sin tocar el bucle.

## Estado, guardado y multijugador

El estado (`version: 1`) es JSON plano: posiciones, escenarios visitados (`visited`), interacciones, objetos, puertas, encuentros y combate en curso. Se guarda en `game.exploration` del registro de la campaña, en la misma escritura que las consecuencias del combate (`adventure-store.mjs`). Mientras la demostración no tiene campaña, usa `localStorage['tq:exploration:v1:demo']`; las claves por grupo de la fase 9D se leen y pasan al registro al guardar. `tq:exploration:v1` recuerda el último grupo. La importación valida el campo, que es opcional. «Reiniciar» conserva la campaña real y borra entera la de demostración. No toca Supabase.

Para una futura integración con el servidor autoritativo, las operaciones son puras y por participante: `join`, `leave`, `setConnected` (conserva la posición), `control`, `move` (posición y orientación), `travel` (el grupo cambia a la vez), `beginCombat` (participan los conectados) y `endCombat`. La presentación solo lee ese estado. No hay sincronización de red todavía.

## Eventos de sonido y ambientación

`createEventBus` emite `tq:exploration:<tipo>`: `step` (superficie, correr), `door`, `interaction`, `enter`, `leave`, `combatStart`, `combatEnd` y `ambience` (luz y efectos). No hay motor de audio en el repositorio; en la página se puede escuchar con `window.scenarioEvents.on('door', detalle => …)`. Música por escenario, situación o clase puede asociarse a partir de `enter`, `combatStart` y los participantes.

## Región semiabierta: bases

Todavía sin mapa, NPC ni interfaz; son los datos y reglas que usarán.

- **Encuentros** (`js/data/encounter-scaling.mjs`): `buildEncounter(id, party)` devuelve plantel y recompensa; se pasan como `encounter` a `beginEncounterCombat`. Los enjambres suman enemigos por personaje (3 serpientes o 5 ratas); los urbanos, un refuerzo por aliado; los jefes, sobre todo salud y resistencia.
- **Nivel**: con `extra` = nivel medio redondeado − 1, enjambres +1 PS cada 2 y +1 daño cada 4; urbanos +2 PS por nivel y +1 daño cada 3; jefes +4 PS por nivel y +1 daño cada 3. Cada jefe suma además 70 % de PS por aliado, +1 daño y +1 protección cada 2 aliados y una acción extra desde 3 personajes.
- **Piezas únicas**: se añaden al final de los catálogos, quedan fuera de tienda, creador y enemigos, y solo las usa quien las tiene en `uniqueGear`. Guantes y botas ocupan `gear.gloves` y `gear.boots`; «Destreza» es Pericia.
- **Contenedores** (`js/campaign/containers.mjs`): `searchContainer` resuelve una sola vez y guarda el resultado en `game.containers`. Con `searcher` (online) cobra ese héroe; sin él, el dinero es común y `claimContainerItem` entrega el objeto.

## Primer distrito de Cazal: mapas y definiciones

`cazal-streets` representa solo el distrito inicial. Toda la campaña de Choco transcurre en la misma metrópolis;
la escuela está en un barrio posterior. El puente caído y el accidente cortan la avenida local, no la salida de la ciudad.
El acceso `salida-region` conserva su identificador y por ahora no tiene destino jugable. Los futuros barrios e interiores
pueden registrarse como mapas independientes y enlazarse mediante transiciones con su propio punto de llegada.

`js/data/regions/cazal.mjs` declara subzonas, el enlace al siguiente distrito, comerciantes, bolsas, basureros y zonas de encuentro
de la región; las misiones están en `js/data/quests.mjs`. La geometría y los diálogos siguen en
`assets/scenarios/` (`cazal-streets`, `cazal-sewers`, `cazal-mafia-house`). Sobre cada PNJ,
`quest-indicators.mjs` decide la señal (bocadillo, `!` dorada, `?` gris o `?` dorada) e
`indicator-sprites.mjs` la dibuja, igual que las bolsas pendientes.

### Cómo se juega la región

- **Encuentros:** las zonas saltan al acercarse; los jefes (`boss`) se retan con E. No avanzan capítulos, se anotan en `exploration.encounters` y su composición queda guardada.
- **Contenedores:** se registran una vez (`game.containers`, orden `search` online). Online todo es de quien registra; en solitario el dinero va al fondo común y el objeto se asigna.
- **Puestos:** cada comerciante vende solo su especialidad y compra consumibles a mitad de precio.
- **Recompensas:** `js/campaign/rewards.mjs` entrega las de misión una vez y vende el botín rechazado.
- **Online:** cada jugador cruza puertas por su cuenta (`participant.scenario`) y puede «Señalar» (orden `ping`). Iniciar un combate reúne a todos junto a quien lo activa.
- **Paso al siguiente barrio:** exige al grupo reunido; es provisional y no pide misiones opcionales. Véase [Urbanismo y límites de Cazal](cazal-bloque-a-urbanismo.md).

## Minimapa, mapa regional y diario

Son herramientas de consulta: no mueven a nadie, no cambian la partida y no tienen estado propio de misiones. El plano es SVG, generado desde el JSON del escenario; no hay un segundo motor 3D ni mapas dibujados a mano.

| Parte | Módulo |
| --- | --- |
| Suelos, obstáculos y ventana del minimapa | `js/exploration/map-geometry.mjs` |
| Qué lugares y objetivos puede enseñar el plano | `js/exploration/map-knowledge.mjs` |
| Grupos, objetivo y progreso del diario | `js/exploration/quest-journal.mjs` |
| Misión seguida y minimapa oculto, por jugador (`tq:navigation:v1:*`) | `js/storage/navigation-preferences.mjs` |
| Dibujo, minimapa y ventana | `js/ui/map-drawing.mjs`, `minimap.mjs`, `navigation-dialog.mjs`, `css/exploration-map.css` |
| Unión con la partida individual y la cooperativa | `js/scenarios3d/navigation-hud.mjs` |

Atajos: **M** mapa regional, **J** diario, **N** ocultar el minimapa. Con la ventana abierta no se camina; un combate o los resultados la cierran. El minimapa se revisa cada 150 ms y solo se redibujan las marcas cuando algo cambia; el fondo, solo al cambiar de escenario.

Reglas de lo que se enseña:

- Solo escenarios ya visitados de la región.
- Un encargo está **disponible** cuando alguien ha hablado con quien lo hace sin aceptarlo.
- Comerciantes, descansos y accesos se marcan siempre; un acceso cerrado sale como cerrado. De las demás personas, solo quienes encargan misiones.
- Encuentros, jefes, contenedores y objetos ocultos sin descubrir no se marcan. Un objetivo aparece únicamente si su misión está aceptada y su escenario visitado.
- En cooperativo, cada compañero sale con la posición que confirma el servidor y solo en el plano del escenario donde está.

Para una región nueva: añadirla en `js/data/regions/index.mjs` y declarar sus misiones en `js/data/quests.mjs`. Una misión sin objetivo contable usa `goal` (texto) y `destination` (`{ map, transition }`).

## Provisional y pendiente

- El combate se ejecuta en un marco superpuesto, con la cámara del tablero, no la de exploración.
- El rótulo y la plantilla de enemigos provienen del capítulo `stage`; el rótulo se oculta.
- Las rutas son una aproximación sobre una rejilla de 0,4; no hay saltos ni cambios de planta con ruta.
- Los consumibles se gastan en combate; al explorar se compran y se entregan.
- El modo infinito no existe todavía; el refugio de `index.html?modo=expedicion` se conserva como su base.
- La experiencia es una cifra derivada del nivel; no hay umbrales variables.
- Dos pestañas abiertas sobre la misma campaña pueden sobrescribirse.
- Narrativa, misiones completas, sonido y red quedan para fases posteriores.
- Falta probar en un móvil físico.

## Pruebas

```
node --test tests/unit/exploration.test.mjs tests/integration/exploration-combat.test.mjs tests/integration/campaign-rewards.test.mjs
python tests/e2e/exploration.py
python tests/e2e/campaign.py
python tests/e2e/exploration_map.py
```

### Presentación de descubrimientos

`discovery-notices.mjs` compara el estado anterior con el confirmado: una visita nueva anuncia un lugar (las tres mazmorras de Cazal tienen categoría propia); una interacción oculta recién descubierta anuncia una pista o secreto. No se anuncia la niebla ordinaria, los enemigos ocultos, el contenido del botín ni una puerta secreta antes de cruzarla. El explorador común muestra las cartelas de la zona presente, tanto con `commit` individual como con `sync` online y la entrada al mapa que el servidor autorizó. El progreso compartido evita repetir cartelas al regresar o cargar una partida existente. La cola es local, de hasta cuatro cartelas de tres segundos y se limpia al cambiar de escenario, detener o restaurar. No añade campos al guardado, órdenes de red ni cambios al bucle de renderizado. Al entrar se conserva el sonido de zona existente.

La pestaña **Descubrimientos** del mapa y diario conserva los lugares visitados en el orden de visita y los nombres de pistas y secretos ya descubiertos. No presenta objetivos pendientes, cantidades totales, coordenadas de secretos ni recompensas; el botón «Ver plano» selecciona únicamente mapas conocidos de la región actual, sin mover al personaje. `discovery-journal.mjs` reutiliza la misma clasificación que las cartelas y solo devuelve datos de mapas visitados y cargados. En cooperativo se consulta el mismo progreso compartido; no añade almacenamiento, mensajes de red ni reglas de combate.
