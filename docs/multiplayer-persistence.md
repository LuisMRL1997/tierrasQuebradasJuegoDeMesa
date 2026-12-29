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

## Siguiente trabajo

1. 10.5C: esquema SQL separado de los perfiles de 10.7A, repositorio privado
   y commit transaccional del cambio y recibo antes de publicar SSE.
2. 10.5D: identidad recuperable y reconexión con el mismo miembro tras
   recargar o reiniciar. Fallos antes/después del commit deben ser probados.
3. 10.6: endurecimiento, TLS, límites y observabilidad; despliegue privado y
   prueba con tres dispositivos en redes diferentes antes de publicar.

El servidor Node ejecuta las reglas. Supabase será el almacén, no un sustituto
del servidor ni una API pública de escritura de partidas. Las tablas de
perfil existentes no se modifican. No se ha aplicado ninguna migración
remota ni se han utilizado secretos en esta fase.
