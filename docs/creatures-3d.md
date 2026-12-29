# Forja de criaturas 3D — Fase 2

Laboratorio de representación, separado del combate, las fichas jugables, las clases y los familiares actuales. Incluye lobo, tigre, oso y ciervo, más un lobo de hielo que reutiliza el cuerpo canino. En particular, una animación de ataque no otorga habilidades ni modifica el juego.

## Abrir y usar la Forja

1. Desde la raíz ejecuta `python servir.py`. Abre [la Forja de criaturas](http://127.0.0.1:8000/creature-viewer.html) en un navegador con WebGL 2 y acceso a jsDelivr. Se puede alternar entre las dos Forjas desde sus cabeceras. En GitHub Pages abre `creature-viewer.html` dentro de la ruta del repositorio.
2. Elige una de las cuatro especies o uno de los cinco ejemplos. Ajusta el tamaño, la complexión y las piezas. Cambiar directamente de especie parte de su ejemplo base.
3. Arrastra para orbitar y usa la rueda o pellizca para acercar. La cámara comienza en isométrica; también hay vistas cercana, frontal, lateral y trasera. Elige un clip, ponlo en pausa o muestra el esqueleto; **Muerte** se detiene en su pose final y puede reproducirse de nuevo.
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
| `species` | `canine_wolf`, `feline_tiger`, `ursid_bear`, `ungulate_deer` |
| `build` | `slim`, `standard` (predeterminado), `heavy` |
| `pattern` | `solid` (predeterminado), `striped`, `spotted`, `dorsal` |
| `ears` | `pointed`, `rounded`, `long_deer`, `tufted` |
| `tail` | `bushy`, `long_feline`, `short_stub`, `spiked` |
| `antlers` | `stag_classic`, `royal_branching` |
| `fangs` | `canine_fangs`, `saber_fangs` |
| `horns` | `curved_horns`, `ram_horns` |
| `accessory` | `leather_collar`, `runic_harness`, `saddle_cloth` |
| `elemental` | `ice_crystals` |

Cada pieza opcional admite `none` (predeterminado). Los colores predeterminados y la función pura `normalizeCreatureConfig` están en [schema.mjs](../js/creatures3d/schema.mjs); se pueden usar desde Node sin DOM ni Three.js. [presets.mjs](../js/creatures3d/presets.mjs) contiene los cinco ejemplos comprobados. La ranura `markings` separa zonas del pelaje (como vientre y mandíbula); el patrón se calcula en coordenadas de reposo para que las marcas sigan la superficie animada.

## Esqueleto, activos y extensiones

- El rig tiene 26 huesos. `root` mueve el conjunto; `pelvis`, `spine` y `chest` forman el tronco; siguen `neck`, `head`, `jaw` y `tail_1` a `tail_3`. Cada pata tiene hombro o cadera, segmento superior, inferior y pata. Los sufijos son `fl` (delantera izquierda), `fr` (delantera derecha), `bl` (trasera izquierda) y `br` (trasera derecha). El morro apunta a +Z y el suelo es Y=0.
- Los nodos de anclaje sin pesos son `socket_head`, `socket_ears`, `socket_neck`, `socket_back`, `socket_tail` y `socket_jaw`. Son referencias para acoplar futuras piezas rígidas; las piezas actuales se deforman con pesos en los huesos apropiados.
- Los clips `idle`, `walk`, `run`, `attack_bite`, `attack_claw`, `hit` y `death` viven solo en `skeleton.glb`. El generador calcula las posiciones de las patas mediante cinemática inversa y exporta las claves GLB. La prueba de integración aplica matrices inversas, pesos y poses interpoladas a los vértices de los activos publicados para comprobar el contacto con el suelo.
- El ensamblador carga el rig una vez por visor. Reenlaza todas las mallas a esa instancia de `THREE.Skeleton` y mantiene animación y esqueleto al cambiar de cuerpo o piezas. Las proporciones por especie, complexión y tamaño son escalas positivas que afectan rig y piezas juntos.

### Añadir contenido

1. **Otra ficha:** reutiliza un `species` existente y sus piezas. Añade el ejemplo a `presets.mjs` si debe aparecer en el visor.
2. **Otra especie:** registra familia, ID y escala en [catalog.mjs](../js/creatures3d/catalog.mjs); añade un perfil en [quadruped-bodies.mjs](../scripts/characters3d/quadruped/quadruped-bodies.mjs). Por ejemplo, un futuro león puede partir del perfil felino, acortar el hocico o cambiar la complexión y añadir una melena modular enlazada a cabeza y cuello. Modela en la pose de enlace, sin alterar el orden de los huesos. Si no basta con el mismo rig, define otra variante compatible que documente qué huesos y clips conserva; no fuerces a una criatura incompatible a usar estas animaciones.
3. **Otra pieza:** registra su ID en la categoría y añade el perfil a [quadruped-parts.mjs](../scripts/characters3d/quadruped/quadruped-parts.mjs). Usa los anclajes como referencia y asigna pesos a uno o dos huesos por anillo. Revisa el encaje en varias especies y en movimiento; las piezas se combinan sin simulación de contacto.
4. **Otro efecto:** regístralo bajo `elemental` y genera una malla separada de los cuerpos. Los cristales usan dos facetas PBR emisivas; para admitir más ranuras teñibles, enlázalas al color elemental en `coat-material.mjs`. No incluyas la geometría del efecto en el cuerpo.
5. Regenera todo con `node scripts/characters3d/build-quadruped-assets.mjs`. Conserva las fuentes editables y los binarios en `assets/characters3d/quadruped/`. Confirma el aspecto isométrico y que la generación y el rig siguen siendo reproducibles.

## Procedencia y verificación

Los perfiles, materiales y clips son originales del repositorio, sin mallas, texturas ni animaciones de terceros. Three.js r170 se comparte con la Forja humanoide, se carga desde jsDelivr bajo [licencia MIT](https://github.com/mrdoob/three.js/blob/r170/LICENSE) y renderiza en el navegador. El formato [glTF 2.0/GLB](https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html) es abierto. No hay compilación, dependencias npm ni servicios externos de generación o renderizado.

- `node --test tests/unit/creatures3d-schema.test.mjs tests/integration/creatures3d-assets.test.mjs`
- `node scripts/ci/check-line-limits.mjs`
- Con `servir.py` abierto y Playwright con Chromium instalado: `python tests/e2e/creature_viewer.py`. Define `TQ_CREATURE_SCREENSHOTS` con un directorio fuera del repositorio para guardar las cinco capturas isométricas.
