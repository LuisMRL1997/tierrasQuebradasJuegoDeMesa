# Cazal — Bloque C: misiones, secretos y exploración

Las Calles de Cazal son el primer distrito explorable, no toda la ciudad. Las pistas amplían la historia del barrio sin adelantar la escuela ni exigir una secundaria para seguir la investigación de Choco.

## Misiones secundarias

| Misión | Qué se investiga o resuelve | Recompensa del grupo |
| --- | --- | --- |
| Limpieza de la ciudad | Recoger las diez bolsas para la barrendera. | Manual de Aguante (sin cambios). |
| Serpientes en las alcantarillas | Resolver el encuentro de serpientes para el pocero. | Colmillo de serpiente pequeño (sin cambios). |
| Una pertenencia perdida | Leer el aviso del puente cortado, encontrar la cartera de una maestra y hablar con la vecina. | Manual de Intelecto. |
| El comerciante amenazado | Hablar con la panadera y despejar la ruta de reparto que bloquean los malandros del sur. | 8 monedas en total; el servidor aplica el reparto habitual. |
| El contrabando de Cazal | Cotejar las marcas del mercado, la guía del almacén y el sello del canal; presentar el rastro al guardia retirado. | Sello del canal: +1 Astucia y +1 alcance de habilidades a distancia. |
| Herramientas del taller | Seguir la pista del préstamo preguntando a la obrera, buscar el estuche y volver con el transeúnte. | Manual de Fuerza. |

El catálogo de misiones usa objetivos declarativos. Las pistas y las victorias anteriores a la aceptación cuentan cuando se comprueba el progreso. Cada misión completada deja un único registro de botín; los manuales, la daga y la reliquia se adjudican por elección individual o votación del grupo en cooperativo. Solo los manuales conceden Fuerza o Intelecto. No cambiaron las recompensas del cocodrilo ni del mafioso.

El Sello del canal (🧭) es el distintivo con el que los contrabandistas reconocían los cargamentos. Lo entrega el guardia retirado al cotejar las tres pistas. No deriva de una pieza básica: su alcance adicional permite a un héroe a distancia cubrir una casilla más sin abandonar su posición.

## Secretos y relato ambiental

| Hallazgo | Cómo se descubre | Recompensa |
| --- | --- | --- |
| Bolsa junto al puente | Inspeccionar los restos cerca del puente cortado. | Pan. |
| Cajón vecinal | Explorar los restos de la barricada en el callejón. | Poción. |
| Fondo de la caja del almacén | Encontrar la indicación del pestillo y probar el orden de los metales. | 11 monedas. |
| Alijo de los canaleros | Acercarse al escondite apartado del canal. | 7 monedas. |

Los avisos policiales y la cartera en el asfalto hablan del puente y de quienes lo usaban. Las marcas de carga y los documentos enlazan la actividad comercial de la superficie con el canal; el cajón junto a la barricada muestra cómo se las arregla el vecindario. Se reutilizan los lotes estáticos de la calle y no se agregan objetos a la cuadrícula de combate. Ningún hallazgo nuevo se anuncia en el mapa; los contenedores se inspeccionan y se reclaman con el flujo habitual. Un segundo reclamo no vuelve a generar ni adjudicar el premio.

## Descubrimiento y persistencia

El minimapa y el mapa regional dibujan solo el terreno conocido. Cada parcela mide tres metros; al entrar o al cambiar de parcela se revela el entorno inmediato, no todo el escenario. El mapa enmascara el terreno con ventanas SVG derivadas de esas parcelas y no anticipa objetivos de secundarias no aceptadas. En cooperativo el servidor incorpora las parcelas tras validar los desplazamientos y envía el descubrimiento compartido en la instantánea de campaña. `surveyed` se guarda junto al progreso; una partida anterior sin ese campo conserva su avance y empieza a dibujar la niebla desde su posición actual.

## Rendimiento y capturas

Chromium con SwiftShader, mismas cámaras y resolución interna por pareja; el gobernador se fijó salvo en la fila adaptativa. En las mediciones del mercado se ocultó el mensaje de estado en ambas versiones para igualar la altura del lienzo y se esperó a que cargaran los actores visibles.

| Toma | Resolución interna | Llamadas antes → después | Triángulos | Geometrías | Texturas |
| --- | --- | ---: | ---: | ---: | ---: |
| Mercado, escritorio | 1440×744 | 826 → 824 | 732 863 → 732 927 | 530 → 528 | 58 → 58 |
| Accidente | 1440×734 | 805 → 803 | 681 123 → 681 139 | 480 → 478 | 52 → 52 |
| Encuentro sur | 1440×734 | 841 → 841 | 731 939 → 731 963 | 582 → 580 | 64 → 64 |
| Alcantarillas | 1440×734 | 184 → 184 | 86 865 → 86 865 | 85 → 85 | 23 → 23 |
| Mercado, móvil | 390×409 | 802 → 800 | 723 863 → 723 903 | 517 → 515 | 57 → 57 |
| Mercado, móvil adaptativo | 195×204 | 802 → 800 | 723 863 → 723 903 | 517 → 515 | 57 → 57 |

Las capturas `before-*` y `after-*` del mercado, accidente, encuentro sur, alcantarillas y móvil están en `/home/ubuntu/cazal-bloque-c-screenshots/`. Los registros `*-equal-resolution.log` contienen los valores del mercado y las dos variantes móviles de esta tabla. Los recuentos describen estas cámaras, no garantizan FPS. No se midió en un teléfono físico.

## Verificación

| Comando | Resultado |
| --- | --- |
| `node scripts/ci/check-line-limits.mjs` | `Límites de líneas aprobados: máximo general de 1000 líneas y techos de AGENTS.md.` |
| `node pruebas.cjs` | `# tests 1477` · `# pass 1477` · `# fail 0` |
| `node scripts/dev/validate-content.mjs` | `0 errores; 23 avisos.` |
| `node scripts/scenarios/validate.mjs` | `0 errores.` |
| `python3 -u tests/e2e/scenarios_3d.py` | `Escenarios 3D: exploración, colisiones, interacciones, transición, editor, JSON y vista móvil OK` |
| `python3 -u tests/e2e/expedition.py` | `Menú, tutorial, códice, expedición, combate libre y cinco ventanas OK` (segundo intento). |
| `python3 -u tests/e2e/multiplayer.py` | `Campaña cooperativa (2,4 navegadores) OK` |
| `python3 -u tests/e2e/exploration_map.py` | `Mapa: minimapa, mapa regional, diario, seguimiento, móvil, transiciones y dos jugadores OK` |

En el primer intento de expedición, Chromium registró dos peticiones canceladas a `assets/scenarios/registry.json` (`net::ERR_ABORTED`); no se repitieron al ejecutar la suite por separado.
