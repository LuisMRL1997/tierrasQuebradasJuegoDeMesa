# Audio (Fase 9F)

Todo el audio vive en `js/audio/` y se reproduce en el navegador de cada jugador. No participa en las reglas: observa estados y acontecimientos ya resueltos, no consume el azar de la partida y no envía nada al servidor.

## Piezas

| Módulo | Responsabilidad |
| --- | --- |
| `engine.mjs` | Canales, volúmenes, voces simultáneas, caché de ficheros, mezcla posicional y respaldo procedural. |
| `settings.mjs` | Preferencias en `localStorage` (`tq:audio`), separadas de las partidas guardadas. |
| `synth.mjs` | Efectos provisionales generados con Web Audio. |
| `music.mjs`, `ambience.mjs` | Música adaptativa y ambiente del escenario. |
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
| Ambiente | `amb.{room,wind,machines,clock,creak,fire,factory,whistle,people,metal,gears,drip,distantsteps,steam,water,resonance,murmur}` |
| Combate | `combat.{swing,cut,blunt,thrust,melee,bite,shot,bow,throw,projectile,impact,critical,dodge,status,block,armor,armorbreak,repair,damage,heal,shield,explosion,summon,death,victory,defeat}` |
| Campaña | `campaign.{search,coins,food,blade,trade,merchant,objective,quest,questdone,unlock,ping,encounter,discover,xp}` |
| Magia | `magic.<clase>.{cast,travel,impact}` para las siete clases |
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

## Sin repeticiones

El primer estado observado, una recarga, una reconexión o un salto de más de cuatro revisiones solo fijan la base: no suenan acciones antiguas. Una instantánea repetida se ignora.

## Combate cooperativo

El servidor, al aceptar una acción, registra lo ejecutado con `CombatPlayback` y lo publica en `snapshot.presentation` (`revision`, `events`, `cast`). Cada cliente lo reproduce en su tablero 3D (`js/exploration/combat-replay.mjs`), con el sonido sincronizado con el impacto, y después muestra el estado confirmado. Mientras tanto el turno figura como «Resolviendo la acción…» y un toque corta la reproducción. Con movimiento reducido solo suena, sin animar. Una orden rechazada no produce presentación. No se guarda en el punto de control: la primera instantánea, una recarga o una reconexión solo fijan la base, y con más de cuatro instantáneas pendientes se salta a la actual. Sin tablero 3D, los sonidos se deducen comparando estados.

## Pasos de otros personajes

`js/exploration/footsteps.mjs` cuenta las zancadas de quienes no maneja el jugador y los sitúa en ejes de pantalla. Suenan según la superficie, más fuertes y agudos al correr, hasta 14 casillas y con tres a la vez como máximo. Los personajes de otro escenario no están en la escena, así que no se oyen.

## Campaña abierta

`campaign-sounds.mjs` compara estados confirmados (contenedores, inventario, dinero, experiencia, misiones, accesos, encuentros, zonas y señales). El primer estado solo fija la base y durante un combate únicamente se anuncia su inicio. En cooperativo, puertas e interacciones suenan cuando el servidor las admite.

## Procedencia de los recursos provisionales

No hay ficheros de audio en el repositorio. Todos los efectos y ambientes se sintetizan en tiempo de ejecución a partir de las recetas del catálogo, escritas para este proyecto. No hay grabaciones, muestras ni melodías de terceros. La música está en silencio hasta que existan composiciones originales.

## Limitaciones

- No hay banda sonora; las pistas están registradas sin ficheros.
- Los efectos sintetizados son provisionales y no se han ajustado de oído.
- Quien entra a un combate ya empezado no oye las acciones anteriores. La presentación se limita a 80 pasos por acción.
- Los avisos de estado y de bloqueo se reconocen por el texto del registro de combate.
- El botín y las misiones del grupo suenan para todos, estén donde estén; durante la reproducción de la última acción pueden adelantarse a su impacto.

## Pruebas

`tests/unit/audio-engine.test.mjs`, `tests/unit/audio-director.test.mjs`, `tests/integration/audio-events.test.mjs`, `tests/integration/audio-multiplayer.test.mjs`, `tests/e2e/audio.py` y la comprobación de reconexión de `tests/e2e/multiplayer.py`.
