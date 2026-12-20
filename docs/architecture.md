# Arquitectura actual

## Entrada y módulos

`index.html` permanece como punto de entrada en la raíz. Carga `js/main.mjs`, que importa `startApp` desde `js/game.mjs`. La aplicación usa módulos ES nativos y rutas relativas; no requiere compilación, bundler ni backend.

Los catálogos están bajo `js/data/`:

- `attributes.mjs`: nombres de atributos, descripciones visibles y puntos iniciales.
- `class-catalog.mjs`: metadatos, listas finales de habilidades disponibles, definitivas y mejoras de las siete clases, además de sus descripciones distintivas.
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
- `enemies.mjs`: colores y definiciones visuales de los siete arquetipos de campaña; la selección y configuración de enemigos sigue en el motor.
- `catalogs.mjs`: punto de reexportación de todos los catálogos finales, incluidos los de equipamiento y las constantes históricas.

`assets/portraits/` contiene las imágenes de retrato. `css/game.css` mantiene los estilos de la interfaz.

## Equipamiento: composición y compatibilidad

`js/game.mjs` ya no construye catálogos de equipo. Importa los catálogos finales y las constantes históricas desde `js/data/` y conserva únicamente la lógica de uso: `weaponFamily`, `spellAdjustment`, `oldCost55`, `pieceCost55`, `migrate55`, combate, interfaz, IA y persistencia. La generación aleatoria del equipo individual de los enemigos permanece en el motor.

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

## Responsabilidades que siguen en `game.mjs`

`js/game.mjs` sigue siendo el motor principal: estado de campaña, combate, interfaz, coordinación de la progresión, persistencia, IA y resolución de habilidades y talentos. Las definiciones estáticas finales de talentos, habilidades y equipamiento ya se centralizan en `js/data/`; el motor importa esos catálogos para conservar la lógica de aprendizaje, descripción, combate y persistencia. La configuración de enemigos y la generación aleatoria de su equipo individual siguen pendientes de extracción.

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

1. Extraer las tablas restantes de configuración de enemigos y la generación aleatoria de su equipo individual; solo sus colores y datos visuales de arquetipo están separados hasta ahora.
2. Proporcionar una superficie de pruebas modular y reemplazar progresivamente el adaptador de evaluación de fuente por imports ESM directos. Las pruebas comparan ya los catálogos compuestos de talentos, habilidades y equipamiento con sus módulos.
3. En fases posteriores, modularizar por separado el motor de combate, la interfaz, la IA y la persistencia, sin mezclar esos cambios con la extracción de datos.
4. Cualquier ampliación futura de armas, armaduras u objetos secundarios deberá preservar los índices históricos o añadir una migración explícita, además de actualizar las huellas de regresión.
