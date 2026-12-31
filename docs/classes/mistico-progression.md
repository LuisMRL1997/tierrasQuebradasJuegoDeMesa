# Místico — progresión del Eco

El Místico tiene dos habilidades aprendibles, ambas disponibles desde nivel 1 y con un único rango. Cada una cuesta 1 punto de habilidad (PA); se pueden aprender las dos y no hay una ofensiva inicial obligatoria. La creación sigue exigiendo al menos una habilidad, como antes.

| Habilidad | Nivel | Rangos | Efecto |
| --- | ---: | ---: | --- |
| Vínculo | 1 | 1 | Toma prestadas técnicas de un aliado no místico. |
| Imitar | 1 | 1 | 4 de daño base + poder de habilidad. Copia ataques y protección del enemigo. |

Vínculo toma el menor rango entre el de la técnica del aliado y el que permite la Sabiduría libre del Místico. Se mantienen los límites existentes de qué técnicas pueden copiarse, incluidas las exclusiones de definitivas y de las técnicas específicas de recursos del Teurgo. El préstamo no gasta esa reserva; puede reutilizarse. Conocer Vínculo es requisito para tomar prestadas técnicas.

| Rango copiado | Sabiduría libre |
| --- | ---: |
| I | 1 |
| II | 3 |
| III | 6 |
| IV | 10 |
| V | 15 |

Imitar no necesita Sabiduría libre adicional. Sus acciones, FV, duración y restricciones en batalla permanecen iguales; al tener un solo rango conserva el daño del antiguo rango I. Impostor mantiene su segundo uso condicionado.

## Talentos

29 familias, 60 rangos. Cada rango posterior exige el anterior y tres niveles adicionales del personaje. No se añaden, eliminan ni cambian los efectos de talentos. No hay clasificaciones de incompatibilidad nuevas. Los talentos que no cumplen el nivel o rango previo aparecen al final mediante el repertorio común.

### Generales

| Talento | I | II | III |
| --- | ---: | ---: | ---: |
| Potencia del Eco | 1 | 4 | 7 |
| Resistencia del Eco | 1 | 4 | 7 |
| Concentración | 1 | — | — |
| Individualidad | 1 | 4 | 7 |
| Autoconocimiento | 3 | 6 | — |
| Introspección | 3 | 6 | — |
| Reflejo | 3 | 6 | 9 |
| Persistencia | 5 | 8 | — |
| Alter ego | 7 | — | — |
| Legado | 9 | — | — |

### De Vínculo

| Talento | I | II | III |
| --- | ---: | ---: | ---: |
| Afinidad | 1 | 4 | — |
| Simbiosis | 1 | 4 | 7 |
| Enlace | 1 | 4 | 7 |
| Reverberación | 3 | 6 | 9 |
| Disonancia | 3 | 6 | 9 |
| Unísono | 3 | 6 | 9 |
| Disociación | 5 | 8 | — |
| Resonancia | 5 | 8 | — |
| Versatilidad innata | 5 | 8 | — |
| Interferencia | 7 | 10 | — |
| Adaptación | 7 | — | — |

### De Imitación

| Talento | I | II | III |
| --- | ---: | ---: | ---: |
| Represalia | 1 | 4 | 7 |
| Parasitación | 3 | 6 | — |
| Plagio | 3 | 6 | — |
| Usurpación | 5 | — | — |
| Impostor | 7 | — | — |
| Falsa camaradería | 10 | 13 | — |
| Suplantación | 13 | — | — |
| Intercambio de identidad | 16 | — | — |

Intercambio de identidad (nivel 16) exige Suplantación, Falsa camaradería I, Parasitación I y Represalia I, II y III. Se mantienen los requisitos anteriores del motor.

## Guardados y multijugador

Los rangos históricos II–V de Vínculo e Imitar se reducen a I tanto en la validación de una copia candidata al importar como al inicializar la partida. El coste de Sabiduría se recalcula desde las habilidades aprendidas, por lo que los puntos sobrantes quedan libres sin crear saldos ni reembolsos duplicados. Los talentos ya aprendidos se conservan, aunque el nuevo requisito sea superior al nivel actual. Rangos inválidos superiores a V o de tipo incorrecto no se convierten.

Las reglas son las del motor compartido por la creación, la interfaz de gestión y las sesiones de campaña, incluida la validación del servidor. No cambia el protocolo multijugador ni se requieren migraciones SQL.

## Pruebas

`tests/integration/mistico-progression.test.mjs` verifica los 60 niveles, la creación, el orden de las opciones, el préstamo de rango V, las técnicas propias en combate y la recuperación de guardados antiguos.
