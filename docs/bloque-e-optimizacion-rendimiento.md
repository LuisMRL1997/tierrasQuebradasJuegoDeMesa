# Bloque E: rendimiento de exploración y combate

## Diagnóstico

La base es `770da25be595878e37beb7392628b9a274d1f23f` de `develop`.
El mercado supera las 800 llamadas por imagen; la guarida, con unos 181 000
triángulos, es la más costosa de las tres mazmorras en las tomas de referencia.
La calle ya agrupa suelo y decoración por sectores: aún creaba una malla por
pieza de numerosos objetos declarados en el mapa. En combate, aun con cámara y
unidades quietas, cada imagen volvía a proyectar todas las etiquetas, escribir
sus estilos y serializar los puntos de la cuadrícula antes de decidir si recalcular
la oclusión. La prueba con veinte figuras reproduce esa carga de etiquetas,
pero no simula la habilidad de invocación.

## Cambios

- Instancias para piezas estáticas opacas con la misma geometría, material y
  configuración de sombras, agrupadas en sectores de ocho unidades. Three.js
  descarta los lotes fuera del frustum. No se agrupan oclusores, modelos
  externos, mallas transparentes, objetos ocultos ni obstáculos seleccionables
  del tablero. El editor no activa la agrupación.
- Se actualizan esqueletos de NPC ambientales solo dentro del frustum con un
  margen de dos unidades; no se ocultan figuras ni se modifica la simulación.
  Las presentaciones y partículas dejan de actualizarse durante los fotogramas
  que el renderizador omite. Dos descensos sostenidos de resolución activan
  un perfil ambiental conservador: reduce partículas y desactiva la sombra
  solar dinámica donde exista, sin alterar niebla, arquitectura ni información
  táctica. No oscila si el tiempo entre imágenes vuelve a bajar.
- Combate: se conservan las etiquetas y se actualizan sus estilos cuando
  cambia la cámara, el tamaño o su posición; el medidor se escribe al cambiar
  los PS. La oclusión no procesa las casillas cada imagen y se invalida al
  recibir un tablero. No se reutiliza una representación confirmada anterior
  para admitir órdenes: se conserva la espera al sincronizar y al reproducir.
- La escena de combate comparte cargas del mismo mapa base, incluso entre
  regiones alternativas; no conserva geometrías GPU de arenas descartadas.
  Las cargas fallidas son reintentables. Se limpian los mezcladores de
  exploración y se liberan los NPC ya cargados si falla otro de la misma tanda.
- Cooperativo: las notificaciones de cliente con la misma secuencia y
  conexión no reconstruyen la vista de exploración. Las poses de movimiento
  idénticas tienen un latido de un segundo; no se omiten cambios de pose,
  movimientos autoritativos de parcela, acecho o parada, ni la validación del
  servidor. Se reinicia el filtro al cambiar de mapa o de conexión.

## Medición

Capturas, JSON y guiones de medición en `/home/ubuntu/bloque-e-screenshots/`.
Chromium 161.0.8219.4 con SwiftShader, perfil limpio, escala de píxel fija a 1
en ambas ramas. Exploración de escritorio a 1440 × 900 y móvil emulado a
390 × 844; combate a 1440 × 900. Los tamaños internos son los del lienzo, no
los de la ventana. Las cifras de GPU son contadores de Three.js por imagen, no
bytes. La toma de invocaciones añade doce ratas solo a la proyección visual
mediante instrumentación externa, sin modificar el motor ni el juego.

Valores antes → después. Los intervalos son medianas de las imágenes de una
ventana corta, con pocas muestras en las tomas más pesadas. «Carga» mide hasta
la primera vista disponible en exploración y hasta las figuras dibujadas en
combate; no es el tiempo de descarga de un activo.

| Toma | Lienzo | Llamadas | Triángulos | Geometrías / texturas | Carga (ms) | Intervalo (ms) |
| --- | --- | ---: | ---: | --- | ---: | ---: |
| Mercado | 1440 × 744 | 824 → 825 | 732 927 → 733 167 | 505 / 53 → 505 / 53 | 2 136 → 4 014 | 835 → 2 033 |
| Calle principal | 1440 × 744 | 802 → 781 | 681 131 → 681 931 | 461 / 52 → 461 / 52 | 2 596 → 4 543 | 2 536 → 3 555 |
| Callejón | 1440 × 744 | 841 → 839 | 731 963 → 731 963 | 559 / 56 → 559 / 56 | 3 335 → 7 031 | 1 179 → 3 381 |
| Alcantarillas | 1440 × 744 | 208 → 205 | 93 065 → 93 065 | 94 / 26 → 94 / 26 | 2 198 → 4 566 | 313 → 981 |
| Guarida | 1440 × 744 | 387 → 384 | 181 055 → 181 055 | 185 / 39 → 185 / 39 | 1 288 → 2 577 | 510 → 1 406 |
| Cuevas | 1440 × 744 | 164 → 164 | 112 957 → 112 957 | 110 / 32 → 110 / 32 | 19 156 → 18 240 | 776 → 848 |
| Mercado móvil | 390 × 409 | 800 → 800 | 723 903 → 723 903 | 497 / 50 → 497 / 50 | 3 098 → 2 634 | 1 283 → 811 |
| Combate normal | 745 × 668 | 525 → 459 | 206 490 → 204 708 | 230 / 44 → 234 / 47 | 48 603 → 61 227 | 1 558 → 1 614 |
| Príncipe Rata | 745 × 668 | 288 → 288 | 112 787 → 112 787 | 136 / 29 → 136 / 29 | 13 715 → 16 894 | 373 → 525 |
| Jefe + 12 invocaciones | 745 × 668 | 372 → 372 | 131 891 → 131 891 | 136 / 41 → 136 / 41 | 10 430 → 20 000 | 254 → 743 |

La reducción principal fue de 66 llamadas en combate normal (12,6 %). La
agrupación puede enviar más triángulos si solo una parte del lote es visible.
En combate normal se fijó la fuente aleatoria en el navegador y ambas tomas
tienen seis figuras; algunas apariencias de enemigos difieren, por lo que no
se atribuye toda la variación de recursos a la agrupación. Las figuras y
marcas del tablero siguen visibles en los pares revisados.

El circuito de transiciones fue alcantarillas → cuevas → guarida, dos veces.
El primer fotograma tras devolver el control puede pertenecer a la escena
saliente; por eso los contadores no se interpretan por destino. En ambos
recorridos se obtuvo la misma secuencia de geometrías/texturas:
185/39, 110/29, 114/26, 222/33, 110/29, 114/26. Terminó sin crecimiento en
la segunda vuelta a la guarida. Duraciones de las seis transiciones antes
→ después en ms: 5653 → 3817, 2820 → 4334, 3192 → 5250, 5983 → 4942,
3191 → 3183, 5047 → 3075.

## Verificación

- `node scripts/ci/check-line-limits.mjs`: «Límites de líneas aprobados: máximo general de 1000 líneas y techos de AGENTS.md.»
- `node pruebas.cjs`: 1516 pruebas aprobadas, 0 fallos. Incluye el perfil ambiental y el filtro de presencia.
- `node scripts/dev/validate-content.mjs`: «0 errores; 38 avisos.»
- `node scripts/scenarios/validate.mjs`: «0 errores.»
- Playwright, con `python3 -u tests/e2e/<archivo>`:
  - `scenarios_3d.py`: «Escenarios 3D: exploración, colisiones, interacciones, transición, editor, JSON y vista móvil OK»
  - `combat_scenarios.py`: «Combate en escenarios: ambientaciones, cámara, cuadrícula, respaldo, liberación y editor OK»
  - `exploration_map.py`: «Mapa: minimapa, mapa regional, diario, seguimiento, móvil, transiciones y dos jugadores OK»
  - `expedition.py`: «Menú, tutorial, códice, expedición, combate libre y cinco ventanas OK»
  - `multiplayer.py`: «Campaña cooperativa (2,4 navegadores) OK»
  Se comprueban las piezas seleccionables y oclusoras, el descarte de animación
  sin alterar visibilidad, la liberación de lotes y arenas, los efectos manuales
  y las capas tácticas sobre los charcos.
- Comparación visual de las diez parejas a escala fija en
  `/home/ubuntu/bloque-e-screenshots/`; el combate normal tiene variación de
  apariencia en los enemigos.

## Límites y próximos pasos

No se midió en un teléfono físico. Los intervalos y tiempos de carga de este
entorno incluyen rasterización por software, arranque, compilación de shaders
y contención con otros procesos; no acreditan una mejora de FPS ni el objetivo
orientativo de 30 FPS. Tampoco cuantifican el consumo de VRAM, la latencia de
entrada en móvil real ni el comportamiento térmico de una sesión larga. Medir
en un móvil de gama media antes de calibrar un presupuesto de luces, de detalle
ambiental o de distancia de dibujo más agresivo. No bajar el alcance de
personajes ni obstáculos para alcanzar una cifra.
