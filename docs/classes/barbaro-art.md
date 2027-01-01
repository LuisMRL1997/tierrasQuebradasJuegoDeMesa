# Bárbaro: Ira, Frenesí y dirección artística

Guía de flavor y referencia visual para las habilidades del Bárbaro. La paleta conserva el cobre, bronce, marrón rojizo y naranja tostado de su Aura. El Aura corporal no es fuego: se expresa con distorsiones de presión, vibración del suelo, polvo y pulsaciones energéticas. La Ira aumenta gradualmente su intensidad; no aparecen estrellas ni objetos orbitando.

## Valores provisionales

| Identificador | Daño y alcance | Acciones / FV | Ira | Duración y restricciones | Escalado |
| --- | --- | --- | --- | --- | --- |
| `charge` · Carga | Golpe cuerpo a cuerpo + rango + Astucia; alcance de movimiento +2 y ruta libre | 1 / 1 | +1 al ejecutar | Requiere objetivo alcanzable | Daño y avance según rango y talentos existentes |
| `baClamor` · Clamor de combate | Daño de grito dirigido, alcance de Conmocionar | 1 / 1 | +1 al impactar la ejecución | Una vez por turno; no aturde ni provoca | Daño por rango y Astucia; Frenesí de guerra añade +1 a +3 |
| `baRage` · Rabia | +2 a +6 al daño con armas | 1 / 1 | +1 al activar | Hasta el final del turno propio; una vez por turno; reemplazada por un Frenesí | Rangos I–V |
| `baFrenzyCombat` · Frenesí de combate | +2 a +10 / +4 a +12 Pericia | 1 / 0 | Consume 3; consume 6 si hay 6 | Hasta el comienzo del turno posterior al siguiente turno propio (`turns: 2`); reemplaza al Frenesí activo y a Rabia | 3/6 Ira |
| `baFrenzyWar` · Frenesí de guerra | Siguiente Furia: +3 a +7 daño y +2 radio; demás gritos ofensivos: +1 a +3 daño | 1 / 0 | Consume 5 | Bono de gritos mientras dura; potencia de Furia hasta su siguiente uso o cambio de Frenesí | Coste fijo |
| `baFrenzyChallenge` · Frenesí de desafío | +1 a +3 / +2 a +4 protección | 1 / 0 | Consume 3; consume 6 si hay 6 | Hasta el comienzo del turno posterior al siguiente turno propio (`turns: 2`); primer enemigo (dos distintos desde rango IV) golpeado directamente por turno propio queda provocado hasta el final de su siguiente turno (no se activa por daño periódico, reflejado ni áreas indirectas, y cambiar de Frenesí no reinicia el límite) | 3/6 Ira |
| `rage` · Furia de Aura | Golpe cuerpo a cuerpo potente según habilidad, estadísticas y arma | 1 / 2 | Sin cambio | Conserva restricciones previas | Rango y reglas normales; ya no escala con PS perdidos |
| `baFury` · Furia | Daño de área y radio calculados por el motor | 1 / 1 | No consume | Una vez por combate; Frenesí de guerra la recupera | Rango, movimiento, Voz atronadora y bono de guerra |

Los importes de daño y duración nuevos son provisionales. La contribución temporal de Rabia entra en el bono del arma antes de aplicar la reducción por distancia y termina exactamente al finalizar el turno propio. En los Frenesíes, `turns: 2` mantiene el efecto durante el resto del turno de activación, la ronda enemiga intermedia, el siguiente turno propio y su ronda enemiga posterior (para que la protección de Desafío cubra a los enemigos provocados en ese turno), expirando al comenzar el turno siguiente. Frenesí de guerra añade +1 a +3 daño a los demás gritos ofensivos (`baClamor`, `baShock`, `shout` y `stampede`) sin duplicarlo sobre `baFury`, que ya recibe +3 a +7 de daño y +2 de radio por `baFuryBoost`.

Para la progresión completa y los nuevos talentos, véase [Progresión del Bárbaro](barbaro-progression.md). Desafío II reduce un punto del primer daño efectivo de un enemigo provocado en cada ciclo propio.

## Flavor y dirección artística

| Identificador | Flavor | Concepto, movimiento e impacto |
| --- | --- | --- |
| `charge` | Concentra el Aura en las piernas y se precipita con fuerza sobrehumana. | Estela cobriza baja, polvo en abanico y onda de choque al contacto; el cuerpo se inclina hacia delante y el arma acompaña el golpe. |
| `baClamor` | Libera un grito reforzado por Aura que proyecta presión contra un adversario distante. | Una onda translúcida de cobre avanza en línea, levanta polvo y comprime el aire al impactar. Sin fuego ni explosión elemental. |
| `baRage` | Intensifica el Aura por músculos y articulaciones para aumentar la potencia de sus ataques. | Pulsaciones naranja tostado en torso, brazos y arma; postura más agresiva y vibración breve del metal. |
| `baFrenzyCombat` | Enfoca la Ira para superar sus límites de coordinación y precisión. | El Aura se concentra en brazos, manos y arma; estelas cortas y precisas acompañan los golpes. La intensidad refleja 3 o 6 puntos consumidos. |
| `baFrenzyWar` | Concentra la Ira en pecho y cuello y amplifica la voz mediante Aura. | Anillos de presión bronceados salen del pecho y se expanden con cada grito; la Furia cargada pulsa una vez con más intensidad. |
| `baFrenzyChallenge` | Refuerza el cuerpo y adopta una postura firme que invita al adversario a enfrentarlo. | Aura densa de cuerpo completo, pies que levantan polvo y ondas cortas al recibir impactos; la intensidad refleja el consumo. |
| `rage` | Canaliza Aura interna en un golpe cuerpo a cuerpo contundente. | Compresión del Aura alrededor del arma antes del impacto; destello cobrizo y polvo, sin dependencia de heridas. |
| `baFury` | Desata una explosión de Aura corporal alrededor de sí. | Onda circular de presión y vibración del suelo. Con Frenesí de guerra, el anillo tiene mayor alcance y un pulso más intenso. |
| `roar` | Desafía a los enemigos con la presencia de su Aura. | Abre la postura, planta los pies y emite anillos breves de presión en cobre. |
| `cry` | Potencia el siguiente ataque del grupo mediante un llamado de ánimo y Aura. | Gesto hacia los aliados; pulsos cobrizos discretos recorren el grupo, sin símbolos flotantes. |
| `baShock` | Lanza un grito dirigido que desorienta al objetivo. | Onda concentrada de presión hasta el enemigo; el impacto altera polvo y postura, no usa fuego. |
| `shout` | Proyecta un grito en cono que golpea a varios adversarios. | Frente de aire comprimido y polvo en abanico; el cuello y pecho emiten pulsaciones de Aura. |
| `baProvoke` | Fija la atención del enemigo con un desafío personal. | Postura abierta y firme, gesto directo y onda corta centrada en el objetivo. |
| `baHymn` | Reúne al grupo y acompasa su Aura para sostener el siguiente esfuerzo. | Pulso cálido que conecta visualmente a aliados cercanos sin anillos orbitales. |
| `berserk` | Rompe la contención y encadena acciones físicas con determinación. | Centro de gravedad bajo, aceleraciones cortas y estelas compactas en cada golpe. |
| `separate` | Usa el impulso del adversario para saltar atrás y lanzar una arrojadiza. | Salto largo con polvo bajo los pies; el arma recorre una trayectoria física desde el origen. |
| `knockdown` | Golpea para desestabilizar y derribar. | Impacto bajo, sacudida del suelo y polvo alrededor de los pies del objetivo. |
| `lowKick` | Corta el ritmo del enemigo con una patada precisa. | Giro breve de cadera, golpe a la base y desplazamiento mínimo del objetivo. |
| `maneuver` | Lanza una arrojadiza y la guía hacia otro enemigo. | Trayectoria tangible con rebote legible; el Aura refuerza el impacto, no convierte el arma en energía. |
| `prepare` | Lee el ataque y prepara una evasión con respuesta inmediata. | Guarda compacta, desplazamiento corto y contraataque con estela cobriza. |
| `intervene` | Corre a cubrir a un aliado y recibe el ataque en su lugar. | Estela de polvo, posición entre aliado y enemigo, Aura densa en hombro y antebrazo. |
| `headhunter` | Lanza una arrojadiza con fuerza y precisión sobrenaturales. | Trayectoria directa, estela breve de presión y avance visual del crítico sin deformar el arma. |
| `pummel` | Golpea con fuerza para debilitar el siguiente ataque del rival. | Golpe contundente que desplaza polvo y deja una vibración cobriza breve sobre el objetivo. |
| `sniper` | Espera el instante preciso y lanza un ataque a distancia certero. | Postura estable, línea de puntería sobria y estela física del arma. |
| `bladeStorm` | Gira y enlaza golpes alrededor de sí. | Giro corporal con barridos de polvo y estelas cortas del arma; cada impacto se distingue. |
| `stampede` | Llama al grupo a avanzar bajo una oleada de Aura. | Onda expansiva amplia, vibración del suelo y pulsos breves que acompañan a los aliados. |
| `adrenaline` | Reúne su impulso para moverse y actuar con rapidez. | Aura concentrada en piernas, inclinación hacia delante y estela baja de polvo. |
| `disarm` | Golpea para apartar el arma o interrumpir la guardia. | Desvío visible del arma y choque metálico reforzado por una vibración de presión. |
| `guardAura` | Extiende su Aura para proteger al grupo. | Capa cobriza firme que acompaña al grupo; representa defensa, no llamas. |
| `focusShot` | Ajusta el lanzamiento y concentra la fuerza en un punto. | Respiración y postura estables, tensión de brazo y trayectoria precisa. |
| `heavyShot` | Carga el cuerpo detrás de un lanzamiento potente. | Rotación de torso, paso de apoyo y estela de presión más densa. |

## Talentos adaptados

- `baIra`: primer daño efectivo recibido por ciclo propio genera Ira; `baIra2` conserva la generación de Zurrar y Rebanacabezas; `baIra3` genera 1 Ira al comenzar cada turno propio y conserva su progreso de crítico.
- `baFrenzyTal` y `baFrenzyTal2` pasan a llamarse Instinto berserker I/II/III y conservan sus claves para partidas guardadas; III añade una acción física.
- `baCorner`, `baCorner2` y `baCorner3` otorgan +1/+2/+3 daño con armas mientras hay un Frenesí activo, sin consultar PS.
- `signature` del Bárbaro concede +2 daño durante un Frenesí. Las firmas de otras clases permanecen iguales.
- `baWind` (Segundo aliento) conserva por ahora su recuperación de FV con salud baja; no concede daño ni acciones.

Frenesí de persecución queda como propuesta futura: +2 movimiento por cada 3 Ira consumida y posible mejora de Carga. No está implementado.
