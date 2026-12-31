# Fase 10.2 — Salas y permisos en memoria

Prototipo de coordinación autoritativa sin red, sobre la sesión de comandos
de [10.1](command-session-api.md). Los módulos de `js/multiplayer/` no
dependen del navegador ni de las vistas:

| Módulo | Responsabilidad |
| --- | --- |
| `room-protocol.mjs` | Validar y normalizar comandos JSON de versión 1. |
| `room.mjs` | Agregado de una sala, miembros, asignaciones y permisos; ejecutar el motor privado. |
| `room-service.mjs` | Registro de salas, códigos de invitación, acceso y deduplicación. |

## API local

`createRoomService()` devuelve tres operaciones síncronas:

- `dispatch(subject, command)`: crear/unir una sala o ejecutar una intención.
- `snapshot(subject, roomId)`: última instantánea confirmada para un miembro.
- `legalTargets(subject, roomId, actorId, action)`: consultar destinos para el
  héroe propio en turno. Devuelve `{accepted:true,seq,targets}` o rechazo.

**Subject es un identificador de confianza proporcionado por la capa
de autenticación**, no una credencial por sí mismo. No se acepta dentro del
mensaje. No exponer directamente estas funciones a usuarios remotos, permitir
que el cliente decida su propia identidad ni interpretar el código de
invitación como prueba de identidad.

La fábrica usa identificadores opacos y semillas aleatorias privadas por sala
(`crypto.randomUUID()`). En pruebas se pueden inyectar `makeId(kind)`,
`makeSeed()` y `createSession(options)` para controlar resultados. Estas son
dependencias internas, no parámetros del cliente.

### Ejemplo de dos jugadores

Desde Node, adaptar la ruta del import al directorio del script:

```js
import {createRoomService} from '../js/multiplayer/room-service.mjs';
const rooms = createRoomService();
let n = 0;
const command = (type, payload, scope = {}) => ({
  protocol:1, commandId:'c-'+(++n), type, payload, ...scope
});
const created = rooms.dispatch('host', command('room.create', {name:'Luis'}));
const roomId = created.snapshot.id;
rooms.dispatch('guest', command('room.join', {
  name:'John', inviteCode:created.inviteCode
}));
const send = (subject, type, payload = {}) => rooms.dispatch(subject,
  command(type, payload, {roomId, expectedSeq:rooms.snapshot(subject,roomId).seq}));
for (const [subject, name] of [['host','Ada'], ['guest','John']]) {
  const hero = {name, cls:'barbaro', portrait:1, weapon:0,
    attrs:[5,0,0,0,0,0,0,0,0,0], learned:{charge:1}, talents:['baIra']};
  send(subject, 'party.setHero', {hero});
  send(subject, 'room.ready', {ready:true});
}
send('host','room.start');
const started = send('host','game.startEncounter');
const actor = started.snapshot.actorId;
const subject = started.snapshot.assignments[actor] === created.memberId ? 'host' : 'guest';
const targets = rooms.legalTargets(subject, roomId, actor, 'move');
if (targets.accepted && targets.targets.length)
  send(subject, 'game.action', {actorId:actor,action:'move',target:targets.targets[0]});
send(subject, 'game.endTurn', {actorId:actor});
```

El ejemplo usa identidades de prueba y éxitos esperados; un consumidor debe
comprobar todos los resultados antes de usar sus instantáneas y revisar el turno
vigente antes de terminarlo.

## Comandos admitidos

Todos llevan `protocol:1`, `commandId`, `type` y `payload`. Los de una sala
existente llevan además `roomId` y `expectedSeq`. Cada payload tiene campos
exactos; no se aceptan asignaciones arbitrarias, semilla, identidad ni estado
del motor enviado por cliente. El validador limita profundidad, complejidad y
longitud canónica del mensaje (16.384 unidades UTF-16).

| Tipo | Payload | Regla |
| --- | --- | --- |
| `room.create` | `{name}` | Crea sala y asiento del anfitrión; devuelve código de invitación. |
| `room.join` | `{name,inviteCode}` | Solo lobby, hasta cuatro miembros distintos. |
| `party.setHero` | `{hero}` | Una ficha inicial válida por miembro; editar desmarca listo. |
| `room.ready` | `{ready}` | Solo lobby y requiere ficha para marcar listo. |
| `room.start` | `{}` | Solo anfitrión, todos listos; crea campaña de 1–4 héroes. |
| `game.startEncounter` | `{}` | Solo anfitrión, después de iniciar sala; motor valida fase. |
| `game.action` | `{actorId,action,target:{x,y}}` | Solo propietario del héroe en turno y acciones admitidas en 10.1. |
| `game.endTurn` | `{actorId}` | Solo propietario del héroe en turno. |
| `room.leave` | `{}` | Solo lobby; libera asiento (si sale el anfitrión, cierra la sala). |
| `room.close` | `{}` | Solo anfitrión, también en partida o sala fallida. |

## Confirmación, secuencia y repetición

La aceptación de un comando devuelve `{commandId,accepted:true,seq,snapshot}`;
crear añade `memberId,inviteCode` y unirse añade `memberId`. El rechazo
devuelve `{commandId,accepted:false,seq,error}`. La consulta de una sala ajena
no devuelve su secuencia ni instantánea.

- La instantánea contiene `id,seq,status,ownerMemberId,members,assignments,game,
  gameRevision,actorId`. Los miembros tienen `id,name,ready,hero` (ficha
  inicial solo en lobby), y `assignments` asocia identificador de héroe con
  identificador público de miembro. El código de invitación, subject y semilla
  no se incluyen.
- `status` es `lobby`, `active`, `failed` o `closed`.
  La secuencia de sala empieza en 1, se incrementa por unión o comando
  confirmado, y también al marcar una sala fallida. La revisión del motor
  solo aumenta con comandos de juego aceptados. Ambos contadores son distintos.
- Se rechazan comandos cuya `expectedSeq` no coincide con la secuencia actual
  (`STALE_SEQ`); hay que consultar de nuevo y usar un nuevo identificador.
- Se registra el resultado de cada intención procesada, incluidos rechazos.
  La repetición exacta del mismo `commandId` por el mismo subject devuelve
  la respuesta original, no vuelve a ejecutar el comando. No es un snapshot
  actual: el consumidor no debe retroceder su propia secuencia por un ack antiguo.
  Cambiar el contenido, o usar un identificador de otro miembro en la misma
  sala, da `COMMAND_ID_CONFLICT`. Creación y unión tienen un registro separado
  por identidad. Un no miembro solo puede repetir su propia salida confirmada.
- Los permisos devuelven, entre otros, `NOT_MEMBER`, `FORBIDDEN`,
  `NOT_YOUR_HERO`, `NOT_YOUR_TURN`, `ROOM_FULL`, `MEMBERS_NOT_READY`,
  `INVALID_ROOM_PHASE`. El motor conserva sus códigos de validación.
- Si el motor falla, se bloquea la sala (`ROOM_FAILED`) y no se publica
  estado parcialmente mutado. Se conserva la última revisión de juego
  confirmada. No hay rollback ni recuperación automática del motor dentro de la sala. El adaptador privado de 10.5B permite restaurar el último checkpoint confirmado sin reabrir una sala fallida.
- Todas las instantáneas y respuestas guardadas se devuelven como copias
  independientes, sin acceso mutable a la sesión.

## Alcance y trabajo posterior

La API local no implementa por sí misma la red, autenticación ni persistencia.
Desde 10.3 acepta opciones internas `now`, `invitationTtlMs`, `maxRooms` y
`maxReceipts` (sin límites adicionales por defecto para las pruebas locales).
El [servidor HTTP/SSE](multiplayer-server-api.md) configura límites finitos,
caducidad de invitaciones, credenciales temporales y transporte. Las
respuestas deduplicadas se conservan hasta que termina el proceso, sin
compactación; los límites rechazan nuevas intenciones sin olvidar las
anteriores. El adaptador optativo de [10.5B](multiplayer-persistence.md) exporta y restaura el registro privado en JSON, incluidos los recibos. No está conectado al servidor HTTP; faltan persistencia durable, recuperación de credenciales y gestión de jugadores ausentes.
No hay reasignaciones, espectadores ni ingreso tardío a combate en esta fase.

El objetivo inicial es probar PvE existente, no crear aún el mundo abierto ni
renombrar los modos. El juego individual y sus guardados siguen funcionando
por sus rutas originales. Las fases posteriores deberán ampliar el repertorio
de comandos más allá de las diez acciones de 10.1, incluidas progresión,
refugio e interacción; no se promete una expedición online completa todavía.

Pruebas: `tests/unit/room-protocol.test.mjs` y
`tests/integration/multiplayer-room.test.mjs`.
