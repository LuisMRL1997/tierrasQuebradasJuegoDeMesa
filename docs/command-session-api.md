# Fase 10.1 — Contrato de comandos del motor

La entrada `js/engine/command-session.mjs` ofrece una sesión independiente del
navegador. Compone el mismo dominio que usa `js/game.mjs`, sin importar
`js/ui/`, simular el DOM ni modificar la API pública del juego actual.

## Contrato inicial

```js
import {createCommandSession} from '../js/engine/command-session.mjs';

const game = createCommandSession({randomSeed: 'partida-1'});
const created = game.dispatch({
  type: 'game.create',
  party: [{
    name: 'Ada', cls: 'barbaro', portrait: 1, weapon: 0,
    attrs: [5,0,0,0,0,0,0,0,0,0],
    learned: {charge: 1}, talents: ['baIra']
  }]
});
if (created.ok) {
  game.dispatch({type: 'game.startEncounter'});
  const {actorId} = game.status();
  const [target] = game.legalTargets(actorId, 'move');
  if (target) game.dispatch({type:'game.action', actorId, action:'move', target});
  if (game.status().phase === 'battle' && game.status().actorId === actorId) {
    game.dispatch({type:'game.endTurn', actorId});
  }
}
```

| Comando | Campos además de `type` | Efecto |
| --- | --- | --- |
| `game.create` | `party` | Crear una campaña con 1–4 héroes de nivel 1. |
| `game.startEncounter` | ninguno | Iniciar, reintentar o avanzar según las reglas del refugio. |
| `game.action` | `actorId`, `action`, `target: {x,y}` | Resolver una acción válida del héroe en turno. |
| `game.endTurn` | `actorId` | Terminar su turno, incluyendo iniciativa y acciones automáticas. |

Las fichas iniciales aceptan solo nombre (1–80 caracteres), clase, retrato,
arma, atributos, rangos aprendidos y un talento inicial. Armadura
(`armor`, índice, por defecto 1) y auxiliar (`offhand`, clave, por defecto
`none`) son opcionales. Se verifican con los catálogos y las operaciones
del creador. Los rangos gratuitos de escuela no requieren entrada explícita.
No se aceptan PS, FV, nivel, identificador, oro, inventario ni otros campos
de una partida ya construida.

`supportedActions()` devuelve el subconjunto inicial de acciones con
destino único: movimiento, golpe, Carga, descanso, reparación, recoger
piedras, arrojar piedra, curación del teurgo, Bola de fuego y Choque
etéreo del hechicero (identificadores internos en el módulo). Para
acciones personales el destino es la casilla propia. `legalTargets(actorId,
action)` enumera las casillas válidas del tablero en ese momento; no ejecuta
la acción ni consume azar. Las técnicas con elecciones de dirección,
objetivos múltiples, control de familiares, copias, etc. quedan pendientes
de un contrato explícito.

Antes de crear una campaña, `validateCharacter(input)` comprueba una ficha
individual con las mismas reglas de creación, sin crear el héroe definitivo
ni consumir azar. El coordinador de salas usa esta operación durante el lobby.

## Respuestas y aislamiento

- Éxito: `{ok:true, revision, snapshot}`. El contador empieza en cero y
  aumenta una vez por comando aceptado. La instantánea es una copia
  independiente del estado real.
- Rechazo: `{ok:false, code, revision}`. Los rechazos de validación no
  avanzan la revisión ni resuelven la acción. Códigos: `INVALID_COMMAND`,
  `UNKNOWN_COMMAND`, `INVALID_PARTY`, `INVALID_CHARACTER`, `INVALID_PHASE`,
  `INVALID_ACTOR`, `UNSUPPORTED_ACTION`, `INVALID_TARGET`,
  `ILLEGAL_ACTION`, `PENDING_ACTION`, `PENDING_TALENTS`.
- `snapshot()` devuelve una copia del estado o null. `status()` devuelve
  `{revision,phase,actorId,failed}`, sin referencias mutables.
- Si se produce una excepción inesperada, se bloquean los comandos
  siguientes con `SESSION_FAILED`. Puede existir estado parcial; no se
  garantiza rollback de la sesión ni del PRNG. `SESSION_BUSY` rechaza una
  llamada reentrante. No se debe publicar una instantánea fallida como
  estado confirmado de red.

Cada sesión mantiene su estado, fuente de azar y almacenamiento temporal
en memoria. `randomSeed` o una función `random` de confianza permiten
reproducir ejecuciones; se conecta también la selección de estrellas y
encantamientos enemigos al azar de la sesión. No se cambia el formato de
guardado ni la ruta heredada de `Math.random` cuando no hay semilla.

## Siguientes fases

Es una API local, no un servidor ni una API de autenticación. La fase 10.2
implementa el [coordinador de salas en memoria](room-service-api.md), que
asigna un héroe por miembro, comprueba propiedad y turno y controla
secuencias y repetición. El transporte y la reconexión siguen pendientes.
No se ha añadido persistencia remota ni restauración de la fuente
aleatoria, y todavía no hay comandos para talentos de nivel superior,
tienda, inventario de refugio o exploración. El avance tras una victoria
respeta el bloqueo de talentos pendientes ya existente. Se conserva el
juego individual y no se cambian los nombres de sus modos ni la interfaz.

Las pruebas de integración están en `tests/integration/command-session.test.mjs`.

10.5A incorpora un [adaptador privado de recuperación](multiplayer-persistence.md) que usa este contrato para reconstruir una sesión. No altera la API de 10.1 ni expone la semilla al cliente.
