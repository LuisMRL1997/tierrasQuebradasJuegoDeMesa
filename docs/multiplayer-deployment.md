# 10.6C — Despliegue privado de prueba en Render + Supabase

El frontend sigue en GitHub Pages; el proceso Node se aloja en un único
Web Service **Free** de Render y Supabase conserva sus partidas e identidades.
No se publica una base de datos en Render. No se contrata ningún servicio
desde el repositorio. La beta no está preparada para disponibilidad 24/7,
alta concurrencia ni API pública de jugadores sin clave.

## 1. Por qué hay un perfil Render separado

Fuentes oficiales consultadas: [Web Services](https://render.com/docs/web-services),
[Free](https://render.com/docs/free), [Private Network](https://render.com/docs/private-network),
[variables](https://render.com/docs/environment-variables),
[Blueprint](https://render.com/docs/blueprint-spec), [Node](https://render.com/docs/node-version)
y [Deploys](https://render.com/docs/deploys).

Render termina TLS y redirige el acceso HTTP público a HTTPS; el puerto
interno no es directamente accesible por Internet. Los Web Services Free
no reciben tráfico a través de su red privada. Esas dos propiedades son
requisitos de la frontera del nuevo modo: **NO utilizarlo en un VPS, LAN,
un contenedor público, un plan de pago ni otro proveedor**, ni si Render
cambia esas garantías.

No se concede confianza a todas las direcciones ni a X-Forwarded-For,
X-Forwarded-Proto, CF-Connecting-IP u otras cabeceras enviadas por el cliente.
El servidor usa una sola cuota de ingreso compartida para todos los usuarios
de Render, más las cuotas globales, de invitado y credencial ya existentes.
Esto es conservador: con cuatro jugadores puede haber rate limits si
abren muchas sesiones; no se puede atribuir una IP individual con este
perfil. CORS HTTPS exacto, clave de alta, identidad bearer, permisos y HSTS
se mantienen. No hay acceso directo de juego por una ruta alternativa.

El lanzador exige TQ_RENDER_FREE_EDGE=1, RENDER=true, tipo web, CPU 0.1
(el Free documentado), origen HTTPS .onrender.com del proveedor, instancia
y servicio, no preview, escucha 0.0.0.0 y PORT del proveedor. Son
comprobaciones de configuración, no una prueba criptográfica del plan:
confirmar **Free e ingreso privado no disponible** en el panel antes de
habilitarlo. El perfil private con proxies concretos conserva su semántica
anterior para otros alojamientos.

## 2. Exclusividad del escritor

Un solo Web Service no equivale a un único proceso en un despliegue:
Render puede iniciar la nueva instancia antes de terminar la anterior,
incluso en un Restart Service.

La migración `20261230000100_multiplayer_writer_lease.sql` reserva IDs
`render-*` para registros protegidos por un lease exclusivo. Cada proceso
genera un UUID privado, adquiere el lease antes de restaurar, y renueva
cada 15 s mientras funciona. La base concede 60 s; el servidor considera
válido un máximo de 50 s desde el envío de la RPC, usando relojes monotónico
y de pared. No prolonga el lease ante un timeout o respuesta incierta.
Una vez perdido, bloquea HTTP de juego, cierra SSE, no confirma nuevos
estados y no intenta readquirir en el mismo proceso.

Antes de cada RPC de carga/commit de sala o invitados, PostgreSQL bloquea
la fila del lease, valida propietario y vencimiento, y conserva ese bloqueo
hasta terminar la transacción. CAS y las restricciones 10.5C/D siguen
vigentes; los RPC anteriores rechazan el prefijo reservado. No se cambia
el formato de checkpoints y todos los registros no render- mantienen su
contrato existente. Nunca reutilizar un registro reservado con un servidor
anterior. No se borra ninguna partida ni identidad.

Tras detener el ingreso, drenar SSE y las colas durables, el servidor intenta
liberar su propio lease. Si la liberación es incierta, deja que expire; un
propietario antiguo no puede liberar al nuevo. Un nuevo proceso que detecte
otro propietario vivo falla el arranque en vez de escribir o servir estados
desactualizados. Si hubo cierre forzado, esperar hasta 60 s desde la última
renovación antes de reintentar el arranque; no forzar la propiedad ni editar
la tabla privada.

El cierre es deliberadamente con interrupción: **desactivar Auto-Deploy,
no hacer Restart Service o rolling deploy mientras otro proceso siga activo**.
Para reiniciar el mismo build de prueba, suspender el servicio, verificar que
el proceso terminó y después reanudarlo (esperar la caducidad si se requiere).
Si se intenta reemplazar mientras está activo, el candidato no adquiere lease;
la instancia vigente conserva su propiedad. No activar réplicas ni previews.

El commit Git del proveedor (RENDER_GIT_COMMIT) es la versión inmutable
de reglas. No establecer TQ_ROOM_RULES_VERSION arbitrariamente en Render:
un build distinto no puede restaurar una partida de una versión incompatible.
Para un nuevo build, revisar compatibilidad y acordar una migración de
checkpoints o crear deliberadamente un nuevo registro beta aislado, conservando
el anterior. Para mantener los datos actuales, volver al commit original.
No habilitar despliegues automáticos por cada merge de Devin.

## 3. Validar SQL ANTES del despliegue

1. Ejecutar Node y el validador de líneas. Abrir PR con los cambios.
2. Esperar que pasen tanto CI como **Supabase Tests**; el workflow ejecuta
   pgTAP local para tablas, permisos, CAS y exclusividad. No omitir una
   comprobación roja. La suite Node simula el repositorio y no prueba SQL.
3. Elegir un proyecto Supabase de prueba separado si hay cupo Free. No usar
   la base de usuarios real para una demostración si se puede aislar.
   Conservar ambos registros en el mismo proyecto y store. Comprobar el
   proyecto de destino y las migraciones existentes; no hacer reset remoto.
4. Si se usa la CLI v2.84.2 del workflow del repositorio:

```powershell
supabase --version
supabase link --project-ref TU_PROJECT_REF_DE_PRUEBA
supabase migration list --linked
supabase db push --linked --dry-run
```

Con CLI v3 usar `--remote` en lugar de `--linked` si la versión lo solicita.
El dry-run debe mostrar solo las migraciones locales aún pendientes del
proyecto correcto. En un proyecto nuevo puede incluir las cinco; en uno
existente pueden faltar algunas. Si hay historial divergente, tablas ya
creadas manualmente, migraciones remotas desconocidas o un store existente
prefijado render-, detenerse y revisar antes de aplicar. No usar --include-all,
migration repair, db reset remoto ni SQL a ciegas.
Consultar [CLI](https://supabase.com/docs/reference/cli/introduction).

SOLO después de verificar la CI y aprobar el dry-run, aplicar al proyecto
de pruebas enlazado explícitamente:

```powershell
supabase db push --linked
supabase migration list --linked
```

En v3 usar `--remote` donde corresponda. Si se pide credencial, introducirla
localmente en la CLI, no en Git, chat, logs ni el frontend. La clave secreta
del Data API se configura exclusivamente en el backend. No entregar jamás
SUPABASE_SECRET_KEY a los jugadores. Si la base de pruebas se pausa por
inactividad, reanudarla desde el panel antes de probar.

## 4. Crear Web Service en Render

Después de fusionar el PR validado y aplicar el SQL de pruebas, entrar en
https://dashboard.render.com/ e iniciar sesión/conectar GitHub. Revisar
permisos: autorizar solo el repositorio del juego. En New → Web Service
seleccionar el repositorio y configurar:

| Campo | Valor |
| --- | --- |
| Nombre | tierras-quebradas-beta (o uno libre) |
| Branch | develop |
| Runtime | Node |
| Build command | node --version |
| Start command | node server/start.mjs |
| Plan | Free |
| Auto-Deploy | Off |
| Health Check Path | /health/ready |

El repositorio no necesita npm install. Si se prefiere un Blueprint,
`render.yaml` contiene la configuración equivalente de un solo servicio
Free y pide los cuatro valores privados/no públicos al importarlo.
Revisar el coste de todos los recursos antes de confirmar su creación.
No activar previews de PR, réplicas, base de datos Render, dominios pagos
ni servicios auxiliares. La versión Node se fija al major 22.

Variables del servicio (no del frontend ni los archivos rastreados):

| Variable | Valor |
| --- | --- |
| NODE_VERSION | 22 |
| TQ_SERVER_MODE | render |
| TQ_RENDER_FREE_EDGE | 1 |
| TQ_SERVER_HOST | 0.0.0.0 |
| TQ_ROOM_PERSISTENCE | supabase |
| TQ_ROOM_STORE_ID | render-tq-beta (nuevo, dedicado) |
| TQ_ALLOWED_ORIGINS | origen HTTPS exacto de GitHub Pages, sin ruta |
| SUPABASE_URL | URL HTTPS del proyecto de pruebas |
| SUPABASE_SECRET_KEY | clave secreta del proyecto, solo en Render |
| TQ_SERVER_ACCESS_KEY | clave aleatoria de 32 bytes en base64url |
| TQ_LOG_LEVEL | summary |
| TQ_SHUTDOWN_TIMEOUT_MS | 25000 |

Si la página es https://luismrl1997.github.io/tierrasQuebradasJuegoDeMesa/,
su origen es https://luismrl1997.github.io (sin el nombre del repositorio);
confírmalo con la página real. No fijar PORT ni TQ_SERVER_PORT,
RENDER_*, TQ_ROOM_RULES_VERSION o TQ_TRUSTED_PROXIES manualmente.
No copiar .env.example completo al proveedor: contiene defaults locales
y placeholders incompatibles. Generar la clave de acceso de grupo sin
escribirla en el repositorio, desde PowerShell:

```powershell
$key = node -e "process.stdout.write(require('node:crypto').randomBytes(32).toString('base64url'))"
Set-Clipboard -Value $key
```

Pegar únicamente en TQ_SERVER_ACCESS_KEY del panel y conservarla en un
lugar privado para los jugadores invitados. Limpiar el portapapeles después.
La clave de acceso del juego y SUPABASE_SECRET_KEY son distintas.

Render Free dispone de recursos limitados, puede suspenderse al cabo de
15 min sin tráfico entrante y el despertar puede tardar alrededor de un
minuto. El filesystem es efímero; Supabase es el almacén. No crear un
ping artificial para evitar el sueño ni contratar un plan para este ensayo.
La renovación del lease no pretende mantener vivo el alojamiento.
Si la CPU/memoria o el tráfico externo se vuelven un límite, detener y
evaluar opciones sin cambiar de plan automáticamente.

## 5. Verificación remota y conexión de GitHub Pages

Comprobar el evento writer_lease_acquired seguido de startup_ready en los
logs; si hay startup_failed, configuration_invalid o writer_lease_unavailable,
revisar las migraciones, las variables, los límites del alojamiento y que
no exista un propietario previo. No enviar capturas que muestren claves.

Cuando Render muestre la URL HTTPS del servicio, probar desde fuera con
el script (sin secretos):

```powershell
node scripts/multiplayer/verify-deployment.mjs https://TU-SERVICIO.onrender.com https://luismrl1997.github.io
```

Comprueba readiness, liveness, CORS/preflight, HSTS, redirección HTTP→HTTPS
sin enviar credenciales, rechazo de origen ajeno, lectura sin identidad y
alta sin clave. La comprobación de alta espera 403; si por error el servicio
estuviera sin proteger podría emitir un invitado ficticio, que no se muestra
ni utiliza. Si duerme al primer intento, esperar el arranque y repetir.

Prueba SSE opcional: solo después de comprobar el acceso privado, introduce
la clave de juego localmente en una variable de entorno (no la de Supabase).
La prueba crea un invitado y una sala ficticios, lee la primera instantánea
desde SSE y cierra su sala; el invitado y recibos pueden persistir hasta
sus límites normales; si se interrumpe, la sala de prueba puede quedar
abierta. No ejecutar repetidamente sobre un store de partidas reales.

```powershell
$secure = Read-Host "Clave privada del servidor" -AsSecureString
$env:TQ_SERVER_ACCESS_KEY = [System.Net.NetworkCredential]::new('', $secure).Password
node scripts/multiplayer/verify-deployment.mjs https://TU-SERVICIO.onrender.com https://luismrl1997.github.io --sse
Remove-Item Env:TQ_SERVER_ACCESS_KEY
```

En GitHub Pages abre Online → Combate cooperativo, introduce el origen
HTTPS de Render y la clave de grupo. No cambiar el frontend para incrustar
la clave ni claves de base de datos. El cliente ya admite un origen HTTPS
remoto y usa Bearer y SSE existentes. Un error CORS suele indicar que el
origen exacto no coincide. Si el primer intento tarda más que el timeout
del cliente tras el sueño del proveedor, abrir /health/ready primero y
repetir el acceso cuando responda saludable.

Prueba finalmente una recuperación del mismo build tras suspender y
reanudar, verificando el mismo store y la misma identidad y que un comando
pendiente no se ejecuta dos veces. Las pruebas reales con amigos y redes
distintas pertenecen a 10.6D; no declarar la fase 10.6C cerrada hasta
validar SQL, TLS, acceso, SSE e identidad/estado en el entorno remoto.

## 6. Pruebas automatizadas

```powershell
node --test tests/unit/render-deployment.test.mjs tests/integration/render-deployment.test.mjs tests/unit/deployment-smoke.test.mjs
node pruebas.cjs
node scripts/ci/check-line-limits.mjs
git diff --check
supabase test db --local
```

Las pruebas Node ejercitan perfil, configuración, RPC simuladas, exclusión
entre procesos, expiración, SSE y smoke con respuestas HTTP simuladas.
Las pruebas SQL requieren PostgreSQL/Supabase y prueban permisos, CAS,
expiración y reemplazo. La ejecución sobre un proveedor real es obligatoria
antes de compartir el servidor con jugadores.

## Alternativa sin tarjeta: Railway

Ver [perfil Railway y procedimiento](multiplayer-railway.md). Reutiliza el lease existente sin nuevas migraciones.
