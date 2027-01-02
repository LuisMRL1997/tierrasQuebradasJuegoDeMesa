# Personalidad táctica de enemigos regionales

El objetivo es que la dificultad de un encuentro provenga también de sus decisiones, no de aumentar PS, daño o acciones. Los animales salvajes e invocados tienen instintos, no tácticas militares ni civilización. Los humanos pueden cooperar y emplear recursos deliberadamente. Ninguna personalidad concede movimientos, ataques ni recursos adicionales.

## Perfiles iniciales de Cazal

| Enemigo | Perfil (`tactic`) | Objetivo y movimiento |
| --- | --- | --- |
| Rata | `pack` | Se acerca a la presa presionada por su manada; busca una casilla de ataque separada de las otras ratas para rodearla. |
| Príncipe Rata | `packLeader` | Aprovecha la presión de las ratas, sin abandonar innecesariamente una presa ya a su alcance. Conserva la invocación cada cinco turnos. |
| Serpiente | `venom` | Prefiere una armadura rota que aún no haya sufrido su veneno; si no hay una presa así, elige normalmente. |
| Cocodrilo | `territorial` | Prioriza presas al alcance, especialmente si están inmovilizadas. No persigue una presa lejana si ya puede atacar a otra. |
| Malandro | `gang` | Apoya a otro humano que ya amenaza a un objetivo. |
| Navajero | `opportunist` | Busca la presa con menos PS y protección. |
| Ladrón | `skirmisher` | Coopera con otros humanos y procura disparar desde 2–3 casillas si el alcance y el terreno lo permiten. |
| Matón con palanca | `breaker` | Prefiere objetivos con armadura para desgastar su protección. |
| Mafioso | `gangLeader` | Coordina la presión de sus aliados y prefiere la presa más débil a igual apoyo; mantiene distancia de disparo. |

## Reglas y límites

- Las preferencias ordenan candidatos: el selector común sigue decidiendo alcance, provocación, ocultamiento y prioridades de objetivo. Una preferencia no permite atacar ni perseguir una presa inalcanzable ignorando otra alcanzable.
- Los desplazamientos salen exclusivamente de las casillas alcanzables del motor. Las rutas de aproximación y desvíos conservan sus validaciones. Si no hay retirada segura dentro del alcance, un tirador permanece y ataca; si está provocado, no retrocede para crear distancia.
- No se reasignan intercepciones: la protección y la provocación de Intervención conservan sus reglas y duración.
- La manada está formada por enemigos regionales vivos, no por criaturas aliadas al jugador. Las preferencias de grupo consideran posiciones conocidas en la batalla y no leen recursos ocultos. El objetivo sigue filtrándose por el motor.
- El comportamiento es determinista: no añade tiradas de azar ni estado guardado. No altera escalado, botín, daño, tiempos de reutilización, invocaciones ni presupuestos de acciones. Los guardados con `foeKind` reciben la personalidad por catálogo.
- No se cambia el comportamiento de los enemigos históricos sin un perfil regional declarado. El valor por defecto sigue siendo el original.

## Extender el catálogo

Asigna `tactic` en `js/data/region-foes.mjs`, reutilizando uno de los perfiles existentes cuando encaje. Las preferencias de objetivo y movimiento pertenecen a `js/systems/regional-enemy-tactics.mjs`; no deben duplicar la validación ni mover unidades directamente. Evita penalizar de forma artificial al jugador o añadir habilidades ocultas para simular inteligencia. Cubre la decisión con pruebas de objetivos, movimiento y restricciones.

Las pruebas de `tests/unit/enemy-tactics.test.mjs` cubren el turno real, incluidos los casos de falta de ruta, provocación, estado inmovilizado, familiares y selección de presa. Los encuentros regionales se verifican también con una sesión real en `tests/integration/regional-enemy-personality.test.mjs`. Las regresiones históricas están en `tests/integration/enemy-combat-regression.test.mjs`. Se debe probar el balance de los encuentros de campaña en solitario y cooperativo; si un perfil los endurece demasiado, ajustar sus preferencias antes de aumentar estadísticas.
