# Audio (Fase 9F)

Todo el audio vive en `js/audio/` y se reproduce en el navegador de cada jugador. No participa en las reglas: observa estados y acontecimientos ya resueltos, no consume el azar de la partida y no envía nada al servidor.

## Piezas

| Módulo | Responsabilidad |
| --- | --- |
| `engine.mjs` | Canales, volúmenes, voces simultáneas, caché de ficheros, mezcla posicional y respaldo procedural. |
| `settings.mjs` | Preferencias en `localStorage` (`tq:audio`), separadas de las partidas guardadas. |
| `synth.mjs` | Efectos provisionales generados con Web Audio. |
| `music.mjs`, `ambience.mjs` | Música adaptativa y ambiente del escenario. |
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
| Ambiente | `amb.{room,wind,machines,clock,creak,fire,factory,whistle,people,metal,gears,drip}` |
| Combate | `combat.{swing,cut,blunt,thrust,melee,bite,shot,bow,throw,projectile,impact,critical,dodge,block,armor,armorbreak,repair,damage,heal,shield,explosion,summon,death,victory,defeat}` |
| Magia | `magic.<clase>.{cast,travel,impact}` para las siete clases |
| Interfaz | `ui.{navigate,select,confirm,cancel,invalid,reward,learn,levelup,turn,combatend,join,leave}` |

## Cómo añadir recursos

Los ficheros van en `assets/audio/{music,ambience,exploration,combat,magic,ui}/`. Deben ser originales o estar expresamente autorizados; anotar autor y licencia en la tabla de procedencia.

- **Sustituir un efecto:** añadir `files: ['assets/audio/combat/corte-1.ogg', …]` a su entrada. Con varios se elige uno cada vez. Si faltan o no se pueden leer, suena la receta `synth` y el fichero no se vuelve a pedir.
- **Registrar una pista:** añadir `files` a su entrada de `catalog/music.mjs`. Una pista nueva se declara ahí y se asocia en `MUSIC_MAP`.
- **Familia por especialización:** añadir `'conjurador:<especialización>': { exploration, combat }` a `MUSIC_MAP.families`. El director ya la admite; hoy el juego no le comunica la especialización.
- **Ambientar un escenario:** asignarle un ambiente en `SCENARIO_AMBIENCE`, o definir uno nuevo en `AMBIENCES` con `loops` y `scatter` (`[sonido, segundos mínimos, máximos]`). Un mapa sin entrada usa `interior`.
- **Sonido propio de una habilidad:** la familia sale del registro de efectos visuales (`js/vfx3d/catalog.mjs`); las excepciones se declaran en `SPECIALS` de `combat-sounds.mjs`.

## Música adaptativa

Cada pantalla declara su capa y gana la de mayor prioridad (`MUSIC_PRIORITY`): desenlace, narrativa, jefe, clase, combate, escenario y pantalla. La pista de clase solo desplaza a la general si tiene grabación. Mientras la elegida no cambie, no se reinicia, así que turnos y personajes no la alteran.

## Sin repeticiones

El primer estado observado, una recarga, una reconexión o un salto de más de cuatro revisiones solo fijan la base: no suenan acciones antiguas. Una instantánea repetida se ignora.

## Procedencia de los recursos provisionales

No hay ficheros de audio en el repositorio. Todos los efectos y ambientes se sintetizan en tiempo de ejecución a partir de las recetas del catálogo, escritas para este proyecto. No hay grabaciones, muestras ni melodías de terceros. La música está en silencio hasta que existan composiciones originales.

## Limitaciones

- No hay banda sonora; las pistas están registradas sin ficheros.
- Los efectos sintetizados son provisionales y no se han ajustado de oído.
- En cooperativo, el combate no reproduce acciones: daño, curación, bajas e invocaciones se deducen de las instantáneas, sin familias de arma o de magia ni sincronía con el impacto.
- En cooperativo, el sonido de puertas e interacciones responde a la pulsación, antes de que el servidor confirme.
- La exploración no tiene sonido propio para los pasos de los compañeros.

## Pruebas

`tests/unit/audio-engine.test.mjs`, `tests/unit/audio-director.test.mjs`, `tests/integration/audio-events.test.mjs`, `tests/e2e/audio.py` y la comprobación de reconexión de `tests/e2e/multiplayer.py`.
