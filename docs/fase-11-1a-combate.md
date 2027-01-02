# Fase 11.1A · Agilización del combate

La referencia es `origin/develop` en `9d8adea57059f951ab0cdb0ef43d3e8051c2330d`.
Esta entrega cambia la interacción y la presentación, no las acciones legales, sus costes,
el orden de turnos, el azar, el formato de guardado ni la autoridad del servidor.

## Auditoría y métricas

- **Entrada y reglas.** El lienzo 3D delega en la rejilla oculta. La proyección de
  `combat-tiles.mjs` ya consultaba al motor para marcar ataques contextuales desde «Mover»,
  incluso los lanzamientos según el equipo. `battle-targets.mjs` añadía el mismo paso de
  confirmación a un clic contextual que a una selección deliberada. Escape ya existía en el
  menú de acciones; una casilla incorrecta no abandonaba la selección.
- **IA.** `combat-turns.mjs` y `enemy-ai.mjs` resuelven de forma síncrona.
  El tiempo percibido no equivale al tiempo de decisión: el registro se reproduce después.
  En 50 sesiones aisladas de Node (Ada, Bárbaro; dos enemigos; azar fijo 0,2),
  por versión, tras 10 sesiones de calentamiento, se midió el primer fin de turno con
  `performance.now()`: mediana **19,22 → 16,86 ms**, p95 **50,56 → 27,58 ms**.
  Incluye resolver turno y proyectar el estado, no solo la decisión. El trayecto de dominio
  es el mismo en ambas versiones; la variación no demuestra una mejora de cálculo de la IA.
- **Presentación.** `js/combat/playback.mjs` solo toma instantáneas. `board-scene.mjs`
  aplica clips, desplazamientos y VFX; `js/audio/` programa sonidos a partir del mismo golpe.
  Antes el tablero rechazaba órdenes mientras mostraba incluso un golpe sin desplazamiento.
  Un movimiento o un final de encuentro sí requiere reconciliar el tablero antes de usarlo.
- **Cooperativo.** `online-combat.mjs` solo consulta reglas en la copia local; envía la
  intención y el servidor acepta o rechaza. `combat-replay.mjs` reproduce por revisión y limita
  la cola. Ni las revisiones, las esperas de red, la reconexión ni sus mensajes cambian.

### Línea base de renderizado

Mismo encuentro y semilla en Chromium con SwiftShader, perfil medio y tablero en reposo;
muestreo de fotogramas y llamadas de dibujo desde la escena 3D. Móvil es una ventana
emulada, no un dispositivo físico.

| Ventana | FPS antes → después | Intervalo p95 (ms) | Llamadas de dibujo por fotograma |
| --- | ---: | ---: | ---: |
| 1440×900 | 4 → 5 | 366,6 → 283,3 | 390,4 → 390,4 |
| 390×844 | 6 → 8 | 216,7 → 150,0 | 387,4 → 387,4 |

Las cifras de tiempo son orientativas: ejecución por software y carga concurrente del
entorno. No son evidencia de una mejora de FPS ni un presupuesto para 11.1G.

### Interacciones

Se cuentan clics desde «Mover», en el tablero, con «Confirmar acciones» activado,
sin acciones previas pendientes y con el objetivo válido.

| Acción | Antes | Después |
| --- | ---: | ---: |
| Moverse a una casilla | 2 (casilla + confirmar) | 2; 1 si se desactivan las confirmaciones |
| Ataque básico contextual | 2 (enemigo + confirmar) | **1** |
| Habilidad del acceso rápido con objetivo | 5 (habilidades, categoría, habilidad, objetivo, confirmar) | **3**; 2 sin confirmar |
| Cancelar con Escape o el botón de cancelar | 1 | 1 |
| Cancelar desde la selección con clic derecho o casilla inválida | No cancelaba | **1** |
| Finalizar turno manualmente | 1 | 1 |

«Rápida» reutiliza una favorita disponible o la habilidad disponible que el menú prioriza;
el resto del repertorio y la confirmación deliberada siguen accesibles. Pulsar la casilla
propia solo cancela si no es un destino válido: no impide las técnicas personales ni las áreas
válidas. Ninguna de estas rutas decide costes, alcance o munición en la vista.

### Esperas de presentación (ms)

| Tramo | Antes | Después a 1× / 1.5× / 2× |
| --- | ---: | ---: |
| Fin automático de un turno agotado (si está habilitado / obligatorio) | 180 | **0**, siguiente tarea del navegador; conserva los controles de reservas y estado |
| Paso en solitario, normal o con desplazamiento | 1100 | 1100 / 733 / 550 |
| Paso en solitario, enemigo o familiar sin desplazamiento | 1100 | **500 / 333 / 250** |
| Paso cooperativo animado, normal | hasta 700 | 700 / 467 / 350, limitado por la duración del lote |
| Paso cooperativo animado, enemigo o familiar sin desplazamiento | hasta 700 | **500 / 333 / 250** |

Los impactos consecutivos sin movimiento que no comparten participantes pueden compartir
un paso. Los que comparten unidad, los desplazamientos y los pasos con dependencias
conservan su orden. En solitario los golpes que no desplazan ni derrotan a una unidad no
bloquean la entrada. Si cambia la ocupación, un clic durante la reproducción la omite
sin elegir una casilla que aún muestra la figura anterior. La última acción de un encuentro
sigue siendo solo presentación hasta mostrar el resultado.

En cooperativo, solo se permite actuar mientras se reproduce si ya se muestra la última
instantánea confirmada, no hay cambios de ocupación pendientes y el turno es propio. Una orden
desde esa vista interrumpe la presentación y se envía al servidor; una vista vieja o ajena
nunca envía la orden. Se mantiene la cola para el resto de los casos.

El selector **Velocidad de animaciones** persiste en `tq:combat-animation-speed`,
fuera de la partida, y escala el reloj de clips, VFX y esperas de reproducción.
También adelanta las marcas de sonido para mantener el contacto, sin cambiar el tono ni
acelerar la música. El sonido de cierre y la reproducción solo sonora con movimiento
reducido mantienen su ritmo. Una espera de reproducción ya programada cambia a partir del
siguiente paso; el reloj 3D cambia en el siguiente fotograma.

## Decisiones para las siguientes subfases

| Subfase | Decisión de arquitectura; no implementada aquí |
| --- | --- |
| 11.1B · Interfaz y tutorial | Consumir las proyecciones y consultas de la sesión para ayudas, objetivos y costes. Reutilizar el tutorial y las preferencias existentes. |
| 11.1C · Impacto audiovisual | Ampliar los eventos observables y registros de animación, efectos y audio; conservar las marcas de contacto y el reloj local, sin disparar reglas desde un clip. |
| 11.1D · Entorno | Añadir datos tácticos declarativos al validador/editor y una proyección explícita al motor. Separar colisión y ocupación autoritativas de la decoración. |
| 11.1E · IA | Conservar resolución síncrona y determinista; introducir perfiles mediante decisiones acotadas y medir su coste antes de cambiar prioridades. |
| 11.1F · Objetivos | Modelar condiciones como estado y reglas autoritativas; proyectar progreso a la interfaz y versionar el formato si fuese necesario. |
| 11.1G · Rendimiento y validación | Repetir las mediciones con GPU física y escenas con VFX; medir memoria, partículas, rutas y tráfico antes de ajustar perfiles o preparar los encuentros de prueba. |

### Ajuste posterior: rondas automáticas extensas en solitario

El combate cooperativo ya limita el tiempo del lote. En solitario, las rondas de
muchos enemigos o familiares podían acumular esperas de 500 ms por impacto y
1100 ms por desplazamiento. Se aplica un presupuesto orientativo de 4000 ms
a los pasos exclusivamente automáticos del lote a velocidad 1×, reduciendo
proporcionalmente sus esperas si exceden el presupuesto. Se conserva un mínimo
de 180 ms por paso antes de aplicar la velocidad elegida, por lo que una horda
extrema puede sobrepasar los cuatro segundos. Los pasos propios o mixtos
mantienen sus tiempos. No se eliminan eventos, no se modifica la ocupación ni
se permite seleccionar una casilla desfasada. Pausa, avance, omisión, velocidad,
movimiento reducido y cierre conservan sus controles y reglas.

La prueba focalizada `tests/unit/solo-playback-pace.test.mjs` contrasta lotes
cortos, prolongados, mixtos y extremos; comprueba tiempos programados, no FPS
ni latencia real del dispositivo.
