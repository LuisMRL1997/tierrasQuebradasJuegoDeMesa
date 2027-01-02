# Diseño de la migración a tiempo real

## Equivalencia oficial

| Cadencia original | Tiempo real |
| --- | --- |
| Una vez por turno | 12 s |
| Cada 2 turnos | 24 s |
| Cada 3 turnos | 36 s |
| Cada 4 turnos | 48 s |
| Cada 5 turnos | 60 s |
| Una vez por combate | 120 s |

`js/realtime/timing.mjs` es la fuente de estas equivalencias. Los efectos de comienzo de combate conservan ese disparador: un enfriamiento vencido no activa por sí solo la Corona del Príncipe Rata. RT detecta el comienzo al entrar en el alcance de ataque de un grupo o al impactarlo. Los tiempos avanzan con la simulación, no durante una pausa ni con el navegador cerrado.

## Conservación y adaptación

Usar los catálogos originales para los requisitos, valores y condiciones de activación. No confundir la disponibilidad de un nombre o modelo con la recuperación de su mecánica. Las habilidades que no tienen un límite de turno o combate conservan un enfriamiento RT propio. Animaciones, ventanas de reacción, distancia de una casilla y duraciones de control continuo pueden adaptarse individualmente. Mantener coste de FV, con las excepciones de Taquiones e Ira; no cobrar por una técnica rechazada.

RT conserva la protección, durabilidad, destrucción de armadura, penetración de técnicas, salvamentos limitados por Pericia, atributos del equipo, avance crítico con Suerte y presupuestos de Fuerza e Intelecto. El daño base usa el valor del arma; el alcance, el período y el arco dependen de su estilo RT. Los PS, FV y regeneración continua, la resistencia, la cadencia de salvamentos y el umbral y multiplicador crítico siguen ajustados para acción, no son una reproducción numérica de la ficha por turnos.

## Estados y efectos

- La inmovilización bloquea el desplazamiento, no el ataque. El aturdimiento impide ambos.
- Silencio y desarme bloquean solo las acciones marcadas como magia o arma, respectivamente.
- Ralentizar reduce la velocidad. Provocar prioriza al provocador cuando es un objetivo vivo. Quemadura, veneno y desgarro infligen daño periódico; el desgarro no se acumula.
- `effects-engine.mjs` recibe disparador, tiempo y contexto desde la simulación: comienzo, impacto, daño sufrido, crítico, derrota, rotura de armadura, técnica usada, umbral de salud o intervalo. Un enfriamiento empieza solo si su efecto actúa. La clave del efecto, no la ranura o barra, conserva el enfriamiento. El motor no consulta DOM ni reloj de pared. No hay autoridad remota ni RT-5.
- Los efectos de hacha, martillo, robo, desgarro y crítico usan la potencia del catálogo. Colmillo y Corona invocan criaturas aliadas; Mandíbula inmoviliza al primer enemigo superviviente que recibe daño y Corazón restaura hasta 2 FV al cruzar el 50 %.
- Los disparos y rayos consultan la superficie y los sólidos elevados al nivel del disparo. Las plataformas pintadas siguen siendo un campo de altura: los pisos transitables superpuestos y la puntería en pendiente no están implementados.

## Auditoría de fidelidad en Cazal

- El Príncipe Rata mantiene 5 PS, 3 de daño y armadura de 1 protección y 3 durabilidad. Su grupo inicial tiene una rata más una por jugador; las invocadas permanecen mientras dure el encuentro. Los jefes y enemigos regionales seleccionan sus técnicas declaradas en `FOE_SKILLS`; la serpiente aplica veneno y el ladrón usa su ataque a distancia, no una técnica adicional que su ficha no declara.
- Las arrojadizas usan el daño adicional y los alcances relativos del catálogo. Rebuscar y Recolector alimentan el contador de cuchillos cada 12 segundos de combate. La acción física inicial y las mejoras de rango de estos talentos siguen pendientes.
- Granada mágica detona en el punto apuntado, limitado por alcance y obstáculos, al cumplirse un turno. Rejuvenecimiento distribuye la curación en dos pulsos. El robot de reparación repara periódicamente al portador; no aplica durabilidad temporal adicional ni se instala en otros aliados en RT. Surf arrastra y golpea en la trayectoria, y Frenesí de desafío altera la prioridad de objetivo. Vínculo mantiene una copia aliada temporal separada del patrón enemigo de Imitar; no se ha migrado aún el presupuesto de rangos prestados.
- Los guantes y botas usan la protección y Pericia del catálogo; cada punto de movimiento añade 0,2 de velocidad RT. No otorgan Fuerza ni Intelecto.

## Qué falta

No se han migrado todos los repertorios o árboles de talentos, requisitos de rango, pasivas, efectos de armadura y auxiliares ni todas las reliquias. El guardado conserva progreso de combate, recargas, estados y las granadas pendientes en la zona actual; no restaura proyectiles, anticipaciones, barreras ni invocaciones activas al recargar. No se implementó un nuevo capítulo para el barrio de la escuela ni modo cooperativo RT.
