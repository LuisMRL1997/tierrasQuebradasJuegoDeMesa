# Productividad de desarrollo

Herramientas locales para acelerar la iteración de agentes y colaboradores sin alterar el juego publicado, su balance ni la cobertura de CI. Requieren Node.js 22 o superior y Git; el navegador usa Python y Playwright.

## Preparación y diagnóstico

```powershell
node scripts/dev/setup.mjs
node scripts/dev/setup.mjs --install
node scripts/dev/doctor.mjs
```

Sin `--install`, setup solo comprueba Node/Git/Python y muestra los comandos. La instalación explícita usa el Python disponible (la misma versión de Playwright que CI y Chromium completo para uso visible); no modifica paquetes de ejecución del juego. Si prefieres un entorno virtual Python, actívalo antes. En Linux puede ser necesario instalar las dependencias del sistema según [pruebas](testing.md). En Windows, se admite `py -3` si no existe el comando python.

Doctor prueba un arranque headless de Chromium, muestra las versiones y comprueba si están libres los puertos de desarrollo 8000/8080. Un puerto ocupado puede simplemente pertenecer a un servidor que ya arrancaste. No lee `.env`, credenciales ni datos de usuario. Para Edge, establecer `$env:PW_CHANNEL = "msedge"`; un ejecutable alternativo se puede indicar con `--browser-path`. Si falta el navegador, doctor sale con error de forma explícita.

## Escenarios listos para abrir

```powershell
node scripts/dev/scenarios.mjs --list
python scripts/dev/open-scenario.py arcanista-n5
```

| Escenario | Situación |
| --- | --- |
| `arcanista-n5` | Arcanista de nivel 5 en refugio, con atributos asignados mediante la progresión y técnicas adicionales; talentos pendientes para probar el panel. |
| `hechicero-resonancia` | Combate real con un impacto que carga Resonancia innata y su escudo. |
| `jefe` | Combate de la tercera expedición (Custodio mayor), con un Bárbaro y un Teurgo de nivel 3. |
| `victoria` | Enemigos ficticios derrotados, desenlace y anotación de botín reales; abre el panel de resultados de campaña en Cazal. |
| `subida-nivel` | Héroe de nivel 2 con puntos de atributo y talento por asignar en refugio. |
| `sala-4` | Cuatro contextos de navegador independientes, con Bárbaro, Zahorí, Arcanista y Hechicero en una campaña cooperativa lista para explorar. |

Para acceder a otro escenario, cambiar el argumento. `--headless` comprueba la apertura y cierra sin esperar; en modo visible el script mantiene abierto el entorno hasta pulsar Enter en la terminal. Se puede usar `--browser-path <ejecutable>` o `PW_CHANNEL` para un navegador compatible instalado.

Los escenarios individuales se generan con una semilla fija y el motor de dominio, validan las fichas y la importación/carga. Los que necesitan una escena específica usan datos deliberadamente preparados en memoria; no son simulaciones completas de todas las acciones que llegarían a ese estado. Si la progresión cambia y una ficha deja de ser válida, corregir la definición del escenario (no saltar las reglas de creación). Se puede obtener el JSON individual por stdout con `node scripts/dev/scenarios.mjs victoria`; el lanzador Python lo importa mediante la interfaz normal en un perfil temporal. No importar el JSON en una partida real.

El lanzador sirve el proyecto en 127.0.0.1 con un puerto efímero, abre contextos nuevos y bloquea solicitudes ajenas a ese origen y al servidor temporal de la sala. El multijugador crea el servidor real en memoria, invitaciones y credenciales nuevas, y prepara todos los personajes mediante órdenes HTTP validadas. No usa Supabase, el servidor remoto, perfiles de navegador personales ni credenciales de despliegue. Cerrar el lanzador cierra los navegadores y el servidor; se descarta la partida temporal. No exponer el proceso de sala ni sus credenciales en logs.

## Validación de contenido

```powershell
node scripts/dev/validate-content.mjs
node scripts/dev/validate-content.mjs --all
```

El validador reutiliza el catálogo y las validaciones de progresión y escenarios. Comprueba referencias y duplicados entre las fuentes de habilidades/talentos, orden de rangos, ciclos de requisitos declarados, costes y catálogos de equipo, referencias de munición, misiones, zonas, comerciantes, enemigos regionales, tablas de botín y archivos de audio/modelos declarados. Los avisos de decorado sobre regiones de combate no se convierten en errores. Un error da código de salida distinto de cero; `--json` devuelve recuentos, errores y avisos para otro agente.

No es una demostración de que toda build o misión se pueda completar. No interpreta todas las reglas dinámicas ni reconstruye los GLB: las pruebas de catálogos, equipamiento enemigo, campaña, assets y equivalencia siguen siendo obligatorias. Para comprobar un cambio de balance en el equipamiento enemigo también se puede ejecutar `node --test --test-name-pattern="^checksEnemy58$" tests/integration/enemy-combat-regression.test.mjs`. La CI ejecuta el validador antes de la suite completa.

## Tiempos y recursos

```powershell
node scripts/ci/test-changed.mjs --all
node scripts/dev/test-timings.mjs
node scripts/dev/test-timings.mjs actual.txt anterior.txt
node scripts/dev/asset-audit.mjs
```

El lanzador de pruebas muestra las cinco entradas TAP más lentas. Test-timings muestra las diez más lentas y compara dos registros TAP o logs E2E (incluidas las rutas de 2/4 jugadores). Sin argumentos usa los dos registros locales más recientes. Solo se comparan nombres únicos con el mismo resultado; no se suman los contenedores y sus subpruebas ni se presume que las selecciones sean equivalentes. Las duraciones varían con hardware, carga y simultaneidad: confirmar una posible regresión con una repetición controlada. En CI se conservan todas las pruebas y el código de salida de Node.

Asset-audit lista los recursos multimedia más pesados y grupos de contenido byte a byte idéntico. Compara tamaños antes de calcular SHA-256 y ofrece `--json` para procesamiento. No elimina, sustituye ni comprime archivos: algunas copias representan variantes y otros recursos pueden referenciarse de forma dinámica. Antes de cambiar formatos, medir la mejora y comprobar las pruebas de activos y los recorridos de navegador.

Estas comprobaciones se ejecutan según la tarea; no lanzar cada una por rutina en todos los cambios. El flujo de entrega completo permanece en [AGENTS.md](../AGENTS.md) y [pruebas](testing.md).


## Rendimiento y diagnóstico de CI

En el PR #97 el trabajo cooperativo de dos jugadores tardó 416 s, de los cuales 310 s fueron instalación de Chromium y dependencias (especialmente descargas de fuentes del sistema), no el juego. En el PR #98 esa instalación tardó 16 s. Para reducir la variabilidad:

- Los trabajos de navegador usan Ubuntu 24.04 en lugar de una imagen LTS cambiante, y fijan Playwright en `requirements-e2e.txt` a la versión que pasó esos PR. Actualizarla deliberadamente al actualizar el navegador.
- `scripts/ci/prepare-browser.mjs` comprueba las dependencias de Chromium con el dry-run oficial de Playwright. Solo si la comprobación no es satisfactoria ejecuta la instalación con dependencias. Instala headless shell únicamente (los E2E requeridos no seleccionan otro canal ni son visibles). Después comprueba un arranque real; si se había omitido apt y el arranque falla, vuelve a intentar una sola vez con dependencias. Todo fallo final de instalación o arranque sigue siendo fallo de CI. `--full-browser` permite probar la descarga completa en Linux CI cuando sea necesario.
- No se añade caché de binarios de Chromium ni imagen Docker sin medir su coste de descarga/restauración frente al flujo nativo; las dependencias del sistema no se resuelven con una caché de pip. La posible mejora de tiempo debe confirmarse en varios runs del nuevo flujo.
- Cada trabajo mide instalación del paquete Playwright para Python, preparación del navegador y recorrido (o la suite Node) con `measure-command.mjs`. Los resultados aparecen en el resumen del trabajo y en artefactos pequeños `ci-metrics-*` (30 días). Un fallo de registro o subida de diagnósticos no maquilla el resultado de los tests ni lo convierte en fallo del motor.
- Si falla un E2E, se intenta capturar hasta cuatro páginas de los servidores ficticios loopback **antes** de cerrar el navegador, con campos de formulario enmascarados y límite de tiempo. Los artefactos `e2e-failure-*` duran 7 días; no guardan HTML, cookies, storage, credenciales de despliegue ni trazas de red. Los logs de GitHub conservan el error y las fases ejecutadas. Si el navegador no llegó a arrancar o la ejecución se canceló, puede no haber captura.

Para comparar ejecuciones de CI, descarga los artefactos de varias ejecuciones y extrae cada uno en su propia carpeta:

```powershell
node scripts/dev/ci-metrics.mjs ./metricas-run-1 ./metricas-run-2
```

Se agrupan fases, trabajos, variante de jugadores y runner/arquitectura; se deduplican copias de una misma ejecución y se muestran mediana, máximo, fallos y p95 a partir de 20 muestras correctas. No se suman trabajos paralelos para estimar espera total. Si cambian código, hardware o selección, las comparaciones no prueban una regresión causal.

### Medición de regresiones de combate

```powershell
python scripts/dev/benchmark-regression.py --name equivalenciaTurnos32 --repeat 3 --out .devtools/benchmarks/antes.json
python scripts/dev/benchmark-regression.py --name equivalenciaTurnos32 --repeat 3 --baseline .devtools/benchmarks/antes.json
```

Cada repetición ejecuta el test real con su semilla y aserciones intactas. Registra tiempo de pared, CPU total y pico RSS de **un proceso** (no suma de memoria simultánea de todos los hijos) en Linux/macOS; en Windows solo pared. No cambia el número de pruebas de CI ni se ejecuta automáticamente. Comparar en la misma máquina y sin otras cargas, preferiblemente con varias repeticiones. Los registros incluyen Node, plataforma y estado del árbol; las diferencias son orientativas, no umbrales automáticos de fallo.
