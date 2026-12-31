# Monstruos y construcciones 3D — Fase 4B

Representación visual de monstruos, aberraciones, demonios, muertos vivientes, construcciones, invocaciones, jefes y arquetipos enemigos. No cambia reglas, estadísticas, IA, guardados ni consume azar del juego.

## Cómo está montado

Una **ficha** combina una anatomía base, piezas rígidas y una paleta. No hay un modelo por variante.

| Base | Reutiliza | Animaciones |
| --- | --- | --- |
| `humanoid` | Esqueleto, cuerpo, vestuario, armas y armaduras de [personajes](characters-3d.md) | Las humanoides de la [biblioteca](animations-3d.md) |
| `creature` | Especie completa de la [Forja de criaturas](creatures-3d.md) | Las de su familia |
| `turret`, `drone`, `crawler`, `static` | Rigs de nodos propios | `js/monsters3d/clips.mjs` |

- `js/monsters3d/catalog.mjs`: rigs, piezas, grupos, materiales y proporciones.
- `js/monsters3d/presets.mjs`: fichas publicadas. Su `id` coincide con la miniatura de `js/data/miniatures.mjs` cuando la entidad existe en el juego.
- `js/monsters3d/schema.mjs`: valida cualquier ficha, incluida la importada.
- `js/monsters3d/assembler.mjs`: monta la base y cuelga las piezas; `part-attachments.mjs` también sirve para el equipo acoplado a un héroe.
- `scripts/characters3d/monsters/` y `build-monster-assets.mjs`: geometría determinista.

## Ficha JSON

```json
{
  "id": "bruto_de_cantera",
  "name": "Bruto de cantera",
  "group": "humanoid_monster",
  "base": "humanoid",
  "size": 1.3,
  "width": 1.25,
  "proportions": { "hands": 1.4, "arm_r": 1.3 },
  "parts": ["hump", "tusks", "back_spines"],
  "palette": { "primary": "#7D8A5E", "secondary": "#3E4A2E", "accent": "#D8C9A8", "glow": "#E9D45C" },
  "character": { "skinColor": "#7D8A5E", "pants": "shorts", "weapon": "hacha_demolicion" }
}
```

- Obligatorios: `id` y `base`.
- `group`: `humanoid_monster`, `aberration`, `demon`, `undead`, `construct`, `summon`, `boss` o `archetype`.
- `size` 0,4–2,2; `width` y `proportions` 0,5–1,9; `opacity` 0,2–1.
- `finish`: `organic`, `bone`, `metal` o `crystal`. Se aplica a las piezas, no a la piel del cuerpo base.
- `hideBody` deja el esqueleto humanoide sin cuerpo (esqueletos y autómatas) y conserva armas y vestuario.
- `character` sigue la [ficha de personaje](characters-3d.md) y `creature` la [ficha de criatura](creatures-3d.md).
- Los campos desconocidos se rechazan.

## Extender

- **Criatura que reutiliza un esqueleto:** añadir una entrada a `presets.mjs`, o pegar el JSON en la Forja y usar **Guardar preset** (queda solo en ese navegador; **Descargar JSON** para compartirla).
- **Pieza o accesorio:** añadir `[id, nombre]` en `catalog.mjs`, una función con el mismo `id` en `monsters/organic-parts.mjs` o `construct-parts.mjs` que devuelva `{ articulación: superficies }`, y ejecutar `node scripts/characters3d/build-monster-assets.mjs`. Las superficies usan los materiales `primary`, `secondary`, `accent` o `glow`. Las articulaciones que el rig no tenga se ignoran.
- **Anatomía nueva:** añadir el rig a `nodeRigs`, sus clips a `clips.mjs`, su encuadre a `js/creatures3d/viewer-scene.mjs` y sus anclajes en `js/animations3d/anchors.mjs`; regenerar.
- **Animación:** añadir un clip a `clips.mjs` (rigs propios) o a la [biblioteca](animations-3d.md) (humanoides y animales).
- **Asociar con una entidad:** la ficha se elige por el `id` de la miniatura que resuelve `resolveMiniature`. Una entidad nueva necesita su miniatura y una ficha con el mismo `id`.
- **Exportar a otro proyecto:** cada GLB de `assets/characters3d/monsters/` es glTF 2.0 independiente. Cada nodo `to_<articulación>` de una pieza se emparenta a la articulación de ese nombre; la paleta y la ficha JSON describen el montaje.

## Pueblos y habitantes

El grupo `folk` reúne variantes modulares del cuerpo humanoide: `duende`, `duende_mujer`, `enano`, `enana`, `hada`, `hada_varon`, `hombre_rata`, `mujer_rata`, `indigente` e `indigente_mujer`. Cuerpo, complexión, colores y ropa se editan en la ficha `character` y la paleta.

- **Reutilizado:** cuerpos masculino y femenino, esqueleto, animaciones, pelo, barba, ropa, calzado, cinturón, guantes, materiales y la pieza `claws`.
- **Incorporado** ([folk-parts.mjs](../scripts/characters3d/monsters/folk-parts.mjs)): orejas puntiagudas y de duende, nariz de duende, alas de hada, cabeza y cola de rata, remiendos, jirones y gorro de lana.
- **Limitaciones:** duendes y enanos se obtienen con tamaño, anchura, cabeza, torso y manos; no acortan las piernas porque los pies dejarían de apoyar. Las alas y colas son rígidas, sin aleteo ni balanceo propios. Las piezas rígidas pueden atravesar ropa voluminosa o el suelo en algunas poses. No son razas jugables ni están en el editor de escenarios.

## En combate

`js/combat3d/unit-mapper.mjs` asigna la ficha. Los arquetipos toman en la ropa el color de la clase enemiga. El exotraje, la torreta de hombro y el robot de reparación se acoplan al héroe sin sustituirlo. Las figuras se escalan para caber en su casilla lógica. La oveja polimorfada y las entidades sin ficha siguen como **Provisional**.

## Diseños provisionales de jefes

El repositorio solo define su silueta y colores en las miniaturas; estas decisiones pueden cambiarse editando la ficha.

| Jefe | Decisión |
| --- | --- |
| Acechador | Humanoide alto y delgado, capucha, capa, brazos largos y garras. |
| Aberración | Mole asimétrica con fauces, ojos múltiples, tentáculos y protuberancias. |
| Custodio Mayor | Guardián corpulento con armadura pesada, mazo y hombreras. |
| Vigía de la Fundición | Autómata blindado con cañón de brazo y corona de brasas. |
| Guardián del Pozo | Coloso abisal con cuernos, tentáculos y placas óseas. |

## Cobertura

- **Cubiertas:** Aberración, Aberración Disforme, Mutante Disforme, Esqueleto, Demonio Menor, Demonio Invocado, Torreta Automática, Torreta de Hombro, Robot de Reparación, Exotraje, Herbal, Parásito, Reflejo Arcano, Muro de Cristal, Araña de Ácido, Bestia del Caos, los cinco jefes y los siete arquetipos.
- **Ejemplos sin entidad en el juego:** bruto deforme, merodeador cornudo, autómata bípedo, coloso mecánico y robot arácnido.
- **Pendientes:** la oveja polimorfada; la Forma de Cuervo (el motor resuelve el vuelo al instante sin estado de forma, así que se mueve el héroe); los efectos visuales de habilidades; el Reflejo Arcano usa una silueta genérica y no copia la apariencia de su objetivo; el robot de reparación solo aparece acoplado a su dueño porque el juego no lo coloca en una casilla.

## Verificación

`node pruebas.cjs`, `python tests/e2e/creature_viewer.py` y `python tests/e2e/combat_3d.py`.
