# Fase 10.4 — Cliente web de combate cooperativo

La prueba online conecta la interfaz estática con el
[servidor HTTP/SSE](multiplayer-server-api.md). Desde el menú principal
se accede por **Online → Combate cooperativo**. Las campañas en línea
y el juego infinito completo siguen en preparación.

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
- El conjunto inicial de acciones es el de 10.1: mover, golpe, carga,
  descansar, reparar, recoger y arrojar piedras, curar, bola de fuego y
  choque espectral. Una acción no disponible presenta cero destinos.
  El creador completo, demás clases/técnicas, progresión, inventario y tienda
  en línea quedan pendientes. Una campaña puede detenerse si requiere
  opciones de progresión aún no admitidas.
- No hay exploración, NPC, PvP ni campaña narrativa conectada todavía.
  El modo solitario conserva su presentación y sus reglas.

## Comprobaciones

```powershell
node --test tests/unit/room-client.test.mjs tests/unit/multiplayer-board.test.mjs tests/integration/multiplayer-client.test.mjs
py tests/e2e/multiplayer.py
```

La integración abre el servidor real en loopback y conecta clientes
independientes con identidad propia. Comprueba fichas válidas, sala,
turnos, acción ajena rechazada, sincronización y cierre. Las pruebas
unitarias fijan la lectura SSE, reintento exacto, reconexión y bloqueo de
objetivos antiguos. El E2E usa dos contextos de navegador y revisa el flujo
de menú, lobby, tablero, permisos visuales y cinco tamaños de ventana.
La prueba con amigos en equipos diferentes y la comprobación en un
dispositivo físico deben hacerse en la red privada de prueba.
