# Zahorí: verificación de la expansión de Barión

Esta revisión parte del estado anterior a la ampliación de Salvaje, Frío y
Electricidad y de los cambios de atributos y Adaptabilidad. No es un nuevo
balance general de clases. Las referencias previas permanecen en el historial
Git y en el registro histórico; las nuevas huellas corresponden a cambios
intencionados, no a una relajación de los resultados esperados.

## Regresiones corregidas

La disponibilidad de la Pistola para cualquier clase de jugador afectaba
también a los candidatos de equipamiento de la IA. Se mantienen los
repertorios enemigos anteriores, separando esa selección de la regla de
equipamiento de los jugadores. Esto restaura las referencias existentes de
generación enemiga (2.5), persistencia (3.5), IA (3.1), turnos (3.2),
encuentros (6.2), apoyo enemigo (6.4) y combate del bárbaro y encantador (5.2).
La capa de movimiento de Frío conserva el resultado del delegado cuando no
existe Enfriamiento.

## Referencias actualizadas tras comparar los datos antes y después

| Suite | Diferencia observada y motivo |
| --- | --- |
| Catálogos de habilidades, rangos y talentos | 15 habilidades, 15 reglas de alcance y 4 talentos de Zahorí adicionales; cuatro habilidades cuerpo a cuerpo en la clasificación de arma fija. Los catálogos de habilidades y alcances externos a Barión conservan su huella exacta. |
| Catálogos de equipo | Cambia exclusivamente el nombre o texto de la familia 3; los 277 modelos conservan sus identificadores. Se comprueba también la huella histórica de los modelos ajenos a la Pistola. |
| 567 fichas | Cambian exclusivamente las fichas del Zahorí: los atributos, PS y regeneración derivados de Tierra y Adaptabilidad. Se conserva la huella de las otras seis clases. |
| 150 escenarios de aprendizaje y equipo | Nuevos repertorios, talentos, Sabiduría y equipo válido para Zahorí; acceso a la Pistola para todas las clases. Se conserva una huella independiente de las cuatro clases no rediseñadas, excluyendo solo la familia Pistola en las filas de equipo. |
| 63 consultas de combate | Cambian las consultas de Barión (especializaciones, rangos y movimiento derivado). Las cuatro clases no rediseñadas conservan su huella histórica. |
| 31 entradas de acciones | Los nuevos atributos de Agua y Tierra cambian el daño de Surf y sus textos; las dos tiradas y el número de entradas se mantienen. |
| Textos de habilidades | 885 en lugar de 876 consultas (Salvaje añade tres habilidades a los escenarios de tres rangos). Textos de Barión y referencias a la Pistola; las tres clases no afectadas por estos cambios conservan su huella y no se introducen tiradas. Los estados de las cuatro clases no rediseñadas también mantienen su huella. |
| Barión 5.4 | Aire: nueva Agilidad e iniciativa. Tierra: nuevo Aguante y PS. Normalidad y Disformidad: nuevo Espíritu y FV, con menos sobreesfuerzos en la secuencia de prueba; de ahí cambian las tiradas de riesgo y el botín posterior. Salvaje ejecuta Tajo venenoso en vez del antiguo cuchillo gratuito, y comprueba que la habilidad estándar se utilizó. Fuego y Agua mantienen sus referencias anteriores. |

Se mantuvieron las comparaciones de hashes completas, además de las
comparaciones independientes de las partes no afectadas. No se eliminaron
aserciones de comportamiento.

## Cobertura directa

- `tests/integration/baryon-affinity.test.mjs`: nueve especializaciones, los
  tres rangos de Adaptabilidad, compatibilidad del equipo, guardado y migración.
- `tests/integration/baryon-expansion.test.mjs`: munición, Enfriamiento,
  consumo por Proyectil glacial, acceso a Pistola, no acumulación con Arco de
  hielo, cadena eléctrica según rango y venenos diferenciados de Salvaje.
