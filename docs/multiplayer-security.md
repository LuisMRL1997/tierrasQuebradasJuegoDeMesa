# 10.6A — Seguridad del prototipo cooperativo

Preparación de una **prueba privada**, no disponibilidad pública general.
No cambia las reglas, el formato de checkpoints, la identidad de invitados
ni la autoridad del servidor. No despliega ni aplica migraciones.

## Perfiles de red

- `local` (predeterminado): solo localhost, 127.0.0.1 o ::1. Ignora las
  cabeceras de proxy. Mantiene el flujo sin clave cuando no se configura.
- `lan`: opt-in, solo una IPv4 privada concreta (10/8, 172.16/12, 192.168/16)
  o loopback. Restringir mediante firewall a una red privada de confianza.
  No reenviar puertos a Internet ni configurar clave privada por HTTP de LAN.
- `private`: el proceso Node se coloca detrás de un proxy TLS de confianza.
  Al arrancar por `server/start.mjs` exige persistencia Supabase, lista de
  orígenes HTTPS exactos, clave de alta aleatoria e IP(s) concretas del proxy.
  Solo un proceso escritor por registro. No permite wildcard, origen null
  ni rutas o credenciales en el origen.

En privado la IP remota del socket debe pertenecer a la lista
`TQ_TRUSTED_PROXIES`. Solo entonces se leen `X-Forwarded-Proto: https` y
un único `X-Forwarded-For` válido. El proxy debe **sobrescribir**, no
preservar ni concatenar, ambas cabeceras provenientes del exterior.
La IP se normaliza para los límites, incluidas las IPv4 mapeadas en IPv6.
No se adivina la topología de proxies del proveedor ni se habilita una
confianza global. El acceso HTTP directo se rechaza; el proceso interno
debe permanecer aislado del tráfico público (firewall/red privada o
loopback). Un proxy mal configurado o un host interno comprometido
invalidaría esta protección. Health en privado también pasa por el
proxy; las rutas de salud y la supervisión están en [10.6B](multiplayer-operations.md).

La comprobación de cabeceras no cifra por sí misma el tráfico. El entorno
real deberá configurar HTTPS, certificados, aislamiento de la red, proxy
sin buffering SSE y probar esa cadena antes de autorizar acceso remoto.
CORS no es autenticación; los clientes no navegador no necesitan Origin,
pero sí la clave de alta o el bearer de invitado.

## Admisión a la prueba

Generar una clave distinta de las credenciales de Supabase y de las invitaciones
de sala. Ejemplo para una instalación **de desarrollo** (no registrar el
resultado en consola ni en Git):

```powershell
$env:TQ_SERVER_ACCESS_KEY = node -e "process.stdout.write(require('node:crypto').randomBytes(32).toString('base64url'))"
```

La clave se introduce en el input de contraseña «Clave privada del servidor»
de multiplayer.html. En modo local sin clave, dejarlo vacío. Para privacidad
en Internet, usar únicamente la URL HTTPS real del servidor de confianza.

Con clave configurada, POST /api/v1/guests acepta solamente
`{"accessKey":"..."}`. Sin clave, conserva el contrato `{}`. Se valida el
formato y se compara una huella SHA-256 de longitud fija usando
timingSafeEqual. Los intentos fallidos no emiten invitados. Los errores
no devuelven el secreto. La clave no es un token de jugador: los comandos
y streams siguen exigiendo su bearer individual, identidad y membresía.
El navegador solo usa la clave durante el alta, no la escribe en el
guardado, URL, snapshot o comando. Un error ACCESS_DENIED permite corregir
el formulario. El frontend no la enviará a un origen HTTP remoto.

Es una clave de grupo compartida para una beta cerrada, no autenticación de
cuentas. Rotarla y reiniciar bloquea nuevas altas con la clave anterior,
pero no revoca los tokens ya emitidos; estos conservan su caducidad 10.5D.
No distribuir una clave real en el código público, logs o parámetros de URL.
No registrar cuerpos ni Authorization en el proxy/hosting.

## Límites y fallos

Además de los límites previos por IP, invitado, conexiones y registros:

- 1200 solicitudes/minuto globales (excepto health, sujeto al límite IP).
- 24 intentos de alta globales por minuto, además del límite IP.
- Cuerpo JSON <= 32768 bytes, codificación sin compresión, UTF-8 y plazo
  absoluto de lectura de cinco segundos. Cuerpo incompleto: 408 y cierre.
- Ruta origin-form <= 2048 caracteres, sin ruta normalizada ambigua o
  fragmentos. GET y OPTIONS no admiten cuerpo.
- Preflight solo para rutas y métodos previstos; no habilita credenciales
  de cookies. No se publica el estado ante errores de persistencia.
- El stream que queda bloqueado por contrapresión se destruye si lleva
  30 segundos bloqueado (comprobación en heartbeat incluso sin nuevo turno).
  Un registro persistente no disponible cierra streams y evita nuevas altas
  y respuestas de sala no confirmadas.

Los límites de proceso y ventanas fijas protegen el prototipo de acumulación
descontrolada, pero una persona maliciosa aún puede agotar el presupuesto
compartido o los recibos históricos. No garantizan disponibilidad frente a
DoS distribuida; hacen falta límites de ingreso del alojamiento, cuotas y
políticas de retención/compactación futuras. No eliminar recibos por presión
de memoria puesto que podría repetirse una acción persistida. No borrar
registros de Supabase para resolver incidentes de capacidad.

## Archivos de desarrollo

`servir.py` sigue sirviendo módulos ES y GLB públicos en loopback. Bloquea
archivos ocultos (incluye .env.local y .git), listados de directorio y enlaces
simbólicos que accedan fuera de la raíz o a archivos ocultos. Esto no sustituye
a .gitignore ni a separar el backend de la publicación de GitHub Pages:
ningún secreto debe escribirse en archivos rastreados ni en el contenido
publicado. No usar servir.py como servidor público.

## Verificación y alcance

- Pruebas de Node con claves ficticias y peticiones loopback; no se usan
  secretos, servidores externos ni datos reales.
- Una prueba HTTP local de `servir.py` con directorios temporales.
- Integración de navegador ampliada para rechazar una alta sin clave y
  continuar con la correcta, más recarga y combate preexistentes.
- Queda fuera de esta fase: cuenta vinculada a Supabase Auth, revocación
  individual, limpieza de registros históricos, configuración de hosting y
  TLS real y prueba con teléfonos y redes diferentes. La observabilidad se documenta en [10.6B](multiplayer-operations.md).

## Perfil Render Free (10.6C)

No confiar en proxies arbitrarios ni relajar el modo private. El perfil dedicado render usa únicamente el perímetro TLS e ingreso aislado del Web Service Free documentado por el proveedor, nunca XFF/X-Forwarded-Proto, y comparte una cuota de ingreso conservadora. Requiere HTTPS exacto, clave de alta, persistencia con lease y configuración explícita. Ver [condiciones y verificación remota obligatoria](multiplayer-deployment.md).

## Perfil Railway aislado

El perfil railway aplica la misma cuota común y exige dominio público del proveedor, HTTPS e ingreso aislado sin TCP ni otros servicios. La excepción de healthcheck solo permite readiness. Ver [requisitos operativos](multiplayer-railway.md).
