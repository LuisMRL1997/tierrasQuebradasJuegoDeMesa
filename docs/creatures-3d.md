# Forja de criaturas 3D — Fase 4A

Laboratorio de representación, separado del combate, las fichas jugables y las clases. Conserva los cuadrúpedos de la fase 2 y amplía la Forja a ocho familias anatómicas: cuadrúpedos, aves, artrópodos, hidras, dragones, roedores, serpientes y cobras. Una animación de ataque no otorga habilidades ni modifica el juego.

La Forja también muestra los [monstruos y construcciones de la fase 4B](monsters-3d.md).

## Abrir y usar la Forja

1. Desde la raíz ejecuta `python servir.py`. Abre [la Forja de criaturas](http://127.0.0.1:8000/creature-viewer.html) en un navegador con WebGL 2 y acceso a jsDelivr. Se puede alternar entre las dos Forjas desde sus cabeceras. En GitHub Pages abre `creature-viewer.html` dentro de la ruta del repositorio.
2. Elige una familia para filtrar especies, o aplica uno de los 26 ejemplos directamente. Al cambiar de especie se parte de su ejemplo base. Ajusta el tamaño, la complexión, las piezas y los colores. En las hidras puedes cambiar el número de cabezas. Para quitar un efecto sin cambiar de cuerpo, selecciona **Sin pieza** en **Efecto elemental**.
3. Arrastra para orbitar y usa la rueda o pellizca para acercar. La cámara comienza en isométrica; también hay vistas cercana, frontal, lateral y trasera. Elige un clip, ponlo en pausa o muestra el esqueleto. **Despegar**, **Aterrizar**, **Caída** y **Muerte** se detienen en su pose final y se pueden repetir.
4. En **Ficha JSON**, aplica texto pegado o importa un archivo `.json`. Una ficha inválida no reemplaza la criatura activa. Copia o descarga la ficha aplicada.

## Contrato de ficha JSON

```json
{
  "id": "lobo_hielo",
  "name": "Lobo de hielo",
  "species": "canine_wolf",
  "size": 1.04,
  "build": "standard",
  "coatColor": "#92B5CC",
  "secondaryColor": "#365A79",
  "pattern": "dorsal",
  "eyeColor": "#88F2FF",
  "ears": "pointed",
  "tail": "bushy",
  "fangs": "canine_fangs",
  "elemental": "ice_crystals",
  "elementalColor": "#62D3FF"
}
```

`id` y `species` son obligatorios. El identificador admite hasta 64 letras ASCII minúsculas y números, con guiones bajos entre segmentos. `name` es opcional (1 a 80 caracteres después de quitar espacios); por defecto se usa `id`. Los colores se escriben `#RRGGBB` y se normalizan a mayúsculas. El tamaño es numérico de 0,6 a 1,8 inclusive (predeterminado: 1). Se rechazan los campos desconocidos.

| Campo | Valores de catálogo |
| --- | --- |
| `species` | Consulta la tabla de familias más abajo. |
| `headCount` | Solo hidras. Entero de 1 a 5; por defecto 3 en `hydra_water` y 1 en `hydra_head`. |
| `build` | `slim`, `standard` (predeterminado), `heavy` |
| `pattern` | `solid` (predeterminado), `striped`, `spotted`, `dorsal`, `scaled`, `feathered` |
| `ears` | `pointed`, `rounded`, `long_deer`, `tufted` |
| `tail` | `bushy`, `long_feline`, `short_stub`, `spiked`, `lion_tuft`, `falcon_fan` |
| `antlers` | `stag_classic`, `royal_branching` |
| `fangs` | `canine_fangs`, `saber_fangs` |
| `horns` | `curved_horns`, `ram_horns`, `beetle_horn`, `dragon_horns` |
| `accessory` | `leather_collar`, `runic_harness`, `saddle_cloth` |
| `crest` | `mane`, `falcon_crest`, `dragon_crest` |
| `beak` | `falcon_hook`, `falcon_short` |
| `claws` | `falcon_talons` |
| `plates` | `beetle_carapace`, `beetle_ridged`, `dragon_plates` |
| `spines` | `beetle_spines`, `dragon_spines` |
| `elemental` | `ice_crystals`, `fire_flames`, `earth_stones`, `storm_arcs`, `water_mist`, `air_wisps` |

Cada pieza opcional admite `none` (predeterminado). Los efectos existen para todas las familias, pero las demás piezas solo se montan en su rig compatible. Las fichas de la fase 2 siguen siendo válidas. La función pura `normalizeCreatureConfig` y sus valores predeterminados están en [schema.mjs](../js/creatures3d/schema.mjs); se pueden usar desde Node sin DOM ni Three.js. Consulta los ejemplos en [presets.mjs](../js/creatures3d/presets.mjs). La ranura `markings` separa regiones como vientre y mandíbula; el patrón se calcula en coordenadas de reposo para que siga la superficie animada.

## Familias y activos

| Familia | Especies | Clips |
| --- | --- | --- |
| Cuadrúpedos | `canine_wolf`, `feline_tiger`, `ursid_bear`, `ungulate_deer`, `feline_lion`, `canine_fox`, `feline_lynx`, `equine_horse` | `idle`, `walk`, `run`, `attack_bite`, `attack_claw`, `hit`, `death` |
| Aves | `avian_falcon` | `idle`, `takeoff`, `fly`, `land`, `attack`, `fall` |
| Artrópodos | `arthropod_beetle` | `idle`, `walk`, `attack`, `hit`, `death` |
| Hidras | `hydra_water`, `hydra_head` | `idle`, `walk`, `attack_head_1` a `attack_head_3`, `hit`, `death` |
| Dragones | `dragon_neutral`, `dragon_tempest` | `idle`, `walk`, `takeoff`, `fly`, `land`, `attack_bite`, `attack_breath`, `hit`, `death` |
| Roedores | `rat`, `mouse` | `idle`, `walk`, `attack`, `hit`, `death` |
| Serpientes | `snake` | `idle`, `walk` (reptado), `attack`, `hit`, `death` |
| Cobras | `king_cobra` | `idle`, `walk`, `attack`, `hit`, `death` |

- El rig cuadrúpedo de 26 huesos usa cinemática inversa para las patas. Los otros rigs editables están en [rigs/](../scripts/characters3d/rigs/): el aviar tiene dos mitades de pico, alas de tres articulaciones y dos patas; el artrópodo tiene ocho cadenas de pata, de las que el escarabajo usa seis; el dragón tiene cuatro patas, alas de tres articulaciones y cuatro segmentos de cola.
- La hidra tiene cinco cadenas independientes de cuello, cabeza y mandíbula. El ensamblador monta las cadenas 1 a `headCount` de un único activo reutilizable. La cabeza independiente utiliza el mismo activo sobre una base cervical sin torso ni cola. El visor solo ofrece ataques de cabezas montadas; hay clips de ataque para las tres primeras cadenas.
- Dragón neutral y Dragón de Tempestad comparten cuerpo y rig. La afinidad del segundo se puede cambiar por ficha con `elemental`, `elementalColor`, `coatColor`, `secondaryColor` y piezas opcionales. El clip de aliento anima el cuello y la mandíbula, no incluye un efecto definitivo de aliento.
- Cada familia publica sus clips en `assets/characters3d/<familia>/skeleton.glb`. Las piezas se deforman con pesos en los huesos apropiados; los nodos `socket_*` son referencias sin pesos. El eje frontal es +Z y el suelo está en Y=0.
- El ensamblador guarda una instancia de esqueleto por familia y verifica matrices de enlace antes de montar piezas. Cambiar de rig sustituye el ayudante y reinicia el clip en reposo. Los cambios dentro de una familia conservan el clip si sigue disponible. Escala, tamaño y complexión afectan al rig y las piezas juntos.

### Animales de la biblioteca

| Incorporado | Reutilizado |
| --- | --- |
| Caballo: cuerpo, orejas, cola y crin equinas; cinco pelajes como fichas (`coatColor`, `secondaryColor`, `pattern`) | Rig, clips, materiales y patas del cuadrúpedo |
| Rata y ratón: rig de roedor compartido ([rodent.mjs](../scripts/characters3d/rigs/rodent.mjs)); cabeza, orejas, cola y proporciones distintas | Generador `defineRig`, materiales, ojos y tintes |
| Serpiente y cobra: columna segmentada compartida ([serpent.mjs](../scripts/characters3d/rigs/serpent.mjs)); la cobra usa postura erguida y capucha | Generador `defineRig`, materiales y patrones |

Limitaciones: el caballo comparte los ataques `attack_bite` y `attack_claw` y la marcha del cuadrúpedo (no hay coz ni galope propios). Las familias nuevas no admiten piezas opcionales salvo el efecto elemental. Son recursos visuales: no hay monturas ni reglas de juego, y el editor de escenarios aún no los coloca.

### Añadir contenido

1. **Otra ficha:** reutiliza un `species` existente y sus piezas. Añade el ejemplo a `presets.mjs` si debe aparecer en el visor.
2. **Otra especie:** registra familia, ID y escala en [catalog.mjs](../js/creatures3d/catalog.mjs). Añade un perfil cuadrúpedo a [quadruped-bodies.mjs](../scripts/characters3d/quadruped/quadruped-bodies.mjs) o registra otro constructor en [build-creatures-assets.mjs](../scripts/characters3d/build-creatures-assets.mjs). Modela en la pose de enlace sin alterar el orden de los huesos. Una araña puede ocupar el cuarto par de patas del rig artrópodo; otra ave puede variar los perfiles de ala y pluma manteniendo sus tres articulaciones.
3. **Otra pieza:** registra su ID y familia en el catálogo; añade la fábrica al módulo del rig. [components/](../scripts/characters3d/components/) comparte geometría de cuernos, espinas, garras, colmillos, placas y efectos. Usa los anclajes como referencia y asigna pesos a uno o dos huesos por anillo. Revisa el encaje en varias especies y en movimiento.
4. **Otro efecto:** regístralo bajo `elemental`, dale un perfil en [elemental-effects.mjs](../scripts/characters3d/components/elemental-effects.mjs) y usa los puntos de anclaje de cada rig. Mantén el efecto en una malla separada. Los materiales de [coat-material.mjs](../js/creatures3d/coat-material.mjs) aplican tinte y emisión; no cambian el cuerpo ni las animaciones.
5. Regenera todos los activos con `node scripts/characters3d/build-creatures-assets.mjs`. Para editar solo la familia cuadrúpeda, sigue disponible `node scripts/characters3d/build-quadruped-assets.mjs`. Conserva las fuentes procedurales y los GLB junto al repositorio. Confirma el aspecto isométrico y la generación reproducible.

## Procedencia y verificación

[Capturas isométricas de los diez ejemplos nuevos](images/creatures-phase-4a.jpg): de izquierda a derecha y de arriba abajo, León de fuego, Oso de tierra, Zorro blanco, Lince de tormenta, Halcón de aire, Escarabajo espinoso, Hidra de agua, Cabeza de hidra, Dragón neutral y Dragón de Tempestad.

Los perfiles, materiales y clips son originales del repositorio, sin mallas, texturas ni animaciones de terceros. Three.js r170 se comparte con la Forja humanoide, se carga desde jsDelivr bajo [licencia MIT](https://github.com/mrdoob/three.js/blob/r170/LICENSE) y renderiza en el navegador. El formato [glTF 2.0/GLB](https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html) es abierto. No hay compilación, dependencias npm ni servicios externos de generación o renderizado.

- `node --test tests/unit/creatures3d-schema.test.mjs tests/integration/creatures3d-assets.test.mjs`
- `node scripts/ci/check-line-limits.mjs`
- Con `servir.py` abierto y Playwright con Chromium instalado: `python tests/e2e/creature_viewer.py`. Define `TQ_CREATURE_SCREENSHOTS` para guardar las quince capturas isométricas.

El editor conserva el texto JSON aún no aplicado aunque cambie la apariencia. Copiar JSON copia el texto del editor; Exportar guarda la ficha aplicada. Si falla el portapapeles, se selecciona el texto existente sin reemplazarlo.
