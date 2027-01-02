# Cazal — Bloque D: mazmorras y progresión

El primer distrito conserva sus conexiones, seis encargos anteriores y ruta principal. La escuela y el siguiente distrito siguen fuera de alcance. Las tres mazmorras son opcionales.

## Inventario

| Zona | Contenido nuevo |
| --- | --- |
| Calles | Caserón en ruinas, boca del derrumbe y escombros cerca del borde oriental; acceso a las cuevas sin NPC ni encargo. El centinela retirado ofrece una nueva secundaria. |
| Cuevas | Túnel de entrada, bifurcación de la poza, cámara de las raíces, madriguera y cámara profunda. Tres grupos de ratas (10, 12 y 15 XP más monedas), bolsa (4 monedas), estuche (poción), Príncipe Rata (75 XP), cofre y grieta de regreso tras vencerlo. |
| Alcantarillas | Colector, tuberías, pasarela, rejillas, distribuidor y poza en la guarida. Ratas del colector (13 XP), serpientes del distribuidor (19 XP), registro de mantenimiento (poción) y paso de regreso. Se mantienen el encargo de las serpientes y su colmillo, el cocodrilo (85 XP) con su botín y el alijo de los canaleros. |
| Guarida mafiosa | Puesto de vigilancia (29 XP), zona de mercancía robada y cobradores (46 XP), libro de cuentas y reserva tras vencer al jefe (12 monedas). El jefe conserva el Libro de Talentos y concede 100 XP. El acceso sigue en el edificio del callejón. |

**El precio del silencio:** se acepta y entrega con el centinela retirado. La investigación exige examinar las cuentas en la guarida y derrotar al mafioso; ambos hechos pueden preceder al encargo. La entrega paga 14 monedas y ningún equipo o libro. Es la séptima secundaria.

**Príncipe Rata:** 5 PS, 3 de daño, protección 1 y durabilidad 3. Comparece con 2/3/4/5 ratas para grupos de 1/2/3/4 personajes. Las ratas tienen 3 PS, 1 de daño y movimiento 2. En su quinto turno propio y cada cinco, el Príncipe intenta invocar una en una casilla libre cercana. El combate conserva el valor inicial, sin premios adicionales por las invocaciones.

La victoria da una sola pieza de su tabla: **Corona del Príncipe Rata** (+1 Agilidad y una rata aliada al inicio de cada combate), Guantes de garra cosida (+1 Pericia), Botas forradas de pelaje (+1 movimiento) o Guantes de placas de hueso (+1 protección). El **Manual de Intelecto** del cofre posterior es fijo y no se incluye en la tabla; en cooperativo va a quien lo abre sin votación. En solitario con varios personajes se puede elegir titular. La apertura y la entrega son persistentes.

## Progresión y conocimiento

Cada personaje recibe la XP completa del encuentro. Se gana un nivel cada 100 XP, con sobrante, beneficios vigentes y posibles subidas múltiples. Los guardados previos conservan nivel y beneficios y parten de cero XP parciales. La expedición clásica conserva sus reglas. La victoria y el panel de personajes muestran el progreso; solo se anuncia una subida si ocurrió.

Estimación desde nivel 1, no resultado de un recorrido completo jugado:

| Ruta | Suma orientativa al salir del distrito | Resultado |
| --- | ---: | --- |
| Principal (acecho y almacén) | 110 XP | Nivel 2, 10 XP parciales |
| Parcial (principal, serpientes, cocodrilo, tres grupos de las cuevas y Príncipe) | 325 XP | Nivel 4, 25 XP parciales |
| Completa (principal y los 15 encuentros regionales) | 623 XP | Nivel 7, 23 XP parciales |

La XP de los jefes pesa más que la fauna común, pero no es requisito para seguir la ruta principal. Los objetivos de investigación no vuelven a pagar la XP del combate. No se alteraron las estadísticas de los jefes antiguos para forzar el nivel de salida.

La niebla usa el terreno recorrido y confirmado, no la entrada al mapa. El acceso secreto no figura en el selector inicial; el mapa recuerda el paso descubierto. La cueva usa goteos y chillidos propios; alcantarillas y guarida conservan sus ambientes diferenciados, con avisos locales de encuentros. La exploración sigue suspendida cuando el combate la cubre.

## Medición visual

Chromium 161.0.8219.4 con SwiftShader, cámaras iguales por pareja, escala interna fija. Directorio: `/home/ubuntu/cazal-bloque-d-screenshots/`; datos en `before-equal-resolution-metrics.json` y `after-equal-resolution-metrics.json`.

| Toma | Resolución interna | Llamadas | Triángulos | Geometrías | Texturas |
| --- | --- | ---: | ---: | ---: | ---: |
| Mercado | 1440×744 | 824 → 824 | 732 927 → 732 927 | 528 → 505 | 58 → 53 |
| Alcantarillas | 1440×744 | 184 → 208 | 86 865 → 93 065 | 85 → 94 | 23 → 26 |
| Guarida | 1440×744 | 244 → 387 | 108 347 → 181 055 | 122 → 185 | 34 → 39 |
| Mercado móvil | 390×409 | 800 → 800 | 723 903 → 723 903 | 515 → 497 | 57 → 50 |

Las tomas del mercado no reducen llamadas ni triángulos. Los recuentos de recursos residentes dependen de los modelos cargados en ese momento. El nuevo contenido aumenta el coste observable en las alcantarillas y, especialmente, en la guarida. Estas mediciones no son una prueba de FPS, memoria real ni rendimiento en un teléfono físico.

Capturas comparables: pares `before-*` / `after-*`, con sufijos `market-1440x900.png`, `sewer-1440x900.png`, `mafia-1440x900.png` y `mobile-390x844.png`. `exploration-caves-mobile-390x844.png` muestra la poza en emulación móvil; no hay escenario anterior equivalente. En esa toma (390×409), Chromium registró 168 llamadas, 102 557 triángulos, 87 geometrías y 23 texturas.

## Comprobaciones

- `node pruebas.cjs`: 1491 pruebas, 1491 aprobadas, 0 fallos.
- `node scripts/ci/check-line-limits.mjs`: límites aprobados.
- `node scripts/dev/validate-content.mjs`: 0 errores, 38 avisos; entre ellos quedan solapes de decoración que se excluye del tablero.
- `node scripts/scenarios/validate.mjs`: 0 errores.
- `python3 -u tests/e2e/scenarios_3d.py`: «Escenarios 3D: exploración, colisiones, interacciones, transición, editor, JSON y vista móvil OK».
- `python3 -u tests/e2e/expedition.py`: «Menú, tutorial, códice, expedición, combate libre y cinco ventanas OK».
- `python3 -u tests/e2e/multiplayer.py`: el primer intento no terminó el combate de dos jugadores dentro del límite de la prueba. En ejecuciones separadas con `PLAYERS=2` y `PLAYERS=4`: «Campaña cooperativa (2 navegadores) OK» y «Campaña cooperativa (4 navegadores) OK». La repetición de dos jugadores sobre la base también pasó; la causa del primer fallo no quedó demostrada.
- `python3 -u tests/e2e/exploration_map.py`: «Mapa: minimapa, mapa regional, diario, seguimiento, móvil, transiciones y dos jugadores OK».
- Los E2E generales no recorren las tres mazmorras completas en cooperativo. La cadencia de la llamada, la Corona, la asignación del manual y el botín del Príncipe tienen pruebas de módulos; queda pendiente verificarlos juntos en un recorrido cooperativo completo y probar en un teléfono físico.
