# 10.6C — Alternativa de despliegue: Railway + Supabase

El perfil Render Free sigue disponible. Si exige una tarjeta que el usuario
no puede o no quiere registrar, Railway ofrece Trial verificado y plan Free.
El frontend permanece en GitHub Pages; no se contratan recursos de pago.

Referencias oficiales: [Free y Trial](https://docs.railway.com/pricing/free-plan),
[red pública](https://docs.railway.com/networking/public-networking/specs-and-limits),
[red privada](https://docs.railway.com/networking/private-networking),
[variables](https://docs.railway.com/variables/reference),
[healthchecks](https://docs.railway.com/deployments/healthchecks),
[configuración](https://docs.railway.com/config-as-code/reference),
[auto-deploy](https://docs.railway.com/deployments/github-autodeploys),
[apagado](https://docs.railway.com/deployments/deployment-teardown)
y [acciones](https://docs.railway.com/deployments/deployment-actions).

## Seguridad y almacenamiento

Solo usar un proyecto/entorno Railway **aislado**, con un único servicio Node,
un dominio público generado por Railway y sin TCP Proxy, otros servicios,
previews, réplicas ni redes compartidas con servicios no confiables.
No desplegar este perfil en VPS, LAN, Render u otro proveedor.
La aceptación explícita TQ_RAILWAY_ISOLATED_EDGE=1 no prueba esa topología:
es responsabilidad del operador verificarla en el panel antes de arrancar.

El edge documentado exige TLS, redirige HTTP y fija X-Forwarded-Proto=https.
El perfil railway comprueba el dominio de ese servicio y la cabecera HTTPS;
no confía en X-Forwarded-For ni X-Real-IP. Aplica una cuota de ingreso única
y conserva CORS HTTPS exacto, clave de alta, identidad bearer, HSTS y límites.
La excepción de healthcheck.railway.app solo acepta GET /health/ready sin query,
sin facilitar acceso al juego. No confiar en cabeceras como prueba criptográfica
de HTTPS: un actor dentro de la red privada podría simularlas, por eso el
aislamiento y la ausencia de TCP Proxy son obligatorios.

Se reutilizan las RPC y el lease de la migración
20261230000100_multiplayer_writer_lease.sql. El namespace histórico render-
ya está protegido en PostgreSQL: Railway usa **render-railway-beta**,
distinto de render-tq-beta. No añadir migraciones ni compartir registros
entre proveedores. Nunca usar un store no protegido para el despliegue.
La SHA Git del proveedor determina la versión de reglas; no falsearla.

## Preparación

1. Confirmar CI y Supabase Tests del PR, actualizar develop y comprobar
   supabase migration list --linked (o la CLI fijada mediante npx).
   Si las cinco migraciones ya están presentes, no repetir SQL.
2. En Railway, comprobar [verificación](https://railway.com/verify) y el
   plan Trial completo o Free; un Trial limitado puede bloquear Supabase.
   No introducir tarjeta ni contratar plan de pago.
3. Crear un proyecto vacío, entorno production, un solo servicio con
   repositorio GitHub del juego y rama develop. Autorizar solo ese repo.
   Desactivar inmediatamente auto-deploy (Settings → fuente GitHub → Disable).
   No conectar base de datos de Railway; Supabase ya contiene los registros.
4. Generar un dominio público *.up.railway.app en Settings → Networking,
   usando el puerto asignado por PORT. No crear un TCP Proxy. No añadir
   dominios extra, réplicas o previews. Si arranca automáticamente antes
   de completar las variables, debe fallar cerrado; retirar el despliegue
   incompleto y configurar antes de reintentar.
5. Railway detecta railway.json y Dockerfile.railway (Node 22, usuario node,
   sin npm ni migraciones durante build). Confirmar en los detalles del
   despliegue el Dockerfile, /health/ready, una réplica, política Never,
   drenaje 30 s y overlap cero. No sustituir el comando por yarn o npm.

## Variables del servicio

No copiar .env.example completo. No configurar RAILWAY_* manualmente,
ni TQ_SERVER_PORT, TQ_ROOM_RULES_VERSION, TQ_TRUSTED_PROXIES o flags de Render.

| Variable | Valor |
| --- | --- |
| TQ_SERVER_MODE | railway |
| TQ_RAILWAY_ISOLATED_EDGE | 1 |
| TQ_SERVER_HOST | 0.0.0.0 |
| TQ_ROOM_PERSISTENCE | supabase |
| TQ_ROOM_STORE_ID | render-railway-beta |
| TQ_ALLOWED_ORIGINS | https://luismrl1997.github.io (confirmar origen real) |
| SUPABASE_URL | URL HTTPS de Supabase sin /rest/v1 |
| SUPABASE_SECRET_KEY | clave secreta exclusivamente en Railway |
| TQ_SERVER_ACCESS_KEY | nueva clave aleatoria de 32 bytes en base64url |
| TQ_LOG_LEVEL | summary |
| TQ_SHUTDOWN_TIMEOUT_MS | 25000 |

Crear una clave secreta de Supabase propia del servicio, no la publishable
ni la contraseña de Postgres; no copiarla a Git, navegador o logs.
Si hay una clave dedicada a un Render que jamás se usará, revocarla desde
Supabase tras confirmar que ningún servicio la necesita. Generar la clave
de grupo según [guía original](multiplayer-deployment.md); conservarla
privadamente y sellar las variables secretas en el panel si está disponible.

## Prueba remota

Tras confirmar los valores y el commit a desplegar, iniciar manualmente
el despliegue. Buscar writer_lease_acquired seguido de startup_ready con
mode railway. Si falla la configuración, no relajar los controles ni
inventar variables RAILWAY_*. Comprobar dominio, rama y variables reales.

    node scripts/multiplayer/verify-deployment.mjs https://TU-SERVICIO.up.railway.app https://luismrl1997.github.io

El smoke verifica liveness/readiness, HSTS, redirección HTTP sin enviar
credenciales, CORS y alta/lectura sin identidad. Luego, opcionalmente,
repetir con --sse (clave de grupo local en TQ_SERVER_ACCESS_KEY según
la guía original). La prueba crea y cierra una sala ficticia y deja
recibos e identidad hasta su vencimiento. No ejecutar contra partidas reales.
Abrir el frontend, entrar en Online → Combate cooperativo y probar
la reconexión después de una interrupción controlada del mismo build.

Railway puede cortar SSE tras 15 min incluso con heartbeats.
El cliente 10.4 utiliza reconexión; comprobar que vuelve a obtener el
snapshot, sin duplicar comandos, durante una sesión real de esa duración.

## Crédito y parada de la beta

Trial: $5 de crédito de una sola vez, durante un máximo de 30 días.
Free: $5 de recursos cada ciclo, sin tarjeta; después del Trial hay que
seleccionarlo expresamente si se ofrece. Si se agota el crédito, el
servicio se detiene. Consultar Usage; no habilitar planes de pago.

El lease necesita renovar su permiso cada 15 s mientras el servicio está
en ejecución. Eso genera tráfico saliente y puede impedir que Railway
considere inactivo el proceso, aunque no haya jugadores. No prometer que
el servidor dormirá ni que $5 bastarán todo el mes. La renovación protege
los datos y no es una técnica para mantener vivo el alojamiento gratuito.

Entre sesiones de prueba, usar Deployments → menú del deployment → Remove
para detener la instancia (no borrar el proyecto ni los datos Supabase).
Desactivar autodeploy para impedir que otro merge la inicie sin querer.
Comprobar el apagado completo; si fue forzado, esperar el vencimiento del
lease (hasta 60 s desde última renovación). Reiniciar/redeploy manual del
mismo build solo cuando no exista otra instancia. No hacer despliegues
solapados. Para cambiar el build revisar compatibilidad de checkpoints
o acordar un nuevo store; conservar el anterior y no falsear la SHA.
No forzar ni borrar el lease en SQL.

La 10.6C sigue pendiente hasta probar el dominio real, TLS, SSE, Supabase
y recuperación. Las pruebas con amigos pertenecen a 10.6D.
