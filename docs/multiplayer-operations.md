# 10.6B — Operación del servidor cooperativo

Preparación local de un despliegue privado. No configura un alojamiento,
no aplica migraciones y no usa cuentas, partidas ni secretos reales.
El servidor sigue siendo un único escritor por registro Supabase.

## Configuración y preflight

Node 22 o superior; ningún paquete de ejecución adicional. El modo local
continúa escuchando en loopback, en memoria a menos que se configure
Supabase. Para verificar la configuración antes de arrancar:

```powershell
node server/start.mjs --check-config
node server/start.mjs
```

Con el archivo privado ya configurado:

```powershell
node --env-file=.env.local server/start.mjs --check-config
node --env-file=.env.local server/start.mjs
```

Preflight valida las opciones de seguridad, puerto, dirección de escucha,
orígenes, clave de alta, configuración de persistencia y límites operativos.
No escucha puertos, no ejecuta RPC ni comprueba acceso remoto a Supabase.
Devuelve código de salida 0 si la configuración es estructuralmente válida,
1 en caso contrario. `configuration_invalid` no imprime valores del entorno.

| Variable | Predeterminado | Descripción |
| --- | --- | --- |
| TQ_SERVER_PORT | PORT o 8080 | Puerto entero 1–65535; TQ_SERVER_PORT tiene prioridad sobre PORT del proveedor. |
| TQ_SERVER_HOST | 127.0.0.1 | Mismo perfil de seguridad de 10.6A; no se amplía por PORT. |
| TQ_LOG_LEVEL | summary | summary (ciclo de vida, errores HTTP y resumen), requests (también solicitudes normales), off. |
| TQ_METRICS_INTERVAL_MS | 60000 | Periodicidad del resumen; 0 lo deshabilita; si está activo, 10000–3600000 ms. |
| TQ_SHUTDOWN_TIMEOUT_MS | 30000 | Plazo máximo del cierre, configurable entre 1000 y 120000 ms. |

El resto de variables está documentado en [seguridad](multiplayer-security.md)
y [persistencia](multiplayer-persistence.md). En modo private sigue siendo
obligatoria la persistencia Supabase y un proxy HTTPS explícitamente confiable.
No usar PORT como autorización para escuchar en todas las interfaces.

## Probes HTTP

Todos sin credenciales de juego, sin información privada y sujetos a las
mismas validaciones de origen, proxy y presupuesto por IP de 10.6A.
En modo private deben llegar por el proxy HTTPS: no hay ruta que permita
saltarse esa validación. Configurar el monitor del proveedor para acceder por
esa ruta segura; si no es posible, resolver la topología antes de desplegar.

| Ruta GET (sin consulta) | HTTP 200 | HTTP 503 |
| --- | --- | --- |
| /health/live | El proceso puede responder HTTP. | No indica fallo de persistencia; la falta de respuesta indica un problema de proceso/red. |
| /health/ready | El registro de salas e invitados está inicializado y no ha quedado incierto; no se está drenando. | PERSISTENCE_UNAVAILABLE o SERVER_DRAINING mientras todavía pueda responder. |
| /health | Alias compatible de readiness, conservando el contrato anterior. | Igual que /health/ready. |

El cuerpo de éxito es `{"ok":true,"protocol":1}`. Health no consume el
presupuesto global de juego; mantiene el límite IP. Las rutas de salud no
muestran número de jugadores, habitaciones, IP, configuración, trazas,
identificadores de build ni estados de partida.

Readiness refleja el **último estado conocido** de los registros locales.
No ejecuta lecturas RPC por cada healthcheck ni una consulta periódica a
Supabase: una caída sin tráfico todavía puede pasar inadvertida, y la
readiness no acredita por sí sola latencia, cuotas, acceso SQL o conectividad
futura. Un fallo observado de restauración/commit mantiene el servicio
bloqueado, cierra SSE y requiere reinicio tras corregirlo; la liveness puede
seguir verde. No se vuelve silenciosamente a memoria.

Prueba local desde otra terminal:

```powershell
Invoke-RestMethod http://127.0.0.1:8080/health/live
Invoke-RestMethod http://127.0.0.1:8080/health/ready
```

Para el despliegue, sustituir el origen por el HTTPS real y supervisar ambas
rutas desde fuera. Una respuesta 403 o 429 indica que hay que revisar origen,
proxy o frecuencia, no desactivar la protección.

## Logs y métricas

El lanzador escribe JSON por línea a stdout para que el colector del futuro
proveedor pueda agregarlo. No escribe archivos de log en el repositorio.
La biblioteca de servidor no imprime por defecto; un receptor inyectado
puede observar las mismas entradas y las pruebas las retienen en memoria.
Eventos:

- configuration_valid / configuration_invalid: validación estructural.
- startup_ready / startup_failed: arranque del proceso, tras restaurar. El evento de éxito indica puerto, modo y si usa persistencia; el de fallo puede indicar un código de error conocido y acotado.
- persistence_unavailable: un registro durable ha quedado bloqueado.
- shutdown_started / shutdown_complete / shutdown_timeout: ciclo de cierre.
- process_fatal: excepción/rechazo no gestionado; el proceso no continúa.
- http_request: ID generado por servidor (cabecera X-Request-Id), categoría
  fija de ruta, método acotado, estado HTTP, aborto y duración en ms.
- server_summary: totales acumulados por proceso de peticiones, 2xx/3xx,
  4xx, 5xx, rate limits, abortos, comandos rechazados por el dominio (pueden
  responder 200), ROOM_FAILED, logs suprimidos, duración total/máxima y
  categorías de ruta; además streams activos, operaciones en colas durables,
  readiness, fase de drenaje, uptime, RSS y memoria de heap.

Un stream SSE abierto cuenta como petición activa hasta cerrarse. Su
duración incluye el tiempo de conexión, no la latencia de un turno.
Usar los contadores de comandos/solicitudes y las pruebas funcionales
junto con las métricas de conexión, no comparar indiscriminadamente
duraciones de SSE con comandos rápidos.

El modo summary registra solicitudes 5xx y abortos individuales; requests
registra también solicitudes normales. Los registros individuales se limitan
a 120 por minuto de proceso; el contador requestLogsSuppressed permite
detectar la supresión. Si stdout aplica contrapresión, se descartan nuevas
entradas hasta que drene; sinkDrops informa las descartadas en la siguiente
entrada que se pueda enviar. Un colector roto o un cierre forzado puede perder
logs; son de diagnóstico, nunca confirmaciones de durabilidad. Los contadores agregados siguen contabilizando todos
los handlers que alcanzan HTTP. No cuentan paquetes rechazados por el proxy
o errores del parser HTTP antes de un handler. No hay etiquetas de métricas
con cardinalidad dependiente del usuario.

No se registran IP, URL completa, query, nombres de personajes, ID de sala,
ID de comando, token, invitación, clave de acceso, cabeceras enviadas,
cuerpos, configuración ni mensajes/trazas de errores arbitrarios. Los
errores de arranque se identifican por evento, no por el mensaje original
que podría incluir secretos. No publicar /metrics ni inventario de salas:
consultar los datos agregados únicamente en los logs de operador.
Configurar el colector y el proxy con la misma política de privacidad,
retención corta y acceso restringido; los logs no son un backup.

## Apagado, reinicio e incidentes

SIGINT/SIGTERM inicia un cierre idempotente: se detiene el ingreso de nuevas
operaciones, se terminan SSE, se esperan handlers ya iniciados (aunque no
quede el socket cliente) y se drenan ambas colas durables. Las solicitudes
que todavía estaban leyendo cuerpo se rechazan antes de alcanzar el dominio
si el cierre ya comenzó. No se cancela un commit ya enviado ni se confirma
estado no durable. Los ACK que alcancen al cliente conservan el contrato de
10.5C/D; si el cliente los pierde, se usa el mismo sobre idempotente.

Si vence el plazo se destruyen conexiones restantes, se registra
shutdown_timeout y el lanzador sale con código no cero. Esto no demuestra
que una operación incierta haya sido abortada en PostgreSQL. Reiniciar
solo después de que termine el proceso viejo; restaurar ambos registros
desde Supabase con el mismo store ID y reglas compatibles, nunca arrancar
un segundo escritor para ese registro al mismo tiempo. En modo memoria
no hay recuperación entre procesos.

- **Readiness 503 / persistence_unavailable:** verificar disponibilidad y
  credenciales en el panel privado, migraciones y que no exista otro
  escritor; no borrar registros ni rotar a un store vacío para ocultarlo.
- **Liveness no responde:** confirmar el proceso, puerto, proxy TLS, red
  y límites del proveedor. Reiniciar solo con una política de backoff; el
  fallo durable repetido requiere diagnóstico, no bucle rápido de reinicios.
- **429 continuos o colas llenas:** revisar presión de ingreso, jugadores y
  límites del hosting. No elevar límites o desactivar autorización a ciegas.
- **Memoria creciendo / streams altos:** revisar capacidad del proveedor,
  desconexiones y retención; no eliminar recibos idempotentes como solución.
- **shutdown_timeout:** tratar el resultado de comandos pendientes como
  incierto, esperar al proceso anterior y verificar recuperación/reintento.

Para 10.6C: seleccionar proveedor que permita Node 22+, HTTP/SSE sin
buffering, HTTPS, proxy con IP(s) de confianza explícitas, reinicio con
backoff, tiempo de terminación compatible con el plazo configurado y un
solo escritor por registro. Configurar secreto y variables en el proveedor,
no en GitHub Pages; probar preflight, probes, logs, reinicio y reconexión,
y comprobar las migraciones en instancia de pruebas antes del acceso real.
No se ha elegido ni contratado alojamiento en esta fase.

## Pruebas

```powershell
node --test tests/unit/server-operations.test.mjs tests/integration/server-operations.test.mjs
node pruebas.cjs
node scripts/ci/check-line-limits.mjs
git diff --check
```

Las pruebas usan HTTP loopback, repositorio simulado, configuración ficticia
y datos de prueba. Verifican que un fallo durable no parece listo, pero
permite diagnosticar el proceso, que no se filtran secretos y que el cierre
drena operaciones ya aceptadas o declara el timeout sin prometer ACK.
No sustituyen la prueba de SQL/TLS y recuperación con el hosting real.

## Despliegue 10.6C

El [perfil Render Free](multiplayer-deployment.md) constituye una frontera de red específica y mantiene un lease de escritor en ambas colas durables. La readiness incorpora su último estado conocido y vencimiento; la renovación real de ese lease también comprueba Supabase periódicamente mientras el proceso está activo. Los eventos writer_lease_acquired, writer_lease_unavailable y writer_lease_release_failed no contienen identidad del propietario.

Railway puede mantener el proceso activo por las renovaciones del lease y consumir crédito; retirar el despliegue entre pruebas. Su perfil exige mismo build y parada previa, descritos en [la guía](multiplayer-railway.md).
