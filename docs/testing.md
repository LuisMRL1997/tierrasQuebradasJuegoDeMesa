# Pruebas y verificación

Guía central de comandos, suites y criterios de comprobación. Las reglas de trabajo están en [AGENTS.md](../AGENTS.md), y el [mapa de responsabilidades por áreas](agents/index.md) enlaza los módulos y sus pruebas; la arquitectura vigente, en [docs/architecture.md](architecture.md); el registro histórico de fases, huellas y recuentos, en [docs/refactoring-history.md](refactoring-history.md).

## Requisitos

- **Juego y pruebas de módulos:** Node.js para ejecutar las pruebas; no hace falta Node.js para jugar. La integración continua usa Node.js 22.
- **Recorrido en navegador:** Python 3 (la integración continua usa 3.12) y Playwright para Python. Instalación local: `python -m pip install -r requirements-e2e.txt` y `python -m playwright install chromium`. En Windows, si `python` no está en `PATH`, se puede usar `py`.
- **Sin dependencias de ejecución:** el juego usa módulos ES nativos y rutas relativas; no hay compilación, bundler ni framework. El backend opcional usa solo módulos nativos de Node.

## Comandos principales

| Para | Comando |
| --- | --- |
| Abrir el juego | `python servir.py` y abrir `http://127.0.0.1:8000` |
| Pruebas de módulos mediante el lanzador compatible | `node pruebas.cjs` |
| Pruebas de módulos invocando Node directamente | `node --test tests/unit/*.test.mjs tests/integration/*.test.mjs` |
| Inspeccionar módulo y pruebas | `node scripts/dev/inspect-module.mjs js/ui/health-color.mjs` |
| Ver pruebas afectadas sin ejecutarlas | `node scripts/ci/test-changed.mjs --dry-run` |
| Ejecutar selección local con diagnóstico resumido | `node scripts/ci/test-changed.mjs` |
| Suite completa de módulos con diagnóstico resumido | `node scripts/ci/test-changed.mjs --all` |
| Recorrido E2E en navegador | `python tests/e2e/expedition.py` |
| Campaña experimental en tiempo real, escritorio y táctil | `python tests/e2e/realtime.py`; `TQ_RT_SCREENSHOTS=<carpeta>` guarda capturas. [Guía](fase-rt-1-combate-tiempo-real.md) |
| Tutorial interactivo en escritorio y móvil | `python tests/e2e/tutorial.py`; `TQ_TUTORIAL_SCREENSHOTS=<carpeta>` guarda capturas. [Guía](tutorial.md) |
| Creador y retratos 3D, atajos y fallo de 3D | `python tests/e2e/creator_3d.py` |
| Combate 3D en Chromium (arranca `servir.py`) | `python tests/e2e/combat_3d.py`; [pruebas y capturas](combat-3d.md#verificación) |
| Laboratorio de efectos 3D (arranca `servir.py`) | `python tests/e2e/vfx_lab.py`; [efectos](vfx-3d.md#pruebas) |
| Forja de criaturas 3D (con `servir.py` abierto) | `python tests/e2e/creature_viewer.py`; [pruebas y capturas](creatures-3d.md#procedencia-y-verificación) |
| Escenarios 3D, editor y exploración (arranca `servir.py`) | `python tests/e2e/scenarios_3d.py`; [pruebas](scenarios-3d.md#pruebas) |
| Editor avanzado y escenarios demostrativos (arranca `servir.py`) | `python tests/e2e/map_editor.py` |
| Validar escenarios sin navegador | `node scripts/scenarios/validate.mjs`; [detalle](scenarios-3d.md#validar) |
| Combate sobre escenarios y editor táctico (arranca `servir.py`) | `python tests/e2e/combat_scenarios.py`; `TQ_SCENARIO_SCREENSHOTS=<carpeta>` guarda capturas |
| Exploración libre y combate en el mismo escenario (arranca `servir.py`) | `python tests/e2e/exploration.py`; `TQ_SCENARIO_SCREENSHOTS=<carpeta>` guarda capturas |
| Campaña desde el menú, victoria y Game Over | `python tests/e2e/campaign.py`; `TQ_CAMPAIGN_SCREENSHOTS=<carpeta>` guarda capturas |
| Minimapa, mapa regional y diario, en solitario, móvil y dos jugadores (arranca sus servidores) | `python tests/e2e/exploration_map.py`; `TQ_MAP_SCREENSHOTS=<carpeta>` guarda capturas. No está en la integración continua |
| Comprobar el límite de líneas | `node scripts/ci/check-line-limits.mjs` |
| Comprobar espacios y conflictos del diff | `git diff --check` |

- `pruebas.cjs` descubre los `*.test.mjs` de `tests/unit/` y `tests/integration/` y los ejecuta con `node --test`; no evalúa código fuente ni mantiene una lista paralela de pruebas.
- Para usar Edge ya instalado en el E2E: `PW_CHANNEL=msedge` en Bash o `$env:PW_CHANNEL='msedge'` en PowerShell.
- El E2E levanta su propio servidor y abre un perfil vacío; no toca partidas reales del navegador. Admite `TQ_E2E_ARTIFACTS` para guardar capturas de pantalla.
- No usar `python -m http.server`: en Windows puede servir `.mjs` como `text/plain` y el navegador rechaza los módulos sin mostrar el juego.

## Ciclo rápido de desarrollo

Para agentes y colaboradores: reducir las lecturas repetidas y las ejecuciones largas durante la iteración, sin reducir la verificación final. Para abrir partidas listas, consultar el [entorno de desarrollo y escenarios aislados](dev-productivity.md).

1. **Orientar:** leer [AGENTS.md](../AGENTS.md) y solo la guía pertinente del [mapa](agents/index.md). Si se conoce el módulo, ejecutar `node scripts/dev/inspect-module.mjs js/ui/health-color.mjs`. Muestra referencias literales (incluidos imports), consumidores directos, pruebas transitivas, pruebas del mapa y guías. El resultado habitual está acotado a 20 entradas por sección; usar `--all` o `--json` si se necesita el detalle completo. No leer todo el código ni el historial si la tarea no lo requiere.
2. **Iterar:** ejecutar directamente la prueba del comportamiento modificado. Para comprobar un cambio más amplio, ejecutar `node scripts/ci/test-changed.mjs --dry-run` y luego `node scripts/ci/test-changed.mjs`. No repetir una ejecución lenta sin modificar nada ni sin una razón diagnóstica.
3. **Investigar fallos:** el lanzador muestra los recuentos TAP, tiempo transcurrido y un máximo de ocho entradas fallidas con diagnóstico acotado. Conserva el TAP completo y stderr en `.devtools/tests-*/tap.log` (ignorado por Git). El código de salida no oculta fallos o cancelaciones. Para un fallo concreto, volver a ejecutar solo el archivo o usar `--test-name-pattern` con Node. Leer el log completo solo cuando el resumen no baste. Eliminar manualmente los logs locales antiguos cuando ya no se necesiten.
4. **Entregar:** comprobar `git diff --check`, el límite de líneas, todas las pruebas de módulos (`node scripts/ci/test-changed.mjs --all` o el comando habitual), y los recorridos E2E exigidos. La CI conserva todos sus trabajos, incluidas las variantes de 2 y 4 jugadores; no se usa el análisis de cambios para saltarlos. Declarar qué queda sin ejecutar en el entorno local y verificarlo en CI antes de fusionar.

### Alcance de la selección

- Por defecto compara el árbol de trabajo (incluidos los archivos nuevos no ignorados, preparados y sin preparar) con la base común entre `HEAD` y `origin/develop`. Actualizar el remoto con `git fetch origin` cuando sea necesario. Usar `--base HEAD` para comprobar solo lo que se está editando localmente, o `--base <ref>` para otra rama base. Si la base no existe o el análisis falla, ejecuta toda la suite de módulos. No modifica el índice de Git ni ejecuta fetch automáticamente.
- Combina consumidores transitivos de rutas literales relativas y del proyecto con las pruebas explícitas del mapa de responsabilidades. Los cambios en pruebas seleccionan esas pruebas y sus consumidores. Ante cambios transversales (catálogos, motor central, servidor, auxiliares compartidos), eliminaciones, renombrados, configuraciones, recursos, o módulos sin pruebas vinculadas, amplía a toda la suite de Node. Los Markdown ordinarios no requieren pruebas de módulos por sí solos; las guías del mapa comprueban su herramienta. La comprobación de límites y los E2E se ejecutan por separado.
- Las referencias estáticas son una aproximación: pueden incluir cadenas o comentarios que no sean imports y no detectan todas las rutas calculadas, cargas en tiempo de ejecución o interacciones del navegador. La selección **no es una prueba de cobertura completa**, ni prueba que las dependencias dinámicas funcionen. Cuando una tarea use esas dependencias, o haya dudas, optar por `--all` y el E2E correspondiente.
- Si no hay cambios relevantes, informa que no se ejecutó ninguna prueba; no cuenta como suite aprobada. Cada ejecución prueba el árbol de trabajo real, no una copia del índice preparado para commit. Revisar `git status` antes de entregar.

## Organización de las suites

| Ruta | Qué cubre |
| --- | --- |
| `tests/unit/*.test.mjs` | Reglas puras y módulos de dominio, catálogos, validación y migraciones, fuentes aleatorias, API de sesión, composición, vistas, creador, refugio, tablero, reproducción y ayudantes de navegador. |
| `tests/integration/*.test.mjs` | Sesiones reales aisladas con `createGame(platform)`, compatibilidad y persistencia de campañas, progresión, combate, IA, equivalencia de acciones y azar determinista. |
| `tests/helpers/` | Utilidades compartidas de las pruebas: `game-fixture.mjs`, `combat-session.mjs` y `character-model.mjs`. No son módulos de juego. |
| `tests/e2e/expedition.py` | Recorrido real en Chromium o Edge mediante Playwright. |
| `pruebas.cjs` | Entrada compatible que ejecuta las suites de módulos. |

Las pruebas unitarias y de integración importan los módulos de producción. No se evalúa el código fuente con `new Function` ni se duplica la lógica del juego. Las regresiones de combate y persistencia usan sesiones reales aisladas y una plataforma simulada o mínima; el acceso interno de integración (`openInternalGameSession`) es transitorio y no amplía la API pública.

## Comandos y salas sin navegador

`node --test tests/integration/command-session.test.mjs tests/unit/room-protocol.test.mjs tests/integration/multiplayer-room.test.mjs`
comprueba fichas, acciones, permisos, turnos de dos miembros, deduplicación,
secuencias, snapshots, semillas independientes y fallos del motor. No requiere
servidor, cuentas, Playwright ni conexiones externas. Los tests se incluyen
también en el lanzador y la CI existentes.

## Integración del servidor multijugador

`node --test tests/integration/multiplayer-server.test.mjs tests/unit/server-guards.test.mjs`
prueba peticiones HTTP y streams SSE reales en loopback con puertos efímeros,
identidad opaca, autorización, límites, caducidad, secuencias, recepción de
estado en dos clientes y reconexión al proceso vivo. No accede a Internet ni
requiere Chromium. Se incluye automáticamente en las dos suites de módulos.
Arranque y contrato: [docs/multiplayer-server-api.md](multiplayer-server-api.md).

## Recuperación de partidas (10.5A/B)

`node --test tests/integration/game-checkpoint.test.mjs` comprueba la reconstrucción en otra instancia y otro proceso Node, la continuación determinista, integridad, límites y la proyección privada en una sala de tres jugadores. No utiliza Supabase.

`node --test tests/integration/room-checkpoint.test.mjs` verifica la recuperación de salas y recibos JSON, lobby y combate con tres miembros, permisos, caducidad, cierres, fallos parciales, límites, incompatibilidad, corrupción y reconstrucción en otro proceso. No sustituye las futuras pruebas de credenciales, transacciones y reinicio del servidor HTTP.

## Determinismo y equivalencia

- Inyectar `platform.random` (función) o `platform.randomSeed` (semilla numérica o textual) hace reproducible una sesión; sin ninguna de las dos, se delega dinámicamente en `Math.random`.
- La secuencia sembrada pertenece a cada sesión y no se serializa en la campaña. Dos sesiones con la misma semilla y las mismas operaciones deben dar el mismo estado; sesiones con semillas distintas no comparten avance.
- El orden de las tiradas es parte del comportamiento observable. Al extraer o cambiar una responsabilidad, no se altera el orden de llamadas al azar ni se consume azar durante la reproducción visual.
- Las pruebas deterministas de equivalencia comparan estados, resultados, secuencia de azar y registros de guardado con las referencias históricas. El detalle de fases, recuentos y huellas está en [docs/refactoring-history.md](refactoring-history.md).
- No actualizar hashes o expectativas para ocultar una regresión. Un cambio intencional de comportamiento debe estar autorizado, justificado y cubierto por una prueba.

## Persistencia y compatibilidad

Las pruebas de persistencia usan almacenamiento en memoria o un perfil vacío con datos ficticios. Nunca deben leer, modificar ni borrar partidas reales del usuario.

- `tests/integration/saves.test.mjs` cubre el contrato de `SaveRepository` y las claves de `localStorage`.
- `tests/integration/save-session.test.mjs` cubre guardado, carga, apertura, importación y serialización.
- `tests/unit/save-validation.test.mjs` y `tests/unit/save-migrations.test.mjs` cubren validación de importaciones y migraciones de clases, equipo y estadísticas.
- `tests/integration/campaign-persistence-regression.test.mjs`, `character-campaign-regression.test.mjs` y `tests/unit/persistence-progression.test.mjs` verifican campañas reales, formatos anteriores y progresión.
- Un cambio en la forma del estado guardado necesita migración en la carga, validación en la importación y una prueba con un guardado de la forma anterior. Los índices y claves persistidos no se reordenan ni se borran.

- El selector inicial de equipo se comprueba con los catálogos reales (0/1/3/5 F, sin grado 0 en dos manos ni auxiliares), desequipado directo y catálogo completo durante campaña. `tests/e2e/creator_3d.py` verifica los filtros y la mano libre en el creador.

## Cliente conectado y combate cooperativo

`node --test tests/unit/room-client.test.mjs tests/unit/multiplayer-board.test.mjs tests/integration/multiplayer-client.test.mjs`
comprueba dos clientes autenticados con HTTP/SSE real, reconexión, acuses
antiguos, objetivos por revisión y rechazo de acciones ajenas.
`python tests/e2e/multiplayer.py` recorre la campaña compartida con dos y
cuatro contextos Playwright, con servidor y frontend en puertos loopback
efímeros y semilla fija, sin usar guardados personales. Con dos navegadores
gana el combate, vota el botín, abre el panel de personaje y entra en el
almacén. La duración depende del renderizador y de los recursos del runner. Los logs
distinguen la carga de escenarios, recompensas, votos y el panel de cada jugador.
Se comprueba que el mapa no se dibuje debajo del panel de personajes y que vuelva a
dibujarse al cerrarlo. `node --test tests/unit/exploration-render-clock.test.mjs`
verifica la cadencia de dibujo sin navegador. `PLAYERS=2` o `PLAYERS=4` ejecuta una
sola variante y `SHOTS=<carpeta>` guarda capturas.
Véase [prueba privada](multiplayer-client.md).

La campaña compartida sin navegador:
`node --test tests/integration/multiplayer-campaign.test.mjs tests/integration/campaign-manage.test.mjs tests/unit/online-link.test.mjs tests/unit/host-session.test.mjs`

## Perfiles y Supabase (10.7A)

Las pruebas Node de `profile-service`, `profile-validation`, `supabase-config` y `supabase-migrations` cubren los contratos y un doble de Auth/PostgREST. No prueban PostgreSQL real. Antes de aplicar migraciones a un proyecto remoto, inicializar Supabase CLI local (si falta `supabase/config.toml`), iniciar Docker con `npx supabase start` y ejecutar `npx supabase test db --local`. Consultar [la guía de perfiles](supabase-profiles.md#9-procedimiento-para-configurar-supabase-posteriormente).

## Límite de archivos

Ningún archivo de código propio (`.mjs`, `.cjs`, `.js`, `.css`, `.py`, `.html`) puede superar **1.000 líneas físicas**, contando comentarios y líneas en blanco. No quedan excepciones heredadas desde la fase 9.5. `scripts/ci/check-line-limits.mjs` aplica el límite general y cualquier techo documentado en `AGENTS.md`; el comando manual para listar archivos que lo superen está en [Tamaño de archivos](../AGENTS.md#tamaño-de-archivos). Si un módulo crece, se divide por responsabilidad, nunca por cuota ni comprimiendo líneas.

## Integración continua

`.github/workflows/ci.yml` se ejecuta en `pull_request` y `push` hacia `develop` y `main`. En Ubuntu con Node.js 22 y Python 3.12:

Ejecuta cuatro trabajos independientes en paralelo, cada uno en su propio runner:

1. Límites de archivos, validación de contenido (`node scripts/dev/validate-content.mjs`) y pruebas unitarias/de integración: `node scripts/ci/check-line-limits.mjs` y `node --test tests/unit/*.test.mjs tests/integration/*.test.mjs`. No ejecuta también `pruebas.cjs`, porque es un lanzador compatible de la misma suite.
2. Expedición E2E: `python -u tests/e2e/expedition.py`.
3. Multijugador de dos jugadores: `PLAYERS=2 python -u tests/e2e/multiplayer.py`.
4. Multijugador de cuatro jugadores: `PLAYERS=4 python -u tests/e2e/multiplayer.py`.

Los tres trabajos E2E usan Ubuntu 24.04 y la versión de Playwright fijada en `requirements-e2e.txt`. La preparación comprueba dependencias sin modificarlas; solo si faltan o no se pueden verificar invoca `install --with-deps`. Instala exclusivamente Chromium headless shell, el mismo ejecutable predeterminado de los recorridos de CI, y verifica un arranque real. Para ejecución local o visible se mantiene la instalación completa de Chromium. El informe de [rendimiento y diagnóstico](dev-productivity.md#rendimiento-y-diagnóstico-de-ci) explica las mediciones y artefactos. Las dos variantes de multijugador se ejecutan aunque una falle. El trabajo final **Pruebas y límites de archivos** conserva el nombre de la comprobación anterior y solo pasa si todos los trabajos han terminado correctamente; no se omite ninguna suite. Un nuevo commit cancela la ejecución anterior del mismo PR o rama.

Las fases principales de los recorridos de navegador registran su duración en los logs de CI para localizar cuellos de botella. El trabajo de Node conserva TAP en el directorio temporal del runner y muestra las pruebas más lentas sin modificar su código de salida. `node scripts/dev/test-timings.mjs` analiza registros locales o logs TAP/E2E descargados. La duración total depende de la disponibilidad de runners y de la fase más lenta; los minutos de ejecución sumados pueden aumentar al instalar Chromium en varios runners.

## Recorrido E2E y criterios de interfaz

`tests/e2e/expedition.py` (sobre `?modo=expedicion`) comprueba el menú inicial y sus modos próximos, el foco visible con teclado, el Archivo, la importación de copias y el rechazo de JSON inválido, el códice, el creador, el refugio y la tienda, el combate libre, la reproducción pausada, la reanudación tras recargar, la exportación, la victoria y derrota, y los estados de práctica y campaña cerrada. Repite las comprobaciones de ajuste en cinco ventanas: `320×568`, `390×844`, `844×390`, `768×1024` y `1366×768`. También recorre el creador con cuatro héroes y el manual en móvil pequeño. En combate libre recorre además el menú de acciones: teclas 1–4, páginas con A/D y flechas, favorita con F, cancelación con Esc y ✕, confirmaciones desactivadas y vista móvil táctil.

Criterios que debe cumplir la interfaz al modificar vistas o estilos:

- Sin scroll de documento ni controles recortados en móvil vertical, móvil apaisado y escritorio.
- Navegación por teclado con foco visible y estados vacío y de error comprensibles.
- Los datos externos se muestran como texto no fiable; un error de guardado o importación dice qué falló y qué se conservó.
- La vista puede recordar página, pestaña, selección y cursor de reproducción, pero no recalcula ni reejecuta reglas ni consume azar.
- Lo comprobado solo en emulación (teclado virtual, áreas seguras, zoom nativo) se declara pendiente de dispositivo real. Sigue pendiente validar en un móvil físico el teclado virtual, las áreas seguras y el zoom al 200 %.

## Al informar de una entrega

Indicar con exactitud qué se ejecutó y qué no, incluidas las suites, la comprobación de límites, el E2E y el `git diff --check`. Si el E2E no se ejecutó, decir por qué —por ejemplo, Playwright o Chromium no disponibles en el entorno— y no presentarlo como aprobado. No hacer commit, tag ni push sin autorización explícita.

### Persistencia multijugador 10.5C

- `node --test tests/integration/durable-room-service.test.mjs tests/unit/supabase-room-repository.test.mjs`: orden commit/ACK/SSE, CAS, recuperación, límites, configuración privada y errores de transporte.
- En una instancia local de Supabase con las migraciones aplicadas, `supabase test db --local` ejecuta también `supabase/tests/multiplayer_registry_test.sql` (privilegios RPC y revisión transaccional). No usar la base de producción.

### Identidad y reconexión 10.5D

- `node --test tests/integration/multiplayer-reconnection.test.mjs tests/unit/room-session.test.mjs`: reinicio del servidor y clientes, expiración, ACK perdido y almacenamiento previo al envío.
- `python tests/e2e/multiplayer.py`: incluye recarga de anfitrión en lobby e invitado en combate.
- `supabase test db --local`: incluye `supabase/tests/multiplayer_guests_test.sql` (RPC privadas, validación y CAS). Aplicar todas las migraciones a un entorno local/de pruebas.

### Seguridad de red 10.6A

- `node --test tests/unit/server-security.test.mjs tests/unit/server-guards.test.mjs tests/unit/room-session.test.mjs tests/integration/multiplayer-server.test.mjs`: perfiles, proxy, CORS, admisión, límites y cuerpo lento. Las pruebas emplean loopback y claves ficticias, no certificados ni proveedores reales.
- `python tests/e2e/audio.py`: activación por gesto, volúmenes persistentes en móvil y escritorio, carga y decodificación de MP3 de escenario y combate, ambiente, pasos, silencio y archivo ausente.
- `python tests/e2e/static_preview.py`: protección de archivos locales y recursos públicos, sin Playwright.
- `python tests/e2e/multiplayer.py`: clave de alta en el navegador, acceso rechazado y corrección, recarga y partida cooperativa.

### Preparación operativa 10.6B

- `node --test tests/unit/server-operations.test.mjs tests/integration/server-operations.test.mjs`: preflight, probes con proxy, telemetría acotada, privacidad, fallo durable, cierre SSE/ACK y plazo de drenaje. No requiere una instancia real de Supabase.
- `node server/start.mjs --check-config`: valida opciones locales sin abrir un puerto ni enviar RPC. Ver [operación](multiplayer-operations.md) para probar readiness/liveness y el cierre en el despliegue futuro.

### Despliegue 10.6C

- `node --test tests/unit/render-deployment.test.mjs tests/integration/render-deployment.test.mjs tests/unit/deployment-smoke.test.mjs`: validación del perfil, cuota compartida sin XFF, RPC de lease simuladas, restauración de otro proceso, expiración, SSE y verificación remota simulada.
- `supabase test db --local`: incluye `supabase/tests/multiplayer_writer_lease_test.sql` (permiso, CAS, transferencia y vencimiento). Requiere PostgreSQL local/CI; no usar la base real.
- Tras fusionar, validar SQL, migrar la base de pruebas y crear el Web Service Free, ejecutar el script documentado en [despliegue](multiplayer-deployment.md) con sus orígenes reales. No considéralo verificado por las pruebas Node simuladas.

- Railway: node --test tests/unit/railway-deployment.test.mjs tests/integration/render-deployment.test.mjs tests/unit/deployment-smoke.test.mjs. Acepta main, rechaza develop y otros builds no autorizados; verifica exclusividad, rechazo de checkpoints incompatibles y recuperación del registro previo por el mismo build. Edge simulado con servidor HTTP/SSE real; repetir smoke y reinicio del mismo build remotamente tras publicar desde main. No requiere SQL nuevo.

En el navegador, la semilla de la sesión se obtiene de crypto.getRandomValues. Las pruebas deterministas del navegador inyectan esa semilla antes de cargar la página; para comparar reproducciones se reinicia la sesión con la misma semilla.
