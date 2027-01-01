# Efectos visuales y habilidades 3D

Sistema de efectos del combate 3D (`js/vfx3d/`). Solo observa el combate ya resuelto: no cambia reglas ni estado, no usa el azar del motor y el juego funciona igual con los efectos desactivados. No añade dependencias (usa el Three.js ya cargado) ni un renderizador propio, por lo que sigue siendo compatible con GitHub Pages.

La matriz por habilidad está en [vfx-3d-cobertura.md](vfx-3d-cobertura.md).

## Arquitectura

| Módulo | Responsabilidad |
| --- | --- |
| `skills/*.mjs`, `define.mjs` | Configuración declarativa por identificador estable de habilidad. |
| `components.mjs`, `palettes.mjs` | Biblioteca de componentes y colores. |
| `schema.mjs`, `registry.mjs`, `catalog.mjs` | Validación, registro, resolución e importación/exportación JSON. |
| `timeline.mjs` | Convierte un efecto en instancias con inicio, duración, origen y destino. El impacto coincide con el instante en que el tablero actualiza los PS. |
| `runtime.mjs` | Ciclo de vida, límite de partículas, calidad, efectos persistentes y limpieza. |
| `primitives.mjs`, `stage.mjs` | Geometría Three.js y anclajes sobre una escena existente. |
| `event-plan.mjs`, `states.mjs`, `fields.mjs` | Traducen acontecimientos, estados de unidades y zonas del motor. No importan Three.js. |
| `random.mjs` | Azar visual propio, sembrado por efecto. |
| `settings.mjs` | Preferencia de calidad (`tq:vfx-quality`). |
| `js/combat3d/vfx-bridge.mjs` | Única unión con el combate 3D. |

Flujo en combate:

1. Cada paso de `CombatPlayback` llega a `vfx.event()`. La animación corporal sigue saliendo de `playbackCues`; el efecto añade preparación, trayecto, impacto y muerte.
2. Las técnicas que no cambian PS ni casillas (escudos, formas, invocaciones) no dejan un acontecimiento representable. `BattleView.run` envía entonces `{ sourceId, skillId, aim }` a `vfx.cast()`, solo si la acción gastó recursos.
3. Tras cada sincronización, `vfx.sync()` dibuja los estados y zonas presentes en el estado real y detecta figuras que aparecen, cambian o desaparecen. Ningún temporizador visual decide cuándo termina un estado.

Omitir o cambiar de acción cancela los efectos pasajeros; volver a clásico o cerrar el combate libera todo. Con movimiento reducido se muestra un fotograma fijo del impacto durante un paso.

## Componentes

| Familia | Componentes |
| --- | --- |
| Físico | corte, estocada, contundente, punetazo, zarpazo, mordisco, critico, bloqueo, esquiva, onda, polvo |
| Distancia | flecha, disparo, arrojadiza, disco, piedra, proyectil, multiple, rebote, rayo, cadena, descenso |
| Elemental | llamas, esquirlas, chispas, tornado, salpicadura, escombros, acido, explosion, corriente |
| Espiritual | luz, destello, almas, drenaje, vinculo, corrupcion, portal, singularidad, distorsion, disolucion, levitacion, transformacion, invocacion, eco |
| Apoyo | curacion, recurso, potenciacion, escudo, aura, bendicion, debilitamiento, reparacion, estrellas |
| Campo | circulo, enredaderas, anillos, cadenas, prision, trampa, tecnologico, casillas |

Cada componente es una primitiva (`PRIMITIVES`) con parámetros. `critico` y `esquiva` están disponibles, pero el combate no los dispara (ver limitaciones).

El renderizador comparte texturas procedurales por escena: las partículas toman el acabado de la paleta, y las estrellas, estelas, sellos rúnicos y tajos tienen máscaras propias. El teletransporte usa las dos casillas del evento confirmado; la figura desaparece y cambia de casilla al abrirse la grieta de llegada, sin recorrer las casillas intermedias.

## Configuración

```json
{
  "id": "miTecnica",
  "coverage": "composed",
  "palette": "fuego",
  "body": "cast",
  "cast": [{ "component": "anillos", "anchor": "hand_r" }],
  "travel": { "component": "proyectil", "anchor": "hand_r" },
  "impact": [{ "component": "explosion", "size": 0.8, "delay": 0.1 }],
  "note": "Texto libre"
}
```

- Obligatorios: `id` (hasta 64 letras, cifras, `_`, `:` o `-`), `coverage` (`specific`, `composed`, `generic`, `pending`) y `palette` (nombre o `{ "primary", "secondary", "glow" }` en hexadecimal).
- Paso: `component`, y opcionalmente `anchor` (`hand_r`, `hand_l`, `weapon_tip`, `weapon_muzzle`, `head`, `chest`, `ground`, `origin`), `count` 1–64, `size` 0,02–3, `palette` y `delay` 0–1.
- Máximo 6 pasos en `cast` y en `impact`. Los campos desconocidos se rechazan. La importación es de todo o nada.
- `body` (`cast`, `attack_melee`, `attack_ranged`) indica el gesto del ejecutor en el laboratorio y al reproducir ataques en el tablero.

## Cómo ampliar

- **Habilidad:** añadir la entrada en `js/vfx3d/skills/<clase>.mjs` con el mismo identificador que en `js/data/abilities.mjs`, regenerar la matriz (`node scripts/vfx3d/coverage-matrix.mjs`) y ejecutar las pruebas. No hace falta tocar la infraestructura.
- **Variante de color:** `palette` en el efecto o en un paso, o una entrada nueva en `palettes.mjs`.
- **Componente:** una entrada en `components.mjs`; solo si ninguna primitiva sirve, añadirla en `PRIMITIVES` y `primitives.mjs`.
- **Modelos y esqueletos nuevos:** los anclajes salen de `js/animations3d/anchors.mjs`. Una anatomía sin anclaje usa una altura aproximada sobre la casilla.
- **Otro juego:** reutilizar `vfx3d` sin `skills/`, `catalog.mjs`, `event-plan.mjs`, `states.mjs` ni `fields.mjs`; crear un registro con `createEffectRegistry({ sources, fallbacks })` y un escenario con `createVfxStage({ scene, getUnit, quality, reduced })`. `getUnit(id)` devuelve `{ root, model, data: { anatomy, grip } }`. `stage.mjs` importa `states.mjs` y `fields.mjs` para los persistentes: sustituirlos por las tablas propias.

## Identidad por clase

| Clase | Colores y motivos | Fuente |
| --- | --- | --- |
| Teurgo | Dorado, blanco cálido y verde; raíces, vínculos y halos | [teurgo-design.md](classes/teurgo-design.md) y encargo de la fase |
| Zahorí | Color por elemento; Normalidad en salmón y durazno, Deformidad en naranja y rojo | Encargo de la fase |
| Hechicero | Esmeralda, cristal, anillos y cadenas | [hechicero-art.md](classes/hechicero-art.md), que prevalece sobre la terminología espectral del encargo |
| Arcanista | Azul marino y eléctrico (Firmamento), violeta profundo (Abismo) | [arcanista-art.md](classes/arcanista-art.md) |
| Bárbaro | Cobre, bronce y naranja quemado; presión y polvo, sin objetos orbitales | [barbaro-art.md](classes/barbaro-art.md) |
| Encantador | Energía de dispositivos, minas, reparación y propulsión | Encargo de la fase |
| Místico | Rosa y magenta, vínculos y ecos. Al usar una habilidad de otra clase se reutiliza su efecto y se añade un eco | Encargo de la fase |

Teurgo, Zahorí, Encantador y Místico no tienen un documento artístico de paleta: su dirección visual es provisional hasta que se apruebe.

## Niveles de cobertura

1. **Específico:** composición ajustada a una dirección documentada.
2. **Composición:** componentes reutilizables elegidos para la habilidad. No es una animación propia.
3. **Genérico:** respaldo por arma, anatomía o tipo de acontecimiento.
4. **Pendiente:** sin diseño o integración. Ninguna habilidad del catálogo está en este nivel; las limitaciones siguientes sí quedan pendientes.

## Calidad y accesibilidad

El tablero 3D ofrece «Sin efectos», bajos, medios (por defecto) y altos, con límites de 0, 120, 260 y 480 partículas. La preferencia de movimiento reducido del sistema reduce la densidad y fija la imagen. No hay destellos a pantalla completa.

## Laboratorio

`vfx-lab.html` (con `python servir.py`): clase, familia y habilidad; reproducir, pausar y reiniciar; tamaño, color, forma de área, estado persistente, calidad, efectos reducidos, anclajes, importación y exportación JSON y lista de genéricos o pendientes.

## Limitaciones y pendientes

- El motor no marca críticos y no distingue esquiva de bloqueo: un golpe hostil sin daño muestra el efecto de la habilidad o un bloqueo.
- Las reacciones, talentos y técnicas enemigas que no cambian PS ni casillas no tienen efecto propio. Los acontecimientos sin habilidad identificada usan el respaldo genérico.
- Las áreas de un solo uso se muestran sobre cada objetivo confirmado; no se pintan sus casillas, conos ni líneas. Las zonas persistentes sí usan las casillas cuadradas del estado. Conos, líneas y círculos solo se previsualizan en el laboratorio.
- No se encontró un estado de invisibilidad en el motor y no se representa.
- Los estados comparten un componente por tipo; no hay uno distinto por cada habilidad que los causa.
- Sin validar en un móvil físico.

## Pruebas

`tests/unit/vfx3d-*.test.mjs`, `tests/e2e/vfx_lab.py` y la comprobación de calidad en `tests/e2e/combat_3d.py`.
