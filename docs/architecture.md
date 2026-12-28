# Arquitectura actual

## Marco de expediciones

`js/main.mjs` inyecta el repositorio (`js/storage/saves.mjs`), las vistas (`js/ui/`) y el registrador (`js/combat/playback.mjs`) al arrancar el motor. `home-menu.mjs` administra el menú inicial, los modos próximos y el Tutorial; recibe las acciones para abrir el Archivo de campañas o el manual existente. `navigation.mjs` coordina el retorno del manual y el acceso desde la cabecera. Cada campaña guarda su portada y su partida en un único registro; la biblioteca deriva las portadas de esos registros y mantiene intacta la clave v5 original. Un JSON importado crea una campaña independiente.

El motor resuelve órdenes sin esperar a animaciones. El registrador conserva instantáneas escalares durante una orden; las vistas de combate reproducen esos resultados sin acceso de escritura a los PS. El marco pagina por la altura disponible; el asistente de creación (`js/ui/creator.mjs`, `js/ui/creator-steps.mjs`, `js/ui/creator-cards.mjs`, `css/creator.css` y `css/creator-steps.css`) separa el selector del grupo de la ficha individual. La ficha muestra el impacto calculado con `api.stats` sobre la ficha base y reutiliza las tres ranuras del selector de equipo sin ejecutar sus reglas. Tiene la altura acotada y se desplaza solo su contenido de detalle. El paso del asistente, la pestaña de combate y el número de página son estados distintos. Ver [guía visual](../guia_visual.md) y [reglas de desarrollo y pruebas](../AGENTS.md).

## Entrada y módulos

`index.html` permanece como punto de entrada en la raíz. Carga `js/main.mjs`, que importa `startApp` desde `js/game.mjs`. La aplicación usa módulos ES nativos y rutas relativas; no requiere compilación, bundler ni backend.

Los catálogos están bajo `js/data/`:

- `attributes.mjs`: nombres de atributos, descripciones visibles y puntos iniciales.
- `class-catalog.mjs`: metadatos, listas finales de habilidades disponibles, definitivas y mejoras de las siete clases, además de sus descripciones distintivas.
- `class-themes.mjs`: paleta común del creador, refugio, fichas y combate. Resuelve las claves `cls`/`magic` y ofrece un tema neutro para unidades sin clase conocida.
- `classes/<clase>/abilities.mjs`: definiciones estáticas de habilidades por clase. El catálogo conserva 28 arúspice, 69 conjurador, 35 evocador, 37 arcanista, 28 bárbaro, 35 encantador y 8 místico.
- `common-abilities.mjs`: acciones y habilidades iniciales compartidas.
- `abilities.mjs`: compone las 253 entradas del catálogo `S` en el orden histórico y exporta las 204 reglas de alcance y 33 clasificaciones de daño fijo.
- Los subconjuntos `EV_SKILLS`, `ARC` y `tech32` se derivan de las definiciones de su módulo de clase, para evitar mantener copias paralelas.
- `equipment-progression.mjs`: tablas históricas de progresión del equipamiento (`MAX_GEAR_54`, `MARKS_54`, `WEAPON_BALANCE_093`, `BASE_SPELL_ADJUSTMENTS_093` y la escala final `COSTS_55`). Su orden y contenido forman parte de la compatibilidad con guardados.
- `equipment-generators.mjs`: constructores deterministas y puros `buildWeaponsCatalog`, `buildArmorCatalog` y `buildOffhandCatalog`. Copian las definiciones base, aplican las ampliaciones históricas 0.9.2–0.9.5 y devuelven catálogos independientes sin mutar las fuentes. Solo dependen de `attributes.mjs` y `equipment-progression.mjs`; no importan `game.mjs` ni los módulos de catálogo, por lo que no hay ciclos.
- `weapons.mjs`: definiciones base `BASE_WEAP` (12 armas base), `BASE_WREQ` y `BASE_WEAPON_ATTRS`; exporta los catálogos finales `WEAP` (277), `WREQ`, `WEAPON_ATTRS`, `WEAPON_FAMILY`, `SPELL_ADJUSTMENT_093` y la instantánea `LEGACY_WEAPON_REQUIREMENTS_55`.
- `armor.mjs`: definiciones base `BASE_ARM` (11 piezas); exporta el catálogo final `ARM` (217), el mapa `ARMOR_BUCKETS_55` de coste a índices y `LEGACY_ARMOR_REQUIREMENTS_55`.
- `offhands.mjs`: definiciones base `BASE_OFFHAND` (6 claves); exporta el catálogo final `OFFHAND` (106) y `LEGACY_OFFHAND_REQUIREMENTS_55`.
- `maps.mjs`: mapas finales de campaña.
- `portraits.mjs`: rutas relativas de los retratos.
- `talents.mjs`: compone y exporta el catálogo final de talentos (`TAL`), su orden histórico (`TAL_ORDER`) y los grupos ordenados que consume el motor.
- `classes/<clase>/talents.mjs`: definiciones estáticas y grupos ordenados de talentos para arcanista (56), bárbaro (80), encantador (76), evocador (63), arúspice (54), conjurador (178) y místico (60). La firma compartida se conserva en el compositor central.
- `relics.mjs`: catálogo final de reliquias y eventos declarativos.
- `progression.mjs`: reexporta los datos de `books.mjs`, `traits.mjs` y `rewards.mjs`.
- `items.mjs` y `throwables.mjs`: consumibles, munición, armas arrojadizas y bolsas. `ITEMS` incluye los consumibles y las cinco claves arrojadizas; `THROW_ITEMS`, `THROW_SKILLS` y `AMMO_BAGS` describen sus habilidades, bonificaciones, alcance y bolsas.
- `enemies.mjs`: colores y definiciones visuales de los siete arquetipos de campaña.
- `enemy-stats.mjs` y `enemy-equipment.mjs` contienen los porcentajes de salud, grupos de arquetipos, familias de armas del duelista y orden de la munición.
- `catalogs.mjs`: punto de reexportación de todos los catálogos finales, incluidos los de equipamiento y las constantes históricas.

`assets/portraits/` contiene las imágenes de retrato. `css/game.css` mantiene los estilos de la interfaz.

En combate, `battle-phases.mjs` proyecta el encabezado y el panel unificado sin imponer una secuencia de fases. `battle.mjs` conecta el movimiento, la selección de técnicas y el soporte a los controles originales del motor; omitir o pausar la reproducción no vuelve a ejecutar ninguna orden. El modo visual se deriva de la técnica seleccionada y las casillas disponibles se consultan a la validación del motor. `battle-board.mjs` aplica el tema de cada unidad a su placa y peana.

## Equipamiento: composición y compatibilidad

`js/game.mjs` ya no construye catálogos de equipo. Importa los catálogos finales y las constantes históricas desde `js/data/` y conserva únicamente la lógica de uso: `weaponFamily`, `spellAdjustment`, `oldCost55`, `pieceCost55`, `migrate55`, combate, interfaz y persistencia. La generación de equipo enemigo está en `js/systems/enemy-equipment.mjs`.

Los catálogos finales se construyen una sola vez al cargar cada módulo de datos. Los generadores son puros e idempotentes: reciben las definiciones base, no las modifican y devuelven estructuras nuevas; mutar un resultado no afecta a los catálogos exportados ni a las definiciones base. Importar los módulos o iniciar varias partidas no duplica ni altera los catálogos.

La compatibilidad con guardados depende de preservar el orden histórico de los índices:

- `WEAP` y `ARM` usan índices numéricos guardados en partidas y enemigos; los grados `Mk` y la familia especial 30 (`Cuchilla de demolición`) se generan en el orden histórico de los bucles 0.9.2–0.9.5.
- Las instantáneas `LEGACY_WEAPON_REQUIREMENTS_55`, `LEGACY_ARMOR_REQUIREMENTS_55` y `LEGACY_OFFHAND_REQUIREMENTS_55` se toman antes del remapeo final a `COSTS_55`. `migrate55` registra en `legacy55` las piezas antiguas cuyo coste cambió y `pieceCost55` sigue usando el coste histórico para esas piezas.
- `ARM` conserva 83 propiedades propias `attrs: undefined` heredadas de la generación histórica. No deben normalizarse ni eliminarse sin actualizar la forma esperada y las pruebas de compatibilidad.
- `ARMOR_BUCKETS_55` es un `Map` de cada coste de `COSTS_55` a los índices de `ARM` con ese requisito, en orden ascendente.

## Cómo ampliar el equipamiento

Antes de modificar cualquier tabla, tener en cuenta que los índices de `WEAP` y `ARM` son parte del formato de guardado. Si una partida ya publicada puede contener un índice histórico, no insertar ni reordenar definiciones base ni grados generados: añadir el contenido como una extensión posterior del catálogo (y, si corresponde, una migración) conservando las longitudes e índices anteriores. Si el cambio es para una versión nueva sin guardados previos, se pueden actualizar las tablas base y regenerar, actualizando después las huellas de regresión.

### Añadir un arma

1. Añadir la fila `[nombre, dañoBase, alcanceMovimiento, manos, descripción]` a `BASE_WEAP` en `js/data/weapons.mjs` y el requisito base correspondiente, en el mismo índice, a `BASE_WREQ`.
2. Si el arma concede atributos, añadir su índice de familia a `BASE_WEAPON_ATTRS` (clave numérica de la posición de la familia, con pares `{ atributo: valor }` usando índices de `ATTR`). Las familias 9, 10 y 11 son las que tienen atributos en el catálogo histórico.
3. Si el equilibrio 0.9.3 debe sobrescribir daño y descripción de esa familia, añadir la entrada en `WEAPON_BALANCE_093` de `js/data/equipment-progression.mjs`; si requiere ajuste de daño mágico, añadirlo en `BASE_SPELL_ADJUSTMENTS_093` o en la lógica de `buildWeaponsCatalog`.
4. El generador crea automáticamente los grados `Mk` I/II cuando corresponde, la ampliación hasta grado 10, la extensión 0.9.5 hasta grado 21 y el remapeo a `COSTS_55`. Las restricciones de clase y manos se consultan por familia/alcance desde el motor, sin duplicar listas en `game.mjs`.
5. Actualizar las expectativas de regresión de `pruebas.cjs` (hashes, recuentos e índices históricos) y ejecutar `node pruebas.cjs`.

### Añadir una armadura

1. Añadir el objeto `{ name, armor, dur, req, price }` a `BASE_ARM` en `js/data/armor.mjs`; opcionalmente `actions` o `attrs` con índices de `ATTR`.
2. El generador crea los modelos `Mk` a partir de la definición base, ajusta protección, durabilidad, precio y atributos según las reglas históricas y conserva `actions` en las copias. No hace falta editar `ARMOR_BUCKETS_55`: se deriva de `ARM` y `COSTS_55`.
3. Mantener el orden de `BASE_ARM` para no desplazar índices de armaduras existentes. Si se añade una armadura a una partida con guardados, hacerlo como extensión posterior o con migración.
4. Actualizar las pruebas de catálogo, hashes y compatibilidad de guardados.

### Añadir un objeto secundario

1. Añadir la entrada base en `BASE_OFFHAND` de `js/data/offhands.mjs` con `name`, `desc` y, según el tipo, `attrs` o la propiedad de efecto (por ejemplo `block` o `knifeBonus`).
2. El generador actual reconoce las familias `shield`, `knife`, `focus`, `manual` y `cell` en `buildOffhandCatalog` (`js/data/equipment-generators.mjs`) y tiene lógica específica para escudo, cuchillo y objetos de un único atributo. Si la nueva familia no encaja en esos casos, ampliar ahí los bucles y la generación de descripciones, manteniendo `none` como clave base y sin alterar las claves existentes.
3. Recordar que `req` se genera en escala 0.9.4 y se remapea a `COSTS_55` al final; la instantánea `LEGACY_OFFHAND_REQUIREMENTS_55` debe seguir tomándose antes de ese remapeo.
4. Actualizar las pruebas de catálogo, claves, requisitos y compatibilidad.

### Añadir un arma arrojadiza

1. Añadir la entrada en `THROW_ITEMS` de `js/data/throwables.mjs` con `{ skill, name, bonus, range }`, y la correspondiente habilidad en el catálogo de habilidades de la clase o en `S` con la clave `skill`; después registrar la relación inversa `skill -> clave` en `THROW_SKILLS`. La habilidad debe existir en `S` y en las reglas de alcance/clasificación correspondientes.
2. Añadir la entrada homónima en `ITEMS` de `js/data/items.mjs` con `name`, `price` y una `desc` coherente con `bonus` y `range`. `ITEMS` y `THROW_ITEMS` mantienen nombres y descripciones en paralelo; las pruebas comprueban que no diverjan.
3. Si debe reponerse con bolsas, añadir la entrada en `AMMO_BAGS` con `name`, `counts` y `prices` (la longitud de `prices` es `counts.length - 1`). `refillAmmo` recorre las claves de `THROW_ITEMS` y `startingAmmo` consulta `AMMO_BAGS`; si el arma no tiene bolsa, hay que definir explícitamente su munición inicial (como ocurre con `tomahawk`).
4. La interfaz de tienda separa consumibles y arrojadizas mediante `Object.hasOwn(THROW_ITEMS, k)`; no hace falta tocar `shopCamp` si se respeta esa forma. Actualizar las pruebas de consistencia, munición y catálogo.

## Progresión y recompensas (fase 2.4)

El motor entrega el estado actual a los módulos de `js/systems/` en cada operación. Los módulos importan datos y reciben las funciones de combate que necesitan. Ninguno importa el motor ni accede al DOM.

- `relics.mjs` administra copias con ID individual, propietarios, capacidad, bonificaciones y requisitos de retirada. Convierte el inventario heredado y valida la propiedad antes de traducir los identificadores al formato antiguo para la validación del motor.
- `relic-effects.mjs` gestiona eventos, límites de turno y combate, y el drenaje del Núcleo. El motor conserva el contexto del ataque y evita que el daño de una reliquia vuelva a activar la cadena de eventos.
- `books.mjs` gestiona el inventario y los efectos permanentes del consumo en el personaje elegido.
- `traits.mjs` conserva elecciones pendientes de tres opciones distintas cada tres niveles. El mismo rasgo puede volver a elegirse en otro nivel.
- `rewards.mjs` selecciona la recompensa y registra el resultado por encuentro. Repetir un encuentro con el mismo identificador ya premiado devuelve la recompensa registrada sin añadir otra copia. Las prácticas quedan excluidas.

Para comprobar cambios ejecuta `node pruebas.cjs`. Las pruebas directas inyectan valores aleatorios en los límites del reparto 50/40/10. Las de integración cargan partidas antiguas y actuales, comprueban que se conservan las elecciones y el inventario, y rechazan identificadores duplicados. Se mantiene la versión 1 del formato de progresión.

## Generación de enemigos (fase 2.5)

El motor obtiene el nivel máximo del grupo y pasa las clases y reglas compartidas de armas, Fuerza y daño a los módulos. Las funciones de generación modifican el enemigo recibido sin acceder al estado global de la campaña.

- `js/systems/enemy-generation.mjs` combina clase y arquetipo, conserva nombres de jefes y coordina las tiradas. El identificador de arquetipo `zahori` significa Taumaturgo. La clase `conjurador` se presenta como Zahorí. El místico solo se combina consigo mismo.
- `js/systems/enemy-stats.mjs` determina atributos, puntos de salud, acciones, movilidad e iniciativa. Las invocaciones comparten las tiradas de Agilidad.
- `js/systems/enemy-equipment.mjs` puntúa combinaciones, selecciona equipo y munición y valida el presupuesto. La Fuerza se suma al daño de arma antes del redondeo a distancia. El generador convierte el sobrante en Versatilidad.

La fuente aleatoria se recibe como último argumento opcional y se resuelve en cada llamada. Incluso las posiciones de reserva que no se usan consumen tiradas. El orden de selección y los desempates afectan al resultado del encuentro.

La prueba `regression25` reproduce la secuencia registrada antes de la extracción. Compara una huella de los objetos completos y el contador de tiradas tras cada caso. Incluye las 37 combinaciones válidas en seis niveles, los cruces inválidos y 12 grupos. Si cambia la huella, revisar la primera divergencia antes de modificar la referencia.

La ejecución de críticos (`critical52`), la presentación, la coordinación de turnos y la persistencia se mantienen en `game.mjs`. La IA enemiga se separó posteriormente en la fase 3.1 y la coordinación base de turnos en la fase 3.2.

## Repertorios enemigos (fase 2.6)

El catálogo `js/data/enemy-repertoires.mjs` agrupa los 24 perfiles de cuatro clases, seis escuelas de zahoríes y seis repertorios de Radiancia. El místico conserva su tratamiento especial. Incluye las etiquetas de maestría, familiares y conjuntos de técnicas de contacto y uso limitado.

Para editar un perfil, buscar la clase y el arquetipo por sus claves internas. Cada perfil guarda su talento, límite de rango y lista de técnicas. El orden de las técnicas afecta al sorteo. Conservar la primera posición en las escuelas y en el perfil con `pulse`.

`js/systems/enemy-repertoires.mjs` recibe el enemigo, el catálogo de habilidades, el filtro de definitivas y una fuente aleatoria opcional. Al iniciar un encuentro o restaurar una batalla, `game.mjs` llama a `learnEnemySkills`. Si el perfil ya existe, se filtran las entradas incompatibles sin volver a tirar ni sumar de nuevo las bonificaciones. El estado de uso pertenece a cada enemigo. Radiancia conserva la condición de aprender `tiger` antes de `scratch` y la técnica adicional del hostigador.

El motor mantiene la aparición inicial de familiares y la presentación. La coordinación base de turnos se delega en combat-turns.mjs desde la fase 3.2. Desde la fase 3.1, la actuación enemiga se delega en `enemy-ai.mjs`. El formato de guardado conserva `rad61` y `ai62`.

`node pruebas.cjs` compara la huella de las tablas con la fase 2.5 y reproduce 37 combinaciones en 13 niveles. Verifica las tiradas acumuladas, las recargas, el aislamiento de cada repertorio y la migración de definitivas antiguas.

## Atributos y estadísticas del jugador (fase 2.7)

El motor crea los dos sistemas una vez. Los accesores de `playerContext` consultan en cada cálculo la partida activa, el grupo en creación, la carga temporal, el préstamo del Eco y la visión sin Desvanecimiento. No se guarda una copia de la campaña en el módulo. Los sistemas reciben las reglas de talentos, equipo y combate que siguen en el motor.

### Dónde cambiar una fórmula

| Regla | Módulo y función |
| --- | --- |
| Atributos efectivos, equipo y sinergias | `player-attributes.mjs` · `effectiveAttr`, `equipmentBonus`, `synergy` |
| Auras para creación, combate e importación | `player-attributes.mjs` · `partyAura`, `auraValue` |
| Presupuesto de equipo y puntos de habilidad | `player-attributes.mjs` · `strengthTotal`, `wisdom` |
| Umbrales de PS, FV, acciones, movimiento, regeneración, crítico y salvamentos | `player-stats.mjs` · `baseStats` |
| Fuerza, alcance y daño de arma | `player-stats.mjs` · `weaponDamageBonus`, `armContribution` |
| Versatilidad, Astucia y Destreza | `player-stats.mjs` · `versatilityDamage`, `singleDamage`, `areaDamage`, `dexBonus` |

La Fuerza disponible para equipar objetos y el atributo efectivo de combate tienen fuentes distintas. El daño del arma incluye la Fuerza antes de aplicar la escala a distancia. La lente se suma después. El motor conserva la elección de ataques de contacto, la clasificación de áreas y la resolución contra el objetivo.

### Orden del cálculo

`getStats` calcula primero la ficha base, después el equipo y las formas, la distorsión y los efectos arcanos, las bonificaciones del Eco, el arma y la protección, y finalmente las reliquias. Ese orden conserva los mínimos de movimiento, la protección de zonas y las bonificaciones que dependen de la salud máxima. Durante una técnica prestada, las primeras etapas usan la ficha original del místico. Desde `echoBonuses` se usa el personaje en acción.

`node pruebas.cjs` prueba directamente `baseStats` y reproduce 567 combinaciones de la fase 2.6. La referencia incluye los diez atributos, la ficha, los presupuestos y las contribuciones al daño. Cubre siete clases, ocho niveles, dos armas, cinco contextos y siete préstamos del Eco. Las pruebas de umbrales y combate siguen activas. Al cambiar una regla de balance, revisar el efecto esperado y las descripciones antes de actualizar la referencia.

## Progresión de personajes (fase 2.8)

La progresión de nivel y la gestión de puntos se separan en dos módulos nativos sin acceso al DOM, `window`, `localStorage`, estado global ni `game.mjs`:

- `js/data/player-progression.mjs`: exporta `PLAYER_PROGRESSION_RULES` (congelado), reutilizando `POINTS` de `js/data/attributes.mjs` como fuente única para los 5 puntos iniciales. Define `attributePointsPerLevel` (1), `attributeBonusInterval` (5), `attributeBonusPoints` (2), `talentPointsPerLevel` (1), `traitChoiceInterval` (3) y `legacyDefaultTalentPoints` (1). `js/systems/traits.mjs` reutiliza también `traitChoiceInterval` para evitar duplicar el umbral.
- `js/systems/player-progression.mjs`:
  - Cálculos puros: `getAttributePointsForLevel`, `getTalentPointsForLevel`, `getLevelRewards`, `getAvailableAttributePoints`, `getAvailableTalentPoints`, `getRemainingInitialAttributePoints` y `canAllocateAttribute`.
  - Mutaciones explícitas: `grantAttributePoints`, `grantTalentPoints`, `levelUp`, `advancePartyLevel`, `allocateAttribute`, `adjustInitialAttribute` y `spendTalentPoint`.

### Flujo de subida de nivel y reparto de puntos

1. Al resolver una victoria, la definición base de `check()` llama a `playerProgression.advancePartyLevel(state.party)` después de fijar `state.phase` (`victory` o `won`). Cada personaje recibe +1 nivel, +1 punto de talento y +1 punto de atributo (+2 en total cuando el nuevo nivel es múltiplo de 5).
2. La cadena de envoltorios de `check()` (`distCheck`, `baCheck` y el envoltorio de progresión/reliquias) conserva la protección por `encounterId` y `resolvedEncounters`, evitando dobles subidas de nivel o recompensas al reevaluar o recargar un encuentro ya resuelto.
3. En victoria, `updateTraitChoices()` genera las elecciones grupales de tres opciones distintas cada `traitChoiceInterval` niveles según el nivel máximo del grupo. Los rasgos pueden repetirse en elecciones posteriores.
4. La distribución manual de puntos tras el combate y en el refugio se centraliza en el ayudante `allocateUpgradePoint(p, i, refresh)` de `game.mjs`, que delega en `playerProgression.allocateAttribute(p, i)` antes de guardar y volver a renderizar.
5. En la creación de personajes, `remaining()` y `allocate()` delegan en `getRemainingInitialAttributePoints` y `adjustInitialAttribute`; `game.mjs` conserva `normalizeEquipment(p)` y `trimWisdom(p)`. En el refugio, `bindTalents(false)` delega el gasto de `tp` en `spendTalentPoint(p, k, canTalent)`.
6. Los manuales de atributos continúan modificando `p.bookAttrs` a través de `js/systems/books.mjs`, separados de `p.attrs` y `p.upgrade`. Las reliquias equipadas y los efectos temporales de combate se aplican únicamente en `effectiveAttr`/`getStats`.

### Separación entre victoria y progresión (experiencia futura)

`advancePartyLevel(party)` no decide *cuándo* ocurre una subida de nivel ni conoce condiciones de combate, recompensas o experiencia. En esta fase **no** existe sistema de experiencia (ni propiedades `xp`/`experience`, curvas, barras ni límites nuevos). Para introducir experiencia grupal en una fase futura bastará añadir un módulo dedicado que acumule el progreso y decida en qué momento invocar `advancePartyLevel(party)` desde el flujo de resolución, manteniendo intactas las fórmulas de `player-progression.mjs`.

### Particularidades heredadas preservadas

- **Personajes derrotados**: `advancePartyLevel(state.party)` sube de nivel a todos los integrantes del grupo si al menos uno sobrevive al combate, incluidos los caídos (`hp === 0`).
- **Prácticas y entrenamiento**: los indicadores `practice`, `isPractice` y `training` excluyen únicamente el botín de `awardCombatReward`, el oro extra de Moneda del Mercenario y el evento `combat_end`. La subida de nivel en `check()` y `updateTraitChoices()` se siguen ejecutando al vencer, incluido el modo «Entrenamiento adicional · subir de nivel» al completar la campaña.
- **Límite de nivel 100**: `levelUp()` no impone un nivel máximo; el límite de nivel 100 permanece solo en la habilitación del botón de entrenamiento (`stormCamp`) y en `validImport()`.
- **Puntos de talento iniciales en guardados antiguos**: los personajes creados en `start()` inician con `tp: 0` tras elegir un talento inicial; `initState()` conserva el valor por defecto `1` (`legacyDefaultTalentPoints`) para guardados anteriores sin `tp`.
- **Texto heredado en `result()`**: la función `result()` original (sobrescrita inmediatamente por `result = camp`) conserva su texto antiguo sobre un único punto de atributo por nivel, pero ya comparte `allocateUpgradePoint`.

## Inteligencia artificial enemiga (fase 3.1)

La lógica principal de decisión y actuación de los enemigos se centraliza en `js/systems/enemy-ai.mjs`.

El módulo importa los catálogos necesarios y recibe las operaciones del motor mediante `createEnemyAI(context, deps)`. El accesor de `enemyAIContext` consulta siempre la partida vigente, incluso cuando se sustituye el estado durante una carga.

### Responsabilidades del módulo

- `enemyTraitRank`: consulta de rangos de talentos enemigos.
- `targetPriority`, `summonerTargetPreference`, `selectEnemyTargets` y `chooseBaseEnemyTarget`: selección y prioridad de objetivos.
- `selectRadianceMoveCell` y `selectDashCell`: selección de destinos de movimiento.
- `getSchoolActionCandidates` y `getSummonerActionCandidates`: selección ordenada de técnicas candidatas.
- `createEnemyAI`: coordinación del movimiento, lanzamiento de habilidades, apertura y finalización de la actuación enemiga.
- `runEnemyTurns`: ejecución secuencial de los turnos enemigos.

La selección de habilidades conserva la evaluación progresiva de las condiciones. Las comprobaciones que pueden modificar el estado, como `challenged`, se ejecutan únicamente cuando corresponde según el flujo original.

### Integración con el motor

`game.mjs` conserva la coordinación general del combate y delega la actuación enemiga mediante `enemies51`, que invoca `enemyAISystem.runEnemyTurns`.

El módulo no importa `game.mjs` ni accede directamente al DOM o a `localStorage`. Las operaciones de daño, protección, efectos, desplazamiento y registro de mensajes se reciben como dependencias.

La inyección de dependencias constituye una solución transitoria que podrá simplificarse al separar los demás sistemas de combate.

Se mantienen los adaptadores `cast61`, `cast62`, `cast63` y `end62` para conservar la compatibilidad con las pruebas existentes.

Los repertorios enemigos siguen gestionándose desde `enemy-repertoires.mjs`. No se introduce un nuevo formato de guardado ni se modifican los identificadores históricos `rad61` y `ai62`.

### Verificación de equivalencia

La prueba permanente `equivalenciaIA31` de `pruebas.cjs` utiliza una semilla pseudoaleatoria fija y compara sus resultados con la fase 2.8, commit `81f2338`.

| Indicador | Resultado |
| --- | ---: |
| Estados registrados | 708 |
| Tiradas aleatorias | 6.411 |
| Hash SHA-256 de estados | Idéntico |
| Hash SHA-256 de tiradas | Idéntico |
| Pruebas de regresión anteriores | Superadas |

La equivalencia queda verificada para los escenarios automatizados evaluados. No constituye una comprobación exhaustiva de todas las combinaciones posibles del combate.

El archivo `game.mjs` pasa de 4.947 a 4.621 líneas, una reducción neta de 326 líneas durante esta fase.


## Turnos e iniciativa (fase 3.2)

La coordinación base de los turnos se encuentra en `js/systems/combat-turns.mjs`.

### Responsabilidades del módulo

| Función | Responsabilidad |
|---|---|
| `order51` | Construcción del orden de iniciativa y línea temporal. |
| `finish51` | Finalización de ronda, renovación de acciones y expiraciones existentes. |
| `advance51` | Avance de la línea temporal y selección del siguiente participante. |
| `enemyRound` | Coordinación base del flujo heredado de rondas enemigas. |
| `beginBaseTurn` | Operaciones generales de inicio del turno de un personaje. |
| `endBaseTurn` | Operaciones generales de finalización del turno de un personaje. |

### Integración con el motor

El módulo recibe el estado y sus dependencias explícitamente desde `game.mjs`. No importa el motor principal ni accede directamente al DOM o a localStorage.

Las operaciones de presentación, guardado y selección se reciben mediante funciones proporcionadas por el motor.

La ejecución enemiga continúa delegándose en `enemy-ai.mjs`.

### Consolidación de redefiniciones

Se han eliminado 29 reasignaciones dinámicas:

- 19 redefiniciones de `beginTurn`.
- 8 redefiniciones de `endTurn`.
- 2 redefiniciones de `enemyRound`.

Los tres puntos de entrada conservan sus nombres. Las implementaciones específicas se convierten en funciones nombradas que mantienen el encadenamiento original.

Se preservan las condiciones de salida anticipada, el orden de los efectos anteriores y posteriores a cada llamada y los bloques try/finally de las fases enemigas.

Las mecánicas específicas de clases, talentos, reliquias y estados todavía permanecen parcialmente en `game.mjs`. Su separación corresponde a fases posteriores.

### Equivalencia y pruebas

La referencia se obtuvo del commit `f1e9dc3`, anterior a la fase 3.2.

La prueba permanente `equivalenciaTurnos32` compara:

- 1101 estados completos de combate.
- 5331 tiradas aleatorias y su secuencia.
- Grupos de uno a cuatro personajes.
- Niveles 1, 5, 10 y 20.
- Escenarios normales, de iniciativa modificada, personajes caídos y flujo heredado.

SHA-256 de los estados:

`047b5bcb05867a37262281aaa8ea91367ea3fa56c3f88572eee80030e3225a6b`

SHA-256 de las tiradas:

`25a98f9a9b8771635873cae661d5e08b07def07f007ffe76627a3969124c0d33`

La prueba restaura Math.random al finalizar, incluso si se produce un error.

Los escenarios son sintéticos y no constituyen una cobertura exhaustiva de todas las habilidades, talentos o combinaciones posibles. La interfaz se prueba mediante simulación; esta prueba no sustituye la comprobación en un navegador real.

### Alcance

No se modifican intencionadamente las reglas de iniciativa, los costes, las fórmulas de combate, el balance ni el formato de guardado.

No se incorporan dependencias externas.

La reducción de `game.mjs` es de 4621 a 4617 líneas. El beneficio principal es la separación de responsabilidades y la eliminación de redefiniciones dinámicas.


## Daño, curación y protección (fase 3.3)

### Módulos

- `js/systems/combat-damage.mjs`: resolución del daño base, salvamentos, armadura, escudos, inmunidades, protecciones enemigas, canalización y efectos reactivos.
- `js/systems/combat-healing.mjs`: curación general, recuperación de PS enemigos, selección del aliado herido, curación directa y Parasitación.

Los módulos reciben las dependencias del motor mediante `createCombatDamage(context, deps)` y `createCombatHealing(context, deps)`.

Los accesores del contexto consultan siempre el estado vigente. Los módulos no importan `game.mjs`, no acceden al DOM ni administran la persistencia.

### Orden de resolución

Se sustituyen 13 redefiniciones dinámicas de `damage()` por funciones explícitas. Se conserva el encadenamiento original, incluidos los efectos previos y posteriores, las llamadas recursivas y las salidas anticipadas.

Las defensas, el deterioro de armadura, los salvamentos, las redirecciones y las protecciones mantienen su comportamiento anterior.

El punto de entrada `damage()` permanece en `game.mjs` para coordinar los eventos de reliquias y registrar los impactos de combate. Las operaciones específicas de clases que todavía no se han extraído se inyectan como dependencias.

### Equivalencia y pruebas

La referencia se obtuvo del commit `83507d9`, correspondiente a la fase 3.2 integrada en develop.

La prueba permanente se encuentra en `tests/regression/damage-equivalence.cjs` y se ejecuta mediante `node pruebas.cjs`.

- 2980 estados completos.
- 40 tiradas aleatorias.
- Siete clases de personajes.
- Daño, penetración, salvamentos, armadura, escudos y muerte.
- Redirecciones, reliquias, curación y efectos periódicos.

SHA-256 de los estados:

`bf679820043778338dd2dda84d218e7a5f402dffabf272e2a934554eb9c0df8b`

SHA-256 de las tiradas:

`269943e246e966293d8b08f3000c5bc82f55654a13c9480551380a7505c1ffbf`

Las pruebas comparan el comportamiento histórico, pero no constituyen una cobertura exhaustiva de todas las combinaciones de habilidades, estados y talentos.

### Alcance y trabajo posterior

No se modifican intencionadamente las reglas, el balance ni el formato de guardado. La modularización de los estados y efectos temporales se realizó posteriormente en la fase 3.4.

La reducción del archivo `game.mjs` es de 4679 a 4588 líneas. Los módulos extraídos conservan dependencias explícitas respecto a las operaciones todavía presentes en el motor.

## Estados y efectos temporales (fase 3.4)

### Responsabilidades

- `js/systems/combat-periodic.mjs`: quemaduras por fuente (incluidos números de guardados antiguos), hemorragias, venenos, parásitos, efectos periódicos de Éter y actualización de sus duraciones. Conserva el contexto temporal del daño recursivo mediante accesores y restaura las marcas en `finally`.
- `js/systems/combat-status.mjs`: inmunidades, cargas, control terrestre, cristales, entumecimiento, expiración de Normalidad y coordinación de efectos al iniciar o terminar turnos. Las funciones de cálculo y modificación de estado no dependen del DOM.
- `js/systems/combat-dispel.mjs`: enumeración de opciones de purga y resolución selectiva o heredada. Conserva etiquetas y claves que usa la interfaz, el orden por fuente, las resistencias de Disformidad y la diferencia entre borrar y reiniciar campos.

Los módulos reciben las operaciones todavía presentes en el motor mediante `createCombatPeriodic(context, deps)`, `createCombatStatus(context, deps)` y `createCombatDispel(deps)`. No importan `game.mjs`; los contextos consultan la partida vigente y no guardan una copia del estado.

### Orden histórico del fin de turno enemigo

`clawEnd()` delega una secuencia explícita: Gravedad, efectos de aire, resolución base (incluidas las quemaduras, hemorragias y cargas de Arañazo y Zarpazo), limpieza de Atontamiento y debilidad de aire, Veneno y Parásito, Disformidad, efectos de Éter y eliminación de Lanza. El retorno anticipado de la resolución base no impide la limpieza de los efectos posteriores.

`normEffectOptions()` mantiene la prioridad histórica de opciones de Normalidad, Disformidad, Éter y Arcano. Las purgas automáticas respetan ese orden. No se altera el límite histórico de una purga automática ni el comportamiento de claves seleccionadas explícitamente.

Se eliminan once redefiniciones dinámicas: cinco de `clawEnd()`, tres de `normEffectOptions()`, dos de `conjPurge()` y una de `conjurerBurnEnd()`.

### Equivalencia

La referencia se obtuvo del commit `20bdf9b` (fase 3.3 integrada en develop). La prueba permanente `tests/regression/effects-equivalence.cjs`, invocada por `node pruebas.cjs`, compara 1193 estados completos de las siete clases, incluyendo efectos aislados y combinados, objetivos derrotados, duraciones, cargas, inmunidades y purgas. Los escenarios no consumen azar.

SHA-256 de los estados: `c60afa9bdcfbc3b1307dc6ea5bac9b7ba4cca323d5cd8db22273d02b5cbcbc94`.

SHA-256 de las tiradas: `4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945`.

`tests/unit/combat-effects.test.mjs` añade seis pruebas de módulos directos: quemaduras históricas y renovación, restauración del contexto periódico incluso ante errores, expiración de efectos, opciones de purga, resistencia de Disformidad y purga heredada.

### Alcance

No se modifica intencionadamente el balance ni el esquema de campaña. Muchas aplicaciones de estados en habilidades, familiares e IA siguen en sus módulos originales; la extracción no sustituye el sistema completo de habilidades ni normaliza las claves del JSON. Las pruebas no cubren todas las combinaciones posibles.

`game.mjs` pasa de 4588 a 4549 líneas; `pruebas.cjs` mantiene 2075. Los módulos de fase 3.4 tienen 187, 259 y 211 líneas respectivamente.

## Persistencia y migraciones (fase 3.5)

La referencia determinista procede del commit `53e61e4` (fase 3.4 integrada en develop). La prueba `tests/regression/persistence-equivalence.cjs`, ejecutada por `node pruebas.cjs`, compara 1522 estados y 692 tiradas: creación de grupos de una, dos y cuatro personas, refugio y combate, carga y recarga de formatos históricos, importaciones inválidas y almacenamiento simulado.

SHA-256 de los estados: `8bcaabe7c52739f1d3d5c7f5b828b058c6ac7c93e89cc7e089e9fdc5994c90a8`.

SHA-256 de las tiradas: `af158aa6077e07714a623a22548c29580f83f092f03a31c43ad6c23fbb3557b0`.

La consolidación elimina las 29 reasignaciones dinámicas de `initState` y las 16 de `validImport`. Las funciones con nombre mantienen las llamadas anteriores y el orden histórico, incluyendo operaciones que ocurren antes y después de la carga base. Se conservan los contextos temporales de partida y aura, las restauraciones mediante `finally`, los retornos tempranos y la copia de entrada durante la validación. El formato de almacenamiento no cambia.

### Módulos de migraciones e inicialización

- `js/systems/save-class-migrations.mjs`: compatibilidad histórica de habilidades y talentos, conflicto de escuelas, Tempestad, Éter, Arcano, Eco y Bola de fuego.
- `js/systems/save-equipment-migrations.mjs`: costes históricos de equipo, sustitución de drones y técnicas de alcance, actualización de estadísticas de enemigos y munición.
- `js/systems/save-initialization.mjs`: secuencia completa de inicialización, valores por defecto, inventarios, adaptación de equipo y familiares, iniciativa heredada, reserva de acciones físicas, repertorios, nombres y progresión.

Las tres fábricas reciben explícitamente los catálogos y las operaciones necesarias del motor. No acceden a almacenamiento ni al DOM. `initState()` conserva el contexto temporal de partida y la restauración mediante `finally`; el módulo de inicialización conserva las llamadas anidadas y el contexto de aura. La validación se delega a `js/systems/save-validation.mjs`, que reutiliza las mismas funciones de migración antes de comprobar los datos.

### Validación de importaciones

`createSaveValidation(context, deps)` comprueba la estructura de campaña, personajes, equipo, habilidades, talentos, inventarios, iniciativa y progresión. La validación ejecuta las migraciones sobre una copia JSON de la entrada, no sobre la campaña activa; el contexto de partida se restaura en `finally`, también si una regla lanza una excepción. Se mantiene la semántica histórica de retorno y excepción: no se introduce una política más estricta ni se alteran los requisitos de carga local.

`tests/unit/save-validation.test.mjs` cubre el aislamiento de la entrada y el orden de migraciones, el rechazo de datos incompatibles, la restauración de los contextos ante errores y la validación de iniciativa heredada. Tras esta etapa `game.mjs` tiene 4304 líneas.

`tests/unit/save-migrations.test.mjs` prueba directamente cuatro migraciones, incluida su idempotencia. La equivalencia de 1522 estados y 692 tiradas permanece sin cambios. Tras esta extracción `game.mjs` tiene 4341 líneas y `pruebas.cjs` mantiene 2075.

### Guardado y carga de sesiones

`js/systems/save-session.mjs` coordina el guardado, la carga local, la apertura desde el Archivo, la importación y la serialización de campañas. Antes de guardar conserva el orden de preparación: sincronizar el aura, restaurar Eco, resolver Resonancia y comprobar vínculos. Consulta la sesión vigente mediante dependencias inyectadas, no conserva una referencia antigua de la partida. Se eliminan las dos redefiniciones de `save()`.

`js/storage/saves.mjs` sigue siendo el propietario de las claves y de las lecturas/escrituras. `SaveRepository` incorpora las operaciones del guardado legado sin cambiar su representación ni el formato de la biblioteca. La carga local mantiene sus comprobaciones históricas y no aplica la validación estricta de importación. La interfaz continúa gestionando la publicación de la partida abierta, la navegación, los mensajes y la descarga de archivos.

Las cinco pruebas de `tests/integration/save-session.test.mjs` comprueban el guardado heredado, los datos inválidos, el aislamiento de campañas, el orden de importación y los fallos de escritura y preparación. Se mantienen los problemas pendientes de concurrencia entre pestañas y recuperación de espacio de almacenamiento, descritos en `AGENTS.md`.

La fase termina con 4304 líneas en `game.mjs` y 2075 en `pruebas.cjs`. No introduce un servicio remoto ni modifica el esquema de campaña.

## Navegación y coordinación de vistas (fase 4.1)

`js/ui/navigation.mjs` concentra la coordinación de la interfaz
que antes residía directamente en `game.mjs`:

- `bindNavigation`: apertura y cierre del manual, restauración
  de la página anterior y retorno al Archivo respetando
  la confirmación y el resultado del guardado.
- `initializeNavigation`: conexión de la navegación
  y llamada inicial a `setup`.
- `renderCampContext`: cabecera, secciones del refugio y
  coordinación visual del inicio de encuentros.
- `renderLibrary`: conexión del Archivo de campañas
  con las operaciones proporcionadas por el motor.
- `renderCreator`: conexión del creador y navegación
  entre sus pasos.
- `relabelSkillPointText`: adaptación de los textos
  heredados de puntos de habilidad.
- `createViewRenderer`: coordinación visual posterior
  al render base y presentación del combate.

El motor conserva la propiedad del estado de campaña,
las operaciones de dominio y las transiciones de estado.
El módulo de navegación recibe dependencias explícitas
y no importa `game.mjs`. La partida vigente se consulta
al iniciar un encuentro y el contexto del render se obtiene
después de ejecutar el render base.

La preparación de la fuente utilizada por las pruebas
heredadas se traslada a `tests/helpers/engine-source.cjs`.
El adaptador de evaluación de texto sigue existiendo.

### Validación

- Regresiones completas de `node pruebas.cjs` aprobadas.
- 26 pruebas unitarias y de integración aprobadas.
- Tres pruebas específicas de navegación en
  `tests/unit/navigation.test.mjs`.
- Recorrido E2E de expedición, biblioteca y cinco ventanas correcto.
- Huellas deterministas de las fases anteriores sin cambios.
- `git diff --check` sin incidencias.

La fase reduce `game.mjs` a 4302 líneas y `pruebas.cjs`
a 2073. `navigation.mjs` tiene 180 líneas y
`engine-source.cjs`, 11.

No se modifican las reglas, el balance, el esquema de
guardado ni intencionalmente el diseño visual.

Quedan pendientes las comprobaciones visuales manuales
exigidas por `AGENTS.md` y ampliar la cobertura unitaria
directa de la coordinación del refugio y del render.

## Responsabilidades que siguen en `game.mjs`

`js/game.mjs` sigue siendo el motor principal: estado de campaña, coordinación del combate, interfaz, progresión, conexión de los servicios de persistencia y resolución general de habilidades y talentos. Las definiciones estáticas finales de talentos, habilidades y equipamiento se centralizan en `js/data/`. La inteligencia artificial enemiga se delega en `js/systems/enemy-ai.mjs`, mientras que el motor conserva las operaciones de combate que consume dicho sistema. La coordinación base de turnos e iniciativa se delega en `js/systems/combat-turns.mjs`.

Los módulos de datos no importan `game.mjs`. El motor los consume, evitando dependencias circulares.

## Identificadores históricos de talentos

`wild` identifica exclusivamente la Especialización en Salvaje del conjurador. El antiguo talento `wild` del arúspice colisionaba con esa entrada: el conjurador sobrescribía la definición en el catálogo combinado y el teurgo veía su descripción; sus efectos se consultaban además con el identificador compartido. El arúspice ahora usa `wildAruspice` y `wildAruspice2`, con sus descripciones y rangos propios, mientras que los efectos del motor consultan la familia nueva. No se encontraron otras colisiones exactas entre identificadores de talentos de distintas clases durante la revisión.

Las partidas antiguas se migran por clase durante `initState`: en personajes `aruspice`, `wild` pasa a `wildAruspice` y `wild2` a `wildAruspice2`. La validación de importación permite temporalmente `wild2` solo en arúspices para que esos guardados lleguen a la migración. En las demás clases, `wild` conserva su significado y sus datos sin cambios. Esta corrección añade una entrada neta al catálogo (568 en total), puesto que los dos rangos del arúspice ya no comparten la definición de la especialización del conjurador.

También se eliminó una mutación redundante de `TAL.normality`: la advertencia de incompatibilidad ya está presente una vez en la definición fuente del conjurador.

## Inconsistencias y particularidades heredadas del equipamiento

La extracción conserva el comportamiento y los datos originales; estas observaciones quedan documentadas sin corregir decisiones de diseño o equilibrio:

- `ITEMS` duplica los nombres y descripciones de las cinco armas arrojadizas de `THROW_ITEMS`, mientras las bonificaciones y alcances solo viven en `THROW_ITEMS`. En la actualidad coinciden y las pruebas lo verifican, pero es una fuente duplicada que puede divergir si solo se edita un módulo. La descripción de `stone` dice «alcance movimiento.» sin indicar `+0`.
- `THROW_ITEMS.tomahawk` no tiene entrada en `AMMO_BAGS`; `startingAmmo` devuelve `0` para esa clave y la munición solo aparece con el botín de rebuscar (`collectStones`), o en enemigos, no mediante bolsas de tienda.
- Algunas familias de armadura con requisito base 1 (`Traje de operador`, `Chaleco de asalto`, `Traje de aislamiento`) generan `Mk II` sin `Mk I`; `Chaleco reforzado` llega hasta `Mk XX`. Las familias de equipo secundario terminan en `Mk XX`, mientras las de armadura/armas pueden alcanzar `Mk XXI`, porque sus escalas de nombres parten de requisitos base distintos. Los requisitos y efectos sí siguen la escala `COSTS_55`.
- Las armaduras con protección base 0 (`Abrigo ultraligero`, `Gabardina de canalización`, `Chaqueta de puntería`) conservan protección 0 en todos sus modelos `Mk`; las armas con atributos conservan el mismo bonus de atributo base en todos sus grados `Mk`. Es el comportamiento histórico de los generadores.
- `state.stock.weapons` se inicializa con todas las claves de `WEAP` y se conserva en guardados, pero la interfaz no lo consulta: las armas y el equipo secundario se eligen por fuerza/clase en el selector de equipamiento, no se compran en tienda. Solo las armaduras, consumibles y bolsas de arrojadizas tienen compra en tienda.
- No se detectaron nombres duplicados en `WEAP`, `ARM` ni `OFFHAND`, requisitos fuera de `COSTS_55`, claves de atributos inválidas, familias de arma inexistentes ni descripciones de equipo secundario incoherentes con sus valores.

## Pruebas

`node pruebas.cjs` importa los catálogos y el módulo de producción mediante `import()` para validar el grafo ESM y el arranque. Compara las 253 habilidades, su orden y sus propiedades con la huella de referencia anterior a la extracción; también compara las reglas de alcance y las clasificaciones de daño fijo. Las pruebas de FASE 2.3 verifican los hashes profundos (incluidas propiedades `undefined` propias) de todos los catálogos de equipamiento, que los generadores compongan los catálogos finales desde bases congeladas sin mutarlas, su pureza e idempotencia, los recuentos, índices, escalas, bolsas, munición, costes históricos, migración de guardados antiguos con armadura deteriorada y que iniciar partidas/combatir/cargar no mute ni duplique los catálogos. Las pruebas de comportamiento conservan temporalmente el adaptador que evalúa `game.mjs` en un contexto aislado. El motor mantiene su estado y funciones dentro del ámbito privado del módulo; reemplazar el adaptador completamente requiere separar o exponer una API de pruebas sin introducir una segunda implementación.

## Etapas pendientes

1. La fase 2.8 ya extrajo la progresión de niveles y el reparto de puntos a `js/data/player-progression.mjs` y `js/systems/player-progression.mjs`. La siguiente etapa sobre progresión (cuando se decida diseñarla) será incorporar experiencia grupal que invoque `advancePartyLevel(party)`.
2. Proporcionar una superficie de pruebas modular y reemplazar progresivamente el adaptador de evaluación de fuente por imports ESM directos. Las pruebas comparan ya los catálogos compuestos de talentos, habilidades y equipamiento, así como `player-progression.mjs`, `player-attributes.mjs` y `player-stats.mjs`, con sus módulos reales.
3. Las fases 3.1 a 3.5 han separado la inteligencia artificial enemiga, la coordinación base de turnos, los sistemas de daño, protección y curación, parte del ciclo de estados y efectos temporales, y la persistencia y migraciones. La siguiente etapa del refactor del motor es:
   - Fase 4.1: navegación y coordinación de vistas (extracción y validación automatizada completadas).
   - Fase 4.2: interfaz del creador de personajes.
   - Fase 4.3: refugio, tienda, inventario y equipamiento.
   - Fase 4.4: tablero de combate y selección de objetivos.
   - Fase 4.5: fichas, manual y paneles informativos.
   - Fase 4.6: consolidación de la API del motor y aislamiento del DOM.
4. Cualquier ampliación futura de armas, armaduras u objetos secundarios deberá preservar los índices históricos o añadir una migración explícita, además de actualizar las huellas de regresión.

## Fase 4.2 - Creacion de personajes

La interfaz de creacion y los controles compartidos con el
refugio se organizan en los siguientes modulos:

| Modulo | Responsabilidad |
| --- | --- |
| `js/ui/attributes.mjs` | Atributos, maestrias y vistas previas. |
| `js/ui/skills.mjs` | Presentacion de habilidades y rangos. |
| `js/ui/talents.mjs` | Presentacion y disponibilidad de talentos. |
| `js/ui/equipment.mjs` | Presentacion y seleccion de equipamiento. |
| `js/ui/legacy-navigation.mjs` | Navegacion, busqueda, filtros y paginacion. |
| `js/ui/character-events.mjs` | Eventos compartidos entre creador y refugio. |
| `js/systems/character-actions.mjs` | Operaciones sobre habilidades, talentos y equipo. |

Las operaciones del personaje permanecen independientes del DOM.
Los eventos reciben sus dependencias y consultan el estado vigente.
La creacion no guarda la partida; el refugio conserva su secuencia
historica de guardado y actualizacion.

### Resultados

- 19 redefiniciones dinamicas eliminadas.
- 7 modulos de produccion extraidos.
- 75 pruebas unitarias nuevas.
- 101 pruebas unitarias y de integracion aprobadas.
- Regresiones historicas y hashes de equivalencia conservados.
- Pruebas E2E de expedicion, biblioteca y cinco ventanas aprobadas.
- Arranque y funcionamiento del juego confirmados manualmente.
- Revision visual exhaustiva de cada control no documentada.

### Limites heredados

- `js/game.mjs`: 4273 lineas.
- `pruebas.cjs`: 2066 lineas.
- Resto de archivos de codigo: maximo 1000 lineas.

La fase no introduce cambios intencionados de balance, reglas,
formato de guardado ni diseno visual.


## Fase 4.3 - Refugio, tienda, inventario y equipamiento

| Módulo | Responsabilidad |
| --- | --- |
| `js/ui/camp.mjs` | Pantalla del refugio, diario, navegación, recompensa visible y entrenamiento. |
| `js/ui/camp-party.mjs` | Fichas del grupo y enlace con los controles compartidos de la fase 4.2. |
| `js/ui/camp-shop.mjs` | Inventarios individuales, mercader, filtros de armadura y compra de bolsas y reliquias. |
| `js/ui/camp-inventory.mjs` | Pantallas de reliquias, libros y rasgos. |
| `js/systems/camp-actions.mjs` | Compras, destinatario, niveles de bolsas, equipamiento heredado y condiciones de avance. |

Las operaciones sobre el JSON de campaña reciben la partida explícitamente.
Los eventos consultan la partida vigente y mantienen la secuencia histórica
de modificación, guardado y actualización. Las reglas de reliquias, libros
y rasgos siguen en sus respectivos sistemas de dominio; los selectores
compartidos de equipo siguen en los módulos de la fase 4.2.

Se eliminan las cinco redefiniciones encadenadas de camp, partyCamp y shopCamp
y la antigua pantalla de resultados que ya no se utilizaba. Se conserva
la navegación entre fases y la presentación final del mercader. El selector
de reliquias consulta ahora `relicSystem.equippedRelicKeys` con el inventario
vigente: la referencia anterior no estaba definida y fallaba cuando había
reliquias disponibles sin dueño.

### Verificación

- 14 pruebas unitarias nuevas; 115 pruebas unitarias y de integración aprobadas.
- Regresiones del motor y huellas deterministas de las fases anteriores conservadas.
- Comparación puntual con develop (9deb0aa): 18 estados del mercader,
  incluyendo compras repetidas, cambios de destinatario, bolsas bloqueadas
  y compras sobre saldo insuficiente, con los mismos efectos y cero tiradas.
- Se añade al recorrido E2E una compra de consumible y otra de reliquia,
  con equipamiento y desequipamiento de la unidad y comprobación del saldo.
  Recorrido E2E ejecutado correctamente en Windows.
- Pendiente revisión visual, foco y dispositivos reales.

`game.mjs` queda en 4220 líneas y `pruebas.cjs` en 2066.
Los demás archivos de código añadidos quedan por debajo de 1000 líneas.
No se cambian intencionadamente reglas, balance, catálogos ni formato de guardado.

## Fase 4.4 - Tablero de combate y selección de objetivos

Base: `develop` en `1c7be57`, con el refugio de la fase 4.3 integrado.

| Módulo | Responsabilidad |
| --- | --- |
| `js/ui/combat-tiles.mjs` | Proyección de las cien casillas, fichas, etiquetas, validez y eventos de coordenadas. |
| `js/ui/combat-overlays.mjs` | Previsualización de salto y cono, santuarios, artefactos, bengalas y zonas enemigas. |
| `js/ui/combat-markers.mjs` | Indicadores de estados por escuela, cadáveres, vórtices, géiseres y provocación. |
| `js/ui/battle-targets.mjs` | Selección, confirmación y cancelación de acciones sobre casillas. |

La presentación 2.5D existente y la reproducción permanecen en
`battle-board.mjs` y `battle.mjs`. Las marcas conservan su posición dentro
de la cadena heredada de renderizado para no alterar su prioridad visual.
El motor conserva `valid`, `act`, la elección de objetivos y las reglas
de cada habilidad; las vistas no resuelven ni previsualizan ataques reales.
Los paneles informativos específicos y sus controles se dejan para la fase 4.5;
la consolidación de la API se mantiene en la 4.6.

### Verificación

- Doce pruebas nuevas de proyección, eventos, estados, áreas y confirmación.
- Tres huellas SHA-256 de las cien casillas (movimiento, golpe y ave)
  idénticas a la versión de partida.
- 147 pruebas unitarias y de integración aprobadas.
- Regresiones del motor aprobadas, incluidas las equivalencias de las fases 3.1–3.5.
- `game.mjs`: 4166 líneas; `pruebas.cjs`: 2066 líneas.
- Prueba E2E pendiente de comprobar en el equipo local: en el entorno de
  desarrollo no está instalado el ejecutable Chromium de Playwright.
- Pendiente revisión visual en ventanas y dispositivos reales.

No se introduce ningún cambio intencional de reglas, balance, esquema
de guardado, diseño visual ni consumo de azar.

## Fase 4.5 - Fichas, manual y paneles informativos

| Módulo | Responsabilidad |
| --- | --- |
| `js/ui/manual.mjs` | Texto histórico del manual, capítulos añadidos y control de retorno. |
| `js/ui/unit-card.mjs` | Fichas de aliados, barras y estados por clase. |
| `js/ui/combat-info.mjs` | Orden de iniciativa, listado de enemigos y sus detalles. |
| `js/ui/combat-panels.mjs` | Paneles de Eco, Tierra, Disformidad, Maestría arcana y estados del encuentro. |

El motor conserva los datos y las consultas de reglas, el cambio de modo,
la ejecución de acciones, el guardado y la selección. Los paneles leen los
valores que reciben y delegan el descarte de estrellas en el motor.
Se eliminan las redefiniciones históricas del manual y la ficha de aliado:
se conserva el orden de los capítulos y de los indicadores. Los controles
de acciones especializados y la consolidación de la API quedan para la fase 4.6.

El manual todavía contiene reglas históricas de distintas versiones; corregir
o actualizar su contenido queda fuera de esta extracción. Se elimina el bytecode
de Python versionado y se ignoran `__pycache__/` y `*.pyc`.

### Verificación

- Ocho pruebas nuevas; 155 pruebas unitarias y de integración aprobadas.
- Comparación directa con la versión anterior: manual completo y 14 fichas
  (siete clases, activa e inactiva) con HTML idéntico.
- Regresiones del motor y huellas deterministas 3.1–3.5 conservadas.
- La prueba E2E incluye la comprobación de capítulos del manual al abrirlo
  desde el creador. Pendiente de ejecutar en Windows; no hay Chromium
  funcional en el entorno de desarrollo.
- `game.mjs`: 3999 líneas; `pruebas.cjs`: 2066 líneas.
- Pendiente revisión visual, foco y dispositivos reales.

No se modifican intencionadamente reglas, balance, texto del manual, formato
de guardado ni diseño visual.

## Fase 4.6 - API del motor y aislamiento del DOM

| Módulo | Responsabilidad |
| --- | --- |
| `js/game.mjs` | Instancia de sesión y API de consulta y ejecución; reglas históricas aún por extraer. |
| `js/ui/browser-platform.mjs` | Adaptación de DOM, almacenamiento, UUID, diálogos, reloj de tareas y descarga de guardados. |
| `js/ui/battle-scene.mjs` | Vista base del combate y enlace de controles. |
| `js/ui/battle-render-pipeline.mjs` | Orden explícito de las 28 capas históricas de presentación. |
| `js/ui/battle-inventory-controls.mjs` | Mochila y consumibles. |
| `js/ui/battle-school-controls.mjs` | Controles de escuelas y turno automático. |
| `js/ui/battle-tactical-controls.mjs` | Acciones especiales, munición, torretas y estados tácticos. |
| `js/ui/battle-menu-controls.mjs` | Grupos y páginas de acciones, marcas de peligro. |
| `js/ui/legacy-creator-view.mjs` | Creador e importación heredados para el modo sin servicios de escritorio. |

`createGame(platform)` crea una sesión independiente. `startApp(services,
platform)` la crea, conecta las vistas y devuelve la API. El navegador
se adapta en `main.mjs`; importar el motor no exige un DOM global.

| API | Efecto |
| --- | --- |
| `mount(services)` | Monta la interfaz de la sesión. |
| `snapshot()` | Devuelve una copia independiente de la partida, o null. |
| `status()` | Devuelve modo, selección y estado de creación. |
| `refresh()`, `save()` | Actualiza la vista y guarda la partida, respectivamente. |
| `selectAction(key)` | Usa las consultas existentes y selecciona o ejecuta la acción inmediata correspondiente. |
| `canTarget(x,y)` | Consulta la validez de la casilla con las reglas existentes. |
| `act(x,y)`, `endTurn()` | Ejecuta el motor en combate; confirmación y reproducción visual siguen en los controles de interfaz. |

Se reemplazan 28 redefiniciones de render por una composición explícita,
sin invertir su orden. La paginación de acciones y el temporizador automático
pertenecen ahora a las vistas. El motor conserva las consultas y acciones
históricas, mientras los controles reciben un adaptador de contexto vigente.

**Alcance pendiente:** el adaptador de compatibilidad aún da acceso a estado
mutable y a callbacks históricos (incluidas las operaciones de Eco antes del
render). La API no es todavía un motor puro sin presentación; quedan reglas
de habilidades y el adaptador de evaluación textual de `pruebas.cjs` para
refactorizaciones posteriores. El azar conserva su fuente histórica.

### Verificación

- Ocho pruebas nuevas, incluidas pruebas de importación real del motor,
  aislamiento de instancias, navegación, copia de campaña, movimiento y
  temporizador. Regresiones históricas con las huellas 3.1–3.5 conservadas.
- 163 pruebas unitarias y de integración aprobadas.
- `game.mjs`: 3955 líneas; `pruebas.cjs`: 2066 líneas.
- E2E pendiente de comprobar en Windows: el entorno de desarrollo
  no dispone del ejecutable Chromium de Playwright.
- Pendiente revisión visual exhaustiva de los controles especializados.

No se modifican intencionadamente reglas, balance, catálogos, formato
de guardado, estilo ni consumo de azar.

## Fase 5.1 - Validación y resolución de acciones de combate

| Módulo | Responsabilidad |
| --- | --- |
| `js/systems/combat-geometry.mjs` | Consultas del tablero y búsqueda de rutas normales, con santuarios y enlaces. |
| `js/systems/combat-targeting.mjs` | Validación base, restricciones enemigas y objetivos de reliquias. |
| `js/systems/combat-action-cost.mjs` | Preparación y gasto de FV/acciones, sobreesfuerzo y reservas de reliquias. |
| `js/systems/combat-action-resolution.mjs` | Secuencia de validación, gasto, despacho de acción, efectos posteriores, guardado y actualización. |
| `js/systems/combat-actions.mjs` | Punto de entrada de los cuatro módulos anteriores. |

Las consultas del tablero leen la campaña vigente a través de un getter.
La búsqueda de rutas preserva el orden de exploración, las diagonales,
la ocupación y el coste extra de atravesar un santuario, separado de la
distancia física. Las reglas reciben dependencias por parámetro, sin
acceder al DOM ni al almacenamiento del navegador.

La resolución base conserva el orden histórico: comprobar objetivo,
preparar y gastar recursos, despachar la acción, aplicar sus consecuencias,
comprobar el resultado y guardar/actualizar o delegar al ciclo de turno.
Los callbacks de habilidades siguen en el motor heredado; su extracción
por clase, así como las capas especializadas de validación, gasto y
ejecución, corresponden a las siguientes entregas. No se han impuesto
reglas nuevas ni normalizado los valores históricos de retorno.

### Verificación

- 20 pruebas unitarias nuevas para geometría, requisitos, gasto,
  resolución, restricciones enemigas y restauración de contextos.
- Una prueba de equivalencia adicional ejecutada en la fase 4.6 y en
  la 5.1: 37 entradas de objetivos/acciones/estados, 26 tiradas y
  huellas SHA-256 idénticas del recorrido, azar y registros de guardado.
- 184 pruebas unitarias y de integración aprobadas.
- Regresiones históricas y equivalencias 3.1–3.5 conservadas.
- `game.mjs`: 3943 líneas; `pruebas.cjs`: 2066 líneas.
- La fase 4.6 pasó E2E en Windows según el registro del usuario.
  La fase 5.1 todavía requiere esa validación local; el entorno de
  desarrollo no dispone de Chromium de Playwright.

No se modifican intencionadamente reglas, balance, catálogos, formato
de guardado, estilo ni consumo de azar.


## Fase 5.2 - Habilidades y talentos de Aura

| Módulo | Responsabilidad |
| --- | --- |
| `js/systems/aura-rules.mjs` | Agotamiento, recálculo de auras del grupo, Potencia física, Ingenio y Recolector. |
| `js/systems/barbarian-techniques.mjs` | Ira, Furia, maniobras, Separación, contraataques y selección de rebotes. |
| `js/systems/barbarian-combat-talents.mjs` | Rangos de talento, Segundo aliento, recompensas de combate, disparos y ganchos físicos compartidos. |
| `js/systems/barbarian-mastery.mjs` | Himno, ejecuciones, Estampida, Torbellino y guardia. |
| `js/systems/enchanter-devices.mjs` | Minas, torretas, recarga y restricciones de dispositivos. |
| `js/systems/enchanter-projectiles.mjs` | Pulsos, explosivos, robot de reparación y torreta de hombro. |
| `js/systems/enchanter-gear.mjs` | Definitivas, exotraje, arpón, desmantelamiento y arrastre. |
| `js/systems/enchanter-enchantments.mjs` | Misil, encantamientos de arma, contexto de daño y bonificaciones de equipo. |
| `js/systems/enchanter-mastery.mjs` | Revestimiento, bengalas, forja y Sobremarcha. |
| `js/systems/aura-combat.mjs` | Exportaciones de las nueve fábricas. |

Las fábricas reciben el contexto privado de cada instancia del motor.
Los getters consultan las dependencias vigentes y los setters conservan
los contextos temporales con restauración en `finally` cuando corresponde.
No se importa DOM, almacenamiento ni servicios visuales desde los nuevos
módulos: en los dos flujos históricos de selección/ejecución que requieren
actualizar la pantalla se conservan callbacks de coordinación inyectados.
Las alias existentes y sus puntos de instalación siguen en el mismo orden,
sin añadir nuevas capas de redefinición. Se conservan las claves, los
nombres históricos de funciones, los catálogos y los datos de guardado.

**Alcance pendiente:** la coordinación común de gasto, turnos, reinicios de
encuentro, estadísticas y ejecución de acciones continúa en los sistemas
compartidos y en el motor heredado. Las funciones de compatibilidad delegan
en las fábricas. No se pretende haber eliminado aún la evaluación textual
de pruebas ni haber convertido todas las reglas de clase en funciones puras.

### Verificación

- 14 pruebas unitarias nuevas para agotamiento, restauración de contextos,
  pérdida de auras, Ira, talentos, disparos, guardia, dispositivos y
  Sobremarcha.
- Una prueba determinista nueva medida primero en la fase 5.1:
  97 entradas de objetivos/acciones/estados, 32 tiradas y hashes de estado,
  de azar y de los registros de guardado idénticos en la fase 5.2.
- 199 pruebas unitarias y de integración aprobadas.
- Regresiones históricas, catálogos y huellas 3.1–3.5 conservados.
- `game.mjs`: 3291 líneas (652 menos); `pruebas.cjs`: 2066 líneas.
- E2E pendiente de comprobar en Windows: los ejecutables Chromium de
  Playwright y del sistema no están disponibles en este entorno.

No se modifican intencionadamente las reglas, el balance, los catálogos,
el formato de guardado, el estilo ni el consumo de azar.


## Fase 5.3 - Habilidades y talentos de Radiancia

| Módulo | Responsabilidad |
| --- | --- |
| `js/systems/radiance-techniques.mjs` | Ejecución de habilidades, definitivas, transformaciones, descripciones y validación específica. |
| `js/systems/radiance-mastery.mjs` | Maestría, sufrimiento, talentos, Purificación, sacrificio y sobreesfuerzo. |
| `js/systems/radiance-herbal.mjs` | Vínculo, mantenimiento, Fotosíntesis, curación de Herbal, Última flor y Territorio salvaje. |
| `js/systems/radiance-control.mjs` | Furia, desplazamiento de Enredadera y Zarza ardiente. |
| `js/systems/radiance-combat.mjs` | Exportaciones de las cuatro fábricas. |

Se generaliza el contexto de la fase 5.2 a `combatClassContext` por
instancia. Se conectan los métodos extraídos de Aura y Radiancia
directamente mediante bindings mutables para conservar las referencias
históricas, sus reasignaciones y el adaptador de pruebas. Los 157
reenvíos de Aura ya no hacen una llamada intermedia; las capas ya
existentes siguen instalándose en sus posiciones originales.
No se añaden dependencias externas ni redefiniciones.

Se preservan la clave interna `aruspice`, las claves de habilidades y
talentos y sus datos de persistencia. Los módulos no acceden directamente
al DOM ni al almacenamiento. La validación común, el ciclo base de turnos,
la resolución de daño compartido y los efectos periódicos permanecen en
sus sistemas correspondientes. El motor conserva las capas históricas
de coordinación y las reglas de las clases todavía pendientes.

### Verificación

- 18 pruebas unitarias nuevas para maestría, sufrimiento, transformación,
  Enredadera, Zarza ardiente, Herbal, Purificación y sobreesfuerzo.
- Una prueba determinista de la API medida primero en la fase 5.2:
  87 entradas de objetivos/acciones/estados, 27 tiradas y hashes de estado,
  de azar y de los registros de guardado idénticos en la fase 5.3.
- 218 pruebas unitarias y de integración aprobadas.
- Regresiones históricas, catálogos y huellas de equivalencia 3.1–3.5
  conservados, al igual que las pruebas deterministas de 5.1 y 5.2.
- `game.mjs`: 3183 líneas (108 menos); `pruebas.cjs`: 2066 líneas.
- El usuario confirmó en Windows 199 pruebas y el recorrido E2E de la
  fase 5.2. E2E de 5.3 pendiente: Chromium de Playwright no está instalado
  en el entorno de desarrollo.

No se modifican intencionadamente las reglas, balance, catálogos,
formato de guardado, estilo ni consumo de azar.

## Fase 5.4 - Habilidades y talentos de Barión

| Módulo | Responsabilidad |
| --- | --- |
| `js/systems/baryon-rules.mjs` | Especializaciones, riesgo caótico, invocación fallida y operaciones comunes. |
| `js/systems/baryon-fire.mjs` | Fuego, quemaduras, Ignición y detonación. |
| `js/systems/baryon-air.mjs` | Aire, Corte de viento, zonas, vínculos y atontamiento. |
| `js/systems/baryon-water.mjs` | Agua, alcance cuerpo a cuerpo, cabezas de Hidra y géiseres. |
| `js/systems/baryon-earth.mjs` | Tierra, guardia, represalia, control y resistencia. |
| `js/systems/baryon-wild.mjs` | Salvaje, munición, toxinas, corrosión y arañas. |
| `js/systems/baryon-normality.mjs` | Normalidad, supresión, erosión de Voluntad y reglas de magia enemiga. |
| `js/systems/baryon-distortion.mjs` | Disformidad, marcas, corrupción, mutaciones e invocaciones. |
| `js/systems/baryon-familiars.mjs` | Movimiento, acciones, mantenimiento, familiares, dragón y pasivas. |
| `js/systems/baryon-tempest.mjs` | Tempestad, Confluencia elemental y aliento de dragón. |
| `js/systems/baryon-combat.mjs` | Exportaciones de las diez fábricas. |

Las fábricas reciben el contexto vigente del motor; las capas históricas
se instalan en el orden original y capturan su delegado anterior.
No se añaden capas ni dependencias de ejecución. Las reglas compartidas,
tablas históricas, selección de interfaz, persistencia y coordinación
de los turnos permanecen donde estaban. Los sistemas no acceden al DOM
ni al almacenamiento directamente; las acciones de familiar notifican
la reproducción mediante un callback.

### Verificación

- Diez pruebas unitarias nuevas para las reglas de Barión.
- Siete escenarios deterministas de la API, capturados en 5.3 antes de la
  extracción: 334 entradas de objetivos/acciones/estados, 168 tiradas,
  huellas de estado, azar y registros de guardado idénticas. Incluyen
  familiares de las siete escuelas y habilidades estándar de seis.
- 235 pruebas unitarias y de integración aprobadas.
- Regresiones históricas, catálogos y equivalencias anteriores conservados,
  incluidos 72 encuentros, 30 técnicas, Legión, cabezas y oso.
- `game.mjs`: 3152 líneas (31 menos); `pruebas.cjs`: 2066 líneas.
- Recorrido E2E pendiente de comprobar en Windows: Playwright está
  disponible en el entorno de desarrollo, pero Chromium no está instalado.

No se modifican intencionadamente las reglas, balance, catálogos, formato
de guardado, estilo ni consumo de azar.

## Fase 5.5 - Habilidades y talentos de Éter

| Módulo | Responsabilidad |
| --- | --- |
| `js/systems/ether-techniques.mjs` | Validación, resolución de técnicas, Proyectil gemelo y mantenimiento de invocaciones. |
| `js/systems/ether-protection.mjs` | Escudos, rotura, Preservación y daño periódico etéreo. |
| `js/systems/ether-resonance.mjs` | Marcas por lanzador y orden de las represalias. |
| `js/systems/ether-necromancy.mjs` | Cadáveres, esqueletos, muros y posesión. |
| `js/systems/ether-spectral.mjs` | Senda espectral, Aparición, movimiento, miedo y Materialización. |
| `js/systems/ether-mastery.mjs` | Maestría, reflejo, sobreesfuerzo y deuda de acciones. |
| `js/systems/ether-rites.mjs` | Santuario, Osamenta, protección temporal y Sacrificio final. |
| `js/systems/ether-combat.mjs` | Exportaciones de las siete fábricas. |

Se conserva la clave interna `evocador`, los catálogos y las claves de
persistencia. Las fábricas reciben el contexto vigente del motor y sus
capas se conectan en el orden histórico. Las reglas compartidas de coste,
daño, estados periódicos, selección de objetivos y coordinación de
turnos no se trasladan indiscriminadamente al dominio de Éter.
No se añaden capas ni dependencias de ejecución.

### Verificación

- Doce pruebas unitarias nuevas; 250 pruebas unitarias y de integración
  aprobadas sobre la base de 5.4.
- Regresiones históricas, catálogos y huellas de equivalencia anteriores
  conservados (`node pruebas.cjs`).
- Tres escenarios deterministas de la API medidos antes de la extracción:
  114 entradas de objetivos/acciones/estados, 77 tiradas y huellas
  idénticas de estados, azar y registros de guardado.
- `game.mjs`: 3019 líneas (133 menos); `pruebas.cjs`: 2066 líneas.
- Los módulos no acceden directamente al DOM ni al almacenamiento.
- Validación local sobre la base de la fase 5.4. La integración con los
  cambios posteriores de interfaz debe validarse en el repositorio actualizado.
- E2E pendiente en Windows: el ejecutable Chromium de Playwright no está
  disponible en el entorno de desarrollo.

No se modifican intencionadamente reglas, balance, catálogos, formato
de guardado, estilo ni consumo de azar.

## Fase 5.6 - Habilidades y talentos de Arcano

| Módulo | Responsabilidad |
| --- | --- |
| `js/systems/arcane-rules.mjs` | Talentos, costes especiales, disponibilidad y objetivos. |
| `js/systems/arcane-projectiles.mjs` | Ráfaga, munición incrustada y recuperación. |
| `js/systems/arcane-offense.mjs` | Daño arcano, críticos, Destino, contacto y vampirismo. |
| `js/systems/arcane-control.mjs` | Empujes, Ralentizar, zonas temporales, reflejos y control enemigo. |
| `js/systems/arcane-techniques.mjs` | Resolución de técnicas y selección encadenada de Omnipresencia. |
| `js/systems/arcane-turns.mjs` | Inicio y fin de turno, renovación de estados y encuentro. |
| `js/systems/arcane-mastery.mjs` | Desvanecimiento, recuperación, alcance y ceguera total. |
| `js/systems/arcane-stars.mjs` | Maestría, Lluvia de estrellas y restricciones de acción iniciales. |
| `js/systems/arcane-combat.mjs` | Exportaciones de las ocho fábricas. |

Se han trasladado 41 funciones y 29 capas históricas, conservando el
orden de conexión. El daño arcano consulta el delegado vigente para
respetar también el envoltorio de reliquias. El motor conserva las
selecciones de interfaz, el contexto de sesión y los puentes con las
reglas compartidas y Eco. Los módulos no acceden directamente al DOM
ni al almacenamiento. No se modifican intencionadamente reglas,
balance, catálogos, formato de guardado, estilo ni consumo de azar.

### Verificación

- Diecisiete pruebas unitarias nuevas de Arcano.
- Cinco escenarios deterministas capturados en 5.5 antes de la extracción:
  Desintegrar, Corte de vacío, Recolectar, Teletransporte y Reflejo.
  137 entradas de objetivos/acciones/estados, 88 tiradas y huellas
  idénticas de estados, azar y registros de guardado.
- 280 pruebas unitarias y de integración aprobadas sobre la versión
  actualizada entregada por el usuario; regresiones históricas superadas.
- `game.mjs`: 3010 líneas (9 menos); `pruebas.cjs`: 2066 líneas.
- E2E de 5.5 confirmado por el usuario con las 258 pruebas de su repositorio.
  E2E de 5.6 pendiente de ejecutar en Windows: Chromium de Playwright
  no está instalado y el ejecutable de sistema tampoco está disponible.

## Fase 5.7 - Habilidades y talentos de Eco

| Módulo | Responsabilidad |
| --- | --- |
| `js/systems/echo-borrowing.mjs` | Consulta del vínculo, rangos prestados, restauración de clase y talentos, selección de técnicas. |
| `js/systems/echo-links.mjs` | Vínculo, Alter ego, Disociación, pulsos y Adaptación. |
| `js/systems/echo-mastery.mjs` | Recuperación de FV, Persistencia, Concentración y estrellas de Adaptación. |
| `js/systems/echo-imitation.mjs` | Apariencia, intercambio de objetivo y ocultación. |
| `js/systems/echo-reactions.mjs` | Enlace, Represalia y Resonancia. |
| `js/systems/echo-actions.mjs` | Resolución de técnicas copiadas, Imitar y coordinación del contexto de acción. |
| `js/systems/echo-turns.mjs` | Inicio, fin, reinicio de encuentro y comprobación de vínculos. |
| `js/systems/echo-combat.mjs` | Exportaciones de las siete fábricas. |

Se han trasladado 30 funciones y 16 capas históricas manteniendo el
orden de conexión. El contexto temporal de préstamo, de daño y de
Resonancia permanece en la instancia del motor, con accesores vivos.
Se conserva la restauración de clase y talentos en caso de excepción.
No se añaden dependencias de ejecución ni se cambian intencionadamente
las reglas, el balance, los catálogos, el guardado o la interfaz.
Los sistemas compartidos de estadísticas, daño y acciones conservan sus
responsabilidades anteriores.

### Verificación

- 15 pruebas unitarias nuevas de Eco.
- Tres equivalencias capturadas antes de la extracción: Alter ego,
  Adaptación con Recolectar prestado e Imitar con ataque imitado.
  137 entradas de acciones, objetivos y estados; 63 tiradas.
  Huellas de estado, azar y guardados idénticas a 5.6.
- 298 pruebas unitarias y de integración aprobadas; regresiones
  históricas superadas.
- `game.mjs`: 2899 líneas (111 menos); `pruebas.cjs`: 2066 líneas.
- E2E pendiente de comprobar en Windows: Playwright no tiene el
  ejecutable Chromium y el navegador del sistema no arranca.

## Fase 6.1 - Consolidación del ciclo de turnos

`js/systems/combat-turns.mjs` pasa a ser el único dueño del orden de
las etapas de inicio y fin de turno y de la ronda enemiga heredada.
`createTurnCycle(hooks)` compone 19 etapas de inicio, 8 de fin y 2 de
ronda enemiga, además de sus tres operaciones base. Las reglas de
clase permanecen en sus respectivos módulos. Cada etapa recibe
explícitamente su continuación en lugar de consultar la función de la
siguiente clase mediante el contexto del motor.

La composición conserva las operaciones que ocurren antes y después
del turno base, los retornos tempranos, el valor de retorno y los
bloques `finally`. No se convierte la cadena en una lista plana porque
algunas etapas deben impedir el avance o realizar una operación después
del retorno. Por ejemplo, Sobremarcha consulta Adaptación antes de que
Eco caduque el vínculo; los familiares comprueban la victoria antes
de avanzar; las reliquias de inicio se activan al regresar.

`createTurnHooks` recibe las dependencias de las tres etapas que todavía
estaban en `game.mjs` (inicio y fin con reliquias y salida de
Excavar). Se eliminan 26 accesores de enlace entre etapas del contexto.
El ciclo de iniciativa, el reinicio de encuentros, el orden de guardado y
las políticas de presentación no se modifican. La conexión con la fase
enemiga moderna sigue usando `advance51`, sin forzar la ruta heredada.

### Verificación

- 11 pruebas unitarias nuevas para el orden de composición, retornos
  tempranos, restauración de fase enemiga, familiares, Sobremarcha,
  reloj de arena y salida de bajo tierra.
- Una prueba de equivalencia de un grupo mixto de Bárbaro, Místico y
  Arcanista capturada antes de extraer las etapas: 12 instantáneas de
  antes/después de turno, 40 tiradas y huellas idénticas de estados,
  azar, guardados y orden de actores.
- 310 pruebas unitarias y de integración aprobadas; las regresiones
  históricas conservan sus equivalencias.
- `game.mjs`: 2866 líneas (33 menos); `pruebas.cjs`: 2066 líneas.
- E2E pendiente de comprobar en Windows: Playwright no tiene el
  ejecutable Chromium y el navegador del sistema no arranca.

## Fase 6.2 - Inicialización de encuentros e iniciativa

`js/systems/combat-encounter.mjs` centraliza la preparación de los
encuentros. `createEncounterSystem` sustituye las diez redefiniciones
de `newEncounter` por una secuencia explícita: identificador y
reliquias, Eco, Arcano, maestría y técnicas de Éter, Tempestad,
Deformidad, Normalidad, Salvaje, munición, reinicio base,
posiciones, enemigos, iniciativa y primer turno. Los ocho reinicios
de clase conservan su responsabilidad en los módulos correspondientes,
sin recibir una continuación ni redefinir el motor.

`createEncounterEnemies` reúne generación, aprendizaje de repertorios,
maestría inicial, familiares de enemigos y sus tiradas de iniciativa,
incluidas las operaciones compartidas con invocaciones y migraciones.
Delega las reglas ya extraídas a los módulos de generación,
estadísticas, repertorios y turnos. Las dependencias consultan la
partida vigente en cada llamada. Se conservan las consultas repetidas
de estadísticas antes de asignar atributos, el orden de las
operaciones, las condiciones de generación y los campos persistidos.

### Verificación

- 11 pruebas unitarias nuevas para el orden de reinicio, datos
  persistentes, cinco mapas, contador de encuentros, iniciativa,
  familiares, maestrías enemigas y reinicios de clase.
- Una prueba de equivalencia capturada antes de la extracción:
  10 instantáneas de cinco mapas y 162 tiradas. Huellas idénticas de
  estado, azar, guardados y orden de actores.
- 322 pruebas unitarias y de integración aprobadas; regresiones
  históricas aprobadas con sus huellas conservadas. La prueba previa
  de movimiento usa una semilla fija, verificada también sobre 6.1,
  para evitar fallos dependientes de la iniciativa aleatoria.
- `game.mjs`: 2824 líneas (42 menos); `pruebas.cjs`: 2066 líneas;
  `combat-encounter.mjs`: 183 líneas.
- E2E pendiente de comprobar en Windows: el entorno de ejecución
  no dispone del ejecutable Chromium de Playwright.

No se modifican intencionadamente reglas, balance, catálogos,
formato de guardado ni probabilidades.

## Fase 6.3 - Resolución de encuentros y recompensas

`js/systems/combat-outcome.mjs` concentra la comprobación del
resultado de combate, la liberación de unidades sin dueño, el cierre
del encuentro, la progresión y la entrega de recompensas. Sustituye
siete redefiniciones de `check` por una secuencia explícita. Los seis
efectos de clase se sincronizan en el orden histórico: Aura, Eco,
Éter, Tempestad, Deformidad y Salvaje. Tras liberar parásitos,
invocaciones y vínculos de Herbal se decide el resultado, y después
se restauran los aliados transformados de Deformidad y los vínculos
de Eco en su orden original.

La derrota prevalece si ambos bandos han caído. Se conserva el
identificador de encuentro resuelto como protección frente a una
segunda entrega. En victoria normal o final se mantiene la subida
de nivel, oro, botín, bonificación de la Moneda del Mercenario,
evento de reliquias, elección de rasgos y guardado. Las tres marcas
históricas de práctica omiten botín y evento, pero mantienen la
progresión anterior. Las reglas de clase y los catálogos permanecen
en sus módulos correspondientes; las operaciones de recompensa y
progresión siguen delegadas a sus módulos originales.

### Verificación

- 12 pruebas unitarias nuevas para el orden de efectos, derrota,
  victoria final, las tres marcas de práctica, resultados repetidos,
  identificadores heredados, parásitos, invocaciones, Deformidad y Eco.
- Una prueba de equivalencia capturada antes de extraer el módulo:
  8 instantáneas de cuatro resultados, 20 tiradas; huellas idénticas
  de estado, azar y guardados.
- 335 pruebas unitarias y de integración aprobadas y regresiones
  históricas con sus huellas conservadas.
- `game.mjs`: 2789 líneas (35 menos); `pruebas.cjs`: 2066 líneas;
  `combat-outcome.mjs`: 97 líneas.
- E2E pendiente de comprobar en Windows: Playwright no dispone del
  ejecutable Chromium en el entorno de ejecución.

No se modifican intencionadamente reglas, balance, catálogos,
formato de guardado, probabilidades ni interfaz.

## Fase 6.4 - Operaciones auxiliares del combate enemigo

La IA de `enemy-ai.mjs` conserva la elección de técnicas, objetivos
y decisiones. Se extraen del motor las operaciones que utiliza al
ejecutarlas, separadas por responsabilidad:

| Módulo | Responsabilidad |
| --- | --- |
| `js/systems/enemy-units.mjs` | Filtros de unidades, posiciones de invocación, propiedad, creación y Guardián pétreo. |
| `js/systems/enemy-strikes.mjs` | Críticos, Aura, bonificaciones, impactos, contraataques, desgaste y efectos posteriores. |
| `js/systems/enemy-turn-effects.mjs` | Maestrías activas, mantenimiento, torretas, minas, desplazamientos y efectos de inicio de turno. |

Las tres fábricas reciben el contexto vivo de combate; no importan
el motor ni introducen dependencias circulares. Se eliminan 32
definiciones de operaciones de `game.mjs` y la redefinición de
`hit62` para atribuir el atacante a las reliquias. Esta atribución
conserva su restauración en `finally`, así como los dos
comportamientos históricos del dueño del escudo de Éter.
La casilla de la invocación, el orden de iniciativa, las consultas
de objetivos, las tiradas por misiles y las reparaciones mantienen
su secuencia original. Las conexiones de dependencias permanecen
en el motor mientras se refactoriza su composición.

### Verificación

- 13 pruebas unitarias nuevas para filtros de unidades,
  invocaciones, Guardián pétreo, críticos, agotamiento, impactos,
  restauración de contexto, detonaciones, maestrías y dispositivos.
- Nueva equivalencia capturada antes de extraer las operaciones:
  23 estados y 97 tiradas idénticos a 6.3, mediante
  `tests/regression/enemy-support-equivalence.cjs`.
- 348 pruebas unitarias y de integración aprobadas, junto con
  todas las regresiones históricas, incluida la fase 3.1
  (708 estados y 6411 tiradas).
- `game.mjs`: 2601 líneas (188 menos); `pruebas.cjs`: 2066 líneas.
- E2E pendiente de comprobar en Windows: el entorno no dispone
  del ejecutable Chromium de Playwright.

Se conservan las reglas, el balance, los catálogos, el formato
de guardado y la interfaz; no se introducen cambios intencionados
de jugabilidad.

## Fase 6.5 - Composición de sistemas y contextos de sesión

| Módulo | Responsabilidad |
| --- | --- |
| `js/systems/combat-class-composition.mjs` | Instanciar los 45 sistemas de clase, en su orden histórico, para cada motor. |
| `js/ui/view-context.mjs` | Proyectar las dependencias de combate que necesita la vista, manteniendo sus permisos de acceso. |

Los 114 accesos compartidos (105 de lectura y 9 de lectura/escritura)
reutilizan los descriptores de combate. No se leen valores durante
la composición, evitando referencias prematuras a constantes
del motor. La vista conserva las dependencias propias y no obtiene
permisos de escritura que no tuviera antes. Cada sesión conserva su
contexto y sus respectivas funciones: no se añade estado global.

Se mantienen las conexiones de las capas históricas en el motor,
así como las responsabilidades de los módulos de cada clase.
La fixture de la API real se comparte entre las pruebas de integración.

### Verificación

- Cuatro pruebas unitarias nuevas para permisos, referencias vivas,
  aislamiento y creación de los sistemas sin lecturas anticipadas.
- Una prueba de integración determinista, capturada antes de modificar
  el motor: 12 entradas, 31 tiradas y huellas idénticas a 6.4 de estado,
  azar y guardados, con dos partidas intercaladas, navegación y reapertura.
- 353 pruebas unitarias y de integración aprobadas, junto con todas
  las regresiones históricas de `pruebas.cjs`.
- `game.mjs`: 2452 líneas (149 menos); `pruebas.cjs`: 2066 líneas.
- E2E pendiente de comprobar en Windows: falta Chromium de Playwright
  en el entorno de verificación.

No se modifican intencionadamente reglas, balance, catálogos,
formato de guardado ni diseño visual.

## Fase 6.6 - Integración de reliquias en el combate

`js/systems/relic-combat.mjs` coordina los efectos de reliquias
durante la resolución: atribución del atacante, emisión de eventos,
críticos, descanso, alcance, munición y acciones del Núcleo y del Reloj.
Las reglas propias de cada reliquia permanecen en
`js/systems/relic-effects.mjs`; las validaciones y gastos respectivos
siguen en los módulos de objetivos y costes.

El nuevo módulo recibe el contexto vivo y una notificación de impacto
inyectada por la sesión, sin importar la interfaz. Cada instancia
conserva su atacante, contexto de ataque y protección contra reentradas.
Los tres se restauran con `finally` en los mismos puntos históricos,
incluida la eliminación de las marcas transitorias de crítico.
El motor conserva el orden de instalación de las capas existentes.

### Verificación

- Ocho pruebas unitarias nuevas para eventos, atribución, excepciones,
  críticos, pluma, núcleo, reloj, aislamiento y bonos de alcance y munición.
- Nueva equivalencia capturada antes de extraer las operaciones:
  13 entradas de estados y 1 tirada, con huellas idénticas a 6.5
  de estados, azar y guardados mediante
  `tests/regression/relic-combat-equivalence.cjs`.
- 361 pruebas unitarias y de integración aprobadas, junto con todas
  las regresiones históricas de `pruebas.cjs`.
- `game.mjs`: 2333 líneas (119 menos); `pruebas.cjs`: 2066 líneas.
- E2E pendiente de comprobar en Windows: falta Chromium de Playwright
  en el entorno de verificación.

No se modifican intencionadamente reglas, balance, catálogos,
formato de guardado ni diseño visual.

## Fase 6.7 - Composición de la resolución de acciones

| Módulo | Responsabilidad |
| --- | --- |
| `js/systems/combat-action-pipeline.mjs` | Componer las cinco cadenas de disponibilidad, objetivos, coste, acción avanzada y ejecución de casilla. |
| `js/systems/combat-action-layers.mjs` | Adaptar descanso, gel, arrojadizas, recogida de munición y reparación. |
| `js/systems/baryon-travel.mjs` | Validar y resolver Surf, excavación y salida bajo tierra. |

Las cinco cadenas se instalan una vez por sesión. Las tablas de capas
conservan el orden histórico desde la función base hasta las reliquias.
Las veinte referencias a predecesores que todavía necesitan algunos
módulos se conservan en la instancia de la composición. No se leen
dependencias de combate durante su construcción. El contexto sigue
consultando el estado vigente; los módulos no conocen el DOM.

La composición no elimina todavía las demás cadenas históricas como
`skillDef`, `skillDescription` y `pendingReserved`. Tampoco sustituye
la evaluación de código de las pruebas heredadas.

### Verificación

- Cuatro pruebas unitarias nuevas para composición diferida, aislamiento,
  orden de gasto, munición con acciones físicas y salida de excavación.
- Nueva equivalencia capturada antes de extraer las capas:
  31 entradas y 2 tiradas, con huellas idénticas a 6.6 de estados,
  azar y guardados, en `tests/regression/action-pipeline-equivalence.cjs`.
- 365 pruebas unitarias y de integración aprobadas, junto con las
  regresiones históricas de `pruebas.cjs`.
- `game.mjs`: 2199 líneas (134 menos); `pruebas.cjs`: 2066 líneas.
- E2E pendiente de comprobar en Windows: falta Chromium de Playwright
  en el entorno de verificación.

No se modifican intencionadamente reglas, balance, catálogos,
formato de guardado ni diseño visual.

## Fase 6.8 - Composición de definiciones y descripciones de habilidades

| Módulo | Responsabilidad |
| --- | --- |
| `js/systems/skill-text-pipeline.mjs` | Orden de las capas de definición (`skillDef`) y descripción (`skillDescription`) por sesión. |
| `js/systems/skill-definition-layers.mjs` | Definición base, formas, alcance, coste por rango, descanso, munición, escalado y restricciones de movimiento. |

Las 31 capas de definición y 24 de descripción se instalan de dentro
hacia fuera respetando su orden histórico. Las 17 referencias a
predecesores que todavía consultan los sistemas de clase pertenecen a
la instancia de la composición. Se conserva la consulta diferida de
las dependencias y no se modifica el catálogo ni la forma de los
resultados. Los datos y las reglas originales de clase permanecen en
sus módulos.

Quedan otras cadenas históricas, entre ellas `pendingReserved`,
`availableSkills` y `abilityRange`, además del adaptador de evaluación
de texto de las pruebas heredadas.

### Verificación

- Cinco pruebas unitarias nuevas para aislamiento, composición diferida,
  definición base, costes por rango, munición y escalado/movimiento.
- Equivalencia capturada antes de la extracción con 825 consultas
  de habilidades de las siete clases en rangos 1, 3 y 5 y estados
  de combate adicionales. Huellas idénticas a 6.7 de textos y estados,
  sin consumo de azar, en `tests/regression/skill-text-equivalence.cjs`.
- 370 pruebas unitarias y de integración aprobadas, junto con las
  regresiones históricas de `pruebas.cjs`.
- `game.mjs`: 2116 líneas (83 menos); `pruebas.cjs`: 2066 líneas.
- E2E pendiente de comprobar en Windows: falta Chromium de Playwright
  en el entorno de verificación.

No se modifican intencionadamente reglas, balance, catálogos,
formato de guardado ni diseño visual.

## Fase 7 - Descomposición definitiva del motor

Plan cerrado: 7.1 reglas de personajes; 7.2 consultas de combate;
7.3 operaciones de combate; 7.4 sesión, campañas y presentación;
7.5 composición de contextos y API. El objetivo es que `game.mjs`
sea un punto de composición, sin trasladar un monolito a otro archivo.
La modernización completa de pruebas corresponde a la fase 8.

### Fase 7.1 - Aprendizaje, talentos y equipamiento

| Módulo | Responsabilidad |
| --- | --- |
| `js/systems/character-learning.mjs` | Repertorio, rangos, reserva de habilidades, requisitos, recorte de aprendizaje y coste de FV. |
| `js/systems/character-talents.mjs` | Familias, selección de talentos y composición de especializaciones. |
| `js/systems/character-equipment.mjs` | Clase, fuerza, manos, stock, normalización, costes históricos y potencia de armas. |

Las comprobaciones de talentos y especializaciones se componen una
vez por sesión en el orden histórico. Las reglas reciben dependencias
vivas del contexto sin conocer el DOM. La tabla de costes históricos
conserva sus referencias a los catálogos de la sesión para la
migración y validación de partidas. Las operaciones de actualización
de atributos y presentación que necesitan guardado y refresco siguen
coordinadas por el motor; no se modifica ese flujo en esta entrega.

#### Verificación

- Seis pruebas unitarias nuevas para rangos gratuitos, reserva y
  recorte, definitivas, composición diferida, requisitos de equipo,
  existencia en tienda y costes históricos.
- 150 casos de las siete clases en niveles 1, 5 y 10, con
  distintas especializaciones de Barión. Huella idéntica a 6.8
  y ninguna tirada mediante `tests/regression/character-rules-equivalence.cjs`.
- 376 pruebas unitarias y de integración aprobadas, junto con
  todas las regresiones históricas de `pruebas.cjs`.
- `game.mjs`: 2059 líneas (57 menos); `pruebas.cjs`: 2066 líneas.
- E2E pendiente de comprobar en Windows: falta Chromium de Playwright
  en el entorno de verificación.

No se modifican intencionadamente reglas, balance, catálogos,
formato de guardado ni diseño visual.

### Fase 7.2 - Consultas de combate

| Módulo | Responsabilidad |
| --- | --- |
| `js/systems/combat-query-layers.mjs` | Consultas base de disponibilidad, alcance, previsión de alcance, rutas, movilidad y alcance enemigos, objetivos y acciones reservadas. |
| `js/systems/combat-query-pipeline.mjs` | Composición por sesión de las siete cadenas de consultas en orden histórico; conserva los delegados usados por las reglas de clase. |

Se mantienen el orden de los filtros de objetivos y de las rutas,
las prioridades de las invocaciones, las restricciones de los estados,
los costes históricos y las dependencias de la partida vigente.
Se reutilizan las reglas geométricas y de selección de la IA existentes.
El motor solo conecta las consultas al contexto de cada sesión.

#### Verificación

- Seis pruebas unitarias nuevas para repertorio, alcance, rutas,
  prioridades de objetivos, acciones reservadas y composición por sesión.
- 63 escenarios de las siete clases, con distintos estados y
  especializaciones: huella idéntica a 7.1, sin consumo de azar.
- 382 pruebas unitarias y de integración aprobadas y regresiones
  históricas de `pruebas.cjs` conservadas.
- `game.mjs`: 1992 líneas (67 menos); `pruebas.cjs`: 2066 líneas.
- E2E pendiente de comprobar en Windows: falta Chromium de Playwright
  en el entorno de verificación.

No se modifican intencionadamente reglas, balance, catálogos,
formato de guardado ni diseño visual.

### Fase 7.3 - Operaciones de combate

| Módulo | Responsabilidad |
| --- | --- |
| `js/systems/combat-personal-actions.mjs` | Operaciones base de descanso, reparación, recogida y cálculo de los lotes de munición; recibe el estado y los efectos de sesión por contexto. |
| `js/systems/combat-action-resolution.mjs` | Despacho base de acciones avanzadas que no tienen una capa especializada; las capas de clase, viaje y reliquias lo envuelven por delegación. |

`game.mjs` mantiene los puntos de extensión que usan las capas de clase,
Arcano, Eco y reliquias. `advancedAct` entrega el caso base extraído a la
tubería antes de componer esos delegados, por lo que cada capa puede interceptar
la acción y delegar en el comportamiento base. Las operaciones personales no
conocen la interfaz; el guardado y el refresco se reciben como efectos. Se
conservan los costes, efectos, registro, selección, guardado y refresco previos.

La prueba de composición fija la delegación avanzada por las capas históricas.
La prueba de resolución cubre el daño, la curación y la recuperación de FV de
Drenar. Las regresiones heredadas conservan sus huellas y la suite llega a
387 pruebas unitarias y de integración aprobadas.

### Fase 7.4 - Sesión, campañas y presentación

`js/ui/session-presentation.mjs` coordina la navegación entre el Archivo,
la creación de campañas, el creador y el refugio, y conecta el montaje de
la navegación global. Recibe el estado y los efectos de sesión mediante
funciones inyectadas; no importa `game.mjs` ni conserva estado global.
`js/game.mjs` mantiene los contratos de `setup`, `render`, guardado y
acciones de campaña, y prepara las opciones del creador a partir de sus
dependencias vigentes. El guardado, la validación y la inicialización de
partidas siguen en sus sistemas existentes; los componentes visuales
conservan su presentación en `navigation.mjs` y `library.mjs`.

La prueba específica verifica la creación, apertura e importación de
campañas, el reinicio de la vista y el aislamiento entre controladores.
La fase no cambia la API pública de `createGame` ni `startApp`, y deja
intacto el contexto de composición de combate. El límite documentado de
líneas de `game.mjs` se actualizará tras integrar la fase 7.5.

### Fase 7.5 - Composición del contexto de combate y API de sesión

| Módulo | Responsabilidad |
| --- | --- |
| `js/systems/combat-context.mjs` | Proyección diferida de 313 dependencias estables de las capas de clase y las tuberías, conservando los accesores vivos y sus permisos. |
| `js/systems/game-session-api.mjs` | Contrato público congelado de la sesión, instantáneas aisladas, selección y guardas de fase y coordenadas. |

El contexto se construye sin leer prematuramente los módulos que lo
reciben. Los enlaces reemplazables y el estado mutable permanecen
como accesores explícitos. Las operaciones y las prioridades de las
capas se conservan; los nombres heredados siguen disponibles para
las pruebas que todavía evalúan el cuerpo del motor.
La composición no depende del DOM. `createGame` y `startApp`
mantienen sus firmas y la API mantiene sus nueve operaciones.

#### Verificación sobre el ZIP base de 7.3

- Ocho pruebas unitarias nuevas para proyección diferida, permisos,
  aislamiento, duplicados, contrato y guardas de la API.
- 542 propiedades con idénticos nombres, tipos y permisos de acceso
  respecto a la base, verificadas con SHA-256. El orden interno de
  enumeración cambia; ningún contrato público depende de él.
- 395 pruebas unitarias y de integración aprobadas y regresiones
  históricas de `pruebas.cjs` conservadas.
- `game.mjs`: 1677 líneas (315 menos que las 1992 físicas del ZIP);
  `pruebas.cjs`: 2066 líneas. El techo documentado en el ZIP era
  1814; el nuevo resultado también está por debajo de ese techo.
- E2E pendiente de comprobar en Windows: falta Chromium de Playwright
  en el entorno de verificación.
- Pendiente de validar nuevamente tras integrar 7.4.

No se modifican intencionadamente reglas, balance, catálogos,
formato de guardado ni diseño visual.

## Fase 8.1 - Pruebas independientes de catálogos y datos

`tests/unit/catalog-data.test.mjs` importa los módulos de datos y los
constructores de catálogos directamente. Absorbe las comprobaciones
estáticas de `catalogCounts`, `catalogosModulares22` y
`equipamientoCatalogs23`, junto con las huellas de habilidades y
repertorios enemigos, los hashes y verificaciones de pureza de los
generadores de equipo, y la validación de los archivos de retratos.
Conserva las cantidades, valores, orden, índices, casos históricos con
`attrs: undefined` y hashes existentes.

Las cuentas de repertorio de personaje y talentos permanecen en la
prueba heredada porque llaman reglas; también permanecen las consultas
de familia/ajuste de arma, el cálculo y reposición de munición, y las
pruebas de migración, guardado y equivalencia. Se eliminan del arranque
de `pruebas.cjs` las comparaciones estáticas duplicadas y los generadores
se verifican desde la nueva suite sin evaluar `game.mjs`.

La nueva suite contiene seis pruebas independientes. `pruebas.cjs` pasa
de 2066 a 1779 líneas, una reducción de 287 líneas; no se cambia aquí su
techo documentado, pendiente de integrar la fase 8.2.

## Fase 8.2 - Pruebas directas de las reglas de personaje

Se trasladan las pruebas de fórmulas base, aprendizaje, requisitos y
disponibilidad de talentos, aislamiento de Salvaje y las equivalencias
de atributos, estadísticas y equipamiento a
`tests/integration/character-model.test.mjs`. Su modelo utiliza fábricas
reales de los sistemas de clase y de personaje, sin DOM ni evaluación
del texto de `game.mjs`. Los metadatos de aprendizaje se comparten
mediante `js/data/character-rule-definitions.mjs`; no se duplican fórmulas.
Las comprobaciones de migración, importación y daño de Salvaje permanecen
en la batería heredada, para las correspondientes fases de persistencia
y combate. La equivalencia de 7.1 se ejecuta ahora en la suite de Node,
no en `pruebas.cjs`.

### Verificación de 8.2 (aislada, sobre 7.4/7.5)

- 567 fichas de 2.7 y 150 escenarios de 7.1 con sus SHA-256 originales.
- 404 pruebas unitarias/de integración aprobadas, incluidas 6 trasladadas.
- Regresiones heredadas restantes aprobadas.
- E2E pendiente de ejecución local: Chromium de este entorno no estaba disponible.
- `game.mjs`: 1643 a 1615 líneas; `pruebas.cjs`: 2066 a 1916 líneas.
  Estos valores corresponden a 8.2 aislada; la integración con 8.1
  puede reducir adicionalmente el segundo archivo.
- Sin cambios intencionados de balance, reglas ni esquema de guardado.

## Fase 8.4 - Pruebas directas de persistencia y progresión

`tests/unit/persistence-progression.test.mjs` importa los módulos reales
de inicialización de guardado, perfiles enemigos, progresión, libros,
rasgos, reliquias y recompensas. Se trasladan íntegramente las
comprobaciones de `nombres64` y el bloque de progresión directa de las
siete clases que estaba dentro de `progresionIntegrada28`; conservan la
idempotencia de nombres, sus etiquetas históricas, los puntos y el
atributo asignado. `tests/unit/save-migrations.test.mjs` recibe también
la migración directa de equipo 2.3, incluidos los costes históricos de
arma, armadura y mano secundaria, el equipo válido alternativo, su
idempotencia y el nombre del escudo. Las pruebas nuevas ejercitan además
consumo de libros, elecciones de rasgo, restricciones de reliquias y
recompensa idempotente.

Se mantienen temporalmente en `pruebas.cjs` los recorridos de
`compatibilidadEquipamiento23`, `migracionFisica`, `guardarRadiancia`,
`progresion65` y el resto de `progresionIntegrada28`: combinan arranque,
`initState`/`validImport`, estado global y resolución de encuentros, y no
se pueden reproducir completos importando un único dueño de persistencia
sin intervenir en `game.mjs` o cruzar el trabajo de combate de 8.3. La
prueba `tests/regression/persistence-equivalence.cjs` y su entrada en el
ejecutor siguen intactas: conserva 1522 estados, 692 llamadas aleatorias
y los hashes originales de estado y azar.

La migración elimina 73 líneas de `pruebas.cjs` (1629 a 1556 en este
árbol). No se actualizan aquí los límites globales de archivo; quedan
pendientes de integrar 8.3 y 8.4.

## Fase 8.3 - Regresiones de combate sobre sesiones reales

Se migran 16 bloques de combate de `pruebas.cjs` y ocho equivalencias
de `tests/regression/` a tres suites de integración que importan
`createGame`: acciones, enemigos y equivalencias. Las afirmaciones,
semillas, conteos y huellas históricas permanecen intactos. Cada caso
crea una sesión aislada y restaura `Math.random`.

El acceso interno de integración se solicita explícitamente mediante
un símbolo privado en la plataforma. Los accesores vivos del contexto
permiten preparar estados y sustituir efectos externos para las pruebas
históricas, sin añadir métodos al contrato público congelado. Es un
puente transitorio: cuando se pueda usar un módulo de dominio directamente,
preferir ese módulo a extender el acceso interno. La reserva física se
extrae a `combat-action-cost.mjs`, conservando las marcas de Berserker.

- 24 regresiones migradas; tres pruebas nuevas de reserva y aislamiento.
- 431 pruebas de módulos aprobadas en la base 8.2 + 8.3 aislada.
- Regresiones restantes de `pruebas.cjs` y hashes históricos aprobados.
- `game.mjs`: 1615 → 1606 líneas; `pruebas.cjs`: 919 líneas retiradas.
- E2E pendiente de comprobar en Windows: falta el ejecutable de Chromium
  para Playwright en el entorno de verificación.
- Las cifras de los archivos heredados y sus techos finales se consolidan
  al integrar el trabajo paralelo 8.4.

No se cambian intencionadamente reglas, balance, catálogos, guardados ni
diseño visual.

## Fase 9.1 - Estado de sesión y contextos por responsabilidad

`js/systems/session-state.mjs` crea un contenedor mutable nuevo por cada
`createGame`. Centraliza el estado de campaña, la navegación y selección,
el borrador y los valores transitorios que conectan las capas del motor.
Los valores anidados que empiezan cada sesión (borrador, selector de equipo
y dirección de Arcano) también se crean dentro de la fábrica, sin compartir
referencias entre instancias.

La fábrica proyecta ese contenedor en contextos de combate, daño, IA,
persistencia, jugador, efectos periódicos y presentación. Cada proyección
expone solo sus campos y conserva el permiso de escritura que tenía su
consumidor; los getters siguen consultando el valor vigente después de
cambiar o cargar una partida. `save-validation.mjs` recibe el contexto de
persistencia. La presentación recibe el contexto de sesión y deja de
conectar manualmente una pareja de getters/setters por cada campo.

`createGame` y `startApp` conservan su API pública. La fase no extrae ni
modifica reglas: las capas de combate siguen conectadas en su orden
histórico y consultan los mismos valores mutables de la instancia.
`tests/unit/session-state.test.mjs` fija aislamiento, proyecciones y
permisos; las pruebas de presentación y la equivalencia de dos sesiones
verifican cambios de campaña y actualización de contextos.

`js/game.mjs` baja de 1606 a 1548 líneas físicas (58 menos). El techo de
ese archivo queda actualizado en `AGENTS.md`.

## Fase 8.5 - Cierre de la modernización de pruebas

Las pruebas restantes de `pruebas.cjs` pasan a suites que importan
los módulos reales:

| Suite | Cobertura |
| --- | --- |
| `tests/unit/legacy-domain-regression.test.mjs` | Repertorios sin nuevos sorteos, recompensas, propiedad, rasgos, drenaje y progresión de nivel 1 a 100. |
| `tests/integration/character-campaign-regression.test.mjs` | Repertorio por clase, munición, colisión histórica de talentos, libros, reliquias y progresión en campañas. |
| `tests/integration/campaign-persistence-regression.test.mjs` | Costes históricos, reserva física, Radiancia y equivalencia completa de persistencia. |

Cada regresión integrada crea una sesión nueva con almacenamiento y
plataforma de prueba. Se mantienen los escenarios, las aserciones y
las huellas históricas. El acceso interno de integración continúa
siendo un puente transitorio (no es parte de la API pública); permite
preparar escenarios complejos y acceder a las operaciones reales.

Se elimina la evaluación del motor como texto, el adaptador
`engine-source.cjs`, tres cargadores y verificadores sin consumidores,
el antiguo archivo de equivalencia de persistencia y los marcadores
de extracción en `game.mjs`. La prueba de equivalencia sigue
ejecutándose, ahora como módulo de integración.

`node pruebas.cjs` se conserva como lanzador portátil de todas las
pruebas unitarias y de integración. Ejecutar este comando o la suite
directa es equivalente; no es necesario repetir los dos por separado.

### Verificación

- 12 regresiones trasladadas; 453 pruebas unitarias y de integración
  aprobadas en la base integrada de 8.1 a 8.5.
- Equivalencia 3.5: 1522 estados y 692 tiradas; hashes originales
  de estados y azar conservados. Las demás equivalencias también pasan.
- `pruebas.cjs`: 637 → 18 líneas (619 menos).
- `js/game.mjs`: 1606 líneas, mismo tamaño que la base.
- Solo `js/game.mjs` supera las 1000 líneas de código propio;
  se actualiza el techo de AGENTS.md a 1606.
- E2E no ejecutado hasta el final en el entorno de verificación:
  Playwright no tiene el ejecutable de Chromium disponible.
  Pendiente ejecutar en Windows antes del commit.

El cambio no modifica intencionadamente reglas, balance, catálogos,
formato de guardado ni diseño visual.


## Fase 9.2 — Reglas y operaciones de combate restantes

- La resolución base del golpe del héroe reside en `combat-damage.mjs`.
- Las reservas de acciones y sus prioridades pertenecen a `combat-action-cost.mjs`;
  los requisitos base de habilidades, a `combat-targeting.mjs`.
- Consumibles, selección y reposición de munición, alcance y daño de arrojadizas
  y recuperación de taquiones se delegan a `combat-personal-actions.mjs`.
- El desplazamiento enemigo, hemorragia y turno automático de familiares
  se resuelven en geometría, efectos periódicos y turnos, respectivamente.
- Se conserva el orden de las capas de clase y se consultan las dependencias
  vigentes al ejecutar cada operación. La sesión mantiene adaptadores finos.
- Equivalencia nueva: 13 registros de estado, efectos y selección, sin tiradas,
  con huellas obtenidas de la base db2bc09 antes de aplicar la extracción.
- El archivo `game.mjs` pasa de 1606 a 1572 líneas físicas.
  La composición y el aislamiento de la sesión pertenecen a las otras fases.
- No se cambia intencionadamente el balance, los guardados, la API ni la interfaz.

## Fase 9.3 — Composición de los sistemas de combate y de interfaz

La composición por sesión se reparte en cuatro fábricas; las reglas
permanecen en sus respectivos módulos:

| Módulo | Responsabilidad |
| --- | --- |
| `js/systems/combat-pipeline-composition.mjs` | Crear las reliquias y las tuberías de textos, consultas y acciones en el orden histórico. |
| `js/systems/combat-support-composition.mjs` | Conectar curación, daño, efectos periódicos, estados, purga e IA a sus contextos. |
| `js/ui/character-view-composition.mjs` | Componer vistas de atributos, habilidades, talentos, equipo, navegación y eventos de personajes. |
| `js/ui/camp-view-composition.mjs` | Componer el refugio, grupo, tienda e inventario con las operaciones de campaña inyectadas. |

Las fábricas de dominio no importan la interfaz. Cada instancia crea sus
propias tuberías, servicios y vistas. Los accesos al estado, borrador,
almacenamiento y servicios visuales siguen siendo diferidos cuando lo
eran antes. No se reordenan las capas de reglas ni se modifica el azar.
El ciclo de turnos, la composición de clase y la API pública conservan
sus contratos; la preparación determinista y la consolidación final se
reservan para 9.4 y 9.5.

### Verificación

- Base integrada 9.1 + 9.2: 1514 líneas de `js/game.mjs`.
- Resultado: 1450 líneas (64 menos); se actualiza el techo de AGENTS.md.
- Cuatro pruebas nuevas: construcción sin lecturas anticipadas y
  aislamiento de reliquias, curación con contexto vigente, eventos del
  creador y compras sobre la campaña vigente.
- 468 pruebas unitarias y de integración aprobadas, incluidas las
  equivalencias históricas de estados, azar y guardados.
- El E2E se intentó ejecutar, pero el entorno no dispone de un Chromium
  utilizable. Pendiente comprobarlo en el entorno local antes del commit.

No se introducen cambios intencionados de reglas, balance, guardados,
diseño visual ni API pública.

## Fase 9.4 — Aleatoriedad por sesión y motor sin DOM

`createGame(platform)` usa `platform.random` cuando se inyecta una función,
`platform.randomSeed` cuando se proporciona una semilla textual o numérica,
y delega dinámicamente en `Math.random` en el modo heredado. La implementación
sembrada es una fuente de estado privado de cada instancia. No se serializa y
no cambia el formato de campaña.

La fuente llega a la generación de enemigos, repertorios, iniciativa y
familiares; a las reglas de riesgo de Barión; y a las selecciones de reliquias,
recompensas y rasgos. Las rutas conservan el orden de consumo aleatorio. Las
equivalencias históricas mantienen sus huellas de estado y tiradas.

La API `createGame` puede construirse y consultarse con una plataforma que no
tenga `document`, siempre que la sesión no monte ni invoque una vista. La capa
visual conserva su dependencia inyectada del documento cuando se monta la app.

### Verificación

- 472 pruebas unitarias y de integración aprobadas, con hashes históricos sin
  cambios; equivalencia 3.5 conserva 1522 estados y 692 tiradas.
- `py tests/e2e/expedition.py`, el verificador de límites y `git diff --check`
  aprobados.

## Fase 9.5 — Fachada pública y composición definitiva

La entrada `js/game.mjs` conserva `createGame(platform)` y
`startApp(services, platform)` y deja de contener reglas o vistas.
`game-session-api.mjs` mantiene intacto el contrato público y devuelve
instantáneas copiadas del estado.

| Módulo | Responsabilidad |
| --- | --- |
| `js/engine/create-game-session.mjs` | Composición del dominio de cada sesión, tuberías históricas y puertos de campaña, persistencia y combate. |
| `js/engine/session-combat-context.mjs` | Proyección de los catálogos y definiciones, estado vivo y permisos de escritura del contexto de combate. |
| `js/systems/campaign-session-operations.mjs` | Inicio, atributos, inicialización temporal, libros, reliquias, rasgos y recompensas sobre la campaña vigente. |
| `js/ui/game-presentation.mjs` | Montaje y composición de las vistas de creador, refugio, manual y batalla. |

La raíz del dominio no importa módulos de `js/ui/`. Recibe una fábrica
de presentación al final de la composición, con puertos de dominio y
contextos de sesión. El adaptador de navegador conserva sus servicios y
efectos visuales; una presentación sin DOM puede implementar
`mount` y `render` para operar sobre la misma sesión.
`createGameSession` es un punto interno de composición, no un protocolo
de red ni una ampliación de la API pública. Los accesos de integración
`viewContext` y `attrLabel` se conservan para las pruebas existentes.

Se mantienen el orden de las capas de reglas, las migraciones, el formato
JSON, las selecciones y el consumo de azar por sesión. No se introduce
multijugador, autenticación, servidor ni cambios visuales en esta fase.

### Verificación

- `js/game.mjs`: 1450 → 15 líneas físicas (1435 menos).
- La nueva raíz de composición del dominio tiene 956 líneas; la
  presentación, 317; las operaciones de campaña, 154; y la proyección
  de combate, 72. No queda ninguna excepción al límite general de 1000.
- Seis pruebas nuevas: instantáneas y guardado de combate sin DOM,
  equivalencia entre presentación inyectada y navegador simulado con
  la misma semilla, accesores vivos y permisos, duplicados, e
  inicialización temporal correcta y ante errores.
- `node pruebas.cjs`: 482 pruebas aprobadas (incluye la suite completa
  de módulos); huellas históricas de estado, azar, contextos y guardados
  conservadas, sin modificar los resultados esperados.
- Comprobación de límites y diferencias de Git aprobada.
- E2E intentado: Playwright no pudo arrancar porque Chromium no está
  instalado en el entorno de verificación. Pendiente en Windows y CI.

La composición del motor sigue siendo explícita; la nueva raíz no es
una implementación del multijugador. Las decisiones sobre autoridad,
sincronización y transporte quedan para su diseño posterior.
