# Audio (Fases 9F–9F.3)

Todo el audio vive en `js/audio/` y se reproduce en el navegador de cada jugador. No participa en las reglas: observa estados y acontecimientos ya resueltos, no consume el azar de la partida y no envía nada al servidor.

## Piezas

| Módulo | Responsabilidad |
| --- | --- |
| `engine.mjs` | Canales, volúmenes, voces simultáneas, caché de ficheros, mezcla posicional y respaldo procedural. |
| `settings.mjs` | Preferencias en `localStorage` (`tq:audio`), separadas de las partidas guardadas. |
| `synth.mjs` | Efectos provisionales generados con Web Audio. |
| `music.mjs`, `danger.mjs`, `ambience.mjs` | Música adaptativa, peligro del grupo y ambiente del escenario. |
| `campaign-sounds.mjs` | Botín, comercio, misiones, accesos, señales y experiencia de la campaña abierta. |
| `combat-sounds.mjs` | Plan de sonidos de cada acontecimiento, sincronizado con el efecto visual. |
| `state-sounds.mjs` | Turnos, recompensas, niveles, aprendizaje y desenlaces deducidos al comparar estados. |
| `exploration-sounds.mjs`, `ui-sounds.mjs` | Anuncios de la exploración y pulsaciones de la interfaz. |
| `index.mjs` | `installAudio(window)`: un motor por pestaña; las pantallas superpuestas (iframes) usan el de la página. |

## Canales y opciones

General, música, ambiente, efectos, interfaz y «Silenciar todo». Los controles están en el menú de juego (`#menuBtn`); en las páginas sin menú, en el botón flotante 🔊. El audio no se activa hasta el primer clic, toque o tecla, como exigen los navegadores.

## Catálogo

`js/audio/catalog/` se reparte en música, ambiente, exploración, combate, magia e interfaz. Cada entrada declara `channel`, `volume`, `limit` (repeticiones simultáneas), `vary` (variación de tono y volumen), `synth` (receta provisional) y opcionalmente `files`.

| Familia | Sonidos |
| --- | --- |
| Exploración | `step.{stone,wood,dirt,grass,water,metal}`, `world.{door.open,door.close,interact,pickup,dialogue,enter,leave,rest}` |
| Ambiente | `amb.{room,wind,machines,clock,creak,fire,factory,whistle,people,metal,gears,drip,distantsteps,steam,water,resonance,murmur,axle,chain,pipe,gurgle,latch}` |
| Combate | `combat.{swing,cut,blunt,thrust,melee,bite,shot,bow,throw,projectile,impact,critical,dodge,status,block,armor,armorbreak,repair,damage,heal,shield,explosion,summon,death,victory,defeat}` |
| Campaña | `campaign.{search,coins,food,blade,trade,merchant,objective,quest,questdone,unlock,ping,encounter,discover,xp}` |
| Magia | `magic.<clase>.{cast,travel,impact}` para las siete clases; nueve familias `magic.conjurador.<elemento>.*` y detalles de Sobremarcha, Eco y mecanismos |
| Interfaz | `ui.{navigate,select,confirm,cancel,invalid,reward,learn,levelup,turn,combatend,join,leave}` |

## Cómo añadir recursos

Los ficheros van en `assets/audio/{music,ambience,exploration,combat,magic,ui}/`. Deben ser originales o estar expresamente autorizados; anotar autor y licencia en la tabla de procedencia.

- **Sustituir un efecto:** añadir `files: ['assets/audio/combat/corte-1.ogg', …]` a su entrada. Con varios se elige uno cada vez. Si faltan o no se pueden leer, suena la receta `synth` y el fichero no se vuelve a pedir.
- **Registrar una pista:** añadir `files` a su entrada de `catalog/music.mjs`. Una pista nueva se declara ahí y se asocia en `MUSIC_MAP`.
- **Familia por especialización:** cada elemento del Zahorí tiene ya sus pistas `music.class.conjurador.<elemento>.*` en `MUSIC_MAP.specializations`; basta con darles `files`. Sin ellos suena la familia de la clase.
- **Ambientar un escenario:** asignarle un ambiente en `SCENARIO_AMBIENCE`, o definir uno nuevo en `AMBIENCES` con `loops` y `scatter` (`[sonido, segundos mínimos, máximos]`). Un mapa sin entrada usa `interior`.
- **Sonido propio de una habilidad:** la familia sale del registro de efectos visuales (`js/vfx3d/catalog.mjs`); las excepciones se declaran en `SPECIALS` de `combat-sounds.mjs`.

## Música adaptativa

Cada pantalla declara su capa y gana la de mayor prioridad (`MUSIC_PRIORITY`): desenlace, narrativa, jefe, clase, combate, escenario y pantalla. La pista de clase solo desplaza a la general si tiene grabación. Mientras la elegida no cambie, no se reinicia, así que turnos y personajes no la alteran.

Las calles, el almacén, las alcantarillas y la guarida del Mafioso tienen pistas distintas; el despacho de Alveric usa el tema de refugio. Los cambios usan un fundido de 1,6 s. Victoria y derrota se reproducen una sola vez y ceden su prioridad a los 12 s.

En combate normal, «Acero sobre piedra» conserva su posición. El director aumenta la intensidad según los PS del grupo, los aliados caídos y cuántos enemigos siguen en pie. Los PS se comparan con el máximo de la unidad si está disponible o, en su defecto, con el mayor valor observado en ese combate. Al crecer el peligro entra «Acero sobre piedra · asedio»: cuerdas, trompas y percusión adicionales sobre los mismos 32 compases a 102 BPM (75,29 s). Se sincroniza por posición con la pista base y su volumen cambia con una rampa, sin reiniciar al pasar turno. Los jefes conservan su pista propia.

## Ambientes y mezcla

Los sonidos esporádicos no repiten inmediatamente la misma muestra cuando el ambiente ofrece alternativas. Su distancia y panorama varían con azar exclusivo del audio. Las zonas abiertas son secas; despacho y guarida tienen un reflejo corto y cálido, los almacenes uno metálico y las alcantarillas uno más largo y amortiguado.

El compresor maestro y el límite de 24 voces, incluidas las colas, contienen los picos. Los diálogos y las misiones narrativas, los críticos, las bajas, las explosiones y los golpes de jefe atenúan temporalmente el bus de música sin cambiar los ajustes almacenados. Los ficheros se piden tras el gesto inicial y solo cuando hacen falta; una caché de cuatro decodificaciones recientes y una petición compartida por URL limitan el uso de memoria. Silenciar impide iniciar voces y descargas nuevas; al recuperar el volumen se retoma el contexto actual sin reactivar efectos pasados. El cambio de escenario cancela sus temporizadores y los nodos de cada voz se desconectan al terminar su cola.

## Sin repeticiones

El primer estado observado, una recarga, una reconexión o un salto de más de cuatro revisiones solo fijan la base: no suenan acciones antiguas. Una instantánea repetida se ignora.

## Combate cooperativo

El servidor, al aceptar una acción, registra lo ejecutado con `CombatPlayback` y lo publica en `snapshot.presentation` (`revision`, `events`, `cast`). Cada cliente lo reproduce en su tablero 3D (`js/exploration/combat-replay.mjs`), con el sonido sincronizado con el impacto, y después muestra el estado confirmado. Mientras tanto el turno figura como «Resolviendo la acción…» y un toque corta la reproducción. Con movimiento reducido solo suena, sin animar. Una orden rechazada no produce presentación. No se guarda en el punto de control: la primera instantánea, una recarga o una reconexión solo fijan la base, y con más de cuatro instantáneas pendientes se salta a la actual. Sin tablero 3D, los sonidos se deducen comparando estados.

## Pasos de otros personajes

`js/exploration/footsteps.mjs` cuenta las zancadas de quienes no maneja el jugador y los sitúa en ejes de pantalla. Suenan según la superficie, más fuertes y agudos al correr, hasta 14 casillas y con tres a la vez como máximo. Los personajes de otro escenario no están en la escena, así que no se oyen.

## Campaña abierta

`campaign-sounds.mjs` compara estados confirmados (contenedores, inventario, dinero, experiencia, misiones, accesos, encuentros, zonas y señales). El primer estado solo fija la base y durante un combate únicamente se anuncia su inicio. En cooperativo, puertas e interacciones suenan cuando el servidor las admite.

## Banda sonora original: procedencia y uso

| Recursos | Autoría y procedencia | Condiciones de uso |
| --- | --- | --- |
| Los 14 MP3 de `assets/audio/music/` (13 temas y la capa de asedio) | Composiciones procedurales originales de Tierras Quebradas, realizadas para el proyecto con `scripts/audio/compose-soundtrack.mjs`. No incorporan grabaciones, muestras, arreglos ni melodías de terceros. | Recursos propios de Tierras Quebradas, incluidos para su uso en el juego; no se otorga una licencia independiente. |
| Efectos y ambientes | Recetas originales de síntesis de `js/audio/catalog/`, sin grabaciones externas. | Recursos propios de Tierras Quebradas. |

«La grieta» (salto de sexta menor y retroceso cromático), «El engranaje» (anacrusa y descenso de cuarta) y «La linterna» (respuesta más luminosa) reaparecen con otras armonías, timbres y ritmos. En Cazal se oyen compases de cinco tiempos y percusión de metal y madera; el almacén reduce el pulso a golpes espaciados, las alcantarillas añaden órgano y gotas resonantes y la guarida usa maderas y cuerdas graves. Los once fondos desarrollan cuatro secciones; los desenlaces condensan los motivos en una cadencia.

Para regenerar las pistas: `node scripts/audio/compose-soundtrack.mjs` (requiere Node y FFmpeg con `libmp3lame`, solo en desarrollo). Se pueden pasar nombres de pista para regenerar un subconjunto y `--wav-dir=<directorio>` para guardar los másteres WAV estéreo de 44,1 kHz. Solo se versionan los MP3 estéreo de 112 kbps. La mezcla devuelve al inicio las colas que cruzan el final del bucle, y normaliza con objetivo de −24 dBFS RMS y techo de −8 dBFS de pico antes de codificar.

Medición en Chromium de los 14 MP3 decodificados: RMS de −24,45 a −24,44 dBFS y pico máximo de −8,81 dBFS. La discontinuidad de cada junta de bucle fue como máximo 0,677 veces el mayor salto entre muestras de su vecindad; las dos pistas de combate sincronizadas tienen el mismo número de muestras. La capa adicional ocupa 1,01 MiB comprimida.

## Limitaciones

- Las familias opcionales de clase y especialización siguen usando la pista general hasta disponer de grabación propia.
- La acústica ambiental es una aproximación con un único reflejo filtrado, no una simulación del espacio físico.
- Las mediciones de señal y la emulación del navegador no sustituyen una escucha humana ni una medición en un móvil físico. Firefox y WebKit no estaban instalados en el Playwright del entorno de verificación.
- Quien entra a un combate ya empezado no oye las acciones anteriores. La presentación se limita a 80 pasos por acción.
- Los avisos de estado y de bloqueo se reconocen por el texto del registro de combate.
- El botín y las misiones del grupo suenan para todos, estén donde estén; durante la reproducción de la última acción pueden adelantarse a su impacto.

## Pruebas

`tests/unit/audio-*.test.mjs`, `tests/integration/audio-*.test.mjs`, `tests/e2e/audio.py` (decodificación, picos, RMS y juntas de bucle) y la comprobación de reconexión de `tests/e2e/multiplayer.py`.
