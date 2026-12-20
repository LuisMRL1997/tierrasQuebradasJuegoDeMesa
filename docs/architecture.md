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
- `talents.mjs`: talentos iniciales compartidos.
- `relics.mjs`: catálogo final de reliquias y eventos declarativos.
- `progression.mjs`: libros, rasgos y probabilidades de recompensa.
- `items.mjs` y `throwables.mjs`: consumibles, munición, armas arrojadizas y bolsas.
- `enemies.mjs`: colores y definiciones visuales de los siete arquetipos de campaña; la selección y configuración de enemigos sigue en el motor.
- `catalogs.mjs`: punto de reexportación de los catálogos base.

`assets/portraits/` contiene las imágenes de retrato. `css/game.css` mantiene los estilos de la interfaz.

## Responsabilidades que siguen en `game.mjs`

`js/game.mjs` sigue siendo el motor principal: estado de campaña, combate, interfaz, progresión, persistencia, IA y resolución de habilidades. Se han separado catálogos finales de clases, mapas, reliquias, libros, rasgos, consumibles, arrojadizas y la presentación de los arquetipos enemigos. Otras definiciones estáticas y sus ampliaciones históricas todavía se inicializan allí, en particular habilidades y talentos de clase, y las ampliaciones sucesivas de armas y armaduras. Por ello, la modularización de datos queda iniciada, pero no completa.

Los módulos de datos no importan `game.mjs`. El motor los consume, evitando dependencias circulares.

## Pruebas

`node pruebas.cjs` importa los catálogos y el módulo de producción mediante `import()` para validar el grafo ESM y el arranque. Las pruebas de comportamiento conservan temporalmente el adaptador que evalúa `game.mjs` en un contexto aislado. El motor mantiene su estado y funciones dentro del ámbito privado del módulo; reemplazar el adaptador completamente requiere separar o exponer una API de pruebas sin introducir una segunda implementación.

## Etapas pendientes

1. Completar la consolidación de todos los catálogos finales, incluidas las ampliaciones mediante `Object.assign`, asignaciones posteriores y `push`.
2. Separar las definiciones finales de habilidades y talentos por clase, manteniendo las claves históricas requeridas por partidas guardadas; los módulos actuales contienen datos iniciales, no todas las extensiones finales.
3. Extraer las ampliaciones finales de armas y armaduras y las tablas restantes de habilidades/configuración de enemigos. Solo sus colores y datos visuales de arquetipo están separados hasta ahora.
4. Proporcionar una superficie de pruebas modular y reemplazar progresivamente el adaptador de evaluación de fuente por imports ESM directos.
5. En fases posteriores, modularizar por separado el motor de combate, la interfaz, la IA y la persistencia, sin mezclar esos cambios con la extracción de datos.
