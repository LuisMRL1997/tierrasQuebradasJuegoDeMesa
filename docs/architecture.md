# Arquitectura actual

## Entrada y módulos

`index.html` permanece como punto de entrada en la raíz. Carga `js/main.mjs`, que importa `startApp` desde `js/game.mjs`. La aplicación usa módulos ES nativos y rutas relativas; no requiere compilación, bundler ni backend.

Los catálogos iniciales están bajo `js/data/`:

- `attributes.mjs`: nombres de atributos, descripciones visibles y puntos iniciales.
- `class-catalog.mjs`: metadatos, listas finales de habilidades disponibles, definitivas y mejoras de las siete clases, además de sus descripciones distintivas.
- `classes/<clase>/abilities.mjs`: habilidades iniciales propias de cada clase.
- `common-abilities.mjs`: acciones y habilidades iniciales compartidas.
- `abilities.mjs`: compone el catálogo inicial `S` manteniendo el orden de sus claves.
- `weapons.mjs` y `armor.mjs`: armas, requisitos, equipo auxiliar y armaduras base; el motor aplica después las mejoras de equipo históricas.
- `maps.mjs`: mapas finales de campaña.
- `portraits.mjs`: rutas relativas de los retratos.
- `talents.mjs`: compone y exporta el catálogo final de talentos (`TAL`), su orden histórico (`TAL_ORDER`) y los grupos ordenados que consume el motor.
- `classes/<clase>/talents.mjs`: definiciones estáticas y grupos ordenados de talentos para arcanista (56), bárbaro (80), encantador (76), evocador (63), arúspice (54), conjurador (178) y místico (60). La firma compartida se conserva en el compositor central.
- `relics.mjs`: catálogo final de reliquias y eventos declarativos.
- `progression.mjs`: libros, rasgos y probabilidades de recompensa.
- `items.mjs` y `throwables.mjs`: consumibles, munición, armas arrojadizas y bolsas.
- `enemies.mjs`: colores y definiciones visuales de los siete arquetipos de campaña; la selección y configuración de enemigos sigue en el motor.
- `catalogs.mjs`: punto de reexportación de los catálogos base.

`assets/portraits/` contiene las imágenes de retrato. `css/game.css` mantiene los estilos de la interfaz.

## Responsabilidades que siguen en `game.mjs`

`js/game.mjs` sigue siendo el motor principal: estado de campaña, combate, interfaz, progresión, persistencia, IA y resolución de habilidades y talentos. Las definiciones estáticas de talentos ya se centralizan en `js/data/talents.mjs`; el motor importa sus catálogos y grupos para construir vistas auxiliares y conservar la lógica de aprendizaje y ejecución. Las habilidades de clase finales, las ampliaciones sucesivas de armas y armaduras y otras tablas históricas siguen pendientes de extracción, por lo que la modularización de datos todavía no está completa.

Los módulos de datos no importan `game.mjs`. El motor los consume, evitando dependencias circulares.

## Identificadores históricos de talentos

`wild` identifica exclusivamente la Especialización en Salvaje del conjurador. El antiguo talento `wild` del arúspice colisionaba con esa entrada: el conjurador sobrescribía la definición en el catálogo combinado y el teurgo veía su descripción; sus efectos se consultaban además con el identificador compartido. El arúspice ahora usa `wildAruspice` y `wildAruspice2`, con sus descripciones y rangos propios, mientras que los efectos del motor consultan la familia nueva. No se encontraron otras colisiones exactas entre identificadores de talentos de distintas clases durante la revisión.

Las partidas antiguas se migran por clase durante `initState`: en personajes `aruspice`, `wild` pasa a `wildAruspice` y `wild2` a `wildAruspice2`. La validación de importación permite temporalmente `wild2` solo en arúspices para que esos guardados lleguen a la migración. En las demás clases, `wild` conserva su significado y sus datos sin cambios. Esta corrección añade una entrada neta al catálogo (568 en total), puesto que los dos rangos del arúspice ya no comparten la definición de la especialización del conjurador.

También se eliminó una mutación redundante de `TAL.normality`: la advertencia de incompatibilidad ya está presente una vez en la definición fuente del conjurador.

## Pruebas

`node pruebas.cjs` importa los catálogos y el módulo de producción mediante `import()` para validar el grafo ESM y el arranque. Las pruebas de comportamiento conservan temporalmente el adaptador que evalúa `game.mjs` en un contexto aislado. El motor mantiene su estado y funciones dentro del ámbito privado del módulo; reemplazar el adaptador completamente requiere separar o exponer una API de pruebas sin introducir una segunda implementación.

## Etapas pendientes

1. Completar la consolidación de los catálogos finales restantes, incluidas ampliaciones históricas mediante `Object.assign`, asignaciones posteriores y `push`.
2. Separar las definiciones finales de habilidades por clase, manteniendo sus identificadores históricos y el orden de inicialización.
3. Extraer las ampliaciones finales de armas y armaduras y las tablas restantes de habilidades/configuración de enemigos. Solo sus colores y datos visuales de arquetipo están separados hasta ahora.
4. Proporcionar una superficie de pruebas modular y reemplazar progresivamente el adaptador de evaluación de fuente por imports ESM directos. Las pruebas comparan ya el catálogo de talentos compuesto con sus módulos de clase.
5. En fases posteriores, modularizar por separado el motor de combate, la interfaz, la IA y la persistencia, sin mezclar esos cambios con la extracción de datos.
