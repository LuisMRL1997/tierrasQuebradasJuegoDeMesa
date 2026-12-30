# Fase 9A · Escenarios 3D modulares

Infraestructura gráfica para mapas de exploración y, más adelante, de combate. Dos páginas independientes del juego:

| Página | Para qué |
| --- | --- |
| `explore.html` | Recorrer los escenarios (`?map=cazal-streets` para empezar en la calle). |
| `map-editor.html` | Crear, probar, importar y exportar mapas JSON. |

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
| `maps.mjs` | Lista de mapas incluidos y carga bajo demanda. |
| `ambience.mjs`, `random.mjs` | Partículas con azar propio; nunca usan el del motor de combate. |
| `builder.mjs` | Mapa → objetos 3D: geometrías y materiales compartidos, suelo instanciado y liberación. |
| `view.mjs` | Renderizador, cámaras, iluminación, niebla y partículas. Un solo mapa en memoria. |
| `actors.mjs`, `controls.mjs`, `exploration.mjs` | Personajes del sistema 3D, teclado y palanca táctil, y bucle de recorrido. |
| `explore-app.mjs`, `editor-app.mjs` | Composición de cada página. |

Reutiliza `createCharacterAssembler`, los presets de personajes, `AnimationPlaybackController` y `createAssetCache`. La escala es **1 unidad = 1 casilla**; un personaje mide 1.

## Catálogo de recursos

| Categoría | Identificadores |
| --- | --- |
| Arquitectura | `floor_wood`, `floor_stone`, `wall`, `corner`, `column`, `door`, `window`, `stairs`, `railing`, `ceiling`, `roof`, `building` |
| Interiores | `table`, `chair`, `desk`, `bookshelf`, `wardrobe`, `bed`, `chest`, `crate`, `books`, `lamp`, `candelabrum`, `rug` |
| Industria | `chimney`, `pipe`, `boiler`, `furnace`, `grate`, `duct`, `machine`, `barrel`, `container`, `street_lantern`, `brazier`, `bridge` |
| Naturaleza | `tree`, `bush`, `grass_tuft`, `boulder`, `flowers`, `dirt_patch`, `sand_patch`, `water_pool` |

Cada recurso se genera a partir de `[ancho, alto, fondo]`, así que `size` cambia sus proporciones (un `building` añade plantas y ventanas), `scale` lo agranda entero y `colors` sustituye el color de un material solo en esa pieza.

Para añadir un recurso, usa `resource(etiqueta, categoría, tamaño, piezas, opciones)` en el fichero de su categoría. Opciones: `solid`, `occludes`, `footprint` (rectángulos `[x, z, ancho, fondo]` locales) y `light`.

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
- Una transición sin `target` anuncia un acceso futuro. `interactions[].hidden` marca un objeto escondido; hoy es solo informativo.

## Construir un escenario

**Con el editor:** abre `map-editor.html`, elige «Mapa nuevo» o un ejemplo, ajusta tamaño, suelo y luz, y coloca piezas. Las herramientas de suelo, colisión y zona de combate se arrastran; el resto se coloca con un clic. El panel del elemento permite mover, girar, escalar, redimensionar, recolorear, duplicar, eliminar o editar su JSON (así se escriben textos, radios y destinos). «Probar escenario» lo recorre sin salir; «Exportar JSON» descarga el fichero. El editor no guarda solo: exporta antes de cerrar.

Atajos: Ctrl+Z, Ctrl+Y, Ctrl+D, Supr y flechas para desplazar la vista; rueda para el zoom.

**Sin el editor:** escribe el JSON, guárdalo en `assets/scenarios/<id>.json` y añade `<id>` a `BUILTIN_MAPS` en `maps.mjs`. `tests/unit/scenarios3d-maps.test.mjs` comprobará entonces que sus disparadores son alcanzables y sus destinos existen.

## Modelos externos

Copia un `.glb` o `.gltf` autocontenido dentro de `assets/` y decláralo en el mapa:

```json
"models": { "estatua": { "url": "assets/scenarios/models/estatua.glb", "size": [1, 2, 1], "solid": true, "occludes": true } }
```

Después úsalo como `type: "estatua"`. El modelo se ajusta a `size`, apoyado en el suelo y centrado según su origen. Solo se admiten rutas relativas del sitio y modelos estáticos: un modelo con esqueleto no se clona bien. Respeta la licencia de cada activo.

## Reutilizar en otras campañas y juegos

El paquete portable es `js/scenarios3d/` más los JSON. Depende de Three.js y, para los personajes, de `js/characters3d/`, `js/animations3d/`, `js/combat3d/asset-cache.mjs` y sus GLB; otro juego puede sustituir `actors.mjs`. Para otra ambientación se cambian `materials.mjs`, el catálogo y los mapas; `maps.mjs` es la única lista propia de Tierras Quebradas.

## Combate sobre escenarios (fase 9B)

El motor sigue siendo la única autoridad sobre posiciones, muros, alcance y objetivos. El escenario solo dibuja: **la geometría nunca crea, quita ni mueve obstáculos**.

| Módulo | Responsabilidad |
| --- | --- |
| `battle-region.mjs` | Región de batalla, conversión de coordenadas, validación y contrato. Puro. |
| `battle-composition.mjs` | Decorado dibujable más una pieza por cada muro que entrega el motor. |
| `combat-registry.mjs` | Lee `assets/scenarios/combat-registry.json` y sus mapas. |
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

### Añadir y asociar escenarios

1. **Reutilizar:** en `campaigns.<campaña>.encounters.<capítulo>` del registro, indica `{ "scenario": "<id>" }`.
2. **Variar la ambientación:** guarda una variante en el editor («Guardar ambientación») y añade `"variant": "<nombre>"` a la referencia.
3. **Registrar uno nuevo:** exporta el JSON a `assets/scenarios/combat/<id>.json` y añade `"<id>": { "label": "…", "file": "combat/<id>.json" }` a `scenarios`. Para que aparezca en el selector de partida, añádelo también a `SCENARIOS` en `js/combat3d/scene-toolbar.mjs`.
4. **Validar:** `node --test tests/unit/scenarios3d-battle.test.mjs` y la lista «Validación táctica» del editor.

Hoy solo existe la campaña `cazal`, por capítulo. Elegir otra campaña desde una partida queda para el sistema de campañas. Las campañas y partidas sin configuración usan el tablero genérico, y el guardado no cambia.

### Exploración y combate en el mismo mapa

El objetivo a largo plazo es cambiar de modalidad sin cambiar de escenario. `describeBattle(mapa, [{ ref, x, z }])` prepara ese contrato sin ejecutarlo:

```json
{ "version": 1, "map": "calle-cazal", "region": { "x": -5, "z": -5, "columns": 10, "rows": 10, "cell": 1 },
  "obstacles": [[2, 3]], "spawns": [],
  "participants": [{ "ref": "ada", "cell": { "column": 4, "row": 6 }, "returnTo": { "x": -0.3, "z": 1.7 } }] }
```

La región es una parte de un mapa mayor (los de demostración miden 18 × 18), cada participante recibe la casilla libre más cercana y `returnTo` conserva su posición continua. Falta, a propósito: cuándo empieza y acaba la batalla, quién participa, entregar esos obstáculos y casillas al motor, actualizar `returnTo` según el resultado y sincronizarlo en multijugador.

## Integración posterior (pendiente)

- **Exploración:** un coordinador de campaña escucharía las interacciones y transiciones y decidiría qué está disponible; hoy `exploration.mjs` solo muestra texto.
- **Transición exploración ↔ combate:** ver el [contrato preparado](#exploración-y-combate-en-el-mismo-mapa). Faltan las reglas y el coordinador que lo use.
- **Multijugador:** el servidor tendría que poseer el mapa activo y las posiciones y validar el movimiento con `createWalker`, que no depende del navegador.

## Pruebas

```sh
node pruebas.cjs
python3 tests/e2e/scenarios_3d.py
python3 tests/e2e/combat_scenarios.py
```

El recorrido arranca `servir.py`; define `TQ_SCENARIO_SCREENSHOTS=<carpeta>` para guardar capturas. La vista móvil se comprueba emulada, no en un teléfono.
