# Metadatos de progresión y clasificación

Cómo declarar categorías, niveles y relaciones de habilidades y talentos. El [Arcanista](classes/arcanista-progression.md), [Teurgo](classes/teurgo-progression.md), [Hechicero](classes/hechicero-progression.md), [Bárbaro](classes/barbaro-progression.md) y [Encantador](classes/encantador-progression.md) declaran requisitos, categorías y afinidades de habilidades y talentos. Zahorí conserva su progresión de especializaciones. El [Místico](classes/mistico-progression.md) declara niveles para sus 60 talentos y sus dos habilidades de rango único, sin afinidades ni incompatibilidades nuevas.

## Dónde se declaran

| Qué | Objeto | Archivo |
| --- | --- | --- |
| Habilidades de una clase | `skillMetadata` | `js/data/classes/<clase>/abilities.mjs` |
| Talentos de una clase | `talentMetadata` | `js/data/classes/<clase>/talents.mjs` |
| Habilidades comunes | `skillMetadata` | `js/data/common-abilities.mjs` |

Las claves son las del catálogo (`S` o `TAL`). `js/data/progression-metadata.mjs` las reúne; no hay que tocarlo.

## Campos

Todos son opcionales.

| Campo | En | Valor | Efecto |
| --- | --- | --- | --- |
| `categories` | ambos | lista de categorías | Organiza, filtra y, en habilidades, decide la pestaña «Ofensivas» del combate. |
| `levels` | habilidades | nivel por rango, p. ej. `[1, 3, 5]` | **Requisito real.** Un rango sin valor exige nivel 1. La técnica gratuita de una escuela del Zahorí también espera al nivel de su primer rango. |
| `level` | talentos | entero ≥ 1 | **Requisito real.** Cada rango es una clave (`baStrength2`) con su propio `level`. |
| `synergies` | ambos | lista de reglas | Recomendado. |
| `affinity` | ambos | lista de reglas | Recomendado si alguna se cumple; **Poco compatible** si hay reglas y ninguna se cumple. |
| `incompatibleWith` | ambos | lista de reglas | No recomendado. |
| `redundantWith` | ambos | lista de reglas | No recomendado. |
| `obsoletedBy` | ambos | lista de reglas | Obsoleto. |

Categorías: `initialOffense` (Ofensiva inicial), `initialSupport` (Apoyo inicial), `offense` (Ofensiva), `defense` (Defensiva), `support` (Apoyo), `mobility` (Movilidad), `control` (Control), `ultimate` (Definitiva). Una clave puede tener varias.

- `initialOffense`: si la clase marca alguna, todo héroe nuevo debe aprender primero al menos una; el borrador no puede adquirir otras técnicas hasta seleccionar una. Los héroes ya guardados no quedan bloqueados. Debe poder aprenderse a nivel 1. Si no marca ninguna, no se exige. Cuenta todo el catálogo de la clase: en el Zahorí, marcar una solo en una escuela obliga a elegirla, así que conviene marcar al menos una por escuela.
- `initialSupport`: opción inicial alternativa para un arquetipo de apoyo. Cuenta junto a `initialOffense` para el requisito inicial, pero no convierte una sanación en ofensiva.
- `ultimate` solo clasifica. La regla de «una definitiva, a partir de cierto nivel» sigue en `character-learning.mjs`; `levels` puede subir ese mínimo, no bajarlo.
- En el menú de combate, `offense` e `initialOffense` van a «Ofensivas» y otra categoría (salvo `ultimate`) a «Otras». Sin categorías decide el tipo de objetivo, como antes.

## Reglas y condiciones

Una regla es `{ when: condición, reason: 'texto para el jugador' }`. Sin `reason` se genera uno a partir del nombre.

Cada condición tiene **una sola** clave:

| Condición | Se cumple cuando |
| --- | --- |
| `{ skill: 'charge', minRank: 2 }` | la habilidad está aprendida (rango mínimo opcional, 1) |
| `{ talent: 'baIra' }` | el talento está adquirido |
| `{ category: 'control', count: 2 }` | hay al menos `count` elementos propios con esa categoría |
| `{ attribute: 0, min: 3, max: 8 }` | los puntos del atributo están en el intervalo |
| `{ weapon: [0, 5] }` | el arma equipada es una de esas (índice de `WEAP`) |
| `{ weaponFamily: [0] }` | la familia del arma es una de esas (`WEAPON_FAMILY`) |
| `{ weaponHands: 2 }` | el arma usa ese número de manos |
| `{ armor: [1, 2] }` | la armadura es una de esas (índice de `ARM`) |
| `{ offhand: ['shield'] }` | la mano secundaria es una de esas (clave de `OFFHAND`; `none` = libre) |
| `{ relic: ['clave'] }` | lleva alguna de esas reliquias |
| `{ all: [ … ] }`, `{ any: [ … ] }`, `{ not: … }` | combinan condiciones |

Índices de atributo: 0 Fuerza, 1 Agilidad, 2 Intelecto, 3 Astucia, 4 Aguante, 5 Espíritu, 6 Versatilidad, 7 Suerte, 8 Maestría, 9 Pericia.

`synergies` e `incompatibleWith` valen en los dos sentidos cuando la condición es directamente `skill` o `talent` sin `minRank`: basta declararlas en un lado. Las demás relaciones solo afectan a quien las declara.

## Estados

Si coinciden varios gana el primero; la explicación conserva todos los motivos.

1. **Descartado** (lo marca el jugador, borde gris)
2. **Obsoleto** (borde violeta)
3. **No recomendado** (borde rojo)
4. **Poco compatible** (borde naranja)
5. **Recomendado** (borde verde)

El repertorio muestra primero las habilidades y talentos que cumplen sus requisitos de aprendizaje y al final los bloqueados (nivel, ofensiva inicial, requisito previo o definitiva única). Dentro de cada bloque el orden es: recomendado, sin clasificar, poco compatible, no recomendado, obsoleto y descartado. Los rangos de un talento se agrupan únicamente dentro del mismo bloque. Los puntos disponibles no reordenan la lista. Ninguna clasificación impide adquirir algo: solo lo hacen los requisitos reales (nivel, requisito previo, puntos, definitiva única).

## Ejemplo

Ilustra el formato sobre claves del Bárbaro. **No es una propuesta de diseño.**

```js
// js/data/classes/barbaro/abilities.mjs
export const skillMetadata = {
  pummel: { categories: ['initialOffense', 'offense'] },
  charge: {
    categories: ['offense', 'mobility'],
    levels: [1, 3, 5],
    synergies: [{ when: { skill: 'knockdown' }, reason: 'Derriba justo después de cargar.' }]
  },
  lowKick: { categories: ['control'], obsoletedBy: [{ when: { skill: 'knockdown', minRank: 3 } }] },
  shout: {
    categories: ['support'],
    affinity: [{ when: { attribute: 5, min: 3 }, reason: 'Requiere una build con Espíritu.' }]
  },
  disarm: {
    incompatibleWith: [{ when: { all: [{ skill: 'charge' }, { offhand: ['shield'] }] } }]
  }
};
```

```js
// js/data/classes/barbaro/talents.mjs
export const talentMetadata = {
  baStrength: { level: 2, affinity: [{ when: { weaponHands: 2 } }] },
  baIra: { synergies: [{ when: { category: 'offense', count: 2 } }] }
};
```

## Comprobar una configuración

`node --test tests/unit/progression.test.mjs` valida los catálogos reales: claves, campos, categorías, niveles y condiciones. No detecta una clase sin ninguna habilidad inicial aprendible ni una cadena de niveles que la deje sin opciones: probar la creación de esa clase.

Las pruebas del sistema usan `tests/fixtures/progression-example.mjs`, inyectado con `platform.progressionMetadata`, así que rellenar los catálogos no las altera.

## Motor y compatibilidad

- `js/systems/build-progression.mjs` es la entrada: `creationIssues`, `creationWarnings`, `evaluate`, `sort`, `repertoire`, `byCategory`. La interfaz no calcula reglas.
- Los niveles limitan **adquirir**: nunca quitan lo ya aprendido en una partida guardada. Las definitivas también exigen nivel 20 para usarse en combate. Zahorí: especializaciones en niveles 1, 6 y 11; Tempestad en 16 e Invocar dragón utilizable desde 20. Las elecciones antiguas se conservan al importar.
- Los descartes se guardan en `player.discarded = {skills, talents}`. Es opcional: las partidas anteriores no lo tienen.
- Atributos y talentos pendientes detienen el avance desde el refugio; los puntos de habilidad pueden reservarse.
