# Escenarios 3D modulares (fases 9A–9C)

Infraestructura gráfica para mapas de exploración y, más adelante, de combate. Dos páginas independientes del juego:

| Página | Para qué |
| --- | --- |
| `explore.html` | Recorrer los escenarios (`?map=cazal-streets` para empezar en la calle). |
| `map-editor.html` | Crear, probar, importar y exportar mapas JSON. |

Si eres un agente y solo necesitas crear un mapa, empieza en la [guía para agentes](#guía-para-agentes-de-programación).

No hay reglas de campaña, inventario, guardado ni multijugador. Los mismos mapas ambientan el [combate 3D](#combate-sobre-escenarios-fase-9b). Funciona como sitio estático (GitHub Pages); Three.js llega por el mismo `importmap` de CDN que las demás forjas. En local: `python servir.py`.

## Arquitectura

`js/scenarios3d/` separa datos, geometría pura y dibujo. Solo `builder`, `view`, `actors` y las dos aplicaciones tocan Three.js o el DOM; el resto se prueba con Node.

| Módulo | Responsabilidad |
| --- | --- |
| `catalog/` | Recursos por categoría: piezas primitivas, huella de colisión, si es sólido, si tapa la vista y su luz. |
| `materials.mjs` | Materiales compartidos y ambientes de luz (`day`, `night`, `interior`). |
| `schema.mjs` | Formato de mapa, validación estricta y serialización. |
| `collision.mjs` | Colisiones, elevaciones, disparadores, ocultación y rejilla táctica. |
| `document.mjs` | Operaciones del editor con deshacer y rehacer. |
| `registry.mjs` | Lee y valida `registry.json`: mapas, categorías, ambientaciones y campañas. |
| `validator.mjs` | Revisión completa de mapas, sin navegador. |
| `prefabs.mjs`, `clipboard.mjs`, `layers.mjs`, `drafts.mjs` | Prefabs, copiar y pegar, capas y niveles, borradores locales. Puros. |
| `editor-*.mjs`, `resource-preview.mjs` | Paneles del editor (biblioteca, materiales, capas, combate, ficheros) y vista previa. |
| `ambience.mjs`, `random.mjs` | Partículas con azar propio; nunca usan el del motor de combate. |
| `builder.mjs` | Mapa → objetos 3D: geometrías y materiales compartidos, suelo instanciado y liberación. |
| `view.mjs` | Renderizador, cámaras, iluminación, niebla y partículas. Un solo mapa en memoria. |
| `actors.mjs`, `controls.mjs`, `exploration.mjs` | Personajes del sistema 3D, teclado y palanca táctil, y bucle de recorrido. |
| `explore-app.mjs`, `editor-app.mjs` | Composición de cada página. |

Reutiliza `createCharacterAssembler`, los presets de personajes, `AnimationPlaybackController` y `createAssetCache`. La escala es **1 unidad = 1 casilla**; un personaje mide 1.

## Catálogo de recursos

| Categoría | Identificadores |
| --- | --- |
| Construcción modular | `muro`, `suelo`, `techo` |
| Alcantarillado | `canal_aguas`, `rejilla_paso`, `tuberia`, `reja`, `escalera_mano` |
| Cuevas | `pared_roca`, `boca_cueva`, `suelo_roca`, `techo_roca`, `estalagmita`, `estalactita`, `roca_suelta`, `cristales`, `charco` |
| Vehículos | `automovil`, `motocicleta`, `camion`, `carroza`, `carretilla`, `carrito_supermercado` |
| Mobiliario urbano | `contenedor_basura`, `papelera`, `buzon_publico`, `buzon_vivienda`, `letrero_senal`, `fogata`, `alcantarilla` |
| Arquitectura | `casa_ladrillo`, `casa_arenisca`, `casa_madera`, `choza_madera`, `choza_hojalata`, `refugio_madera`, `cabana_rustica`, `floor_wood`, `floor_stone`, `wall`, `corner`, `column`, `door`, `window`, `stairs`, `railing`, `ceiling`, `roof`, `building` |
| Interiores | `table`, `chair`, `desk`, `bookshelf`, `wardrobe`, `bed`, `chest`, `crate`, `books`, `lamp`, `candelabrum`, `rug` |
| Industria | `chimney`, `pipe`, `boiler`, `furnace`, `grate`, `duct`, `machine`, `barrel`, `container`, `street_lantern`, `brazier`, `bridge` |
| Naturaleza | `tree`, `bush`, `grass_tuft`, `boulder`, `flowers`, `dirt_patch`, `sand_patch`, `water_pool`, `arbol_muerto`, `flor_marchita` |
| Ambientaciones | `blackboard`, `school_desk`, `ship_hull`, `mast`, `planks`, `palm`, `cactus`, `ruin_wall`, `market_stall`, `cave_rock` |

Cada recurso se genera a partir de `[ancho, alto, fondo]`, así que `size` cambia sus proporciones (un `building` añade plantas y ventanas), `scale` lo agranda entero y `colors` sustituye el color de un material solo en esa pieza.

### Variantes

Algunos recursos declaran ajustes propios. En el editor aparecen como selectores al seleccionar la pieza y en el JSON van en `options`; lo que no se indique toma el primer valor. `size`, `scale`, `colors` y `finishes` siguen funcionando.

| Recurso | `options` |
| --- | --- |
| `automovil`, `motocicleta` | `condition`: `cuidado`, `oxidado` |
| `camion` | `condition`; `cargo`: `cerrada`, `abierta` |
| `carroza` | `horses`: `1`, `2`, `4`; `coat`: `castano`, `negro`, `blanco`, `gris` |
| `carretilla` | `load`: `vacia`, `arena` |
| Casas, chozas, refugio y cabaña | `condition`: `cuidada`, `desgastada`, `ruinosa` |
| `contenedor_basura` | `lid`: `cerrado`, `abierto` |
| `papelera` | `model`: `papelera`, `cubo` |
| `letrero_senal` | `model`: `placa`, `flecha`, `cruce` |
| `fogata` | `state`: `encendida` (da luz), `apagada` |
| `alcantarilla` | `state`: `cerrada` (se pisa), `entreabierta`, `abierta` (cortan el paso) |
| `tree` | `shape`: `pino`, `frondoso`, `cipres`, `joven` |
| `arbol_muerto` | `shape`: `ramificado`, `partido`, `tocon` |
| `flowers` | `color`: `rosa`, `rojo`, `amarillo`, `azul`, `blanco`, `violeta`, `mixto` |
| `flor_marchita` | `state`: `marchitas`, `muertas` |
| `muro` | `material`: `ladrillo`, `piedra`, `hormigon`, `arenisca`, `madera`, `chapa`, `rustico`; `state`: `habitada`, `deteriorada`, `abandonada`; `opening`: `ninguno`, `puerta` (se cruza), `ventana` |
| `suelo`, `techo` | `material` y `state`, como `muro` |
| `canal_aguas` | `water`: `aguas` (corta el paso), `seco`, `inundado` (vadeable) |
| `tuberia` | `form`: `recta`, `codo`, `desague` |
| `reja` | `gate`: `cerrada`, `abierta` |
| `pared_roca`, `suelo_roca`, `techo_roca`, `estalagmita`, `estalactita` | `tone`: `gris`, `ocre`, `oscura` |
| `boca_cueva` | `opening`: `media`, `pequena`, `grande`; `tone` |
| `roca_suelta` | `shape`: `canto`, `guijarros` (se pisan), `penasco`; `tone` |
| `cristales` | `form`: `racimo`, `veta`, `geoda`; `color`: `azul`, `violeta`, `verde` (dan luz de ese color) |
| `charco` | `form`: `charco`, `corriente` |

```json
{ "id": "tiro", "type": "carroza", "x": 0, "z": 0, "options": { "horses": "4", "coat": "negro" } }
```

**Reutilizado:** `tree` y `flowers` se amplían con variantes (su aspecto por defecto no cambia), y los nuevos recursos usan las mismas primitivas, materiales, colisiones y huellas. **Limitaciones:** son decorado estático (no se conducen, montan ni animan); las casas exteriores no tienen interior (se construye con `muro`, `suelo` y `techo`); los caballos de la carroza son figuras propias de primitivas, no el modelo animado de la Forja; los letreros no llevan texto; la alcantarilla abierta dibuja la boca sobre el suelo, sin excavarlo.

### Interiores, alcantarillado y cuevas

Se montan con piezas sueltas o con los prefabs de `prefabs.json`:

- `alcantarilla-recta`, `-curva`, `-bifurcacion`, `-cruce` (módulos de 4 × 4 que se giran) y `alcantarilla-camara` (8 × 8). Al unirlos, las pasarelas quedan a los lados del canal y se cruza por la rejilla central.
- `cueva-tunel-estrecho`, `cueva-tunel-amplio` y `cueva-caverna` (10 × 10); las entradas se hacen con `boca_cueva`.
- `habitacion-modular` y `pasillo-modular`. El material y el estado se cambian pieza a pieza.

Muros, paredes rocosas, techos y estalactitas ocultan lo que tapan con el mismo desvanecido que el resto del escenario. Iluminan los cristales, las fogatas y las luces que ya existían; un mapa admite 14 luces.

Mapas de demostración (solo exploración): `alcantarillado`, `cueva-natural`, `vivienda` y `asentamiento-improvisado`.

**Presentación de interiores:** `interior-pilot/` aplica acabados procedurales de color, relieve y rugosidad a la oficina, el almacén, el edificio del mafioso, la vivienda y el aula. Combate reutiliza el mismo acabado para las ubicaciones compartidas, y el sistema también viste las arenas del interior genérico y la fundición. Los recursos se comparten durante la escena y se liberan al salir; el arte no altera las huellas ni se aplica en el editor. «Reducido» atenúa la luz proyectada por ventanas y «Sin efectos» la oculta.

**Animales y habitantes:** caballos, ratas, ratones, serpientes, la cobra y los pueblos de la Forja (duendes, enanos, hadas, gente rata e indigentes) se colocan como PNJ desde el selector del editor o en `npcs` del JSON.

**Reutilizado:** primitivas, huellas, desvanecido, luces, prefabs, exploración y los ensambladores de la Forja; `column`, `bed`, `table` y demás mobiliario en los mapas.

**Limitaciones:**

- Las alturas son planas: no hay desniveles, pasos elevados ni escaleras que suban; la escalera vertical es decorado y no cambia de mapa.
- Las cuevas y alcantarillas no excavan el suelo: canales y charcos se dibujan sobre él.
- Los techos son piezas opcionales; los mapas de demostración no los usan, para ver el interior.
- El editor marca los PNJ con un indicador; el modelo se ve al explorar, en reposo, sin moverse ni combatir.
- Un PNJ ocupa lo mismo sea cual sea su tamaño: un caballo se atraviesa en parte.
- Los muros en estado `abandonada` se rompen por arriba, pero siguen cortando el paso.

### Añadir recursos gráficos

- **Variantes:** la opción `variants` de `resource` declara los ajustes; `parts`, `footprint` y `light` los reciben como segundo argumento (`light`, como único).
- **Pieza nueva:** `resource(etiqueta, categoría, tamaño, piezas, opciones)` en un fichero de `catalog/` (si el fichero es nuevo, súmalo en `catalog/index.mjs`). Opciones: `solid`, `occludes`, `footprint` (rectángulos `[x, z, ancho, fondo]` locales) y `light`. Las piezas usan `box`, `cylinder`, `cone` y `rock` de `parts.mjs` y materiales de `materials.mjs`; el fondo debe escalar con `size`.
- **Material base:** una entrada en `materials.mjs`. Para un solo mapa basta un material propio (`materials`).
- **Modelo externo:** ver [modelos externos](#modelos-externos).

## Formato JSON de mapas

El origen está en el centro del mapa; `x` crece hacia el este y `z` hacia el sur. Los giros van en grados. Se rechazan campos desconocidos, identificadores repetidos, recursos inexistentes y archivos de más de 1 MB. Solo son obligatorios `version`, `id`, `name`, `size` y `spawns`.

```json
{
  "version": 1, "id": "patio", "name": "Patio", "size": { "width": 12, "depth": 10 }, "ground": "cobble",
  "terrain": [{ "type": "stone", "x": 4, "z": 0, "width": 2, "depth": 4, "elevation": 0.3 }],
  "objects": [{ "id": "caja-1", "type": "crate", "x": 1, "z": 1, "rotation": 45, "scale": 1.5,
                "colors": { "wood": "#335577" }, "solid": true }],
  "colliders": [{ "id": "borde", "x": -5, "z": 0, "width": 0.5, "depth": 4 }],
  "spawns": [{ "id": "entrada", "x": 0, "z": 3, "rotation": 180 }],
  "npcs": [{ "id": "vigia", "name": "Vigía", "preset": "herrero_cazal", "x": -2, "z": 0, "interaction": "saludo" }],
  "interactions": [{ "id": "saludo", "x": -2, "z": 0.3, "radius": 1.2, "prompt": "Hablar", "title": "Vigía", "text": "Hola." }],
  "transitions": [{ "id": "salida", "x": 0, "z": -4, "radius": 1, "prompt": "Salir",
                    "target": "cazal-streets", "spawn": "plaza" }],
  "combatZones": [{ "id": "centro", "x": 0, "z": 0, "width": 6, "depth": 4 }],
  "lighting": { "time": "night", "ambient": "#8a86a8", "ambientIntensity": 1 },
  "atmosphere": { "effects": ["fog", "ash"], "fogNear": 38, "fogFar": 68 }
}
```

- La apariencia (`type`, `size`, `scale`, `colors`) es independiente de la colisión (`solid`, `colliders`) y de la interacción (`interactions`, `transitions`).
- `terrain`: el último rectángulo declarado manda. El agua bloquea el paso y los desniveles de más de 0,35 también.
- Un objeto con `y` de 1,1 o más no bloquea el paso. `occludes` controla si se atenúa al tapar al héroe y `light: false` apaga su luz. Se encienden como máximo 14 luces puntuales.
- `atmosphere.effects`: `smoke`, `fog`, `rain`, `ash`. La niebla se mide desde la cámara isométrica, que está a 40 unidades.
- `materials`: hasta 48 materiales propios, `{ "base": "wood", "color": "#6e2f1f", "roughness": 0.4, "metalness": 0, "opacity": 1, "emissive": "#000000" }`. Una pieza los usa con `"finishes": { "wood": "caoba" }` (material de la pieza → material propio).
- `layers`: `{ "id", "name", "hidden"?, "locked"? }`; la pieza indica `"layer"`. Solo afectan a la edición: al probar, explorar o combatir se ve todo. Solo organizan objetos, no marcadores ni suelo.
- `levels` (`{ "id", "name", "elevation" }`, para plantas y alturas) y `connections` (`{ "id", "kind", "from", "to", "x", "z" }`, con `kind` `stairs`, `ladder`, `ramp`, `elevator` o `portal`) son **metadatos**: no cambian el movimiento ni las reglas. Una pieza indica su planta con `"level"`.
- `pois`: `{ "id", "x", "z", "kind", "label", "radius"?, "rotation"?, "ref"? }` con `kind` `door`, `chest`, `merchant`, `hidden`, `enemy_spawn`, `encounter` o `quest`. Declarativos: ningún motor los ejecuta. NPC, apariciones de jugadores, objetos interactivos y transiciones tienen su propia lista.
- `group` une piezas que el editor selecciona juntas.
- Para que paredes y techos no oculten a los personajes, `"occludes": true` los desvanece al tapar (casilla «Se desvanece si tapa»).
- Una transición sin `target` anuncia un acceso futuro. `interactions[].hidden` marca un objeto escondido; hoy es solo informativo.

## Crear un mapa desde el editor

1. Abre `map-editor.html` y elige «Mapa nuevo» o un escenario registrado. Ajusta nombre, **identificador**, tamaño, suelo, luz o «Aplicar ambientación».
2. Elige herramienta: colocar recurso (con búsqueda y vista previa), pintar suelo, colisión, apariciones, NPC, interacción, transición, punto de interés, prefab, combate. Las áreas se arrastran; lo demás es un clic. «Paso» configura el ajuste; sin «Ajustar» la colocación es libre.
3. Selecciona: clic (toma el grupo entero; Alt, solo una pieza), Mayús o Ctrl para sumar, o «Selección por área». Después mueve, gira, escala, duplica, copia, pega o elimina; deshacer y rehacer cubren cada operación.
4. Organiza con **Capas** (mostrar, bloquear, asignar) y **Niveles y conexiones**; crea acabados en **Materiales**.
5. «Validar mapa», «Probar escenario» y «Exportar JSON».

Atajos: Ctrl+Z, Ctrl+Y, Ctrl+C, Ctrl+V, Ctrl+D, R (girar 45°), Esc, Supr, flechas y rueda.

«Guardar borrador» conserva el mapa en este navegador (`localStorage`, clave `tq:map-draft:<id>`); no hay autoguardado. Exportar es la única copia fuera del dispositivo. «Importar» admite archivo o texto.

## Crear un mapa escribiendo JSON

El mínimo válido:

```json
{ "version": 1, "id": "claro", "name": "Claro", "size": { "width": 12, "depth": 12 },
  "ground": "grass", "spawns": [{ "id": "entrada", "x": 0, "z": 4 }] }
```

Añade `objects` (`id`, `type`, `x`, `z`) y lo demás según haga falta; el [formato](#formato-json-de-mapas) lista cada campo.

## Registrar un escenario

Guarda el JSON en `assets/scenarios/` y añade una entrada a `maps` en `assets/scenarios/registry.json`. No hay que tocar código: los selectores del editor, la exploración y el combate leen el registro.

```json
"claro": { "label": "Claro", "file": "claro.json", "category": "naturaleza", "modes": ["exploration"] }
```

- `category` debe existir en `categories`. `modes` admite `exploration` y `combat` (este exige una región principal).
- `ambience` (clave de `ambiences`) y `variant` (clave de `combat.variants`) crean variantes de un mismo fichero.
- `campaigns.<id>.start` es el mapa inicial de `explore.html` (campaña `cazal`) y `encounters.<capítulo>` asocia escenarios de combate.

## Prefabs

Un prefab es un conjunto de piezas con posiciones relativas a su centro. La biblioteca compartida es `assets/scenarios/prefabs.json`:

```json
{ "version": 1, "prefabs": [
  { "id": "rincon", "name": "Rincón", "objects": [{ "type": "table", "x": 0, "z": 0 }, { "type": "chair", "x": 0, "z": 0.8 }] },
  { "id": "rincon-rojo", "name": "Rincón rojo", "variantOf": "rincon", "colors": { "wood": "#8a2f2f" } }
] }
```

- En el editor: selecciona piezas, escribe un nombre y «Guardar selección»; «Guardar como variante» enlaza con el prefab elegido. Los propios se guardan en el navegador (`tq:map-prefabs`); «Exportar propios» descarga el JSON para incorporarlo a la biblioteca.
- Una variante hereda lo que no declare y `colors` tiñe los materiales que cada pieza use. Un prefab puede incluir `materials` y `models`.
- Sin navegador: `node scripts/scenarios/place-prefab.mjs <mapa.json> <prefab> <x> <z> [giro]`.
- Al colocarlo, las piezas se copian en el mapa; cambiar después el prefab no altera los mapas.

## Conectar mapas

```json
"transitions": [{ "id": "salida", "x": 0, "z": -5, "radius": 1, "prompt": "Salir", "target": "cazal-streets", "spawn": "plaza" }]
```

`target` es un id registrado y `spawn` una aparición suya. Crea la transición de vuelta en el otro mapa. En el editor, selecciona la transición y rellena «Mapa de destino» y «Aparición de destino».

## Validar

```sh
node scripts/scenarios/validate.mjs                 # registro, todos sus mapas y prefabs.json
node scripts/scenarios/validate.mjs ruta/mapa.json  # mapas sueltos
```

Sale con código 1 si hay errores. Detecta identificadores repetidos, recursos, materiales, capas y niveles inexistentes, coordenadas fuera del mapa, apariciones bloqueadas, regiones de combate inválidas, destinos o apariciones inexistentes y variantes o modos incompatibles. El decorado sólido sobre una región es solo un aviso. «Validar mapa» aplica en el editor las mismas reglas al mapa abierto.

## Guía para agentes de programación

1. Copia el mínimo válido a `assets/scenarios/<id>.json` (el `id` interno debe coincidir con el registrado).
2. Usa prefabs (`place-prefab.mjs`) antes que colocar piezas una a una. Origen en el centro; `x` al este, `z` al sur; 1 unidad = 1 casilla.
3. Deja libres las apariciones. La cámara isométrica mira desde el sureste: usa paredes bajas al sur y al este.
4. Registra el mapa y ejecuta `node scripts/scenarios/validate.mjs` hasta `0 errores`; luego `node pruebas.cjs`, que además comprueba que todo disparador de exploración sea alcanzable.
5. Revisa el resultado en `explore.html?map=<id>`.

## Modelos externos

Copia un `.glb` o `.gltf` autocontenido dentro de `assets/` y decláralo en el mapa:

```json
"models": { "estatua": { "url": "assets/scenarios/models/estatua.glb", "size": [1, 2, 1], "solid": true, "occludes": true } }
```

Después úsalo como `type: "estatua"`. El modelo se ajusta a `size`, apoyado en el suelo y centrado según su origen. Solo se admiten rutas relativas del sitio y modelos estáticos: un modelo con esqueleto no se clona bien. Respeta la licencia de cada activo.

## Reutilizar en otras campañas y juegos

El paquete portable es `js/scenarios3d/` más los JSON. Depende de Three.js y, para los personajes, de `js/characters3d/`, `js/animations3d/`, `js/combat3d/asset-cache.mjs` y sus GLB; otro juego puede sustituir `actors.mjs`. Para otra ambientación se cambian `materials.mjs`, el catálogo, los prefabs, los mapas y `registry.json`.

## Combate sobre escenarios (fase 9B)

El motor sigue siendo la única autoridad sobre posiciones, muros, alcance y objetivos. El escenario solo dibuja: **la geometría nunca crea, quita ni mueve obstáculos**.

| Módulo | Responsabilidad |
| --- | --- |
| `battle-region.mjs` | Región de batalla, conversión de coordenadas, validación y contrato. Puro. |
| `battle-composition.mjs` | Decorado dibujable más una pieza por cada muro que entrega el motor. |
| `editor-combat.mjs` | Herramientas tácticas del editor. |

### Datos tácticos del mapa

```json
"combat": {
  "region": { "x": -5, "z": -5, "columns": 10, "rows": 10, "cell": 1 },
  "obstacleKind": "crate",
  "obstacles": [{ "column": 2, "row": 3, "kind": "barrel" }],
  "spawns": [{ "id": "ally-1", "side": "ally", "column": 1, "row": 1 }],
  "variants": { "pozo": { "lighting": { "ambient": "#6f8f9a" }, "atmosphere": { "effects": ["fog"] } } }
}
```

- `region.x`/`z` es la esquina de la casilla (0, 0); `cell` es su lado en unidades del mapa (1 por defecto). El motor actual exige 10 × 10, llana y sin agua.
- `worldToCell` y `cellToWorld` son deterministas: cada casilla incluye su borde inicial y excluye el final, salvo el borde exterior. En el tablero 3D la casilla (x, y) del motor queda en (x, 0, y).
- `obstacles` declara qué recurso representa cada casilla y `obstacleKind` el que se usa en las demás. **No se inyectan en el motor**: si un muro de la partida no está declarado se dibuja con `obstacleKind` (o como bloque de arena si falta), y una declaración sin muro no se dibuja.
- `spawns` es información para escenarios futuros; los combates actuales colocan las unidades como siempre.
- El decorado sólido que pisa la región, los techos y los tejados no se dibujan en combate. El editor avisa del primero.

### Definir regiones de combate

`combat` es la región principal. `combatRegions` declara otras regiones potenciales del mismo mapa, cada una con `id`, `name`, `region` y, opcionalmente, `obstacles`, `spawns`, `obstacleKind`, `encounter` (referencia libre a un encuentro futuro) y `variants`:

```json
"combatRegions": [{ "id": "oasis", "name": "Junto al oasis",
  "region": { "x": 1, "z": -2, "columns": 10, "rows": 10 }, "encounter": "alimanas-oasis" }]
```

En el editor elige «Región», «Añadir región» y usa las herramientas tácticas. `withRegion(mapa, id)` devuelve el mapa con esa región activa, que `describeBattle` describe igual que la principal. El combate actual solo usa la principal. «Tamaño de casilla» distinto de 1 es válido como dato, pero el tablero actual dibuja casillas de 1.

### Asociar escenarios al combate

1. Registra el mapa con `"modes": ["combat"]` (o ambos).
2. En `campaigns.<campaña>.encounters.<capítulo>` indica `{ "scenario": "<id>" }` y, si quieres otra ambientación guardada en el mapa, `"variant"`.
3. Valida con `node scripts/scenarios/validate.mjs`.

Hoy solo existe la campaña `cazal`, por capítulo. Elegir otra campaña desde una partida queda para el sistema de campañas. Las campañas y partidas sin configuración usan el tablero genérico, y el guardado no cambia.

### Exploración y combate en el mismo mapa

El objetivo a largo plazo es cambiar de modalidad sin cambiar de escenario. `describeBattle(mapa, [{ ref, x, z }])` prepara ese contrato sin ejecutarlo:

```json
{ "version": 1, "map": "calle-cazal", "region": { "x": -5, "z": -5, "columns": 10, "rows": 10, "cell": 1 },
  "obstacles": [[2, 3]], "spawns": [],
  "participants": [{ "ref": "ada", "cell": { "column": 4, "row": 6 }, "returnTo": { "x": -0.3, "z": 1.7 } }] }
```

La región es una parte de un mapa mayor (los de demostración miden 18 × 18), cada participante recibe la casilla libre más cercana y `returnTo` conserva su posición continua. La [exploración](exploration.md) usa este contrato para iniciar y cerrar el combate; falta sincronizarlo en multijugador.

## Integración posterior (pendiente)

- **Exploración y paso a combate:** implementados en la fase 9D; ver [exploration.md](exploration.md).
- **Multijugador:** el servidor tendría que poseer el mapa activo y las posiciones y validar el movimiento con `createWalker`, que no depende del navegador.

## Pruebas

```sh
node pruebas.cjs
python3 tests/e2e/scenarios_3d.py
python3 tests/e2e/combat_scenarios.py
python3 tests/e2e/map_editor.py
```

Cada recorrido arranca `servir.py`; define `TQ_SCENARIO_SCREENSHOTS=<carpeta>` para guardar capturas. La vista móvil se comprueba emulada, no en un teléfono.
