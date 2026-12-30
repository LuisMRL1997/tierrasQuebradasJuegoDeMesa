# 10.6C — Alternativa de despliegue: Railway + Supabase

El perfil Render Free sigue disponible. Si exige una tarjeta que el usuario
no puede o no quiere registrar, Railway ofrece Trial verificado y plan Free.
El frontend permanece en GitHub Pages; no se contratan recursos de pago.
La rama develop es de trabajo. La publicación del frontend y del servidor
se realiza desde main, tras CI y mediante despliegues manuales en Railway.

Referencias oficiales: [Free y Trial](https://docs.railway.com/pricing/free-plan),
[red pública](https://docs.railway.com/networking/public-networking/specs-and-limits),
[red privada](https://docs.railway.com/networking/private-networking),
[variables](https://docs.railway.com/variables/reference),
[healthchecks](https://docs.railway.com/deployments/healthchecks),
[Dockerfile](https://docs.railway.com/builds/dockerfiles),
[configuración heredada](https://docs.railway.com/config-as-code/reference),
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
ya está protegido en PostgreSQL: el primer release de main usa
**render-railway-main-beta**, distinto del registro inicial de develop
(render-railway-beta) y del de Render (render-tq-beta). No añadir
migraciones ni compartir registros entre proveedores. Nunca usar un store
no protegido para el despliegue.
La SHA Git del proveedor determina la versión de reglas; no falsearla.
Incluso un commit sin cambios del motor tiene una SHA distinta: el
registro existente no se puede abrir desde ese nuevo build sin un
procedimiento de compatibilidad/migración, todavía pendiente.

## Preparación

1. Confirmar CI y Supabase Tests del PR que introduce los cambios en
   develop, promoverlos mediante PR develop → main y esperar los checks.
   Verificar que main contiene el perfil Railway actualizado y es la
   fuente de GitHub Pages. Comprobar supabase migration list --linked
   (o la CLI fijada mediante npx). Si las cinco migraciones ya están
   presentes, no repetir SQL.
2. En Railway, comprobar [verificación](https://railway.com/verify) y el
   plan Trial completo o Free; un Trial limitado puede bloquear Supabase.
   No introducir tarjeta ni contratar plan de pago.
3. Crear un proyecto vacío, entorno production, un solo servicio con
   repositorio GitHub del juego y rama main. Autorizar solo ese repo.
   Desactivar inmediatamente auto-deploy (Settings → Source →
   Branch connected to production → Auto deploys when pushed to GitHub →
   Disable). Revisarlo también al cambiar de rama o aplicar cambios.
   No conectar base de datos de Railway; Supabase ya contiene los registros.
   Si se está pasando desde el servicio de develop ya creado, seguir primero
   el procedimiento de transición descrito más abajo, sin crear otro servicio.
4. Generar un dominio público *.up.railway.app en Settings → Networking,
   usando el puerto asignado por PORT. No crear un TCP Proxy. No añadir
   dominios extra, réplicas o previews. Si arranca automáticamente antes
   de completar las variables, debe fallar cerrado; retirar el despliegue
   incompleto y configurar antes de reintentar.
5. Configurar Settings → Scale: una réplica, región cercana a Supabase;
   Deploy: healthcheck HTTP /health/ready con timeout 120 s, restart Never,
   Serverless desactivado; no activar Serve as a Website.
   En Variables fijar RAILWAY_DOCKERFILE_PATH=Dockerfile.railway, drenaje y
   overlap según la tabla. El Dockerfile usa Node 22, usuario node, sin npm
   ni migraciones durante build. Dejar los comandos personalizados vacíos.
   railway.json conserva la misma configuración como referencia heredada;
   no depender de su detección en servicios nuevos (Config as Code en
   retirada). Confirmar los valores efectivos en el deployment.
   No sustituir el comando por yarn o npm.

## Variables del servicio

No copiar .env.example completo. No configurar a mano las variables de
identidad que inyecta Railway (IDs, entorno, dominio, rama, SHA, PORT);
solo se añaden las tres opciones de build/teardown RAILWAY_* de la tabla.
No fijar TQ_SERVER_PORT, TQ_ROOM_RULES_VERSION, TQ_TRUSTED_PROXIES o flags
de Render.

| Variable | Valor |
| --- | --- |
| TQ_SERVER_MODE | railway |
| TQ_RAILWAY_ISOLATED_EDGE | 1 |
| TQ_SERVER_HOST | 0.0.0.0 |
| TQ_ROOM_PERSISTENCE | supabase |
| TQ_ROOM_STORE_ID | render-railway-main-beta (primer release estable sin salas reales anteriores) |
| TQ_ALLOWED_ORIGINS | https://luismrl1997.github.io (confirmar origen real) |
| SUPABASE_URL | URL HTTPS de Supabase sin /rest/v1 |
| SUPABASE_SECRET_KEY | clave secreta exclusivamente en Railway |
| TQ_SERVER_ACCESS_KEY | nueva clave aleatoria de 32 bytes en base64url |
| TQ_LOG_LEVEL | summary |
| TQ_SHUTDOWN_TIMEOUT_MS | 25000 |
| RAILWAY_DOCKERFILE_PATH | Dockerfile.railway |
| RAILWAY_DEPLOYMENT_OVERLAP_SECONDS | 0 |
| RAILWAY_DEPLOYMENT_DRAINING_SECONDS | 30 |

Crear una clave secreta de Supabase propia del servicio, no la publishable
ni la contraseña de Postgres; no copiarla a Git, navegador o logs.
Si hay una clave dedicada a un Render que jamás se usará, revocarla desde
Supabase tras confirmar que ningún servicio la necesita. Generar la clave
de grupo según [guía original](multiplayer-deployment.md); conservarla
privadamente y sellar las variables secretas en el panel si está disponible.

## Transición desde develop y releases posteriores

Con el perfil inicial de develop se verificaron HTTPS, CORS, admisión
privada, alta, sala de prueba y SSE contra Railway real. Un merge posterior
provocó un auto-deploy que registró writer_lease_unavailable y
startup_failed/PERSISTENCE_UNAVAILABLE: el escritor anterior seguía
activo. El nuevo proceso no llegó a publicar HTTP. Overlap cero no basta:
con healthcheck, Railway intenta levantar primero el nuevo deployment.

Para la transición inicial, solo si se confirma que el registro anterior
contiene pruebas y no partidas reales que deban continuar:

1. Desactivar auto-deploy y esperar CI y Supabase Tests; fusionar el
   ajuste a develop y promoverlo a main mediante PR, sin volver a activar
   autodeploy. Elegir la SHA exacta de main que se publicará.
2. En Deployments, retirar (Remove) únicamente el deployment activo de
   develop; no eliminar el servicio, proyecto ni registro en Supabase.
   Confirmar que no queda otro servidor y, si el cierre no fue confirmado,
   esperar al menos 60 s desde su parada.
3. En Settings → Source cambiar la rama a main y mantener desactivado
   auto-deploy. En Variables cambiar solo TQ_ROOM_STORE_ID a
   render-railway-main-beta (registro nuevo, no una copia del anterior).
   Preparar ambas modificaciones antes de aplicar/deploy; comprobar
   que sigue siendo un único servicio, con las demás opciones intactas.
4. Si el panel despliega al aplicar los cambios, observar ese deployment;
   en otro caso iniciar manualmente Deploy Latest Commit de main. Verificar
   que el deployment nuevo corresponde a la rama y SHA aprobadas, y repetir
   las pruebas remotas. No volver a arrancar develop sobre ese servicio.

Los registros anteriores permanecen en Supabase, pero sus salas y tokens
no se trasladan al nuevo store. Un cliente de la beta anterior deberá
crear una identidad/sala nueva. Esta transición no es una migración.

Para reiniciar el **mismo build**, conservar su store y SHA, retirar
primero el proceso anterior y luego relanzar el deployment de esa SHA.
Para publicar **otro build** con partidas reales, no cambiar de store
ni falsear RAILWAY_GIT_COMMIT_SHA/TQ_ROOM_RULES_VERSION para saltarse
la validación: preparar y probar una migración compatible y una política
de recuperación/rollback antes de actualizar. Por ahora solo se puede
iniciar un store vacío explícitamente autorizado para pruebas descartables,
sin borrar el anterior. La actualización transparente entre builds queda
pendiente; las campañas locales no intervienen en este procedimiento.

## Prueba remota

Tras confirmar los valores, que no exista otro proceso y el commit a
desplegar, iniciar manualmente el despliegue si aún no se inició al
aplicar los cambios. Buscar writer_lease_acquired seguido de startup_ready con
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
Repetir la verificación desde main; el smoke del build de develop no
acredita la nueva versión. Probar también el reinicio del mismo build
con una sala ficticia abierta y conservar su store hasta recuperar la
sesión. Cerrar la sala después.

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
solapados. Para cambiar el build, seguir el procedimiento de releases:
sin migración compatible, las partidas reales deben permanecer con su
build original. No forzar ni borrar el lease en SQL.

La 10.6C sigue pendiente hasta probar el dominio real, TLS, SSE, Supabase
y recuperación. Las pruebas con amigos pertenecen a 10.6D.
