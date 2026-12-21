# Trabajar en Tierras Quebradas

Juego táctico por turnos en el navegador: módulos ES nativos, sin compilación, sin backend y sin dependencias de ejecución. Las partidas se guardan en `localStorage` mientras dura el desarrollo. Textos de interfaz y documentación en español.

Este documento dice **cómo trabajar**. Qué hace cada módulo está en [docs/architecture.md](docs/architecture.md); cómo debe verse y comportarse la interfaz, en [guia_visual.md](guia_visual.md). Enlazar esos documentos en vez de copiar su contenido aquí.

## Comandos

| Para | Comando |
| --- | --- |
| Abrir el juego | `python servir.py` y abrir `http://127.0.0.1:8000` |
| Regresiones del motor | `node pruebas.cjs` |
| Pruebas de módulos | `node --test tests/unit/*.test.mjs tests/integration/*.test.mjs` |
| Recorrido en navegador | `python tests/e2e/expedition.py` |
| Archivos sobre el límite | ver [Tamaño de archivos](#tamaño-de-archivos) |

- El recorrido en navegador necesita Playwright para Python: `python -m pip install playwright` y `python -m playwright install chromium`. Para usar Edge ya instalado: `PW_CHANNEL=msedge` (Bash) o `$env:PW_CHANNEL='msedge'` (PowerShell). Levanta su propio servidor y usa un perfil vacío: no toca partidas reales.
- No usar `python -m http.server`: en Windows puede servir `.mjs` como `text/plain` y el navegador rechaza los módulos sin mostrar el juego.

## Dónde va cada cambio

| Si el cambio trata de… | Empezar en | Prueba que lo cubre |
| --- | --- | --- |
| Guardar, cargar, migrar o listar campañas | `js/storage/saves.mjs` | `tests/integration/saves.test.mjs` |
| Archivo de campañas (inicio, importar) | `js/ui/library.mjs` | `tests/e2e/expedition.py` |
| Creación de héroes por pasos | `js/ui/creator.mjs` | `tests/e2e/expedition.py` |
| Marco, paginación, cabecera y mensajes | `js/ui/shell.mjs`, `css/shell.css` | `tests/e2e/expedition.py` |
| Vistas de combate y confirmación de órdenes | `js/ui/battle.mjs`, `js/ui/dialog.mjs` | `tests/e2e/expedition.py` |
| Qué se registra de cada acción (origen, objetivo, PS) | `js/combat/playback.mjs` | `tests/unit/playback.test.mjs` |
| Colores, espaciado y tipografía compartidos | `css/tokens.css` | — |
| Datos de clases, habilidades, talentos, equipo, mapas | `js/data/` | `pruebas.cjs` |
| Reglas de combate, IA, progresión, refugio | `js/game.mjs` (heredado) | `pruebas.cjs` |
| Conectar un módulo nuevo con el motor | `js/main.mjs` | las tres suites |

Seguir siempre el recorrido **entrada → módulo que decide → efecto observable**, y corregir el módulo dueño de la regla en vez de duplicarla en la vista. Si se crea un módulo o una regla cambia de dueño, añadir su fila a esta tabla en la misma entrega.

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
- Dos archivos heredados lo superan y **no pueden crecer**: `js/game.mjs` (techo: 5.467 líneas) y `pruebas.cjs` (techo: 1.323). La funcionalidad nueva va en un módulo y las pruebas nuevas en `tests/`; en el archivo heredado solo queda la conexión mínima. Si una entrega reduce uno de ellos, bajar aquí su techo.
- Si hay que tocar un archivo heredado, extraer la responsabilidad afectada con su prueba, sin reescribir lo que no forma parte del cambio.
- No dividir por cuota ni comprimir líneas para pasar el límite: se divide por responsabilidad.

Comprobación (funciona en Bash y PowerShell; hoy solo debe listar los dos heredados, sin superar su techo):

```
node -e "const {execSync:x}=require('node:child_process'),fs=require('node:fs');for(const f of x('git ls-files -co --exclude-standard').toString().split('\n').filter(f=>['.mjs','.cjs','.js','.css','.py','.html'].some(e=>f.endsWith(e)))){const s=fs.readFileSync(f,'utf8'),n=s.split('\n').length-(s.endsWith('\n')?1:0);if(n>1000)console.log(n,f)}"
```

## Trampas del código heredado

- **`pruebas.cjs` no importa el motor: lo evalúa como texto.** Elimina las líneas `import { … } from './data/…';` y la línea final `export { startApp };`, y ejecuta el resto con los catálogos como parámetros. Por eso `js/game.mjs` solo puede importar desde `./data/`, con ese formato exacto (llaves, comillas simples y punto y coma), y `export { startApp };` debe seguir siendo la última línea. Un catálogo nuevo que use el motor también se añade a la lista de parámetros de `pruebas.cjs`.
- **Los módulos nuevos llegan al motor por `startApp(services)`** desde `js/main.mjs`, no por `import`. En `pruebas.cjs` esos servicios no existen: todo uso dentro de reglas de juego debe tolerarlo (`desktop?.…`).
- **`pruebas.cjs` usa un DOM simulado.** Que pase no demuestra que el navegador cargue los módulos: tras cambiar imports o `index.html`, ejecutar también el recorrido en navegador.
- **No añadir redefiniciones encadenadas** (`const anterior = render; render = function () { anterior(); … }`) a `setup`, `render`, `endTurn`, `damage` ni similares. El motor ya acumula cientos y el orden en que se aplican es parte de su comportamiento. Tampoco añadir identificadores con sufijo de versión (`algo51`, `algo62`).
- **Los índices de armas y armaduras y las claves de habilidades, talentos y reliquias están dentro de las partidas guardadas.** No reordenar, renumerar ni borrar; añadir al final o escribir una migración con su prueba. Detalle en [docs/architecture.md](docs/architecture.md).

## Guardado local (etapa actual)

- Claves de `localStorage`: `tq:campaign:<id>` guarda cada campaña junto con su portada en un único registro (la biblioteca se deriva de esos registros, sin índice aparte) y `tq-cazal-v5` es el guardado anterior a la biblioteca, que se copia una vez y **nunca se borra**.
- Toda lectura y escritura de campañas pasa por `SaveRepository`, que recibe el almacenamiento desde `js/main.mjs`. El código nuevo no usa `localStorage` directamente, para poder sustituir el almacenamiento más adelante sin tocar las vistas. `js/game.mjs` conserva un acceso directo heredado que solo se usa cuando no hay servicios, es decir, en `pruebas.cjs`.
- Los guardados pertenecen al navegador y al origen, puerto incluido. Cambiar de puerto parece «perder» las partidas: usar siempre el de `servir.py` y, para mover una partida, exportar e importar su JSON.
- Las pruebas usan almacenamiento en memoria o un perfil vacío, con datos ficticios. No leer, modificar ni borrar partidas reales del usuario.
- Un cambio en la forma del estado guardado necesita migración en la carga, validación en la importación y una prueba con un guardado de la forma anterior.

## Cómo entregar un cambio

1. **Ubicar.** Buscar la fila en «Dónde va cada cambio» e identificar una entrada, la regla que decide y su efecto observable.
2. **Fijar el comportamiento.** Escribir primero la prueba: una por regla nueva y una regresión por fallo corregido. Probar resultados (estado, PS, lo que se guardó), no el HTML generado. Fijar azar y reloj cuando el escenario dependa de ellos.
3. **Cambiar lo mínimo.** Un cambio por entrega: no mezclar una extracción de código con una regla nueva ni con un rediseño.
4. **Verificar.** Ejecutar las tres suites y la comprobación de tamaño. Para interfaz, revisar además móvil vertical, apaisado y escritorio; foco con teclado; estados vacío y de error; y que no haya scroll **ni controles recortados**.
5. **Actualizar el mapa.** Tabla de este documento, [docs/architecture.md](docs/architecture.md) y [guia_visual.md](guia_visual.md) si cambian módulos, dueños de reglas o patrones visuales.
6. **Informar con exactitud.** Decir qué se ejecutó y qué no. Lo comprobado solo en emulación (teclado virtual, áreas seguras, zoom nativo) se declara pendiente de dispositivo real.
7. **No hacer commit, tag ni push** sin autorización explícita. Dejar los cambios en el árbol de trabajo y resumir qué cambió.

## Trabajo pendiente priorizado

Quitar cada punto de la lista en la entrega que lo resuelva.

1. **Dos pestañas pueden sobrescribirse la misma campaña.** Guardar una revisión por campaña y, si cambió desde que se abrió, ofrecer recargar o guardar como copia.
2. **Sin espacio para guardar no se puede volver al Archivo.** Ofrecer reintentar, exportar copia o salir sin guardar.
3. **Reducir `js/game.mjs` por responsabilidades,** una por entrega y con pruebas: persistencia, vistas de refugio, vista de combate, IA enemiga, resolución de habilidades. Etapas en [docs/architecture.md](docs/architecture.md).
4. **Sustituir la evaluación de texto de `pruebas.cjs`** por pruebas que importen módulos reales, a medida que el motor se divide.
5. **Validar en un móvil físico** teclado virtual, áreas seguras y zoom al 200 %.

## Mantener este documento

Añadir una regla solo cuando evite un error que ya ocurrió o que es fácil cometer, y explicar su motivo en una línea. Retirar las que dejen de aplicar. Si una sección crece, moverla a `docs/` y dejar aquí el enlace.
