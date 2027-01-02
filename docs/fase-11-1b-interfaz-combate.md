# Fase 11.1B — Interfaz, accesibilidad y experiencia de combate

## Superficies y decisiones

La arena 3D sigue siendo el tablero visible. La cabecera reúne el héroe activo,
el orden de turno, las acciones, los PS, el FV y el movimiento. El panel de
acciones conserva el repertorio completo y la personalización de favoritas.
En «Objetivo y detalles del turno» se consultan la protección, la durabilidad,
los estados y los recursos de clase sin cubrir permanentemente la arena.

Los atajos muestran hasta tres habilidades en escritorio, dos en pantallas
intermedias y una en pantallas estrechas. Se priorizan las habilidades disponibles: primero las favoritas en su orden elegido,
y después las habituales (frecuencia de uso y orden aprendido como desempate).
Las favoritas bloqueadas siguen en el repertorio con su motivo; solo ocupan un
atajo si no quedan suficientes opciones disponibles. Esto evita que la primera
favorita inutilizable consuma el único atajo visible en pantallas estrechas.
No se altera la lista de favoritas guardada ni se ejecutan acciones automáticamente. El botón de información
de cada atajo no ejecuta la habilidad.

`js/systems/combat-preview.mjs` usa las consultas de validez y ocupación del
motor y comparte la búsqueda de caminos y el cálculo base de curación. La
previsualización identifica obstáculos, lado del objetivo, alcance y, cuando
existe una consulta aplicable, áreas, trayectorias y destinos. El golpe normal
muestra daño base, no daño final; las técnicas sin estimación fiable no muestran
una cifra. La tarjeta de confirmación, especialmente útil en pantalla táctil,
utiliza la misma consulta de la casilla para mostrar daño base, curación estimada,
camino, destino y cantidad de objetivos previstos cuando están disponibles.
Los ataques contextuales directos y la opción sin confirmación no ganan pasos
ni consultas adicionales. La vista no resuelve órdenes ni consume azar. Los indicadores de
Arcanista, Hechicero, Teúrgo, Zahorí, Bárbaro, Encantador y Místico leen los
recursos vigentes; no agregan recursos ni cambian sus reglas.

## Pasos de las acciones frecuentes

Se cuenta desde el tablero durante el turno propio; se excluyen animaciones
y movimientos de cámara. «Con confirmación» significa que la opción local
está activada.

| Acción | 11.1A | 11.1B |
| --- | ---: | ---: |
| Mover a una casilla válida, con confirmación | 2 | 2 |
| Ataque normal contextual de escritorio | 1 | 1 |
| Ataque normal contextual táctil, con confirmación | 1 | 2 |
| Usar una habilidad visible en el acceso rápido, con confirmación | 3 | 3 |
| Usar una segunda favorita visible, con confirmación | 5 por el repertorio | 3 desde la barra |
| Cancelar una selección o terminar el turno | 1 | 1 |

Con la confirmación desactivada se elimina ese paso para el movimiento,
las habilidades y los ataques contextuales táctiles. Los ataques contextuales
con ratón conservan el clic directo de 11.1A.

## Auditoría de 11.1A

- El registrador compara la ocupación antes y después de la resolución.
  Apariciones, retiradas y transiciones de vida impiden seleccionar casillas
  mientras la representación está desfasada; la escena vuelve a admitir
  entrada al terminar la sincronización. Los impactos sin cambio de
  ocupación conservan la reproducción no bloqueante.
- El tablero 3D conserva el tipo de puntero al delegar la selección. Un toque
  contextual pasa por la confirmación local en vez de saltársela; teclado y
  ratón no se tratan como toques.
- Una casilla inválida, Escape y el clic secundario conservan la cancelación de
  11.1A. La selección normal no vuelve a resolver una orden durante una
  reproducción que bloquea el tablero.
- En cooperativo, la escena se actualiza a partir de la instantánea confirmada
  por el servidor. Una selección solo se conserva si sigue actuando el mismo
  héroe y la habilidad todavía existe. El cliente no resuelve órdenes ni altera
  la autoridad del servidor.

## Tutorial y dispositivos

La ayuda repasa movimiento, ataque normal, habilidad, acciones/PS/FV, objetivo
y alcance, fin de turno, recuperación y recursos de clase. Es opcional; se puede
omitir y reabrir desde «Ayuda». El progreso se guarda en el navegador.

Comparación: escritorio 1440×900, móvil vertical 390×844 y móvil horizontal
844×390. Las comprobaciones móviles son en Chromium con emulación táctil,
no en un dispositivo físico. Teclado virtual, áreas seguras y zoom nativo
quedan pendientes de una comprobación en dispositivo real.
