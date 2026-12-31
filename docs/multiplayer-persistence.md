# Fase 10.5 — Recuperación de partidas multijugador

## 10.5A — Recuperación reproducible del motor

`server/game-checkpoint.mjs` adapta la API de comandos de 10.1 y conserva
un historial de comandos de dominio aceptados, con la semilla de servidor.
Es una primera unidad de recuperación privada; no cambia el servicio HTTP
por defecto ni añade persistencia a una sala en ejecución.

La restauración reproduce desde el estado inicial con el motor real y el
mismo generador sembrado. No importa un JSON arbitrario de héroes ni pasa
la instantánea por la inicialización de guardados históricos, que podría
normalizar campos de combate o modificar estados intermedios. El historial
conserva también la memoria transitoria derivada por los comandos.

```js
import {createRecoverableGame,restoreRecoverableGame} from '../server/game-checkpoint.mjs';

// Proporcionar una versión inmutable real del código y los catálogos.
const rulesVersion = 'build-immutable-id';
const game = createRecoverableGame({rulesVersion,randomSeed:'seed-private'});
// ... ejecutar comandos reales mediante game.dispatch(command) ...
const record = game.checkpoint();
const restored = restoreRecoverableGame(record,{rulesVersion});
```

El adaptador admite el puerto `createSession` de `createRoomService`, como
comprueba una prueba con tres jugadores. El servicio sigue siendo la autoridad
de identidad, secuencia y validación de comandos; ningún cliente puede enviar
un checkpoint. Los datos privados del registro no aparecen en `snapshot()`,
`status()` ni en las respuestas del motor.

## Formato y límites

- `schemaVersion`: versión del formato del registro (1).
- `rulesVersion`: versión exacta requerida del código y sus catálogos;
  el servicio que integre el almacenamiento deberá proporcionar un ID de
  build inmutable, no una etiqueta reutilizada como `latest`.
- `randomSeed`: semilla privada; `randomCalls`: contador de tiradas.
- `commands`: comandos de dominio JSON aceptados, en orden; `revision`:
  cantidad de comandos confirmados.
- `stateHash`: SHA-256 de la proyección JSON del estado y status, con claves
  ordenadas; no depende del orden de propiedades tras un paso por JSONB.
  Es una comprobación de equivalencia, no una firma ni una autorización.

El checkpoint carece de credenciales, asientos y datos de sala. Solo se puede
exportar si la sesión sigue sana. El límite provisional de historial es de
2.000 comandos por sesión (configurable hacia abajo), con rechazo antes de
mutar el motor. La reconstrucción tiene coste lineal y solo admite la misma
versión de reglas. Los comandos rechazados no se registran; si un rechazo
consume azar o modifica el estado público, la sesión se marca fallida. No se
implementa migración entre versiones ni compactación aún. Los registros deben
mantenerse exclusivamente en un almacén de servidor autorizado.

## 10.5B — Recuperación de salas y recibos

El adaptador privado `server/room-checkpoint.mjs` compone el servicio de
salas de 10.2 con el motor recuperable de 10.5A. Exporta una unidad JSON
del registro completo de salas de un único proceso, sin cambiar la
API normal ni conectar todavía almacenamiento al servidor HTTP.

```js
import {createRecoverableRoomService,restoreRecoverableRoomService} from '../server/room-checkpoint.mjs';
const options = {rulesVersion:'build-immutable-id',invitationTtlMs:3600000};
const service = createRecoverableRoomService(options);
// ... dispatch(subject, command) ...
const record = JSON.parse(JSON.stringify(service.checkpoint()));
const recovered = restoreRecoverableRoomService(record,options);
```

El registro conserva:

- Identificadores de salas, propietarios y asientos usados, sujetos de
  confianza, fichas iniciales y estado listo, estados lobby/active/failed/closed.
- Secuencia de sala, revisión de juego, asignaciones héroe-miembro y último
  checkpoint válido del motor. El tablero y actor se reconstruyen, no se
  importan desde la proyección pública del cliente.
- Invitaciones con caducidad absoluta (null significa sin caducidad).
- Recibos de entrada por sujeto y recibos de comandos por sala, incluidos
  los rechazos registrados; conservan la respuesta original en formato JSON.

Si la sesión se daña, se conserva su último checkpoint confirmado y la
sala sigue fallida tras restaurar; no se acepta una acción adicional ni se
reabre una sala cerrada. La confirmación del motor requiere capturar el
checkpoint antes de publicar la revisión de sala. Se validan versión,
SHA-256 del registro canónico, límites, referencias, fichas, asignaciones y
metadatos de recibos. El hash detecta corrupción accidental, no autentica
al escritor del registro ni sustituye un almacén privado autorizado.

Los límites provisionales del adaptador son 32 salas, 2.000 recibos totales
y 2.000 comandos por motor; se pueden configurar límites inferiores (y
capacidades de sala/recibos diferentes, siempre enteros finitos). Se
incluyen salas cerradas y recibos anteriores para no perder deduplicación.
La recuperación debe disponer de los mismos sujetos autenticados y reglas
inmutables; no crea ni recupera credenciales de invitados.

No hay compactación, escritura atómica en almacenamiento externo ni
garantía de recuperación frente a un reinicio de la aplicación actualmente
desplegada. El consumidor aún debe conservar y restaurar el registro. Las
instantáneas históricas de recibos aumentan su tamaño; se trata de un
prototipo acotado, no de un mecanismo escalable para múltiples servidores.
Nunca enviar el registro a un navegador ni exportarlo por una ruta HTTP.

## 10.5C — Commit transaccional antes de publicar

El servicio persistente es opt-in. En modo local, `node server/start.mjs`
mantiene las salas en memoria como antes. En modo Supabase,
`server/durable-room-service.mjs` utiliza la unidad 10.5B y una cola global
acotada (32 operaciones pendientes por defecto) para el registro completo.
Se restauran las salas y se verifica su integridad antes de escuchar HTTP.

El repositorio privado `server/supabase-room-repository.mjs` llama por REST
a dos RPC restringidas a `service_role`:

- `tq_load_room_registry`: devuelve revisión 0 y checkpoint null para un
  registro inexistente, o la última revisión durable.
- `tq_commit_room_registry`: compara la revisión esperada, e inserta o
  actualiza de forma atómica el checkpoint completo en
  `private.tq_room_registries`. La revisión de almacenamiento aumenta
  independientemente de las secuencias de sala y revisiones del motor.

La fila JSONB incluye el estado, historial, permisos y recibos 10.5B en la
misma operación. El hash del checkpoint evita escrituras redundantes (por
ejemplo, un reenvío idempotente exacto). También se confirman los rechazos
que añaden recibos y los fallos de sala que pueden surgir en legalTargets.
La tabla tiene RLS sin acceso de clientes; se revocan permisos directos
a los roles de la Data API y solo se concede EXECUTE de las dos funciones
al backend autorizado. Las tablas de perfiles no cambian.

### Orden de confirmación

1. Autorizar la credencial y validar el comando dentro del servidor.
2. Serializar la operación, comprobar de nuevo la caducidad e invocar
   el servicio de salas recuperable.
3. Obtener y comparar el checkpoint privado. Si cambió, confirmar con
   compare-and-swap en PostgreSQL.
4. Solo después de comprobar el resultado del commit, emitir SSE y
   devolver la respuesta HTTP. Las lecturas también pasan por la cola.
   No hay acceso al estado parcialmente mutado durante una escritura.

Si la escritura falla, se pierde su respuesta o la revisión no coincide,
el servicio persistente se bloquea, cierra las suscripciones SSE y devuelve
HTTP 503 (PERSISTENCE_UNAVAILABLE), también en /health. No se presupone
que un timeout equivalga a rollback. No se vuelve silenciosamente a memoria.
Reiniciar el proceso una vez resuelto el problema: solo se restaura lo que
quedó confirmado en PostgreSQL. Un recibo persistido se reproduce sin
repetir el comando cuando se dispone del mismo sujeto autenticado.

La migración `20261229000100_multiplayer_registry.sql` debe aplicarse
antes de habilitar la persistencia. No aplicar a producción durante las
pruebas; usar un proyecto local o de desarrollo.

### Configuración del servidor

Variables (ver .env.example):

- TQ_ROOM_PERSISTENCE=memory (predeterminado) o supabase.
- TQ_ROOM_RULES_VERSION: ID inmutable real del build/catálogos, por ejemplo
  el SHA completo del commit. Obligatorio en modo supabase.
- TQ_ROOM_STORE_ID: identificador de registro, default por defecto.
  Usa otro identificador para pruebas; un solo proceso activo por registro.
- SUPABASE_URL: origen HTTPS del proyecto o HTTP de loopback para CLI local.
- SUPABASE_SECRET_KEY: clave privada sb_secret_... únicamente en el servidor.
  Para CLI con JWT heredado se admite SUPABASE_SERVICE_ROLE_KEY en su lugar.
  No configurar ambas ni incluir claves en el código, logs o navegador.

Node no lee .env.local automáticamente. Puedes iniciar con
`node --env-file=.env.local server/start.mjs` después de configurar un
archivo local privado que nunca se suba al repositorio. También puedes
inyectar las variables desde el entorno del despliegue.

### Límites y verificación

Solo un proceso escritor activo por registro. CAS protege una colisión
de escrituras, pero no es coordinación de múltiples réplicas ni permite
difundir SSE entre ellas. Se mantiene la reconstrucción lineal al arrancar,
sin compactación. El registro tiene un límite de tamaño de 8 MiB en
PostgreSQL y en el adaptador (JSONB puede añadir espacios, por lo que la
base puede rechazar antes); se detiene el servicio si no puede guardarse.
El adaptador HTTP tiene un timeout de 8 segundos por operación de RPC.

A partir de 10.5D el mismo invitado puede recuperar su miembro tras reiniciar.
Aún no desplegar en producción.

Las pruebas de Node ejercitan el repositorio mediante un puerto falso y el
servidor HTTP/SSE mediante red local, incluidos fallos antes y después del
commit. Las pruebas pgTAP necesitan el entorno Supabase local o su CI.
No se utilizaron secretos ni se aplicó una migración remota.

## 10.5D — Identidad durable y reconexión

En modo Supabase se restaura antes de escuchar HTTP un segundo registro privado
por TQ_ROOM_STORE_ID, independiente de las reglas del motor. El servidor guarda
exclusivamente SHA-256 del token bearer aleatorio, UUID del sujeto y fecha de
caducidad absoluta. No almacena el token en claro; el navegador recibe la
credencial únicamente cuando se confirma su alta mediante CAS. Las dos RPC
tq_load_guest_registry y tq_commit_guest_registry son exclusivas de service_role.
La migración 20261229000200_multiplayer_guests.sql requiere la de 10.5C.
Si falla el almacenamiento o la revisión no coincide, se bloquea el servicio
sin volver a memoria; reiniciar tras corregir la causa.

El invitado conserva su UUID y, por tanto, su membresía, héroe, permisos,
invitaciones y recibos anteriores. El TTL se mantiene en 12 horas por defecto
(TQ_GUEST_TTL_MS permite definir entre 60000 y 2592000000 ms para credenciales
nuevas). Una credencial no se renueva automáticamente. Si expira o se pierde,
no se recupera el asiento mediante el nombre ni el código de invitación.
No hay vinculación con Supabase Auth, recuperación de cuenta, expulsión ni
revocación desde otro dispositivo todavía. Las credenciales de invitados
emitidas antes de 10.5D no pueden migrarse retrospectivamente. Los dos registros
de una misma partida deben permanecer juntos; no compartir store ID entre
procesos concurrentes. El modo memoria conserva la identidad solo mientras
el servidor sigue activo.

### Navegador

- Se guarda en sessionStorage por pestaña el origen del servidor, token y
  caducidad, sala, asiento, invitación y el comando pendiente exacto. No se
  guardan instantáneas de la partida. Una recarga obtiene el nuevo snapshot
  autorizado y abre SSE con la misma identidad.
- Un dispositivo de confianza puede recordar explícitamente una sesión en
  localStorage para recuperarla al cerrar y reabrir el navegador. Es un único
  registro recordado por origen de la aplicación; una pestaña nueva no lo
  recupera automáticamente. No usarlo en un dispositivo compartido. Las
  credenciales son accesibles a scripts del mismo origen (incluido un posible
  XSS); en despliegue usar exclusivamente HTTPS. Duplicar una pestaña puede
  copiar sessionStorage, no genera un nuevo asiento.
- El sobre se escribe antes de enviarlo. Si se pierde el ACK, se conserva
  incluso tras recargar; la interfaz solicita repetirlo explícitamente con
  idénticos ID, carga y expectedSeq. El servidor utiliza los recibos de 10.5B/C
  para no volver a ejecutar. No se genera un invitado nuevo al reconectar.
  La salida de sala pendiente puede reintentarse aun si ya se confirmó.
- Si el guardado previo falla, no se envía el comando. Si falla tras el ACK,
  se conserva el sobre anterior para recuperar mediante recibo; se avisa de
  la imposibilidad de guardar. La opción de olvidar elimina la credencial
  local, no cierra automáticamente la sala ni revoca otras copias del token.
  Ante caducidad se requiere una nueva sesión, no un nuevo sujeto silencioso.

Verificar reinicio HTTP con el mismo store ID y build, recarga de dos clientes,
recuperación del ACK de un turno, expiración, rechazo de otro origen y
privilegios de la migración. El registro está acotado a 128 invitados activos
por defecto (máximo de almacenamiento 1024); los vencidos se descartan al
leer/emitir, la fila se reescribe al emitir otra credencial. Si se pierde la
respuesta después del commit de una nueva credencial, esta puede ocupar cupo
hasta caducar; el token nunca se devuelve sin confirmación.

## Siguiente trabajo

1. 10.6A: endurecimiento de red y alta privada ([seguridad](multiplayer-security.md)).
2. 10.6B: preflight, observabilidad y apagado con drenaje de colas ([operación](multiplayer-operations.md)).
3. 10.6C/D: TLS real, despliegue privado y prueba con tres dispositivos en redes diferentes antes de publicar.

El servidor Node ejecuta las reglas. Supabase es el almacén, no un sustituto
del servidor ni una API pública de escritura de partidas.

## Contención de escritor en Render (10.6C)

Los registros con prefijo render- quedan reservados a las nuevas RPC con permiso temporal y bloqueo transaccional del propietario. Las RPC antiguas conservan los demás IDs, pero no pueden leer/escribir un registro reservado. Restaurar siempre el build exacto o migrar de forma explícita. Ver [despliegue y migración nueva](multiplayer-deployment.md); no aplicar a un proyecto remoto antes de validar CI SQL y dry-run.

Railway emplea el namespace protegido existente con prefijo render-railway- y las mismas RPC. No requiere migraciones adicionales; no compartir store entre proveedores. Ver [Railway](multiplayer-railway.md).
