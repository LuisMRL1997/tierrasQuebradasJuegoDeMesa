# Fase 10.4 — Cliente web de combate cooperativo

El cliente web conecta la interfaz estática con el
[servidor HTTP/SSE](multiplayer-server-api.md). Desde el menú principal
se accede por **Online → Combate cooperativo**. «Crear sala» abre la campaña
compartida «El niño desaparecido»; el modo infinito sigue en preparación.

## Campaña compartida (9E.2)

- Sala: código de 10 símbolos, cuatro plazas, creador de personajes completo y estado «listo».
- Exploración: el mismo explorador 3D (`online-explore.html`). Cada jugador mueve a su héroe y conserva su cámara.
- Combate: la vista táctica habitual (`online-combat.html`) sobre el escenario; solo actúa quien tiene el turno.
- Resultados, botín por voto, bolsa propia y panel de personaje (`online-manage.html`). Las fichas ajenas
  se consultan, no se editan.
- El servidor decide reglas, azar y recompensas; los navegadores solo envían órdenes y representan el estado.
- Pendiente: las opciones de combate que se guardan en el personaje (munición, cabeza de flecha y similares)
  no se admiten, y el cambio de equipo no ofrece mejoras (tampoco en solitario).

## Dos jugadores en el mismo ordenador

Abrir dos terminales de PowerShell en el repositorio:

```powershell
node server/start.mjs
```

```powershell
py servir.py
```

Abrir http://127.0.0.1:8000 en dos ventanas independientes. Cada página
obtiene una credencial propia en memoria; no se necesita iniciar sesión.

1. En ambas ventanas, entrar a Online → Combate cooperativo.
2. Mantener el servidor `http://127.0.0.1:8080`.
3. El anfitrión introduce su nombre, crea una sala y copia su código.
4. El invitado escribe su nombre y el código, y se une.
5. Cada jugador elige una ficha inicial y confirma su personaje; después
   ambos pulsan «Estoy listo». Se admiten dos a cuatro jugadores en esta vista.
6. El anfitrión inicia la partida y comienza el encuentro.
7. El jugador en turno elige una acción; las casillas legales consultadas
   al servidor se resaltan. Selecciona un destino y confirma la acción.
   Termina el turno cuando corresponda. Todos ven el mismo estado confirmado.
8. El anfitrión puede cerrar la sala para todos.

## Con un amigo en otro ordenador

El frontend sigue siendo estático. Para una prueba privada, ambos pueden
ejecutar su copia de esta versión con `py servir.py` y abrirla en localhost.
Solo el anfitrión necesita ejecutar el backend. Si hay una red privada de
confianza (LAN o VPN), puede escuchar en la dirección IPv4 de esa interfaz:

```powershell
# Sustituir por la dirección PRIVADA real de la interfaz del anfitrión.
$env:TQ_SERVER_MODE = "lan"
$env:TQ_SERVER_HOST = "192.168.1.50"
node server/start.mjs
```

Ambos escriben `http://192.168.1.50:8080` en el campo Servidor, usando la
dirección que corresponda. Mantener el acceso restringido por firewall a
la red privada de prueba. No reenviar puertos desde Internet, no desactivar
protecciones y no enviar credenciales por redes públicas. Un navegador
puede pedir permiso para acceder a la red local.

Las páginas de GitHub Pages son estáticas; no ejecutan el proceso Node.
Un cliente servido mediante HTTPS debe usar una URL HTTPS compatible:
será necesario alojar el backend con TLS, origen autorizado exacto, proxy
compatible con SSE y medidas de operación antes de invitar públicamente.
Esta fase no incluye ese despliegue.

## Separación de responsabilidades

- `room-client.mjs`: token privado por página, envío de comandos,
  consultas, secuencias monotónicas, reconexión de transporte y reintento
  explícito de un comando incierto conservando su sobre.
- `room-event-stream.mjs`: lectura SSE con fetch autenticado, UTF-8 y
  fragmentos. Heartbeats y recuperación sin reejecución automática.
- `multiplayer-page.mjs`: sala, perfil temporal, fichas, estado de conexión
  y acciones. Los nombres, logs y errores se representan mediante texto.
- `multiplayer-board.mjs`: tablero de 10×10 y miniaturas existentes.
  No resuelve reglas; solo permite destinos confirmados para la revisión
  y actor actuales. Las acciones se confirman explícitamente.
- `multiplayer-presets.mjs`: cuatro fichas válidas para la prueba:
  Bárbaro, Teurgo, Zahorí y Hechicero. El servidor aplica la validación real.

El cliente no importa el motor de combate ni escribe guardados individuales.
Se reutilizan los catálogos visuales existentes. Los permisos, el turno,
la IA, los daños y el azar siguen estando en el servidor.

## Desconexiones y límites

- Una desconexión de red no equivale a salir. Se intenta recuperar el
  snapshot actual (hasta cinco reintentos consecutivos, con espera creciente);
  después se ofrece reconectar manualmente.
- Mientras no haya sincronización se deshabilitan las acciones normales.
  Una confirmación perdida bloquea comandos nuevos: se puede reintentar
  exactamente la misma intención y el servidor deduplica su identificador.
  Un snapshot viejo no reemplaza uno nuevo, aunque llegue como ack.
- Desde 10.5D se conserva la credencial y el comando pendiente en
  sessionStorage, con opción explícita de recordar sesión en un dispositivo
  confiable. El modo Supabase permite recuperar tras reiniciar. Véase
  [persistencia](multiplayer-persistence.md). Desde 10.6A, una prueba privada
  exige una clave de alta adicional que se introduce en el formulario,
  solo se usa al crear la identidad de invitado y no se guarda en la sesión.
  No es la invitación a una sala ni una cuenta de Supabase.
- Las salas de combate anteriores (`room.create`) conservan su conjunto reducido de acciones.
  El modo solitario mantiene su presentación y sus reglas.

## Comprobaciones

```powershell
node --test tests/unit/room-client.test.mjs tests/unit/multiplayer-board.test.mjs tests/integration/multiplayer-client.test.mjs
py tests/e2e/multiplayer.py
```

El E2E admite `PLAYERS=2` o `PLAYERS=4` (por defecto, ambos) y `SHOTS=<carpeta>` para capturas.

La integración abre el servidor real en loopback y conecta clientes
independientes con identidad propia. El E2E crea la sala, entra solo con el
código, completa el creador, recorre oficina y calle, combate y recarga; con
dos navegadores gana el combate, vota el botín y abre el panel de personaje.
La prueba con amigos en equipos diferentes y la comprobación en un
dispositivo físico deben hacerse en la red privada de prueba.
