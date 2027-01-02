# Trabajar en Tierras Quebradas

Juego táctico por turnos en el navegador: módulos ES nativos, sin compilación ni dependencias de ejecución. El modo individual no necesita backend; el prototipo multijugador usa un servidor Node separado. Las partidas individuales se guardan en `localStorage`. Textos de interfaz y documentación en español.

Este documento dice **cómo trabajar**; el mapa de módulos está dividido por áreas. Enlazar los documentos especializados en vez de copiar su contenido aquí; abrir solo lo que corresponda a la tarea.

## Orientación rápida (leer bajo demanda)

- [Mapa de responsabilidades y documentación](docs/agents/index.md): entrada, módulo dueño de la regla y pruebas asociadas.
- [Motor, combate y progresión](docs/agents/combate-progresion.md) · [Campaña, exploración y guardados](docs/agents/campana-guardados.md) · [Interfaz](docs/agents/interfaz.md)
- [Diseño de la migración a tiempo real](docs/diseno-migracion-tiempo-real.md): equivalencias, efectos, estadísticas y límites de RT.
- [Gráficos 3D y audio](docs/agents/graficos-audio.md) · [Multijugador, cuentas y servidor](docs/agents/multijugador.md) · [Herramientas de desarrollo](docs/agents/herramientas.md)
- **Misiones, encuentros, jefes, secretos y nuevos objetos:** aplicar la [guía de diseño de recompensas](docs/diseno-recompensas.md), especialmente el procedimiento temático de la sección 4.2 y los ejemplos de serpientes y cocodrilo. Diseñar premios coherentes de forma autónoma.
- [Arquitectura](docs/architecture.md) y [pruebas](docs/testing.md): consultar la sección pertinente, no toda la documentación histórica.
- Guías de clases, persistencia, audio, exploración y despliegue: enlaces en el [índice](docs/agents/index.md). Leer el catálogo y el historial únicamente cuando hagan falta.

## Comandos

| Para | Comando |
| --- | --- |
| Abrir el juego | `python servir.py` y abrir `http://127.0.0.1:8000` |
| Arrancar servidor multijugador local | `node server/start.mjs` (puerto 8080; Online → Combate cooperativo) |
| Pruebas de módulos y regresiones (atajo compatible) | `node pruebas.cjs` |
| Pruebas de módulos | `node --test tests/unit/*.test.mjs tests/integration/*.test.mjs` |
| Explorar dependencias y pruebas de un módulo | `node scripts/dev/inspect-module.mjs <ruta>` |
| Selección local de pruebas | `node scripts/ci/test-changed.mjs --dry-run` y luego sin `--dry-run` |
| Suite completa de módulos con resumen | `node scripts/ci/test-changed.mjs --all` |
| Escenarios de desarrollo aislados | `python scripts/dev/open-scenario.py <escenario>` |
| Validación de contenido | `node scripts/dev/validate-content.mjs` |
| Diagnóstico del entorno | `node scripts/dev/doctor.mjs` |
| Tiempos y recursos | `node scripts/dev/test-timings.mjs` · `node scripts/dev/asset-audit.mjs` |
| Historial CI y benchmark opcional | `node scripts/dev/ci-metrics.mjs <carpeta>` · `python scripts/dev/benchmark-regression.py --help` |
| Recorrido en navegador | `python tests/e2e/expedition.py` |
| Recorrido cooperativo en dos navegadores | `python tests/e2e/multiplayer.py` |
| Archivos sobre el límite | `node scripts/ci/check-line-limits.mjs` o ver [Tamaño de archivos](#tamaño-de-archivos) |

- [Productividad de desarrollo](docs/dev-productivity.md): partidas ficticias listas, preparación del entorno, validadores y análisis de tiempos y recursos. No usar escenarios de desarrollo como sustituto de la CI ni modificar partidas reales.
- Instalación de Playwright, uso de Edge con `PW_CHANNEL=msedge`, perfil vacío del E2E y alternativas de Windows están en [docs/testing.md](docs/testing.md).
- No usar `python -m http.server`: en Windows puede servir `.mjs` como `text/plain` y el navegador rechaza los módulos sin mostrar el juego.

## Reglas de código

1. **Un módulo, una responsabilidad.** Nombrar archivos, clases y pruebas por lo que hacen. Nada de `utils`, `helpers` o `misc` como cajón general. A partir de unas 250 líneas, revisar si el módulo mezcla dos responsabilidades.
2. **Dependencias en un solo sentido:** vista → motor → datos. `js/data/` no importa el motor ni toca el DOM. Los módulos de `js/ui/`, `js/storage/` y `js/combat/` no importan `game.mjs`: reciben por parámetro lo que necesitan. Sin dependencias circulares.
3. **Clases para lo que tiene estado y ciclo de vida** (repositorio de guardados, asistente de creación, paginador, registrador de combate). **Funciones puras** para cálculos, validación y proyecciones. No crear jerarquías de clases para las entidades guardadas: una partida es JSON plano.
4. **Inyectar dependencias externas** (almacenamiento, reloj, azar, DOM raíz) por constructor o parámetro. Es lo que permite probar un módulo sin navegador.
5. **Una única fuente del estado jugable.** La vista puede recordar página, pestaña, selección y cursor de reproducción; nunca vuelve a ejecutar un ataque, sorteo, gasto o recompensa para mostrarlo ni para previsualizarlo.
6. **La vista no calcula reglas.** Probabilidades, costes, iniciativa, daño y recompensas se piden al motor.
7. **Todo dato externo es texto no fiable:** nombres de personajes, títulos de campaña y JSON importado. Usar `textContent` o escapar antes de insertar HTML. Validar un JSON antes de asignarle una ranura.
8. **Errores visibles y recuperables.** Si algo falla al guardar, importar o leer, decir qué falló y qué se conservó. No capturar una excepción para ignorarla ni anunciar un guardado que no ocurrió.
9. **Sin dependencias nuevas de ejecución,** frameworks ni pasos de compilación. Las herramientas de desarrollo se documentan en la tabla de comandos.
10. **Código legible antes que compacto:** una sentencia por línea en código nuevo, nombres completos, y comentarios solo para explicar un porqué que el código no muestra.

## Tamaño de archivos

- Ningún archivo de código propio (módulos, pruebas, scripts, estilos, HTML) puede superar **1.000 líneas físicas**, contando comentarios y líneas en blanco. Un archivo que hoy está dentro del límite no puede cruzarlo.
- Desde la fase 9.5 no existen excepciones heredadas al límite de 1.000 líneas. `js/game.mjs` es la fachada pública: no añadirle reglas ni presentación. La funcionalidad nueva va en su módulo responsable y las pruebas nuevas en `tests/`.
- Si un módulo necesita crecer, extraer la responsabilidad afectada con su prueba, sin reescribir lo que no forma parte del cambio.
- No dividir por cuota ni comprimir líneas para pasar el límite: se divide por responsabilidad.

Comprobación (funciona en Bash y PowerShell; no debe listar ningún archivo):

```
node -e "const {execSync:x}=require('node:child_process'),fs=require('node:fs');for(const f of x('git ls-files -co --exclude-standard').toString().split('\n').filter(f=>['.mjs','.cjs','.js','.css','.py','.html'].some(e=>f.endsWith(e)))){const s=fs.readFileSync(f,'utf8'),n=s.split('\n').length-(s.endsWith('\n')?1:0);if(n>1000)console.log(n,f)}"
```

## Trampas del código heredado

- **El arte y tablero 2D/2.5D son legacy.** No ofrecer selector ni respaldo que los muestre; la rejilla 2.5D oculta solo recibe las órdenes del 3D.
- **`pruebas.cjs` es un lanzador compatible de las pruebas de módulos.** Las pruebas importan los módulos de producción. No evaluar el código fuente del motor con `new Function` ni eliminar sus imports; usar módulos de dominio o una sesión real aislada mediante `tests/helpers/combat-session.mjs`. El acceso interno de integración es transitorio y no amplía la API pública.
- **Los servicios de interfaz, almacenamiento y reproducción llegan al motor mediante `startApp(services, platform)`** desde `js/main.mjs`. Cada instancia mantiene su propia sesión; la plataforma inyecta los efectos externos. La composición visual heredada consulta el contexto vigente y conserva todavía algunos efectos de las reglas previos al render. Los sistemas de dominio pueden importarse directamente desde `js/systems/`. En las pruebas heredadas los servicios visuales pueden estar ausentes; su uso debe tolerarlo (`desktop?.…`). Los sistemas de dominio no deben depender del DOM ni de los servicios visuales.
- **Algunas pruebas de integración usan un DOM simulado.** Que pasen no demuestra que el navegador cargue los módulos: tras cambiar imports o `index.html`, ejecutar también el recorrido en navegador.
- **No añadir redefiniciones encadenadas** (`const anterior = render; render = function () { anterior(); … }`) a `setup`, `render`, `endTurn`, `damage` ni similares. El motor ya acumula cientos y el orden en que se aplican es parte de su comportamiento. Tampoco añadir identificadores con sufijo de versión (`algo51`, `algo62`).
- **Los índices de armas y armaduras y las claves de habilidades, talentos y reliquias están dentro de las partidas guardadas.** No reordenar, renumerar ni borrar; añadir al final o escribir una migración con su prueba. Detalle en [docs/architecture.md](docs/architecture.md).

## Equivalencia y refactorización del motor

- Una refactorización no debe modificar las reglas, el balance ni el formato de las partidas sin autorización explícita.
- Mantener las pruebas deterministas de equivalencia existentes. Cuando se extraiga una responsabilidad nueva, comparar estados, resultados y secuencia de números aleatorios con la versión anterior.
- No actualizar hashes esperados simplemente para ocultar una regresión. Cualquier cambio intencional de comportamiento debe justificarse y probarse.
- La reproducción visual observa el combate ya resuelto. Pausar, avanzar u omitir una animación no debe alterar el estado jugable ni consumir azar adicional.
- El registro detallado de fases, recuentos, decisiones y huellas de equivalencia está en [docs/refactoring-history.md](docs/refactoring-history.md). Los criterios de prueba y determinismo están en [docs/testing.md](docs/testing.md).

## Guardado local (etapa actual)

- Claves de `localStorage`: `tq:campaign:<id>` guarda cada campaña junto con su portada en un único registro (la biblioteca se deriva de esos registros, sin índice aparte) y `tq-cazal-v5` es el guardado anterior a la biblioteca, que se copia una vez y **nunca se borra**.
- Una campaña puede llevar `exploration` (campo opcional, [docs/exploration.md](docs/exploration.md)): conservarlo al reescribir el registro.
- Toda lectura y escritura de campañas pasa por `SaveRepository`. `js/main.mjs` inyecta el repositorio de la biblioteca y `save-session.mjs` coordina la sesión. El motor solo inyecta el acceso al almacenamiento heredado cuando no hay servicios, como en las pruebas de sesión con almacenamiento en memoria.
- Los guardados pertenecen al navegador y al origen, puerto incluido. Cambiar de puerto parece «perder» las partidas: usar siempre el de `servir.py` y, para mover una partida, exportar e importar su JSON.
- Las pruebas usan almacenamiento en memoria o un perfil vacío, con datos ficticios. No leer, modificar ni borrar partidas reales del usuario.
- Un cambio en la forma del estado guardado necesita migración en la carga, validación en la importación y una prueba con un guardado de la forma anterior.

## Cómo entregar un cambio

1. **Ubicar.** Consultar la guía correspondiente del [mapa de responsabilidades](docs/agents/index.md) e identificar una entrada, la regla que decide y su efecto observable.
2. **Fijar el comportamiento.** Escribir primero la prueba: una por regla nueva y una regresión por fallo corregido. Probar resultados (estado, PS, lo que se guardó), no el HTML generado. Fijar azar y reloj cuando el escenario dependa de ellos.
3. **Cambiar lo mínimo.** Un cambio por entrega: no mezclar una extracción de código con una regla nueva ni con un rediseño.
4. **Verificar.** Durante el desarrollo, empezar por una prueba focalizada o la selección local. Antes de entregar, ejecutar las tres suites y la comprobación de tamaño según [docs/testing.md](docs/testing.md). Para interfaz, revisar además móvil vertical, apaisado y escritorio; foco con teclado; estados vacío y de error; y que no haya scroll **ni controles recortados**.
5. **Actualizar el mapa.** Guía pertinente del mapa, [docs/architecture.md](docs/architecture.md), [guia_visual.md](guia_visual.md) si cambian patrones visuales y [docs/testing.md](docs/testing.md) si cambian comandos o criterios de prueba.
6. **Informar con exactitud.** Decir qué se ejecutó y qué no. Lo comprobado solo en emulación (teclado virtual, áreas seguras, zoom nativo) se declara pendiente de dispositivo real.
7. **No hacer commit, tag ni push** sin autorización explícita. Dejar los cambios en el árbol de trabajo y resumir qué cambió.

## Trabajo pendiente priorizado

Quitar cada punto de la lista en la entrega que lo resuelva.

1. **Dos pestañas pueden sobrescribirse la misma campaña.** Guardar una revisión por campaña y, si cambió desde que se abrió, ofrecer recargar o guardar como copia.
2. **Sin espacio para guardar no se puede volver al Archivo.** Ofrecer reintentar, exportar copia o salir sin guardar.
3. **Validar en un móvil físico** teclado virtual, áreas seguras y zoom al 200 %.

## Mantener este documento

Añadir una regla solo cuando evite un error que ya ocurrió o que es fácil cometer, y explicar su motivo en una línea. Retirar las que dejen de aplicar. Si una sección crece, moverla a `docs/` y dejar aquí el enlace. Conservar en este archivo las reglas generales y los techos específicos de líneas que lea el comprobador.
