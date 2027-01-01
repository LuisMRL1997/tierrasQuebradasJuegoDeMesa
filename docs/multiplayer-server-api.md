# Fase 10.3 — Servidor autoritativo local

El servidor Node ejecuta el servicio de salas de [10.2](room-service-api.md)
y este compone el [motor de comandos de 10.1](command-session-api.md).
Las reglas del juego siguen en los módulos existentes. No hay un segundo
motor ni cambios de balance, guardado individual o interfaz.

Se usa HTTP JSON para intenciones y Server-Sent Events (SSE) para actualizaciones
confirmadas. Es una alternativa al Socket.IO previsto originalmente: para el
prototipo por turnos permite cumplir la regla de no añadir dependencias.
Node 22 basta; no hay `npm install` ni compilación. El cliente web
puede seguir siendo estático, también en GitHub Pages, pero el servidor
requiere otro proceso/hosting.

## Arranque local

Desde la raíz del proyecto:

```powershell
node server/start.mjs
```

Por defecto escucha en `http://127.0.0.1:8080`. Desde otra terminal:

```powershell
Invoke-RestMethod http://127.0.0.1:8080/health
```

La respuesta contiene `ok: true` y `protocol: 1`. No es una página del
juego: el cliente de la fase 10.4 se abre desde el frontend estático.
Véase [cómo probarlo](multiplayer-client.md). En modo persistente opt-in (10.5C), el servidor restaura el checkpoint antes de escuchar y usa HTTP 503 PERSISTENCE_UNAVAILABLE si el almacenamiento queda incierto. Véase [configuración y límites](multiplayer-persistence.md).

Configuración mediante variables de entorno:

| Variable | Por defecto | Uso |
| --- | --- | --- |
| `TQ_SERVER_PORT` | `PORT` o `8080` | Puerto de escucha del backend. |
| `TQ_SERVER_HOST` | `127.0.0.1` | Dirección de escucha. Loopback por defecto. |
| `TQ_ALLOWED_ORIGINS` | `http://127.0.0.1:8000,http://localhost:8000` | Orígenes exactos del frontend, separados por comas (HTTPS obligatorio en privado). |
| `TQ_SERVER_MODE` | `local` | local (loopback), lan (IPv4 privada), private (proxy HTTPS de confianza). |
| `TQ_TRUSTED_PROXIES` | vacío | Solo privado: IP(s) concretas del proxy inmediato, separadas por comas. |
| `TQ_SERVER_ACCESS_KEY` | vacío | Clave de alta del servidor; obligatoria en modo privado, nunca en el frontend estático. |

No exponer el proceso HTTP directamente a Internet. La Fase 10.6A
introduce los perfiles explícitos y el control de entrada descritos en
[multiplayer-security.md](multiplayer-security.md). La [preparación operativa 10.6B](multiplayer-operations.md) ya dispone de preflight, probes, logs y apagado controlado. Todavía falta configurar
y comprobar un proxy TLS real y el despliegue. Un frontend
HTTPS no debe conectarse al backend HTTP remoto sin TLS.

## Identidad de invitado

`POST /api/v1/guests`, cuerpo JSON exacto `{}` en modo sin clave o `{"accessKey":"…"}` cuando se exige clave de alta, devuelve HTTP 201 con
`{protocol:1,token,expiresAt}`. El token bearer es aleatorio, de 256 bits,
y el registro guarda su huella SHA-256, no el token en claro. La identidad
privada es distinta del token y del identificador público de miembro.

Todas las operaciones de juego necesitan el encabezado
`Authorization: Bearer <token>`. Nunca enviar el token en la URL o en el
cuerpo, ni confiar en una identidad enviada por cliente. El código de
invitación solo habilita solicitar entrada a la sala. El token concede
acceso hasta su caducidad; quien lo posea puede representar al invitado.
No es una cuenta de usuario ni verifica la identidad civil.

## Rutas y respuestas

| Método y ruta | Semántica |
| --- | --- |
| GET `/health` | Alias de readiness y versión del protocolo, sin credenciales. |
| GET `/health/ready` | Disponibilidad según el estado conocido de los registros; 503 en caso de bloqueo o drenaje. |
| GET `/health/live` | El proceso responde HTTP, independiente de la persistencia. |
| POST `/api/v1/guests` | Emitir credencial temporal. |
| POST `/api/v1/commands` | Recibir el sobre de comando definido en 10.2. |
| GET `/api/v1/rooms/:roomId` | Consultar la instantánea vigente de una sala propia. |
| GET `/api/v1/rooms/:roomId/targets?actorId=p0&action=move` | Consultar destinos legales del héroe propio en turno. |
| GET `/api/v1/rooms/:roomId/events` | Mismo permiso de lectura; abrir stream SSE. |

Los comandos y consultas devuelven el contrato de 10.2: HTTP 200 para
resultados de aplicación, incluso si `accepted:false`. Un fallo del motor
se refleja como `ROOM_FAILED` y conserva la última revisión confirmada.
Los errores de transporte/capacidad de invitados o streams usan
`{accepted:false,error}` con HTTP 400, 401, 403, 404, 413, 415, 429 o 503
según el problema; un error interno inesperado usa 500.
Las solicitudes CORS de los orígenes permitidos admiten GET/POST/OPTIONS y
los encabezados Authorization y Content-Type. No hay cookies ni credenciales
de navegador implícitas. Las peticiones sin Origin (por ejemplo CLI) también
requieren el token para las rutas protegidas.

### Ejemplo de creación desde PowerShell

```powershell
$base = "http://127.0.0.1:8080"
$guest = Invoke-RestMethod -Method Post -Uri "$base/api/v1/guests" -ContentType "application/json" -Body "{}"
$headers = @{ Authorization = "Bearer $($guest.token)" }
$command = @{
    protocol = 1
    commandId = [guid]::NewGuid().ToString()
    type = "room.create"
    payload = @{ name = "Luis" }
} | ConvertTo-Json -Depth 8
$created = Invoke-RestMethod -Method Post -Uri "$base/api/v1/commands" -Headers $headers -ContentType "application/json" -Body $command
$created.snapshot
$created.inviteCode
```

Una segunda identidad se obtiene con otra petición a `/guests`. Puede
enviar `room.join` con `payload:{name,inviteCode}` tal como define 10.2.
No es necesario ni correcto enviar una ficha de guardado completa.

## Sincronización de clientes

El stream usa HTTP SSE con autenticación bearer. Un navegador deberá abrirlo
con `fetch` y leer el cuerpo como stream (EventSource nativo no permite
añadir un encabezado Authorization). No implementar autenticación por query.

- Al suscribirse se recibe una instantánea actual con evento `room.snapshot`
  y datos JSON `{type:"room.snapshot",accepted:true,seq,snapshot}`.
- Cada aceptación que cambie la sala y cada transición a fallo se publica
  consultando el estado vigente de cada suscriptor autenticado. No se
  retransmiten acks antiguos, invitaciones ni tokens. Se emiten solo
  secuencias superiores a la última enviada a esa conexión.
- Un miembro que sale deja de recibir estado. Si su token caduca o su
  membresía termina, se emite `room.unavailable` con un código de error y
  se cierra el stream. Una sala cerrada emite su último estado y termina.
- Un comentario heartbeat cada 15 segundos conserva y comprueba conexiones.
  Si el cliente no drena el buffer, no se acumulan más instantáneas: se
  corta la conexión para que recupere el estado vigente.
- La desconexión del transporte no equivale a salir de una sala. Si el mismo
  token continúa válido y el proceso sigue vivo, una nueva suscripción obtiene
  el snapshot vigente; no se repiten comandos ni se restaura un proceso perdido.
- El cliente debe ignorar revisiones de sala antiguas, conservar su
  `commandId` hasta obtener ack y usar un nuevo identificador cuando cambie
  la intención. Ante pérdida de conexión, no reproducir comandos pendientes
  automáticamente sobre una secuencia distinta.

## Límites iniciales y decisiones

| Límite del prototipo | Valor |
| --- | --- |
| Caducidad de credencial de invitado | 12 horas |
| Caducidad de invitación a lobby | 2 horas; renovable o anulable con `room.invite` |
| Miembros por sala | 4 |
| Invitados vigentes | 128 |
| Salas creadas por proceso (incluidas las cerradas) | 32 |
| Recibos registrados por proceso | 2000 |
| Conexiones HTTP simultáneas | 128 |
| Streams simultáneos / por invitado | 64 / 4 |
| Solicitudes por IP y minuto | 360 |
| Altas de invitado por IP y minuto | 12 |
| Solicitudes protegidas por invitado y minuto | 180 |
| Solicitudes globales por minuto (excepto salud) | 1200 |
| Posiciones en vivo por IP y minuto (cupo aparte) | 1800 |
| Posiciones en vivo globales por minuto (cupo aparte) | 6000 |
| Intentos globales de alta por minuto | 24 |
| Tiempo máximo de lectura de cuerpo JSON | 5 segundos |
| Longitud máxima de URL | 2048 caracteres |
| Cuerpo JSON recibido | 32.768 bytes |
| Cabeceras HTTP | 8192 bytes |

El servicio usa el socket remoto para limitar IP por defecto. Solo el modo privado acepta cabeceras de un proxy inmediato expresamente autorizado que las sobrescribe. Las ventanas son fijas de un minuto;
no se expulsan claves activas para admitir nuevas IP. Los límites de proceso
son deliberadamente conservadores: al alcanzarlos se rechazan comandos nuevos
sin olvidar recibos anteriores ni reejecutar acciones. Las salas y recibos
no se compactan ni eliminan todavía; el prototipo necesita reiniciarse al
agotar capacidad. El límite de recibos no garantiza disponibilidad pública
y un cliente abusivo podría agotarlo. No usarlo como servicio público aún.

## Pruebas y próximos pasos

`node --test tests/integration/multiplayer-server.test.mjs tests/unit/server-guards.test.mjs`

Las pruebas abren puertos loopback efímeros y usan HTTP real con `fetch`:
identidad, permisos, dos clientes, turnos, simultaneidad, deduplicación,
aislamiento, suscripciones, reconexión en memoria, errores y límites. No
necesitan abrir dos navegadores ni depender de servicios externos.

La fase 10.4 incorpora un cliente web inicial. Faltan la cobertura completa de acciones,
progresión, tienda e inventario, persistencia compartida, renovación y
revocación de credenciales, reconexión tras reinicio, gestión de jugadores
ausentes y despliegue seguro. Las instantáneas contienen el estado PvE
compartido de 10.2; para PvP deberán diseñarse proyecciones específicas.

### Despliegue 10.6C

Perfil Render Free, con admisión privada e identidades persistentes bajo un lease exclusivo en Supabase. Se conservan las rutas y el contrato HTTP/SSE; el frontend no recibe credenciales de almacenamiento. Ver [guía de despliegue y smoke](multiplayer-deployment.md).

El perfil railway conserva las mismas rutas y contrato, con dominio propio y comprobación de HTTPS. Ver [Railway](multiplayer-railway.md).

## Entrada con código de sala (9E.2)

- El código de `room.create` son 10 símbolos (50 bits), sin I, L, O ni U.
- `POST /api/v1/guests` admite `{"inviteCode":"…"}` en lugar de la clave privada. La identidad queda limitada a esa sala: no puede crear salas ni usar otras (`403 ROOM_SCOPE`). Se emiten como máximo 12 identidades vigentes por sala.
- Rechazos: `ROOM_UNAVAILABLE`, `INVITE_EXPIRED`, `ROOM_CLOSED`, `ROOM_FULL` o `INVALID_ROOM_PHASE` (403), dentro de las cuotas de alta de invitados.
- El anfitrión usa `room.invite` con `{"open":true}` para renovar el código o `{"open":false}` para anularlo.
- Con persistencia remota hay que aplicar antes `supabase/migrations/20270101000100_multiplayer_guest_scope.sql`; sin ella, el primer alta por código fallaría y dejaría el servidor en `PERSISTENCE_UNAVAILABLE`.
- El cliente web entra con solo el código: pide la identidad limitada antes de `room.join`.

## Campaña compartida (9E.2)

- `room.createCampaign {name}` crea una sala de campaña; `room.create` sigue creando la sala de combate anterior.
- `game.campaign {actorId, intent}` solo admite el héroe asignado al jugador. Intenciones:
  `move {x,z,rotation}`, `interact {x,z,rotation,target}`, `choose {option}` (`-1` cierra la conversación),
  `act {action,target,choices}`, `select {action,choices}`, `item {kind,key}`, `conjItem {kind,key}`,
  `endTurn {}` y `manage {op,args}`.
- `manage` cambia solo lo del héroe propio; los argumentos son textos. Operaciones: `skill [clave,±1]`,
  `talent [clave]`, `attribute [índice]`, `offhand [valor]`, `equip [ranura,valor]`, `equipRelic`/`unequipRelic [id]`,
  `book [clave]`, `giveItem [clave,a]`, `giveRelic [id,a]`, `buy [item|armor,clave]`, `buyBag`/`buyRelic [clave]`,
  `rest []`, `lootVote [botín,a]` y `traitVote [rasgo]`. Comprar y descansar exigen estar junto al lugar.
- Las monedas se reparten en partes iguales al entrar (`wallets`, el resto se descarta). Cada objeto se adjudica
  cuando todos han votado; el rasgo de grupo, igual. Los empates se sortean en el servidor.
- `POST /api/v1/rooms/:id/presence {scenario,x,z,rotation,moving}` difunde la posición en vivo como
  `room.presence`. No se guarda ni cambia la secuencia; tiene sus propias cuotas por identidad, por IP y globales: no consume las de las órdenes.
- El servidor valida posiciones, alcance, accesos, turnos y casillas. El azar, los encuentros y las recompensas son suyos.
- El checkpoint de una campaña guarda el estado confirmado y el número de tiradas consumidas, no el historial de
  órdenes. Cada sala recuerda sus 64 últimos recibos; una orden antigua repetida responde `STALE_SEQ`.
