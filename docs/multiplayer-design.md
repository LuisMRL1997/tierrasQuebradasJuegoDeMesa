# Diseño técnico: multijugador online

**Estado:** plan iniciado en 10.0, actualizado tras 10.4. La separación de
dominio y presentación de 9.5 está completa. Se implementaron la
[sesión de comandos](command-session-api.md) y el
[coordinador de salas en memoria](room-service-api.md) y el
[servidor local HTTP/SSE](multiplayer-server-api.md) y el
[cliente web cooperativo](multiplayer-client.md). Estos contratos
describen el código vigente; el resto de esta propuesta es un diseño para
la red, el almacenamiento y la operación posteriores, no una API desplegada.

## Diagnóstico del proyecto

### Preparado para reutilizar

- El proyecto usa módulos ES nativos y los catálogos de `js/data/` no
  dependen del navegador. Las reglas están repartidas entre módulos de
  `js/systems/`, incluidos `combat-actions.mjs`, `combat-turns.mjs`,
  `combat-encounter.mjs` y `enemy-ai.mjs`.
- `createGame(platform)` sigue creando estado por instancia. Tras la fase 9.5,
  `js/game.mjs` es una fachada mínima que delega en
  `js/engine/create-game-session.mjs` (raíz de composición del dominio) y en
  `js/ui/game-presentation.mjs` (presentación inyectada al final). La raíz de
  dominio no importa módulos de `js/ui/`; una presentación sin DOM puede
  implementar `mount` y `render` para operar sobre la misma sesión.
  `createGameApi` conserva el contrato público congelado y ofrece `snapshot()`
  mediante una copia estructurada. Esto permite construir y consultar una
  sesión y disputar acciones sin DOM con una presentación inyectada, como
  cubre `tests/integration/engine-composition.test.mjs`, pero no es todavía un
  servidor de juego completo.
- Las consultas y acciones tienen dueños claros. El motor puede validar una
  acción con las consultas y reglas de objetivo; la IA y el ciclo de
  iniciativa ya son módulos importables.
- `platform.random` y `platform.randomSeed` permiten inyectar una fuente
  aleatoria por instancia. La equivalencia existente protege el número y el
  orden de tiradas heredados.
- Las pruebas crean sesiones aisladas y cubren reglas mediante módulos reales
  o `createGame`, no mediante un navegador real. Desde 9.5 incluyen una sesión
  headless con presentación inyectada y pruebas de azar determinista sin DOM.
  Son una buena base para pruebas de dominio, pero no sustituyen pruebas de
  concurrencia, persistencia compartida ni protocolo de red.

### Aún acoplado o ausente

| Área | Código observado | Consecuencia para multijugador |
| --- | --- | --- |
| Inicio de campaña | `start()` vive en `js/systems/campaign-session-operations.mjs`, se compone en `js/engine/create-game-session.mjs` y se entrega al puerto de presentación. No es una operación de la API pública. | 10.1 ya permite iniciar una campaña con fichas válidas sin creador visual; falta la carga de checkpoints durables. |
| API pública | `js/systems/game-session-api.mjs` congela `mount`, `snapshot`, `status`, `refresh`, `save`, `selectAction`, `canTarget`, `act` y `endTurn`. No ofrece crear campaña, iniciar encuentro, asignar actor, cargar estado ni recibir una acción completa como un solo comando. | El contrato público ya está delimitado por 9.5, pero no conviene diseñar el servidor directamente alrededor de él: 10.1 ofrece una adaptación explícita inicial de comandos; quedan operaciones por ampliar. |
| Resolución y presentación | `act()` delega en la resolución que recibe `save` y `render`; el ciclo de turnos también guarda y renderiza. `selectBattleAction()` cambia selección y llama a `render()`. `js/ui/game-presentation.mjs` ya se inyecta desde la raíz de dominio, sin que esta importe `js/ui/`. | La presentación es sustituible y hay una sesión headless probada, pero las rutas públicas siguen notificando a `save` y `render` y el contrato headless inicial cubre un subconjunto de operaciones. Un servidor no debe depender de las vistas de navegador. |
| Estado de sesión | `js/systems/session-state.mjs` separa estado mutable y contextos. `snapshot()` copia el estado de campaña, pero no crea una sesión nueva desde ese estado. | 10.2 aísla una sesión por sala en memoria; falta reponerla desde un checkpoint durable. |
| Aleatoriedad | `random-source.mjs` guarda la fuente en una propiedad privada no enumerable. `randomSeed` inicia una secuencia reproducible, pero el estado del generador no forma parte del guardado. | La aleatoriedad debe pertenecer al servidor. Para reiniciar o migrar una sala hay que persistir aparte versión, semilla comprometida y estado/contador recuperable del generador. |
| Persistencia | `SaveRepository` en `js/storage/saves.mjs` guarda un JSON de campaña en `localStorage` con clave `tq:campaign:<id>`; `save-session.mjs` coordina carga y escritura. No hay revisiones, transacciones compartidas, usuarios ni registro de comandos. | `localStorage` sigue siendo útil para la campaña individual; no puede ser autoridad ni almacén compartido de una partida online. |
| Plataforma | `js/ui/browser-platform.mjs` inyecta `document`, `window`, `localStorage`, `crypto.randomUUID`, confirmaciones, temporizadores y descargas. `js/main.mjs` compone servicios visuales; `createGameSession(platform, createPresentation)` recibe la fábrica de presentación. | El servidor debe inyectar almacenamiento y reloj propios, y no importar `main.mjs` ni montar componentes de `js/ui/`. |
| Red e identidad | Hay protocolo, membresía y permisos en memoria; 10.3 proporciona HTTP/SSE y credenciales temporales de invitado. | Hay una interfaz conectada inicial (10.4); faltan identidad durable y operación segura pública. Un código de invitación no puede ser la única identidad ni autorización de un jugador. |

**Conclusión headless:** los catálogos, generadores y muchas reglas de dominio
se ejecutan realmente sin DOM. La fase 9.5 probó además que una sesión puede
iniciarse, guardar, preparar un encuentro, consultar objetivos, ejecutar una
acción y terminar turno con una presentación inyectada que no crea DOM
(`tests/integration/engine-composition.test.mjs`). Eso es una base real, pero
acotada: no demuestra por sí sola restaurar una campaña arbitraria desde un
checkpoint durable, persistir desde un proceso Node con almacenamiento externo
ni recuperar el estado del generador aleatorio. Ese es un prerrequisito de
integración, no una capacidad que deba inferirse de que `createGame()` no
arroje un error al construir. El servidor local ya usa identidades invitadas y
transporta comandos y snapshots; quedan la identidad durable, concurrencia
distribuida, persistencia, interfaz y despliegue público.

## Arquitectura recomendada

Usar un **servidor autoritativo Node.js LTS** y una base SQL durable accesible
solo por el servidor. Para 10.3 se eligió HTTP JSON + SSE nativos, en lugar de
Socket.IO, para mantener el prototipo sin dependencias de ejecución.
Socket.IO y WebSocket son alternativas futuras si el tráfico o la exploración
en tiempo real justifican otra capa de transporte.
PostgreSQL administrado (por ejemplo, el Postgres de Supabase) es la primera
opción de persistencia que conviene evaluar. El servidor, no Supabase Realtime,
Firebase ni el cliente, importa y ejecuta las reglas del juego.

Empezar con un proceso Node y un escritor serial por sala. No añadir Redis ni
despliegue multiinstancia al primer prototipo. Los streams distribuyen
instantáneas; no reemplazan el bloqueo/escritor único del estado. Si se
escala, particionar salas por escritor y usar un adaptador compartido solo para
fanout, con una estrategia durable de liderazgo o compare-and-swap por sala.

```mermaid
flowchart LR
  subgraph clients[Clientes navegador]
    UI1[UI jugador A]
    UI2[UI jugador B]
    API[Adaptador de red del cliente]
    UI1 --> API
    UI2 --> API
  end
  API <-->|HTTP JSON · SSE| GW[Gateway Node]
  GW --> AUTH[Identidad y autorización de sala]
  GW --> ROOMS[Coordinador de salas · cola serial por sala]
  ROOMS --> VALID[Validador de comandos]
  VALID --> ENGINE[Adaptador headless de sesión]
  ENGINE --> RULES[Módulos de reglas y catálogos ES]
  ROOMS --> STORE[(PostgreSQL · sala, checkpoint y comandos)]
  ROOMS -->|evento comprometido| GW
  GW -->|snapshot / cambio confirmado| UI1
  GW -->|snapshot / cambio confirmado| UI2
```

### Responsabilidad y confianza

1. El cliente muestra la proyección recibida y envía intención: nunca manda un
   estado de campaña como una actualización autorizada.
2. El gateway autentica peticiones y streams, limita tráfico y enruta mensajes.
   Los suscriptores reciben solo instantáneas de salas a las que pertenecen.
3. El coordinador verifica membresía, asignación, fase, actor activo, versión,
   idempotencia y límites del comando. Luego aplica una sola operación al motor.
4. El motor del servidor decide resultado, consumo de recursos, IA y azar.
5. En 10.3 el servidor emite el resultado confirmado en memoria, sin
   durabilidad. La etapa de persistencia deberá confirmar de forma durable
   antes de publicar la secuencia de sala.

Para el primer modo, todos los héroes y enemigos se representan en el estado
canónico del servidor. La IA enemiga ya vive en `enemy-ai.mjs`; el servidor
ejecuta sus turnos dentro del mismo avance autoritativo. Un jugador solo puede
ordenar acciones a los héroes que tenga asignados y cuando la iniciativa
permita actuar al héroe correspondiente.

## Alternativas tecnológicas

| Opción | Encaje y complejidad | Seguridad y recuperación | Coste y mantenimiento |
| --- | --- | --- | --- |
| **Node.js** | Buen runtime para ejecutar directamente módulos ES del proyecto y alojar conexiones concurrentes. No es por sí solo un protocolo, base de datos ni gestor de salas. | El equipo implementa autorización, límites, validación y recuperación. Mantener una versión LTS soportada. | Sin coste de licencia; se paga el proceso/hosting, observabilidad y operación. Node documenta un WebSocket cliente integrado, no un servidor WebSocket integrado; el servidor requiere biblioteca o servicio. |
| **WebSocket del navegador / protocolo WebSocket** | El cliente del navegador ya tiene WebSocket. El protocolo es pequeño y permite un contrato propio. | El proyecto tendría que construir ack, reconexión, rooms, autenticación, límites, replay y compatibilidad de mensajes. El transporte no valida reglas. | Menos dependencias directas; mayor coste de desarrollo y mantenimiento del protocolo propio. |
| **Socket.IO** | API de eventos, acknowledgements, rooms y reconexión simplifican la capa de transporte y encajan con partidas pequeñas por sala. Requiere dependencia en servidor y cliente y su protocolo propio. | Entrega por defecto «como máximo una vez»; no garantiza que un evento perdido reaparezca al reconectar. Se requieren `commandId`, secuencia, deduplicación y replay/snapshot de aplicación. Rooms no son autorización. | Licencia abierta; hosting y tráfico son el coste principal. Si hay varias instancias, el adaptador distribuido comparte broadcasts, pero el estado del juego necesita además un único escritor. |
| **Supabase** | Aporta Postgres, Auth y Realtime Broadcast/Presence administrados. Puede reducir operación de DB y servir como almacén SQL. | RLS y autorización de canales protegen acceso a mensajes/datos, pero no ejecutan automáticamente las reglas del motor. Los clientes no deben escribir directamente el estado de juego. Un servicio Node sigue validando y comprometiendo comandos. | Cuota y sobreuso dependen del plan, mensajes y conexiones; revisar precios vigentes con una carga estimada. Realtime y base crean dependencias operativas adicionales. |
| **Firebase** | Realtime Database/Firestore, Auth y SDK web ofrecen sincronización gestionada y caché offline. | Security Rules controlan lecturas/escrituras de datos, pero no sustituyen la lógica autoritativa del combate. Escrituras offline optimistas son difíciles de reconciliar con turnos y comandos no conmutativos; las mutaciones deben pasar por backend confiable. | El coste se liga a conexiones, almacenamiento, lecturas/descargas y funciones según producto/plan. Puede ser sencillo para sincronización de datos, pero añade SDK/proveedor y acopla el modelo a su base. |

Node con HTTP/SSE y futura persistencia Postgres permite reutilizar
reglas ES y mantener un punto de autoridad claro. Supabase puede administrar
Postgres y, si la evaluación operativa lo favorece, Auth; no debe decidir
acciones. Firebase queda como alternativa si se prioriza su ecosistema de
identidad/sincronización frente a conservar un modelo SQL y un comando de juego
transaccional. El protocolo de dominio propuesto no debe depender de Socket.IO:
debe poder transportarse en WebSocket estándar más adelante.

## Contrato preliminar de comandos y eventos

El [contrato de 10.2](room-service-api.md) define los comandos implementados
localmente. Las extensiones de red descritas aquí son preliminares.
Los mensajes son JSON versionado. El transporte puede hacer ack, pero la
idempotencia y la versión son responsabilidad de la aplicación.

```json
{
  "protocol": 1,
  "commandId": "uuid-generado-por-cliente",
  "roomId": "id-opaco",
  "expectedSeq": 41,
  "type": "game.action",
  "payload": {
    "actorId": "p0",
    "action": "move",
    "target": {"x": 4, "y": 3}
  }
}
```

`playerId` no se acepta como prueba de identidad desde el payload: se deriva
del ticket autenticado de conexión. `expectedSeq` es la última secuencia que el
cliente confirmó; evita aplicar una intención calculada sobre un tablero viejo.
El servidor rechaza campos desconocidos o fuera de rango y limita tamaño y
frecuencia.

### Comandos cliente → servidor

| Tipo | Campos relevantes | Regla de servidor |
| --- | --- | --- |
| `room.create` | preferencias de sala, versión de reglas aceptada | Autenticar/crear identidad; limitar frecuencia; generar ID y código de invitación impredecibles. |
| `room.join` | código de invitación, `resumeToken` opcional | Comparar código sin filtrar enumeración, verificar cupo y emitir credencial de miembro con alcance limitado. |
| `room.leave` | — | Registrar salida voluntaria y política elegida para el asiento; no confiar en un `playerId` enviado por el cliente. |
| `room.resume` | token de miembro, `afterSeq` | Reautorizar, reanudar el asiento y responder con eventos faltantes o snapshot si el historial ya expiró. |
| `room.start` | roster/confirmaciones | Solo host; validar plantilla, miembros, número de héroes y asignaciones; crear estado inicial en servidor. |
| `party.setHero` | `hero` (ficha inicial) | Cada miembro elige su propio héroe en lobby; el motor asigna los identificadores al iniciar. |
| `room.close` | — | Solo anfitrión. |
| `game.startEncounter` | — | Solo anfitrión, con validación de fase por el motor. |
| `game.action` | `actorId`, `action`, `target`, opciones tipadas | Verificar turno, propietario, acción conocida, recursos, fase y objetivo con reglas del motor. Aplicar una única vez. |
| `game.endTurn` | `actorId` | Verificar que el actor sea el actual y que la regla permita terminar el turno. |
| `room.ready` | listo/no listo | Solo lobby; no cambia el estado del juego. |

La adaptación inicial de 10.1 valida y ejecuta la acción completa en el
motor, sin llamar a la selección visual de acciones. La sala de 10.2
comprueba propiedad, turno y secuencia antes de delegar. Las acciones que
requieren opciones distintas de una casilla necesitarán variantes tipadas
en fases posteriores.

### Eventos servidor → cliente

| Tipo | Contenido |
| --- | --- |
| `room.created` / `room.joined` | `roomId`, código solo al crear, credencial del asiento, `seq`, roster visible y versión del protocolo. |
| `room.snapshot` | `seq`, estado canónico o proyección autorizada, roster y asignaciones. Incluye versión de motor/esquema; nunca semilla secreta o credenciales ajenas. |
| `room.memberJoined` / `room.memberLeft` | Cambio de miembro y secuencia de sala. |
| `room.assignmentChanged` | Asignación de héroe confirmada y secuencia. |
| `game.committed` | `seq`, `commandId`, actor, resultado público, estado/proyección confirmada y nuevo turno. |
| `room.paused` / `room.resumed` / `room.closed` | Ciclo de vida y motivo. |
| `presence.changed` | Indicador efímero online/desconectado; no forma parte del estado de reglas. |
| `command.rejected` | `commandId`, código estable (`NOT_YOUR_TURN`, `STALE_SEQ`, `INVALID_TARGET`, `DUPLICATE`, etc.), `seq` actual y snapshot opcional. |

La respuesta de ack devuelve `{commandId, accepted, seq, error?}`. Si un
cliente reintenta con el mismo `commandId`, el servidor devuelve el resultado
registrado sin volver a ejecutar la acción. Un rechazo por secuencia vieja
requiere recibir estado nuevo y decidir si volver a enviar; el servidor no
reinterpreta automáticamente una intención vieja.

## Estado de una sala

Guardar el agregado de multijugador separado del JSON legado de campaña. No
añadir `playerId` a héroes guardados en esta fase de diseño.

```text
Room {
  id, inviteCodeHash, ownerMemberId, status, rulesVersion, schemaVersion,
  seq, createdAt, updatedAt,
  members: Map<MemberId, {authSubject, role, connectionState, lastSeenSeq}>,
  assignments: Map<HeroId, MemberId>,
  gameSnapshot: JSON,                 // solo lo escribe el motor servidor
  rng: {algorithm, version, checkpoint, drawCount, commitment},
  commandResults: Map<CommandId, {memberId, accepted, seq, responseHash}>,
  eventRange: {firstSeq, lastSeq}
}
```

La tabla de comandos/eventos persistente no necesita conservar toda la
respuesta para siempre: retener deduplicación mientras exista la sala y
compactar eventos ya cubiertos por checkpoint. El historial de partida puede
tener su propia política de conservación. `authSubject` debe guardar una
identidad estable; no usar el código de invitación como ID de miembro.

## Sincronización y validación

1. Serializar todas las mutaciones de una sala mediante una cola por `roomId`.
   Confirmar `expectedSeq === room.seq`; una acción antigua no puede saltar
   por encima de otra. En una instancia, el coordinador es único. En varias,
   reclamar liderazgo o hacer compare-and-swap durable antes de ejecutar.
2. Deduplicar por `(roomId, memberId, commandId)` antes de validar. Una
   repetición devuelve el ack original. Una clave reutilizada por otro miembro
   es inválida.
3. Validar pertenencia, rol, fase, turno, ownership de héroe, alcance/coordenada,
   acción, recursos y límites. Volver a calcular toda condición en servidor;
   nunca confiar en una previsualización o estado enviado por el cliente.
4. Aplicar el comando a la sesión autoritativa con azar del servidor. No
   aceptar rolls, daños, rewards, enemigos generados, acciones enemigas ni
   estado final propuestos por el cliente.
5. Persistir de forma atómica resultado, próximo `seq`, checkpoint/evento y
   recibo idempotente. Publicar `game.committed` solo tras confirmar la
   transacción. Si guardar falla, no emitir éxito; reconstruir la sesión desde
   el último checkpoint durable antes de aceptar otro comando.
6. En la primera versión, el evento puede incluir una snapshot JSON completa
   tras cada acción confirmada: el juego tiene turnos discretos y esto reduce
   lógica de réplica. Medir tamaño antes de decidir. Después se pueden emitir
   deltas etiquetados por versión, conservando snapshot completo para
   recuperación. La UI renderiza el estado recibido; nunca simula el resultado.
7. Rechazar secuencias fuera de orden y snapshots con versión de reglas
   incompatible. Mantener la UI optimista limitada a animación/selección y
   revertirla al snapshot si el comando se rechaza.

La primera entrega es cooperativa PvE: la IA decide en el servidor con
`enemy-ai.mjs` y el orden de actores sale del motor. En el futuro PvP, el
servidor conserva el árbitro único, pero tendrá que enviar proyecciones por
jugador para no revelar mano, rasgos o información oculta. No difundir el
snapshot canónico completo si se introduce información privada.

## Persistencia y reconexión

- Crear tablas conceptuales `rooms`, `room_members`, `room_checkpoints`,
  `room_events` y `room_commands`. Un índice único sobre sala/miembro/comando
  implementa deduplicación durable. La transacción asigna el `seq` siguiente,
  escribe evento/estado y guarda el recibo del comando.
- Guardar un checkpoint con el JSON de campaña después de cada acción
  confirmada en el MVP. Si el volumen crece, checkpoint cada N comandos y
  reconstrucción con eventos posteriores. La política de N debe medirse.
- Guardar `rulesVersion`, `schemaVersion` y versión de migración en cada
  checkpoint. No cargar una sala en una versión incompatible sin migración
  explícita o cierre controlado.
- Persistir el estado recuperable del PRNG junto al checkpoint, en metadatos
  del servidor separados del JSON de campaña. Las fases 9.4 y 9.5 no exportan
  ni restauran el estado interno del generador; habrá que ampliar esa interfaz
  o reconstruir desde semilla y contador en una fase posterior. No guardar la
  semilla cruda en un canal visible para clientes.
- Al crear sala, comprometer `SHA-256(seed || roomId || rulesVersion)` y guardar
  el compromiso. Si se quiere auditabilidad, revelar semilla al cierre y
  comprobarla; esto detecta algunas alteraciones posteriores, no demuestra
  por sí solo que el servidor no haya elegido otra semilla antes de empezar.
- Socket.IO puede recuperar una conexión breve, pero sus garantías no
  reemplazan el historial de aplicación. Reautenticar y comprobar membresía en
  cada reconexión; pedir `afterSeq`; devolver eventos consecutivos hasta la
  cabeza o, si hay hueco/retención vencida, un snapshot nuevo. Nunca aplicar
  comandos pendientes locales automáticamente tras recuperar.
- Una desconexión inesperada conserva el asiento y sus héroes durante una
  ventana configurable. `presence.changed` es informativo; salida explícita y
  caducidad son reglas separadas. La política para el turno de un jugador
  ausente (pausar, esperar o delegar control) queda pendiente de producto.
- `localStorage` permanece para campañas individuales/exportación. Para una
  sala online, la copia local es caché no autoritativa; al reconectar se
  reemplaza o valida por `seq` del servidor.

## Plan de implementación

1. **10.1 — Adaptador de dominio inicial (implementado).** Sesión de comandos
   sin navegador, fichas validadas, comienzo de encuentros y acciones iniciales.
   Quedan para persistencia durable la rehidratación y recuperación del azar.
2. **10.2 — Agregado y protocolo en memoria (implementado).** Salas,
   asignación, secuencia, permisos y deduplicación sobre comandos reales.
   Véase [API de salas](room-service-api.md).
3. **10.3 — Servicio Node de proceso único (implementado localmente).**
   Credenciales temporales, códigos con expiración, límites y HTTP/SSE.
   Los clientes de prueba reciben instantáneas autorizadas; no se añade
   persistencia permanente. Véase [API del servidor](multiplayer-server-api.md).
4. **10.4 — Cliente web cooperativo (implementado como prototipo).**
   Sala de espera, fichas iniciales, tablero y comandos PvE autorizados.
   Se comprueba la sincronización con clientes HTTP reales; se añade un
   E2E de dos navegadores. Pendientes el repertorio completo de acciones,
   creador, progresión y prueba privada con equipos distintos.
5. **Persistencia transaccional y recuperación.** PostgreSQL, comandos
   idempotentes, checkpoints/versiones, reconnect por `afterSeq`, failover
   controlado y migración/compatibilidad. Añadir fallos simulados entre
   mutación, commit y broadcast.
   **10.5A/B implementadas:** [recuperación privada de motor y salas](multiplayer-persistence.md), con semilla, versión, secuencia, membresías, invitaciones y recibos verificables. Quedan la persistencia SQL transaccional, la identidad recuperable y la reconexión.
6. **Endurecer y observar.** TLS/WSS, validación de origen y auth, límites de
   payload/ritmo, logs con `roomId/seq/commandId` sin secretos, métricas de
   latencia/rechazo y procedimientos de respaldo. Probar concurrencia y abuso.
7. **PvP como alcance aparte.** Diseñar turnos/ownership y proyecciones de
   información oculta; revisar anticheat, desconexiones y nuevas pruebas antes
   de permitirlo.

## Estrategia de pruebas

- **Dominio:** importar las reglas reales y comparar estado, retorno, azar y
  guardado con casos históricos. Para la misma semilla/versión/comandos,
  comprobar igualdad de resultado; para sesiones distintas, que las fuentes no
  compartan avance. No actualizar hashes para ocultar cambios.
- **Headless:** iniciar, jugar, terminar turno, resolver IA, guardar y restaurar
  desde Node con plataforma sin `document`, `window` ni `localStorage` real.
  Usar almacenamiento en memoria y reloj fijo.
- **Protocolo:** validar esquema, campos extra, coordenadas límite, tamaños,
  IDs inválidos, versiones obsoletas, mensajes duplicados, IDs reciclados,
  eventos perdidos y replay/snapshot.
- **Autorización:** jugador no miembro, código expirado, rate limit, jugador
  que controla héroe ajeno, comando desde sala incorrecta, intento de actuar
  fuera de turno, replay tras salida y token revocado.
- **Concurrencia:** dos comandos simultáneos para un mismo `seq`; exactamente
  uno puede comprometerse. Repetición tras timeout no ejecuta doble. Dos salas
  paralelas no comparten estado, RNG ni cola.
- **Durabilidad:** reinicio del proceso y de DB; crash antes/después de commit;
  fallo de escritura; versión antigua; reconexión con historial disponible y
  expirado. El cliente no ve éxito antes del commit durable.
- **Red/E2E:** dos o tres navegadores/perfiles aislados; crear código, unirse,
  asignar héroes, jugar cooperativo, perder/reanudar conexión, rechazar intento
  inválido y verificar que todos terminan con la misma `seq` y estado visible.
- **Futuro PvP:** probar filtración de datos ocultos, carreras entre acciones
  de jugadores, retirada de un jugador y consistencia de las proyecciones.

## Riesgos y decisiones pendientes

- **API 9.5:** el contrato público congelado pertenece a la sesión local y no
  debe convertirse sin más en protocolo de red. La propuesta usa comandos de
  dominio externos al cliente y un adaptador que traducirá al contrato final
  del servidor.
- **Recrear sesiones:** decidir cómo inicializar/rehidratar un estado arbitrario
  sin llamar a vistas ni volver a sortear valores ya persistidos.
- **Azar durable:** definir algoritmo/versionado, exportación de estado o
  contador reproducible, semillas por sala, auditoría y migración entre
  versiones. Nunca confiar en semilla que aporte el cliente.
- **Identidad:** elegir cuentas formales, invitado con token renovable o
  combinación; decidir propiedad, recuperación y transferencia de campañas.
- **Salas:** aforo, expiración de lobby, quién puede iniciar, si el host puede
  ceder el rol, salida voluntaria, espectador y cierre de sala.
- **Ausencia y turno:** definir tiempo de espera, pausa, retirada, reemplazo
  manual por host y eventual control automático. Hoy no hay autopiloto de
  aliados humanos equivalente a la IA enemiga.
- **Persistencia/operación:** confirmar proveedor SQL, región, backups, coste
  presupuestado, privacidad y retención. Supabase/Firebase cambian cuotas y
  tarifas; volver a calcular con tamaño de snapshots, frecuencia de acciones,
  conexiones simultáneas y volumen de mensajes reales.
- **Escala:** una cola en memoria solo sirve con un proceso. El despliegue con
  varias réplicas necesita escritor único durable y política de partición; un
  adaptador Socket.IO por sí solo no evita dos motores aplicando a la misma
  sala.
- **Versiones:** definir qué pasa si clientes y servidor tienen distinto
  catálogo/reglas. No aceptar mezcla de hashes de catálogos en una sala.
- **Privacidad y seguridad:** el código de invitación es una capacidad
  filtrable, no una identidad; usar expiración, rate limit, entropía, revocación
  y autorización por miembro. CORS no sustituye autorización de WebSocket.
- **Balance y compatibilidad:** en modo online el servidor es la verdad aunque
  el cliente muestre una predicción. La UI debe resolver rechazo y snapshots
  atrasados sin volver a ejecutar reglas.

## Fuentes técnicas

Documentación oficial consultada para las capacidades y restricciones de los
servicios; cuotas y precios se deben verificar de nuevo al implementar:

- [Node.js: WebSocket nativo](https://nodejs.org/learn/getting-started/websocket) y [versiones/LTS](https://nodejs.org/en/about/previous-releases).
- [Socket.IO: garantías de entrega](https://socket.io/docs/v4/delivery-guarantees/), [rooms](https://socket.io/docs/v4/rooms/) y [middlewares de autenticación](https://socket.io/docs/v4/middlewares/).
- [Supabase Realtime](https://supabase.com/docs/guides/realtime), [autorización con RLS](https://supabase.com/docs/guides/realtime/authorization) y [precios de Realtime](https://supabase.com/docs/guides/realtime/pricing).
- [Firebase Realtime Database](https://firebase.google.com/docs/database), [reglas de seguridad](https://firebase.google.com/docs/database/security) y [precios](https://firebase.google.com/pricing).

### Avance 10.5C

El almacenamiento transaccional privado ya tiene implementación opt-in para el servidor. 10.5D añade identidad invitada recuperable y reconexión tras recargar/reiniciar, incluido reintento idempotente del comando pendiente. Quedan despliegue y pruebas con varios dispositivos. Ver [multiplayer-persistence.md](multiplayer-persistence.md).

### Avance 10.6A

Perfiles explícitos de red, control de alta para prueba privada, validación de proxy, límites globales y de lectura, y protección de archivos ocultos en el servidor estático de desarrollo. [Contrato y límites de seguridad](multiplayer-security.md). Pendientes TLS real, operación, despliegue y validación en distintas redes.

### Avance 10.6B

Preflight de configuración, rutas de liveness/readiness, logs estructurados acotados, métricas agregadas privadas y drenaje de handlers/colas al apagar. [Preparación operativa](multiplayer-operations.md). Pendientes 10.6C (alojamiento, proxy TLS y migraciones de prueba) y 10.6D (redes y jugadores reales).

### Avance 10.6C — Preparación del alojamiento

Perfil Render Free y plantilla de Web Service, lease transaccional de escritor para evitar solapamiento, verificación HTTPS/CORS/SSE y guía para desplegar sin credenciales rastreadas. Ver [despliegue](multiplayer-deployment.md). Pendientes migración SQL validada y prueba de una instancia remota antes de cerrar 10.6C; luego 10.6D con jugadores reales.

Alternativa Railway para cuentas bloqueadas por tarjeta en Render: mismo motor y almacenamiento, perfil aislado y validación remota pendiente. Ver [Railway](multiplayer-railway.md).
