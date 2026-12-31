# Biblioteca de animaciones de combate 3D · Fase 5

La biblioteca reutiliza los esqueletos y clips GLB de las forjas de [personajes](characters-3d.md) y [criaturas](creatures-3d.md). Los gestos nuevos son datos editables en módulos ES; las mallas y el equipo siguen anclados al rig existente. No hay dependencias npm ni compilación.

Abre [el laboratorio](../animation-lab.html) desde GitHub Pages o con `python servir.py` y `http://127.0.0.1:8000/animation-lab.html`. Requiere WebGL 2 y acceso al CDN de Three.js 0.170.0. Permite ajustar el reparto, el equipo, las cámaras, el esqueleto, los anclajes y los tiempos; las cinco secuencias son ensayos con datos de demostración. La escena de propulsión usa un segundo humanoide como objetivo suspendido en lugar de la criatura.

La reproducción no interviene en daño, PS, objetivos, azar, alcance, iniciativa, guardados, multijugador ni coordenadas lógicas. La altura es visual: no otorga vuelo ni permite atravesar obstáculos. Las trayectorias de una futura integración deben proceder de desplazamientos ya confirmados por el motor; el laboratorio no es el tablero de combate.

## Identificadores estables

| Familia | IDs |
| --- | --- |
| Movimiento (`movement`) | `idle`, `walk`, `run`, `turn_left`, `turn_right`, `jump`, `walk_back`, `combat_enter`, `combat_idle`, `combat_exit`, `fall`, `death` |
| Cuerpo a cuerpo (`melee`) | `attack_melee`, `melee_unarmed_jab`, `melee_unarmed_heavy`, `melee_1h_slash_h`, `melee_1h_slash_v`, `melee_1h_thrust`, `melee_2h_slash_h`, `melee_2h_slash_v`, `melee_2h_heavy`, `melee_blunt_smash`, `melee_kick`, `melee_spin_attack`, `melee_charge`, `defense_shield_block`, `defense_dodge`, `react_hit`, `react_stun` |
| A distancia (`ranged`) | `ranged_throw`, `ranged_bow_shoot`, `ranged_pistol_shoot`, `ranged_rifle_shoot`, `ranged_blowgun_shoot` |
| Magia (`magic`) | `cast_one_hand`, `cast_two_hands`, `cast_channel`, `cast_staff`, `cast_focus`, `cast_device`, `cast_summon`, `cast_self_buff`, `cast_ally_ward`, `cast_heal`, `cast_war_cry`, `cast_nova`, `cast_transform` |
| Vuelo y levitación (`flight`) | `flight_liftoff`, `flight_hover_arcane`, `flight_glide`, `flight_ascend`, `flight_descend`, `flight_cast`, `flight_land`, `flight_telekinesis_suspended`, `flight_jetpack_hover`, `flight_jetpack_dash` |

La familia `creature` antepone la anatomía al nombre del movimiento:

| Anatomía | IDs |
| --- | --- |
| `quadruped` | `quadruped_idle`, `quadruped_walk`, `quadruped_run`, `quadruped_attack_bite`, `quadruped_attack_claw`, `quadruped_hit`, `quadruped_death`, `quadruped_stun`, `quadruped_dodge` |
| `avian` | `avian_idle`, `avian_takeoff`, `avian_fly`, `avian_land`, `avian_attack`, `avian_fall`, `avian_stun`, `avian_dodge`, `avian_walk`, `avian_hit`, `avian_death` |
| `arthropod` | `arthropod_idle`, `arthropod_walk`, `arthropod_attack`, `arthropod_hit`, `arthropod_death`, `arthropod_stun`, `arthropod_dodge`, `arthropod_run` |
| `hydra` | `hydra_idle`, `hydra_walk`, `hydra_attack_head_1`, `hydra_attack_head_2`, `hydra_attack_head_3`, `hydra_hit`, `hydra_death`, `hydra_stun`, `hydra_dodge`, `hydra_run`, `hydra_attack_breath` |
| `dragon` | `dragon_idle`, `dragon_takeoff`, `dragon_fly`, `dragon_land`, `dragon_walk`, `dragon_attack_bite`, `dragon_attack_breath`, `dragon_hit`, `dragon_death`, `dragon_stun`, `dragon_dodge`, `dragon_roar` |
| `rodent` | `rodent_idle`, `rodent_walk`, `rodent_attack`, `rodent_hit`, `rodent_death`, `rodent_stun`, `rodent_dodge` |
| `serpent` | `serpent_idle`, `serpent_walk`, `serpent_attack`, `serpent_hit`, `serpent_death`, `serpent_stun`, `serpent_dodge` |
| `cobra` | `cobra_idle`, `cobra_walk`, `cobra_attack`, `cobra_hit`, `cobra_death`, `cobra_stun`, `cobra_dodge` |

Los disparos definen preparación, ejecución, recuperación y origen. El vuelo humanoide acepta `visualHeight` en metros (0,55 por defecto) y distingue `arcane`, `tech` y `telekinesis`. `getAnimation(id)` devuelve metadatos; `listAnimations({ anatomy, category })` devuelve el repertorio filtrado.

## Contrato común

`resolveIntent(anatomy, intent, options)` devuelve un ID o `null` si la anatomía no ofrece un equivalente. Las anatomías animales y humanoide admiten `idle`, `move`, `move_fast`, `attack_melee`, `attack_heavy`, `hit`, `stun`, `dodge` y `death`. Aves, dragones y humanoides admiten `flight_takeoff`, `flight_hover` y `flight_land`. `attack_ranged` incluye disparos humanoides y aliento de hidra o dragón; `cast` es humanoide y `roar` es un grito humanoide o rugido de dragón.

```js
resolveIntent("humanoid", "attack_melee", { grip: "one_hand" }); // melee_1h_slash_h
resolveIntent("quadruped", "attack_melee");                      // quadruped_attack_bite
resolveIntent("avian", "attack_melee");                          // avian_attack
resolveIntent("humanoid", "flight_hover", { flightStyle: "tech" }); // flight_jetpack_hover
```

Según la intención, `grip` admite `one_hand`, `two_hand`, `unarmed`, `bow`, `pistol`, `rifle`, `blowgun`, `staff` o `focus`. No convierte la animación en permiso o requisito de juego.

## Reproducción, anclajes y sincronización

- `buildClipData(id, options)` genera datos sin DOM ni Three.js. `createThreeClip(id, { THREE, existingClips, visualHeight })` reutiliza el clip GLB si existe; si no, compila las pistas declarativas disponibles.
- `new AnimationPlaybackController({ mixer, THREE, existingClips, onDisplacement })` controla un actor; también acepta un `driver` inyectado para pruebas. Ejecuta `update(dt)` por fotograma, en segundos. No actualices el mismo mixer por separado.
- `play(id, { crossFade, speed, loop, visualHeight, onRelease, onImpact, onComplete, vfx })` inicia un gesto. `setSpeed(rate)`, `pause()`, `resume()` y `skip()` controlan el reloj. Omitir aplica el destino visual sin emitir efectos pendientes.
- `playSequence(steps)` admite IDs, objetos con `animationId`, o grupos `{ parallel: [...] }`. Inyecta un `driver` distinto por actor simultáneo. Un paso puede usar `delay` en segundos para alinear una reacción, y `fromPos`, `toPos` y `onDisplacement` para mover solo el grupo exterior del actor. Un clip en secuencia dura un ciclo salvo que se indique `loop: true` y `cycles`.
- `releaseAt` e `impactAt` son fracciones de 0 a 1. Los callbacks reciben una señal con tipo, ID, instante y metadatos de anclaje. Cada señal se emite una vez por reproducción, incluso en bucle. `resolveAnchor` encuentra nodos como `socket_hand_r`, `socket_back` o `socket_jaw`, o referencias externas `target` y `tile`. Los alias `weapon_tip` y `weapon_muzzle` aceptan desplazamientos locales por tipo de equipo; los efectos aplican esos desplazamientos en el espacio del nodo.
- `fromPlaybackEvents(events, resolver)` entrega al resolver una copia de cada evento de `js/combat/playback.mjs` y un contexto visual. Solo propone origen/destino para eventos `moved` con coordenadas válidas; un impacto no equivale a mover al lanzador. El resolver devuelve un ID, un paso, varios pasos o `null`.

## Añadir movimientos o anatomías

1. Revisa primero `baseClip` y los nombres de los huesos reales en `scripts/characters3d/`. Añade un ID nuevo; no renombres los publicados. Para un movimiento nuevo de un rig existente, declara sus poses en `humanoid-clips.mjs` o `creature-clips.mjs`, añade metadatos al catálogo y prueba las pistas contra el GLB.
2. Cuando la presentación de habilidades se integre, mantén un mapa **visual** de clave de habilidad a ID de animación o intención. Combina clips y señales con los efectos específicos de esa habilidad sin volver a ejecutar las reglas ni escribir coordenadas lógicas.
3. Registra nuevos rigs sin modificar la lógica del reproductor. Para `aberration`, `monster`, `demon` o `construct`, añade el rig, define su mapa de intenciones y registra entradas con `baseClip` o `tracks` (datos o función que devuelve pistas).

```js
registerAnatomy("construct", { intents: { idle: "construct_idle" } });
registerAnimation({
  id: "construct_idle", label: "Reposo mecánico", anatomy: "construct",
  category: "creature", duration: 2, loop: true, baseClip: "idle",
});
```

Comprueba el catálogo y el reloj con `node --test tests/unit/animations3d-*.test.mjs`. Para recorrer el laboratorio y guardar capturas en `/tmp/phase5-*.png`, usa `python3 tests/e2e/animation_lab.py` con Playwright Chromium instalado.

El laboratorio limita los ataques de cabeza de la hidra a las cabezas presentes. Los anclajes de armas aceptan el identificador de modelo para ubicar la punta, la boca o el emisor; las coordenadas siguen la geometría del equipo refinado, y las sobreescrituras explícitas conservan prioridad. El marcador se oculta al terminar la reproducción. El esqueleto se muestra en coordenadas mundiales, sin duplicar la transformación del actor.
