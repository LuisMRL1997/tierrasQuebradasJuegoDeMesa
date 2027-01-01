## Refactorización del motor · Fase 3.5

Se han modularizado la persistencia, la inicialización, la validación y las migraciones históricas de partidas.

- `js/systems/save-class-migrations.mjs` y `save-equipment-migrations.mjs`: migraciones históricas de clases y equipo.
- `js/systems/save-initialization.mjs`: inicialización y secuencia de migraciones.
- `js/systems/save-validation.mjs`: validación de importaciones sobre una copia.
- `js/systems/save-session.mjs`: coordinación de guardado, carga, apertura e importación mediante `SaveRepository`.

Se mantienen las claves de almacenamiento, el formato JSON, los requisitos de validación históricos y la compatibilidad con el Archivo de campañas. La equivalencia determinista compara 1522 estados y 692 tiradas con la fase 3.4.

Se eliminan 47 redefiniciones dinámicas de inicialización, validación y guardado. `game.mjs` pasa de 4549 a 4304 líneas; `pruebas.cjs` mantiene 2075. Las nuevas pruebas se alojan en `tests/`.

## Refactorización del motor · Fase 3.4

Se han modularizado los estados, efectos periódicos y purgas de combate.

- `js/systems/combat-periodic.mjs`: quemaduras, hemorragias, venenos, parásitos y resolución de otros daños periódicos.
- `js/systems/combat-status.mjs`: inmunidades, cargas temporales, alteraciones y ciclo de efectos de turno.
- `js/systems/combat-dispel.mjs`: opciones y resolución de purgas, incluidas las marcas de Disformidad.
- Eliminadas once redefiniciones dinámicas: cinco de `clawEnd()`, tres de `normEffectOptions()`, dos de `conjPurge()` y una de `conjurerBurnEnd()`.
- Conservados el orden de resolución, las reglas y las claves históricas de guardado.

La prueba determinista registra 1193 estados idénticos a la fase 3.3 y cero tiradas en estos escenarios. Se añaden seis pruebas unitarias de efectos y purgas. Las reglas específicas de aplicación de muchas habilidades permanecen en el motor.

`game.mjs` pasa de 4588 a 4549 líneas. Ejecutar `node pruebas.cjs` y las pruebas de módulos descritas en `AGENTS.md`.

## Refactorización del motor · Fase 3.3

Se ha modularizado el sistema de daño, protección y curación.

- `js/systems/combat-damage.mjs`: resolución de daño, defensas, salvamentos, protecciones y efectos reactivos.
- `js/systems/combat-healing.mjs`: curación, recuperación de PS y Parasitación.
- Eliminadas las 13 redefiniciones dinámicas de `damage()`.
- Conservados el orden de resolución, las reglas de combate, el balance y el formato de guardado.
- La coordinación de reliquias y reproducción visual permanece en el motor.

La nueva prueba determinista registra 2980 estados y 40 tiradas, idénticos a la fase 3.2.

Ejecutar las regresiones mediante `node pruebas.cjs`.

## Refactorización del motor · Fase 3.2

Se ha modularizado el sistema de turnos e iniciativa en `js/systems/combat-turns.mjs`.

- Orden de iniciativa y construcción de la línea temporal.
- Avance de turnos de personajes y enemigos.
- Finalización de rondas y renovación de acciones.
- Coordinación base del inicio y final del turno.
- Compatibilidad con el flujo de rondas heredado.
- Eliminación de 29 redefiniciones dinámicas: 19 de inicio de turno, 8 de final de turno y 2 de ronda enemiga.

Las mecánicas específicas de clases, talentos y efectos conservan su orden de ejecución original.

La prueba permanente de equivalencia compara 1101 estados de combate y 5331 tiradas aleatorias con la fase 3.1. Todos los resultados registrados coinciden.

`game.mjs` pasa de 4621 a 4617 líneas. El objetivo principal de esta fase es reducir el acoplamiento y hacer explícito el flujo de turnos.


## Refactorización del motor · Fase 3.1

Se ha modularizado la inteligencia artificial de los enemigos en `js/systems/enemy-ai.mjs`.

- Selección y prioridad de objetivos.
- Decisiones de movimiento y desplazamiento.
- Selección y ejecución de habilidades enemigas.
- Gestión de acciones y secuencia de actuación.
- Comportamiento de arquetipos, clases y familiares.

Se conservan las reglas de combate, los catálogos, el balance y el formato de guardado.

La comparación determinista con la fase 2.8 (`81f2338`) reproduce 708 estados de combate y 6.411 tiradas aleatorias con resultados idénticos.

Todas las pruebas automatizadas anteriores se mantienen y superan correctamente mediante `node pruebas.cjs`.

El motor principal `js/game.mjs` pasa de 4.947 a 4.621 líneas.


# Tierras Quebradas · 0.60.3

**Jugar:** ejecuta `python servir.py` y abre `http://127.0.0.1:8000`. El Archivo permite crear varias expediciones o importar una partida JSON como campaña independiente. En combate puedes pausar, avanzar acción por acción u omitir la presentación sin cambiar el resultado. Consulta la [guía visual](guia_visual.md) y las [instrucciones de pruebas](docs/testing.md).

Tras la fase 9.5, `js/game.mjs` es la fachada pública mínima: el dominio se
compone en `js/engine/create-game-session.mjs` y la presentación se inyecta
desde `js/ui/game-presentation.mjs`. El mapa completo de módulos y sus
responsabilidades está en [docs/architecture.md](docs/architecture.md); el
registro de fases y equivalencias, en
[docs/refactoring-history.md](docs/refactoring-history.md).

## Enemigos de campaña

**Taumaturgo** es el arquetipo de magia ofensiva. **Hechicero** es la clase de Éter. Al combinarlos aparece un **Taumaturgo Hechicero**. **Zahorí** es la clase de Barión disponible para jugadores y enemigos. Un **Taumaturgo Zahorí** se especializa en Fuego y comienza con un león.

En **Identificar enemigos** puedes consultar las habilidades sorteadas y el talento activo. Ningún enemigo utiliza definitivas. El repertorio tiene una técnica en nivel 1 y suma otra en los niveles 4, 7, 10 y 13. El taumaturgo encantador empieza siempre con Disparo de pulsos. Las técnicas de los enemigos son adaptaciones propias de la IA y no cambian las habilidades del jugador.

Las cuatro escuelas siguientes reciben su talento en nivel 5. Cada cinco niveles gana un rango hasta alcanzar el máximo indicado. Sus Maestrías se conservan. Al cargar una batalla anterior se asignan las técnicas que faltan y se retiran las definitivas enemigas.

### Enemigos de la escuela del hechicero

| Arquetipo | Habilidades posibles | Talento | Rangos |
|---|---|---|---:|
| Centinela | Escudo, Golpe protector, Santuario, Muro de cristal, Escudo divino | Refuerzo de escudos | 2 |
| Devastador | Impacto resonante, Choque etéreo, Toque gélido, Desgarro espiritual, Golpe protector | Resonancia mejorada | 2 |
| Duelista | Senda espectral, Toque gélido, Impacto resonante, Aprisionar, Choque etéreo | Aparición | 1 |
| Hostigador | Misil de cristal, Cristalización forzada, Lanza de cristal, Senda espectral, Muro de cristal | Proyectiles de cristal | 1 |
| Taumaturgo | Misil de niebla, Marchitamiento espiritual, Mortificar, Ruptura espiritual, Aprisionar | Potenciación espiritual | 2 |
| Auxiliar | Escudo, Égida, Santuario, Levantar muerto, Hibernación | Osamenta | 2 |

### Enemigos de la escuela del arcanista

| Arquetipo | Habilidades posibles | Talento | Rangos |
|---|---|---|---:|
| Centinela | Atracción, Gravedad, Ralentizar, Intercambio, Drenar vida | Bloqueo temporal | 3 |
| Devastador | Corte de vacío, Toque del vacío, Vampirismo, Atracción, Colisión | Segar | 1 |
| Duelista | Teletransporte, Aceleración, Corte de vacío, Vampirismo, Intercambio | Segar | 1 |
| Hostigador | Empuje, Teletransporte, Ralentizar, Incrustar, Aceleración | Firmamento | 2 |
| Taumaturgo | Ráfaga, Colapso, Desintegrar, Distorsión, Singularidad | Forzar el destino | 3 |
| Auxiliar | Aceleración, Intercambio, Ralentizar, Polimorfia, Empuje | Firmamento | 2 |

### Enemigos de la escuela del encantador

| Arquetipo | Habilidades posibles | Talento | Rangos |
|---|---|---|---:|
| Centinela | Arpón, Robot de reparación, Encantamiento pesado, Fortaleza, Mina de contacto | Revestimiento | 2 |
| Devastador | Superencantamiento, Mejorar arma, Contundencia, Arpón, Robot desmantelador | Acero encantado | 2 |
| Duelista | Patines propulsores, Filo encantado, Precisión, Mejorar arma, Superencantamiento | Combustión | 3 |
| Hostigador | Torreta automática, Torreta de hombro, Granada mágica, Mina de proximidad, Bengala | Granadas de plasma | 3 |
| Taumaturgo | Disparo de pulsos, Disparo de pulsos intensificado, Disparo de pulsos cargado, Misil rápido, Amplificación | Disparo rápido | 3 |
| Auxiliar | Robot de reparación, Torreta de hombro, Adaptabilidad, Serenidad, Ligereza | Artífice | 3 |

### Enemigos de la escuela del bárbaro

| Arquetipo | Habilidades posibles | Talento | Rangos |
|---|---|---|---:|
| Centinela | Provocar, Intervención, Preparación, Aura de protección, Desarmar | Guardaespaldas | 2 |
| Devastador | Carga, Zurrar, Derribar, Ejecutar, Berserker | Hendidura | 1 |
| Duelista | Carga, Adrenalina, Patada, Berserker, Zurrar | Ímpetu | 2 |
| Hostigador | Rebanacabezas, Maniobra, Separación, Disparo concentrado, Disparo potente | Acrobacia | 2 |
| Taumaturgo | Conmocionar, Fuerza implacable, Furia, Grito de guerra, Provocar | Ira | 3 |
| Auxiliar | Himno, Grito de guerra, Aura de protección, Intervención, Grito desafiante | Orquesta | 2 |

### Reglas de las versiones enemigas

- Los hechizos consumen FV y se usan como máximo una vez por turno. El enemigo recurre al ataque normal cuando no puede lanzar una técnica. El agotamiento del Aura impide que bárbaros y encantadores vuelvan a lanzar habilidades en ese combate.
- Los hechiceroes acumulan cristales y entumecimiento sobre los jugadores. Tres cristales detonan y cinco cargas de entumecimiento reducen las acciones. Aparición activa Senda espectral al empezar. Osamenta devuelve FV al levantar un esqueleto y en rango II también devuelve la acción.
- Los arcanistas pueden cambiar de posición con un aliado. El taumaturgo dispone de Singularidad en lugar de Agujero negro. Los proyectiles de Lluvia de estrellas siguen causando 1 punto cada uno.
- Los encantadores colocan minas, granadas y torretas. El tablero marca el centro de los peligros. Cada torreta recibe tres proyectiles con el daño de la munición y la bonificación de la técnica de rango I. La torreta fija dispara al comenzar el turno del dueño, la de hombro al terminar el del portador.
- El bárbaro que provoca restringe la selección de enemigos cuando es posible atacarlo. El taumaturgo con Ira puede repetir Furia al acumular cinco cargas. Ejecutar exige menos de la mitad de los PS.
- Las zonas se resuelven sobre la cuadrícula. Distorsión reduce el movimiento si el personaje parte de la zona. Las minas comprueban la casilla de llegada y el inicio de turno. La granada explota al comenzar el siguiente turno del lanzador.

### Zahoríes enemigos

El primer hechizo está garantizado. Los otros cuatro se sortean sin repetición en los niveles 4, 7, 10 y 13. El familiar aparece al comienzo del combate con 1 PS y 1 de daño de base, más 1 PS por nivel impar y 1 de daño por nivel par. Actúa después de su dueño. Ninguno usa definitivas.

| Arquetipo | Escuela y familiar | Inicial | Otras habilidades | Talento |
|---|---|---|---|---|
| Centinela | Tierra · Oso | Armadura terrestre | Golpe terrenal, Pisotón, Aplastar, Terremoto | Guardián pétreo II |
| Devastador | Agua · Hidra | Latigazo acuático | Impacto hidráulico, Surf, Cabeza de hidra, Géiser | Brazo acuático I |
| Duelista | Aire · Halcón | Corte de viento | Explosión de aire, Ciclón, Vórtice, Golpe de arraibo | Corriente favorable II |
| Hostigador | Salvaje · Escarabajo | Arma envenenada | Filo corrosivo, Toxina paralizante, Parásito, Aracnobomba | Toxicidad II |
| Taumaturgo | Fuego · León | Bola de fuego | Incinerar, Combustión, Inmolación, Purgar | Ignición II |
| Auxiliar | Deformidad · Bestia del caos | Invocar demonio | Deformar, Corrupción progresiva, Corrupción, Mutación inestable | Legión III |

Los rangos indicados son máximos. Los talentos se activan al nivel 5 y mejoran cada cinco niveles. Las adaptaciones para la IA funcionan así.

- El oso y el halcón priorizan al objetivo del dueño. Guardián pétreo reduce el daño recibido por el centinela y su oso en 1 por rango mientras ambos vivan.
- Brazo acuático añade un ataque adyacente al terminar el turno. El devastador mantiene hasta dos cabezas adicionales inmóviles. El géiser estalla al inicio de su próximo turno.
- Corriente favorable permite avanzar hasta una casilla por rango después de lanzar una habilidad. El Vórtice reduce el movimiento en su zona.
- Toxicidad añade 1 de daño por rango al veneno. El escarabajo envenena al atacar y al recibir un ataque directo adyacente. Si muere un héroe parasitado, puede aparecer una criatura junto al hostigador.
- Ignición potencia las quemaduras. El león incendia a sus víctimas. El taumaturgo prioriza jugadores en llamas y puede consumir el fuego restante con Combustión.
- Cada demonio exige reservar 1 FV. El auxiliar mantiene uno de base, dos con Legión I y tres con Legión II. Legión III añade 2 PS y 1 de daño a cada nuevo demonio. Mutación inestable añade 2 PS y 2 de daño durante tres turnos de la criatura, incluso si pertenece a otro zahorí.

## Teurgos enemigos

En campaña, abre **Identificar enemigos** para ver las técnicas de cada teurgo. Se sortean sin repetición al crearlo. Obtiene una técnica en cada umbral de nivel (1, 4, 7, 10 y 13). Al cargar un combate antiguo se completa el repertorio si falta.

| Arquetipo | Repertorio |
|---|---|
| Centinela | Forma de oso, Espinas, Parras estranguladoras, Rejuvenecimiento, Enredadera |
| Devastador | Sacrificio, Latigazo de dolor, Desgarro, Parras estranguladoras, Enredadera |
| Duelista | Forma de tigre, Arañazo doliente, Forma de ciervo, Desgarro, Latigazo de dolor |
| Hostigador | Explosión de heridas, Agonía, Calma, Rejuvenecimiento, Forma de ciervo |
| Taumaturgo | Espiral sagrada, Expiación, Penitencia, Explosión de heridas, Furia |
| Auxiliar | Curación, Rejuvenecimiento, Semilla vital, Herbal, Espinas |

La curación gratuita de inicio de turno sigue recuperando tantos PS como nivel tenga el teurgo, incluso a 0 FV. Las técnicas enemigas usan versiones simplificadas. Consumen FV y se usan como máximo una vez por turno. Sacrificio y Forma de tigre permiten preparar el ataque sin gastar acción.

- El oso reduce en 2 el daño y puede interceptar un ataque normal contra un aliado adyacente si está al alcance.
- El devastador tiene además Carne viva. Con la mitad de PS o menos suma su nivel al daño. Desgarro castiga el movimiento durante dos turnos.
- El duelista prioriza objetivos vulnerables. Arañazo requiere haber aprendido Forma de tigre. Forma de ciervo aporta 2 casillas pasivamente.
- El hostigador cuenta además con Cuchillos de sacrificio. Gasta 1 PS y 1 FV de base para lanzar un cuchillo con daño adicional y causar Sufrimiento.
- El taumaturgo puede usar Penitencia para sanar a un aliado grave. Furia desvía el próximo golpe o lanzamiento normal hacia un compañero.
- El auxiliar prioriza heridos. Herbal crea una planta de 3 PS que cura 1 PS a un aliado a dos casillas o menos al inicio del turno del auxiliar. Desaparece al morir su dueño.


## Acciones físicas

La reserva **Físicas** se muestra junto a las acciones normales. Se gasta primero al dar un golpe básico cuerpo a cuerpo, lanzar una arrojadiza normal o recoger piedras. Si no quedan acciones normales ni hay enemigos cerca, todavía puedes recoger piedras. Las acciones físicas sobrantes caducan al terminar el turno.

El coste de munición, el alcance y el daño se calculan igual que antes. Recoger piedras no es un ataque. Los arcos, las habilidades, el movimiento, las reparaciones y el descanso no pueden consumir esta reserva. Los descuentos de habilidades y las acciones exclusivas de movimiento siguen funcionando por separado.

| Fuente | Cuándo se añaden acciones físicas |
|---|---|
| Ofensiva | Al inicio del turno, una por rango. |
| Introspección | Al descansar, una vez por turno. |
| Potencia física III | Tras el tercer golpe básico o lanzamiento normal del turno. |
| Rebuscar | Al recoger piedras por primera vez en el combate. |
| Acorralado | Una por cada umbral de salud activo al comenzar el turno. |
| Berserker | Dos al activar la habilidad. |
| Drones | Al comenzar el turno, una por rango. |
| Sobremarcha | Una por cada tres cargas acumuladas. |

Cuando hay varias fuentes, los golpes cuerpo a cuerpo gastan primero las acciones de Berserker para conservar su bonificación y la interacción con Frenesí II. Al recoger o lanzar se gastan primero las demás acciones físicas. Solo los golpes cuerpo a cuerpo activan esos dos beneficios de Berserker.

Sobremarcha suma una carga por cada tres puntos de Maestría al empezar el turno. Aplicar o renovar encantamientos no genera cargas. El excedente se conserva dentro del combate. Con 8 cargas consigues 2 acciones físicas y quedan 2 cargas. Si gastas solo una acción física y terminas el turno, la otra caduca y sigues teniendo las 2 cargas. Los beneficios sobre el equipo encantado se mantienen.

Al importar una partida anterior se recuperan las acciones restringidas pendientes del turno activo. Si había 3 o 4 cargas guardadas se convierten al nuevo umbral al reanudar el turno del personaje. Las acciones normales ya concedidas permanecen disponibles.


Los módulos ES no se cargan abriendo `index.html` directamente como archivo. En GitHub Pages, abre la URL publicada. Los guardados locales pertenecen al navegador y al origen (incluido el puerto); si cambias de origen o dispositivo, exporta primero la campaña y luego importa el JSON.

## Atributos y combate

Se cuentan bloques completos de puntos efectivos. Los requisitos del equipo, las ranuras y el aprendizaje conservan sus reglas de inversión. Esta sección sustituye las fórmulas anteriores del historial.

| Atributo | Beneficios |
|---|---|
| Fuerza | Cada 3 puntos añade 1 al daño del arma antes de aplicar el coeficiente de alcance. Una ranura de reliquia cada 4, además de las dos iniciales. Se mantiene el presupuesto de equipo. |
| Agilidad | Orden de iniciativa, +1 movimiento cada 3, +1 durabilidad máxima de armadura cada 5 y +1 acción cada 7. |
| Intelecto | +1 punto de habilidad por punto. |
| Astucia | +1 daño por cada 2 en técnicas individuales o por cada 3 en área. +1 FV máxima cada 5. |
| Aguante | +2 PS máximos por punto. Al inicio del turno recuperas 1 PS cada 5, hasta el máximo. |
| Espíritu | +1 FV máxima por punto y +1 regeneración de FV cada 3. |
| Versatilidad | +1 PS máximo y +1 daño general cada 3. +1 movimiento cada 4. |
| Suerte | Daño crítico adicional de 1 + Suerte. Frecuencia de 7 menos un golpe por cada 10, con un mínimo de 4. |
| Maestría | Cada 3 puntos se activa el beneficio correspondiente a la clase. |
| Destreza | +1 daño cada 2 en golpes normales de cualquier alcance y lanzamientos normales. +1 salvamento cada 10. |

El arma aporta el 100 % en cuerpo a cuerpo y el 50 % redondeado hacia abajo a distancia. El bono general se añade una sola vez al daño base antes de los multiplicadores propios de la técnica. Con 12 de Versatilidad, 12 de Astucia y 12 de Destreza se suman 10 al golpe básico o lanzamiento, 10 a la habilidad individual y 8 por objetivo en área. Los golpes básicos potenciados por Superencantamiento conservan su naturaleza de golpe básico. Sobrecapacidad mantiene su porcentaje explícito de Astucia.

## Progresión, recompensas y reliquias

Cada victoria de campaña concede una recompensa aleatoria: 50 % una reliquia, 40 % un manual de atributo y 10 % un libro de talento. Las prácticas no conceden botín y cada combate solo puede pagarlo una vez. No se generan recompensas retroactivas al cargar partidas antiguas.

El inventario de reliquias es compartido, pero cada unidad solo puede estar equipada por un personaje a la vez. No se pueden equipar dos copias del mismo tipo en un personaje. Hay 25 reliquias de recompensa y cinco reliquias adicionales en la tienda. Cada personaje comienza con dos espacios y obtiene uno más por cada cuatro puntos efectivos de Fuerza. Al retirar una reliquia que aporta Intelecto o Fuerza, el juego bloquea la acción si deja habilidades aprendidas o equipo por encima del presupuesto; indica cuántos puntos liberar y nunca borra habilidades ni equipo automáticamente.

Los manuales de Fuerza, Agilidad, Intelecto, Astucia, Aguante, Espíritu, Versatilidad, Suerte, Maestría y Destreza añaden permanentemente un punto de ese atributo. El Manual de Intelecto también añade su punto de habilidad correspondiente. El Libro de Talentos añade un punto de talento. Los libros se consumen en el refugio y sus mejoras no se convierten en puntos de atributo libres.

Al alcanzar los niveles 3, 6, 9 y siguientes, el grupo obtiene una elección de rasgo entre tres opciones aleatorias. Cada rasgo otorga bonificaciones de atributos compartidas por todo el grupo y sus repeticiones se acumulan. Las elecciones pendientes se conservan en el guardado.

Las activaciones descritas como «una vez por combate» se reinician en cada combate, no al completar una misión de varios encuentros. Las activaciones «una vez por turno» se reinician al comenzar el turno del portador. Los identificadores internos de clase y las partidas guardadas anteriores se mantienen compatibles; las reliquias antiguas se convierten a unidades con identificadores únicos.

El área depende del diseño, aunque solo quede un enemigo. Incluye conos, líneas, barridos, ondas y rebotes. Maniobra calcula el rebote como fracción del impacto inicial. Ráfaga concentra sus proyectiles en el mismo blanco y suma el bono una vez al primer proyectil. Extracción en masa usa área. Las minas de contacto son individuales y las de proximidad son de área.

Cada proyectil de Lluvia de estrellas quita 1 PS, incluso con Adaptación. El daño de Torreta automática equivale a la munición más el nivel de la habilidad más 1. Torreta de hombro añade 0, 1, 1, 2 o 3 según el nivel. Ambas siguen sujetas a las defensas del blanco. Los familiares y los efectos periódicos conservan sus fórmulas propias. Las curaciones directas conservan su escala y los robos de vida siguen dependiendo del daño efectivo.

Los salvamentos se preparan al iniciar el combate y se gastan al esquivar. Superreflejos mantiene su carga independiente. Recalcular la durabilidad máxima no repara la armadura. Acorralado evalúa los PS después de la regeneración inicial, que puede sacar al bárbaro del umbral. El guardado mantiene la iniciativa en curso, las cargas ya consumidas y la durabilidad restante.

## Comprobaciones

Con Node.js instalado, ejecuta `node pruebas.cjs` en la carpeta extraída. El comando ejecuta las mismas pruebas unitarias y de integración que `node --test tests/unit/*.test.mjs tests/integration/*.test.mjs`. Las pruebas importan los catálogos y los módulos ES de producción; las regresiones integradas crean instancias reales aisladas de `createGame` con una plataforma simulada. Ya no se evalúa el código fuente como texto. No se duplica la lógica del juego ni se añaden dependencias. Comprueban acciones físicas, Sobremarcha, umbrales, ataques, regeneración, migración, encantamientos, maestrías enemigas, configuraciones de arquetipos, recompensas, libros, rasgos, inventario de reliquias y sus activaciones. No hace falta Node.js para jugar. El detalle de suites, requisitos de Playwright, recorrido en navegador, integración continua y límites está en [docs/testing.md](docs/testing.md).

## Estructura de archivos

- `index.html` contiene la estructura HTML de la página.
- `css/` contiene los estilos compartidos y de vistas; `css/game.css` es la base.
- `js/main.mjs` inicia la aplicación y `js/game.mjs` es la fachada pública de la sesión; las reglas viven en `js/systems/`, la composición en `js/engine/` y la interfaz en `js/ui/`.
- `js/data/catalogs.mjs` agrupa los exports de datos.
- `js/data/attributes.mjs`, `class-catalog.mjs`, `abilities.mjs`, `weapons.mjs`, `armor.mjs`, `maps.mjs` y `portraits.mjs` separan los catálogos.
- `js/data/classes/` contiene las habilidades finales organizadas por clase; `common-abilities.mjs` conserva las compartidas.
- `js/data/talents.mjs` compone los talentos finales desde los módulos por clase de `js/data/classes/*/talents.mjs`; `relics.mjs`, `progression.mjs`, `items.mjs` y `throwables.mjs` contienen otros datos de campaña.
- `js/data/player-progression.mjs` centraliza las reglas de subida de nivel y puntos iniciales (reutilizando `POINTS`). `js/systems/player-progression.mjs` aplica la progresión del grupo, la concesión y el reparto de puntos de atributo y el gasto de puntos de talento sin acceder al DOM ni al estado global.
- `js/systems/player-attributes.mjs` suma atributos, equipo, auras y rasgos. `js/systems/player-stats.mjs` calcula la ficha y las contribuciones al daño. Consulta el orden de las bonificaciones y la preparación para experiencia futura en [Arquitectura](docs/architecture.md).
- `js/data/enemy-repertoires.mjs` define los perfiles enemigos. `js/systems/enemy-repertoires.mjs` selecciona las técnicas, calcula los rangos y restaura el aprendizaje de partidas guardadas.
- `js/data/enemies.mjs` define la presentación de los arquetipos enemigos; los módulos de `js/systems/enemy-generation.mjs`, `enemy-stats.mjs` y `enemy-equipment.mjs` generan los grupos, sus estadísticas y su equipo. La IA de combate vive en `js/systems/enemy-ai.mjs`.
- Los módulos de `js/systems/` gestionan las reliquias y sus efectos, los libros, los rasgos compartidos y las recompensas. Se prueban directamente con `node pruebas.cjs`.
- `docs/architecture.md` describe la arquitectura vigente tras la fase 9.5; `docs/testing.md` reúne las pruebas y `docs/refactoring-history.md` conserva el historial de fases.
- Los héroes se muestran con modelos y retratos 3D; `assets/portraits/` se conserva como recurso histórico.

La aplicación usa módulos ES nativos y rutas relativas: no requiere compilación ni instalación de dependencias y puede publicarse desde una ruta de subdirectorio en GitHub Pages.

## Maestrías enemigas

Se activan gratis en los nuevos encuentros de campaña. Los efectos de inicio de turno se resuelven antes de comprobar el aturdimiento. Los ejercicios guiados conservan su composición anterior. Los combates guardados conservan las tiradas y el equipo.

- Teurgo. Cura tantos PS como su nivel al aliado vivo con menor porcentaje de salud, incluido él mismo. Se aplican las reglas de curación y Parasitación.
- Arcanista. Lanza un misil por nivel a personajes elegibles al azar. Cada impacto quita exactamente 1 PS sin modificadores, críticos, absorción ni salvamentos. La invulnerabilidad, el estado subterráneo y las ilusiones que impiden elegir al personaje lo excluyen del sorteo. Cada objetivo pierde como máximo 1 de durabilidad por lluvia.
- Bárbaro. Los ataques del equipo suman 1 de daño en los niveles 1 a 3 y otro punto por cada tres niveles posteriores. Las auras se acumulan hasta que muere el bárbaro o agota su Aura.
- Hechicero. Cada nivel impar suma 1 de reducción de daño y cada nivel par añade 1 a la durabilidad de armadura.
- Encantador. Encanta una pieza al azar entre las que aún están libres, incluidas las propias. El arma gana 2 de daño y otro punto cada tres niveles. La armadura gana 1 de protección y 1 de durabilidad incluso si está rota. A partir del nivel 4 se suma un punto cada tres niveles alternando durabilidad y protección. Cuando todas las piezas tienen encantamiento, repara armaduras dañadas. Agotar el Aura impide aplicar más encantamientos.
- Zahorí. El Centinela inicia con Tierra y Oso, el Devastador con Agua e Hidra, el Duelista con Aire y Halcón, el Hostigador con Salvaje y Escarabajo, el Taumaturgo con Fuego y León y el Auxiliar con Deformidad y Bestia del caos. Cada familiar empieza con 1 PS y 1 de daño antes de sumar 1 PS por nivel impar y 1 de daño por nivel par. Tiene una acción tras su dueño y desaparece si este cae. La escuela identifica el ataque mágico del zahorí, que conserva las reglas del ataque mágico común.
- Místico. Sin Maestría enemiga por ahora.

## Equipamiento hasta 50 de Fuerza por pieza

El catálogo conserva los modelos antiguos. Hay 277 armas, 217 prendas y armaduras contando la ropa de aprendiz, y 105 piezas de mano secundaria. La cifra F indica cuánta Fuerza ocupa cada pieza. Las tres ranuras comparten el presupuesto. El número Mk identifica la versión dentro de su familia.

Los requisitos posibles son 0, 1, 3, 5, 7, 10, 12, 15, 17, 20, 22, 25, 27, 30, 32, 35, 37, 40, 42, 45, 47 y 50. Una pieza sube un grado por tramo. Un arma de dos manos y una armadura pueden sumar hasta 100 F. Con tres ranuras ocupadas se puede llegar a 150 F. Cada 3 puntos de Fuerza efectiva añaden 1 al daño del arma antes de aplicar el coeficiente cuerpo a cuerpo o a distancia.

Las piezas equipadas en una partida anterior conservan su coste hasta que se sustituyen. Si vuelves a equiparlas, se aplica el requisito actualizado.

- Armas. Cada grado adicional suma 1 al daño del arma antes de las reglas de alcance y redondeo. Conservan los requisitos de clase, las manos ocupadas y las propiedades de la familia.
- Armaduras. A partir del Mk II, cada grado suma 2 de durabilidad, 1 por atributo propio y 8 monedas al precio. Cada dos grados añade 1 de protección a las familias que ya tenían protección. Se conservan las bonificaciones y penalizaciones de acciones.
- Mano secundaria. Cada grado añade 1 al bloqueo, daño o atributo de la pieza.
- Mercader. Elige la Fuerza de la armadura para comparar modelos y desbloquéala para el grupo. El equipo nuevo está disponible para los enemigos en encuentros nuevos. Cada enemigo elige entre los conjuntos compatibles de mayor coste que permite su Fuerza. Cada punto sobrante equipa un Medallón de Versatilidad sin ocupar una ranura. Cada medallón aporta 1 de Versatilidad. Por cada 3 puntos totales, incluido el aporte del arquetipo, el enemigo obtiene +1 PS y +1 daño. Se aplica al generar enemigos nuevos.

## Estadísticas enemigas

Cada enemigo de los siete arquetipos se genera al comenzar el encuentro. N es el nivel más alto del grupo. Las tiradas son enteras, uniformes e independientes, y se conservan al guardar.

- PS base de 4 + 2N a 8 + 2N. Centinela +2 PS por nivel en lugar del antiguo porcentaje. Devastador +15 %, Hostigador y Auxiliar −10 %, Taumaturgo −20 %. Se redondea al entero más próximo. Los jefes conservan 5 PS adicionales.
- FV base de 2 a 2 + N. Fuerza de 0 a N − 2 con mínimo 0. Astucia y Suerte de 0 a N. Agilidad de N − 1 a N + 2.
- Una acción base y otra por cada 7 de Agilidad. A partir del nivel 5 hay un 15 % de probabilidad por enemigo de obtener una acción adicional por turno durante todo el combate. La Agilidad añade una casilla de movimiento por cada 3 puntos y un punto de durabilidad de armadura cada 5. El desplazamiento sigue siendo independiente.
- El crítico aporta 1 + Suerte de daño. Se activa cada 7 ataques, uno menos por cada 10 de Suerte hasta un mínimo de 4. Desarmar e Inhibición crítica suspenden el contador.
- Daño base de 1 + la parte entera de (N − 1) / 2, más el aporte del arma y 1 por cada 3 de Fuerza antes de aplicar el coeficiente de alcance. A distancia se usa la mitad del aporte redondeada hacia abajo. El ataque mágico suma la mitad de Astucia redondeada hacia abajo. Cada 5 de Astucia otorgan 1 FV máxima.
- El equipo se sortea entre combinaciones compatibles con el arquetipo y la Fuerza, dando prioridad a las mejor valoradas. Con Fuerza 0 se usa un arma de una mano si el equipo típico es demasiado pesado. Los hostigadores usan un tipo fijo de proyectil por combate sin límite de munición. Las piezas aportan daño, bloqueo, protección y durabilidad. Los atributos secundarios del equipo no modifican las tiradas.
- Consulta Identificar enemigos para ver los valores. Los combates guardados conservan las tiradas y el equipo. Las prácticas guiadas emplean valores controlados.

## Bonificaciones de arquetipo

Cada intervalo cuenta solo los grupos completos de niveles. Los modificadores se aplican antes del primer turno.

- Centinela. +2 PS por nivel y +1 Protección cada 4 niveles. La protección propia se conserva al romperse la armadura.
- Devastador. +1 Fuerza por nivel antes de elegir equipo y +1 Versatilidad cada 2 niveles. Cada 3 de Versatilidad aportan 1 PS y 1 de daño. Cada 4 aportan 1 de movimiento.
- Duelista. +1 Agilidad cada 2 niveles y +1 daño cuerpo a cuerpo cada 3.
- Hostigador. +1 Destreza por nivel y +1 alcance cada 5. Cada 2 de Destreza suman 1 de daño normal. Cada 10 otorgan un salvamento.
- Taumaturgo. +1 Astucia por nivel y +1 FV al inicio de su turno cada 4 niveles.
- Auxiliar. +1 Espíritu por nivel (+1 FV por turno cada 3), que añade 1 FV máxima por punto, y +1 daño con habilidades cada 4 niveles.
- Místico. Solo recibe los beneficios comunes.

## Iniciativa por Agilidad

Cada enemigo tira de 0 a 3 al aparecer y suma el nivel del grupo menos uno. En grupos de niveles distintos se toma el mayor. La tirada se conserva. Cada ronda se ordena de mayor a menor Agilidad, con prioridad para los aliados en caso de empate. Las incorporaciones durante la ronda entran en la siguiente. Las partidas antiguas completan la ronda en curso con su orden original.

La barra superior marca el turno activo con ▶ y los ya jugados con ✓. Consulta las estadísticas enemigas en Identificar enemigos.

## Enemigos

En cada encuentro nuevo el símbolo indica el arquetipo y el borde la clase. Despliega «Identificar enemigos» bajo el contador para consultar nombre, casilla, PS y alcance. Los combates guardados en versiones anteriores conservan sus enemigos hasta el siguiente encuentro.

Centinela (+2 PS), Devastador (+1 daño), Duelista (3 casillas), Hostigador y Taumaturgo (alcance 3), Auxiliar (alcance 2). El Místico aparece como tipo independiente. Las técnicas de clase, el apoyo especializado y la imitación quedan pendientes.

## Menú de combate

Abre Habilidades o Arrojadizos desde Acciones. Cada página muestra hasta seis opciones. Volver regresa a las acciones básicas. Recoger piedras permanece en el menú principal.

## Fichas de personaje

En la creación y el refugio, selecciona un personaje y abre Estadísticas, Habilidades, Talentos o Equipamiento. Los números indican los puntos disponibles. Cada ficha recuerda su página y sus filtros mientras sigues en el menú. Puedes buscar por nombre o descripción sin escribir tildes.

## Sobremarcha

Con Adaptación, el místico obtiene las cargas al iniciar su turno si mantiene el vínculo con un encantador vivo hasta ese momento. Establecer el vínculo no genera cargas.

Por cada 3 puntos de Maestría del encantador, las armas que encanta conceden +1 de daño y las armaduras con durabilidad obtienen +1 de durabilidad máxima. Se calcula al aplicar el encantamiento. La durabilidad adicional se concede una sola vez por cada nuevo máximo alcanzado.

El encantador gana una carga por cada 3 puntos de Maestría al iniciar su turno. Aplicar o renovar encantamientos no genera cargas. Cada 3 cargas recibe una acción física. Conserva el excedente hasta el final del combate. Sustituye las bonificaciones genéricas de daño y reducción de daño.

Extrae el ZIP y abre index.html. En Practica.html elige «Mejorar arma y Forja». Comienzas con tres mejoras y el siguiente golpe será crítico. Golpea al enemigo adyacente y usa Mejorar arma para probar la activación gratuita.

## Mejorar arma

Requiere un arma cuerpo a cuerpo. Cuesta 1 acción y 2 FV de base. Una vez por turno, añade +1 al daño cuerpo a cuerpo hasta que termina el combate. Los límites de los niveles I a V son +2, +3, +4, +5 y +6. Se combina con los encantamientos de arma y Superencantamiento.

- Herrero concede 1, 2 o 3 mejoras al empezar cada combate si conoces la habilidad y llevas un arma compatible. Respeta el máximo aprendido.
- Perfeccionamiento concede +2 Destreza al llegar al máximo. En nivel II también añade +2 Agilidad y +2 Versatilidad.
- Forja en caliente prepara la próxima mejora sin coste de acción tras un crítico cuerpo a cuerpo. En nivel II también evita gastar FV. Solo se puede guardar una activación. Se conserva entre turnos, sin permitir dos mejoras en el mismo turno.
- Acero encantado añade 1 de daño de habilidades por cada dos mejoras en nivel I y por cada mejora en nivel II.

## Práctica de Bengala y Lastre

Extrae el ZIP y abre index.html. En Practica.html elige «Bengala y Lastre». El primer rival tiene tres acciones y está a un ataque de conseguir un crítico. Prueba Encantamiento pesado, Superencantamiento y Golpear. La campaña conserva sus enemigos de una acción sin críticos naturales.

## Bengala

Cuesta una acción y 1 FV de base. Se lanza a movimiento + 5. Cada encantador mantiene una zona durante dos turnos. El borde amarillo señala la zona. La bonificación depende de la posición actual del enemigo y no se acumula al superponer bengalas.

| Nivel | Radio | Alcance adicional contra enemigos iluminados |
|---|---:|---:|
| I | 1 | 2 |
| II | 2 | 2 |
| III | 2 | 3 |
| IV | 3 | 3 |
| V | 3 | 4 |

- Misiles luminosos requiere conocer Bengala para producir su efecto. Misil rápido genera Bengala I o, en nivel II, una del nivel aprendido.
- Bengala incendiaria inflige 2, 4 o 6 de daño al desplegar la zona, sin sumar Astucia.
- Fuego de cobertura duplica el avance hacia el crítico en el primer ataque o los dos primeros por enemigo iluminado. El equipo comparte esas oportunidades. Salir y regresar no las repone.

## Encantamiento pesado

Una acción, cuerpo a cuerpo, una vez por combate. Cuesta 5, 4, 3, 2 o 1 FV de base. Resta una acción por turno durante el resto del combate. Requiere al menos dos acciones disponibles en el objetivo. No se acumula. Lastre resta además 1, 2 o 3 casillas de movimiento, mínimo una.

## Otros talentos

- Artífice evita el coste de acción de los primeros 1, 2 o 3 encantamientos normales por combate. Conserva el coste de FV.
- Resonancia de Aura concede 1 de Astucia por personaje encantado y en nivel II por pieza encantada por el propio encantador.
- Imbuir I y II permiten al primer ataque del portador en cada turno ignorar 1 o 2 puntos de protección, respectivamente.
- Revestimiento I y II evitan la primera o las dos primeras pérdidas de durabilidad en cada turno del portador.
- Sobrecapacidad aporta 1, 2 o 3 de Astucia permanente y suma el 50 %, 75 % o 100 % de la Astucia al golpe superencantado.
- Inhibición crítica bloquea los críticos del enemigo durante 1, 2 o 3 turnos tras un golpe superencantado.
- Combustión quema en el origen al activar Patines propulsores. Daño de 1, 2 o 2 durante 2, 2 o 3 turnos. En nivel III el radio pasa de 1 a 2.
- Minas aturdidoras aturde por un turno a quien active la primera mina del combate. En II cuenta cada tipo de mina por separado.

## Práctica de armaduras

Se retiró Dron de combate. Al cargar una partida anterior se liberan los puntos de habilidad invertidos y se retira el dron desplegado. Drones, Torreta automática y Torreta de hombro se conservan.

Extrae el ZIP y abre index.html. En Practica.html, elige «Armaduras y Obra maestra» para probar los seis encantamientos a nivel V.

## Encantamientos de armadura

Los niveles I a V otorgan respectivamente +2, +3, +4, +5 y +7 hasta el fin del combate.

| Encantamiento | Estadística |
|---|---|
| Serenidad | Espíritu |
| Clarividencia | Astucia |
| Adaptabilidad | Versatilidad |
| Fortaleza | Aguante |
| Habilidad | Destreza |
| Ligereza | Agilidad |

El nuevo encantamiento reemplaza el de la armadura y conserva el del arma. Vitalidad pasa a llamarse Fortaleza y Reserva de Aura pasa a ser Serenidad. Ambas conservan su nivel aprendido. Cambiar repetidamente de encantamiento no repone PS ni FV gastados.

Obra maestra añade 5 puntos de Agilidad, Versatilidad y Aguante a su objetivo hasta el final del combate. Se acumula con ambas piezas encantadas. Fortaleza V y Obra maestra suman 12 de Aguante. Serenidad V y Canalización V suman 14 de Espíritu y mantienen la penalización de 7 al daño infligido por Canalización.

## Práctica de armas

Extrae el ZIP y abre index.html. En Practica.html elige «Encantamientos de arma V» para probarlos sobre el encantador o un compañero. Cada arma admite un solo encantamiento. La armadura conserva el suyo.

## Encantamientos de arma

| Efecto por nivel | I | II | III | IV | V |
|---|---:|---:|---:|---:|---:|
| Filo encantado · daño por turno | 1 | 2 | 2 | 3 | 4 |
| Duración de Desgarro | 2 | 2 | 3 | 3 | 3 |
| Amplificación · daño adicional de habilidades | 1 | 2 | 3 | 4 | 5 |
| Alcance adicional de habilidades a distancia | 0 | 0 | 1 | 1 | 2 |
| Precisión · daño crítico adicional | 1 | 2 | 3 | 4 | 5 |
| Primeros golpes básicos con avance doble por turno | 0 | 0 | 1 | 1 | 2 |
| Contundencia · desgaste adicional | 1 | 2 | 2 | 3 | 4 |
| Turnos de provocación | 1 | 1 | 2 | 2 | 3 |
| Propulsión · daño adicional de arrojadizas | 1 | 2 | 3 | 4 | 5 |
| Alcance adicional de arrojadizas | 0 | 0 | 1 | 1 | 2 |
| Canalización · Espíritu adicional | 3 | 4 | 5 | 6 | 7 |
| Canalización · daño sacrificado | 3 | 4 | 5 | 6 | 7 |

Filo encantado y Contundencia se activan en el primer golpe básico cuerpo a cuerpo de cada turno con el encantamiento. El Desgarro se renueva sin acumularse. Canalización mantiene intactas las curaciones y los escudos.

Al cargar partidas anteriores, Amplificación conserva el mayor nivel entre Amplificación y Proyección. La diferencia de puntos de habilidad queda disponible automáticamente.

## Práctica de misiles

Extrae el ZIP y abre index.html. En Practica.html elige «Misil rápido y Bombardeo». Empiezas con una acción. Lanza una granada y luego dispara los misiles con cero acciones.

## Misil rápido

Elige un enemigo a distancia de movimiento + 3. La explosión inmediata afecta solo a enemigos en radio 1. Cada disparo cuesta 0 acciones y 2 FV de base. A niveles I a V el daño base es 4, 6, 8, 10 o 12 más Astucia y la munición inicial es 1, 1, 2, 2 o 3. Se repone al iniciar cada combate.

El daño aumenta en el porcentaje de PS perdido por cada enemigo al impactar. El daño adicional se redondea hacia abajo antes de aplicar protección.

- Misil de racimo I amplía el radio a 2. El nivel II añade dos casillas al alcance.
- Reserva de emergencia I aporta un misil al caer al 50 % de PS o menos. El nivel II añade otro al 25 % o menos. Cada umbral se activa una vez por combate. Es posible superar la munición inicial.
- Bombardeo detona únicamente las granadas propias cuyo centro esté dentro del radio del misil, incluida la posición actual de las granadas de plasma. Primero se resuelve el daño del misil. Cada granada conserva su radio sin iniciar una reacción en cadena.

## Práctica de Arpón y sabotaje

Extrae el ZIP y abre index.html para jugar. En Practica.html elige «Arpón y sabotaje» para probar las dos habilidades y los cinco talentos a nivel máximo de talento.

## Arpón

Cuesta 1 acción y 1 FV de base. Golpea a un enemigo adyacente con daño base de 1 a 5 según el nivel, más arma completa, aporte de Fuerza y Astucia. El cable dura 1, 1, 2, 2 o 3 turnos. Solo admite una conexión por participante. Puedes soltarlo gratis desde el panel lateral.

Los dos personajes pueden moverse manteniendo la proximidad. Con Patines propulsores el objetivo sigue el recorrido del encantador, pasa por su casilla de partida y activa las minas que pisa. Un enemigo inmovilizado impide el arrastre.

- Cable de acero I suma un turno. El nivel II reduce en 2 el daño de los ataques del enemigo a otros personajes.
- Arrastre suma 1 o 2 de daño por casilla arrastrada. Se aplica como un golpe al terminar el recorrido.

## Robot desmantelador

Cuesta 1 acción y 1 FV de base. Alcanza movimiento + 3. Elimina de 1 a 5 puntos de durabilidad según el nivel al instalarlo y al principio de cada turno del encantador. No inflige daño a los PS. Solo se puede colocar uno por enemigo acorazado.

- Con al menos 3 de durabilidad restante y suficientes acciones, el enemigo gasta una acción para retirarlo. Desmantelamiento avanzado I aumenta el coste a dos acciones y II impide retirarlo.
- Si el robot rompe la armadura, Sabotaje garantiza uno o dos críticos de su dueño contra ese rival. Se conservan al atacar a otro y no gastan el progreso natural. Para probarlo en la práctica, instala primero el robot en el enemigo adyacente y deja que termine su trabajo al iniciar tu siguiente turno antes de golpearlo.

## Autodestrucción

En nivel I la torreta automática explota tras disparar su último proyectil. En nivel II también explota si la destruyen. Inflige 4 + nivel de Torreta automática + Astucia a enemigos en radio 2. Puedes volver a instalarla. No afecta a las torretas de hombro.

## Práctica de definitivas

Extrae el ZIP y abre index.html para jugar. Para probar cada definitiva por separado, abre Practica.html y elige su nombre. Recarga la práctica para cambiar de escenario.

## Definitivas del encantador

A partir de nivel 20 elige una de las tres por 3 puntos de habilidad. Cada una tiene un solo nivel, cuesta de base 3 acciones y 3 FV y puede activarse una vez por combate.

- Tiempo bala requiere Disparo de pulsos aprendido, no una pistola. Durante este turno, los seis siguientes disparos normales usan acciones reservadas y cuestan 0 FV, pero consumen un proyectil cada uno. Se pueden completar aunque la activación agote el Aura. Disparo rápido y Retroalimentación funcionan normalmente.
- Exotraje dispone de 15 PS más el nivel del encantador. Resta 3 al daño entrante y absorbe el resto hasta romperse. Solo el daño sobrante llega a las defensas personales. Concede +5 Fuerza, +3 al golpe básico cuerpo a cuerpo y resta 2 casillas de movimiento con un mínimo de 1. El robot repara el traje en lugar de la armadura.
- Eyección está disponible dentro del traje. Por 1 acción y 0 FV, selecciona una casilla libre hasta 4 casillas de distancia. El traje explota en el origen e inflige daño base igual al nivel del encantador a los enemigos adyacentes.
- Obra maestra otorga +5 de Agilidad, +5 de Versatilidad y +5 de Aguante al portador hasta el fin del combate sin reemplazar otros encantamientos. Se puede aplicar a uno mismo o a un compañero a distancia de movimiento + 3.

## Robótica y Recolector

Extrae el ZIP y abre index.html. En Practica.html elige «Probar robots» para equipar a cuatro personajes con armaduras dañadas.
 
En «Probar robots», Recolector II añade 6 piedras al inicio de cada turno del encantador, incluido el primero. En nivel I aporta 3. Funciona incluso con el Aura agotada y no consume acciones, FV ni espacios de Robótica.

## Robótica

Cada instalación cuesta 1 acción y 2 FV, con alcance de movimiento + 2. Puedes equiparte a ti o a un compañero con un dispositivo de cada tipo. Se retiran al cambiar de combate.

| Nivel | Reparación por turno | Durabilidad extra máxima | Cargador de ambas torretas | Alcance de hombro | Daño adicional de hombro |
|---|---:|---:|---:|---:|---:|
| I | 1 | 1 | 5 | 3 | 0 |
| II | 1 | 2 | 6 | 3 | 1 |
| III | 2 | 3 | 7 | 4 | 1 |
| IV | 2 | 4 | 8 | 4 | 2 |
| V | 3 | 5 | 9 | 5 | 3 |

El robot repara al inicio del turno del portador, incluso con la armadura rota. Requiere una pieza con durabilidad. Si ya estaba completa al empezar el turno, la reparación se acumula como durabilidad temporal. Los golpes gastan primero esa reserva. La reparación manual solo alcanza el máximo normal.

La torreta de hombro consume un proyectil del encantador al instalarla. En su turno, el encantador puede cargar más desde el panel derecho sin coste de acción. Al terminar el turno del portador, dispara al enemigo más cercano en alcance. Si no encuentra objetivo, conserva el proyectil.

El límite inicial de cada encantador es un robot de cada tipo. Robótica suma uno de cada tipo. Cada nivel de Mantenimiento automatizado añade un reparador y cada nivel de Artillería portátil añade una torreta de hombro. Ambas especializaciones tienen dos niveles y pueden aprenderse por separado.

## Explosivos y práctica de plasma

Extrae el ZIP y abre index.html para jugar. Para probar Plasma III abre Practica.html y elige «Probar granadas de plasma». Para granadas normales elige «Probar encantamientos y artilugios».

## Explosivos

Cada personaje recupera todas las cargas al iniciar un combate. Las dos minas tienen contadores separados.

| Nivel | Granadas | Minas de cada tipo | Daño de granada o proximidad | Daño de contacto |
|---|---:|---:|---:|---:|
| I | 3 | 1 | 4 | 6 |
| II | 4 | 1 | 6 | 8 |
| III | 6 | 2 | 8 | 10 |
| IV | 7 | 2 | 10 | 12 |
| V | 9 | 3 | 12 | 14 |

Suma Astucia al daño de la tabla. Las granadas normales admiten casillas vacías. El borde naranja marca la zona que alcanzarán al inicio del próximo turno de quien las lanzó. Solo dañan a enemigos.

Granadas de plasma I exige seleccionar un enemigo y lo sigue. Si muere, la granada permanece en su última casilla. En II causa 2 de daño al adherirse. En III causa 4 y el radio pasa de 1 a 2. La protección se aplica al impacto inicial y a la explosión por separado.

## Disparos de pulsos

Abre Practica.html y elige «Probar pistola de pulsos». El primer rival tiene dos ataques para probar la reducción de acciones. En campaña los enemigos con un solo ataque lo conservan. Usa cualquier arma que pueda equipar el Encantador. La pistola aporta +1 daño y +1 alcance a sus proyectiles, pero no se exige.

| Disparo | Acciones | FV | Daño base de I a V | Alcance | Protección ignorada |
|---|---:|---:|---|---|---|
| Normal | 1 | 1 | 3 / 4 / 5 / 6 / 7 | Alcance de arrojadiza + 3 | 1 |
| Intensificado | 1 | 2 | 6 / 8 / 10 / 12 / 14 | Alcance de arrojadiza + 3 | 50 %, redondeado hacia arriba |
| Cargado | 2 | 3 | 10 / 13 / 16 / 19 / 22 | Alcance de arrojadiza + 5 | Toda |

Suma Astucia, el daño de la munición y la mitad del daño del arma (una sola vez). Cada disparo consume una arrojadiza según el orden de preferencias, o la más potente disponible; si no quedan, dispara una piedra sin gasto de inventario. Cargado resta una acción en el próximo turno, con un mínimo de una. Solo los otros dos disparos avanzan el contador de Disparo rápido.

- Munición alternativa ahorra automáticamente la FV del primer pulso normal por combate; II también del primer intensificado y III de los dos primeros de cada tipo. El proyectil se consume normalmente. Tiempo bala, Ingenio y Potenciación tienen prioridad.
- Disparo rápido dispara sin acción ni FV (gastando su propio proyectil) cada cuatro tiros en nivel I y cada tres en II y III. Busca otro enemigo al alcance más cercano al tirador. Si no lo hay, repite sobre el original si vive y sigue al alcance de la nueva munición. Usa el nivel aprendido del normal o I si falta. En III utiliza el intensificado si se conoce.
- Retroalimentación requiere Disparo rápido. El proyectil extra hereda el crítico y en nivel II recibe un 50 % más de daño antes de la protección si repite objetivo; III también si cambia de enemigo.

## Taller de práctica

Extrae el ZIP y abre index.html. Para probar al encantador sin modificar la campaña, abre Practica.html y elige «Probar encantamientos y artilugios». La práctica usa un guardado independiente. Recarga para reiniciar.

## Encantamientos

Elige a un compañero o al propio encantador. Cada personaje admite un encantamiento de arma y uno de armadura hasta el fin del combate. Un nuevo efecto sustituye al anterior de la misma pieza.


## Combate y artilugios

- El encantador puede equipar pistolas o armas cuerpo a cuerpo. Para Superencantamiento equipa un arma cuerpo a cuerpo, usa la habilidad (1 acción y 1 FV) y después Golpear. El golpe se multiplica por 250/260/275/290/300 %. Solo Sobrecapacidad añade Astucia después del multiplicador. Conserva el encantamiento del arma.
- Patines propulsores cuestan 1 FV y ninguna acción. El siguiente movimiento de ese turno es gratis y gana 5 a 9 casillas según el nivel. Una vez por turno.
- Granada mágica tiene radio base 1. La mina de contacto (✹) se activa al pisarla. La de proximidad (◎) se activa si hay un enemigo en radio 1 y afecta a todos los enemigos de ese radio.
- La Torreta automática reemplaza a la de pulsos. Elige la primera arrojadiza al desplegarla y usa los botones de carga para añadir otras, hasta cinco en nivel I y nueve en nivel V. La carga no consume acciones. La torreta permanece fija y dispara al enemigo más cercano en alcance antes de cada fase enemiga. No gasta munición si no hay objetivo. Las arrojadizas transferidas se quedan en la torreta.
- Drones I y II conceden una o dos acciones físicas adicionales por turno.

## Corrección del hechicero

Sacrificio final protege durante dos fases enemigas en todos los niveles. Su coste baja de 5 FV a 1 FV.

## Historial
# Tierras Quebradas · 0.31.0

Extrae el ZIP. Abre index.html para jugar o Practica.html para probar al hechicero o al bárbaro. La práctica usa un guardado independiente. Recarga la página para reiniciar.

La práctica del hechicero empieza con 12 acciones, dos esqueletos, Osamenta II y las nueve habilidades en nivel III. El segundo hechicero tiene Reanimar para comprobar la restricción de Sacrificio final.

## Hechicero · 30 habilidades y 32 talentos

Las nueve habilidades normales tienen cinco niveles y cuestan una acción. Salvo Escudo divino y Sacrificio final, el coste base aumenta en 1 FV en los niveles III y V, como en el resto de la clase.

- Égida (3 FV base) otorga escudos en radio movimiento +2. Protección 1/1/2/2/3 y durabilidad 2/3/3/4/4. Repara los escudos activos. Una vez por combate.
- Santuario (2 FV base) marca una zona turquesa de radio 2 durante dos turnos. Protección igual al nivel de habilidad y una casilla menos de movimiento enemigo. Un santuario por hechicero. Al superponerse se aplica la protección mayor.
- Explosión cadavérica (1 FV base) sacrifica un esqueleto aliado. Inflige 3/5/7/9/11 + Astucia a enemigos en radio 2.
- Armadura ósea (1 FV base) requiere elegir primero un esqueleto aliado y después un personaje aliado o al propio hechicero. Protección igual al nivel de habilidad hasta finalizar el combate. Una por personaje.
- Osamenta I recupera 1 FV por sacrificar un esqueleto. Osamenta II permite un sacrificio sin gastar acción por turno, compartido entre ambas habilidades.
- Marchitamiento espiritual (2 FV base) aplica 1/1/2/2/3 cargas de Entumecimiento espiritual por acción ofensiva durante dos turnos enemigos. Una vez por combate.
- Cristalización forzada (2 FV base) incrusta 1/1/2/2/2 cristales y genera 1/1/1/1/2 al comenzar los siguientes 2/3/3/4/4 turnos del hechicero. Respeta el límite de cristales. Una vez por combate.
- Hibernación (2 FV base) evita el daño hasta el comienzo del siguiente turno del objetivo. Usarla sobre ti termina tu turno. Alcance de movimiento +1 a +5. Una vez por combate.
- Escudo divino (5/4/3/2/1 FV) evita daño y nuevos efectos hostiles hasta tu próximo turno. Permite seguir actuando. Una vez por combate.
- Sacrificio final (5/4/3/2/1 FV) elimina efectos negativos de un compañero y le otorga invulnerabilidad durante 1/2/3/4/5 fases enemigas. El hechicero muere sin posibilidad de preservación ni reanimación en ese combate. Vuelve en el siguiente encuentro.

## Historial
# Tierras Quebradas · 0.30.0

Extrae el ZIP y abre index.html para elegir al místico. Practica.html sigue siendo el entrenamiento del bárbaro.

El místico tiene 29 talentos con 60 niveles.

- Resistencia del Eco II y III otorgan 8 y 12 PS máximos en total.
- Potencia del Eco II y III añaden 4 y 6 de daño total a Imitar y a las técnicas mágicas copiadas.
- Parasitación II desvía el 75 % de la curación efectiva, redondeando hacia abajo y sin superar los PS máximos.
- Plagio II suma también la Suerte del imitado mientras dura Imitar. Para enemigos sin Suerte definida se usa el número del encuentro.
- Unísono III añade 6 de daño en total.
- Disociación II elimina hasta dos efectos negativos al romper el vínculo una vez por turno.
- Reverberación III y Disonancia III elevan cada onda a 4 + Astucia. Interferencia II añade 2 por onda.

## Historial

# Tierras Quebradas · 0.29.0

Extrae el ZIP y abre index.html. Elige Místico para jugar con los talentos del Eco. Practica.html sigue siendo el entrenamiento del bárbaro.

- Falsa camaradería impide que los demás enemigos te seleccionen directamente mientras imitas. El imitado puede atacarte salvo que tengas Suplantación. En nivel II el engaño se prolonga una fase enemiga tras la Imitación. Durante esa fase el antiguo imitado puede reconocerte.
- Intercambio de identidad requiere Suplantación, Falsa camaradería I, Parasitación y Represalia III. Durante Imitar se intercambian las fichas del tablero y los demás enemigos priorizan atacar al imitado si pueden alcanzarlo. Las órdenes de Provocar mantienen prioridad. Cada personaje conserva su salud, estadísticas y habilidades. Al terminar la Imitación las fichas vuelven a su aspecto original.
- Los místicos no pueden aprender ni copiar definitivas.

## Historial

# Tierras Quebradas · 0.28.0

Extrae el ZIP y abre index.html para elegir al místico. Practica.html sigue siendo el entrenamiento del bárbaro.

- Disonancia I emite una onda de 2 + Astucia alrededor del antiguo aliado al romperse Vínculo. El nivel II añade otra alrededor del místico. No consume acciones ni FV.
- Interferencia I aumenta de una a dos casillas el radio de Reverberación y Disonancia. El nivel II conserva ese radio y añade 2 de daño por onda.
- Las ondas pueden solaparse. Con Alter ego ambas se originan en el místico.

## Historial

# Tierras Quebradas · 0.27.0

Extrae el ZIP y abre index.html para elegir al arcanista. Practica.html sigue siendo el entrenamiento del bárbaro.

- Firmamento I y II suman 1 y 2 puntos respectivamente a la FV máxima y al alcance de habilidades a distancia.
- Segar añade 1 de daño cuerpo a cuerpo y recupera 1 PS por impacto que cause daño.
- Bloqueo temporal exige conocer Ralentizar. Cada tres impactos cuerpo a cuerpo consecutivos contra el mismo enemigo lo aplica sin coste. Golpear cuerpo a cuerpo a otro enemigo reinicia la cuenta. El nivel II sustituye la primera activación por un aturdimiento de un turno. El III permite aturdir desde el primer impacto. El contador se conserva entre turnos.
- Forzar el destino añade 1 al daño directo de habilidades por cada 4, 3 o 2 puntos de Suerte efectiva según el nivel. Ráfaga recibe el bono una sola vez, como la Astucia.

## Historial

# Tierras Quebradas · 0.26.0

Extrae el ZIP y abre index.html. Practica.html ofrece un combate independiente con las tres técnicas nuevas a nivel III y una definitiva a elegir.

Las habilidades normales de las siete clases admiten cinco niveles. Cada mejora cuesta su nivel en puntos de habilidad. Las definitivas siguen siendo de nivel único. El catálogo incluye 28 habilidades de bárbaro.

Las tres técnicas nuevas se usan una vez por combate.

| Técnica | Acciones | FV | I | II | III | IV | V |
|---|---:|---:|---|---|---|---|---|
| Adrenalina | 0 | 2 | +1 acción | +2 acciones | +2 acciones y +3 movimiento | +2 acciones y +4 movimiento | +2 acciones y +5 movimiento |
| Desarmar | 1 | 1 | Golpe normal | +1 daño | +2 daño | +3 daño | +4 daño |
| Aura de protección | 1 | 2 | +1 durante 2 turnos | +2 durante 2 turnos | +2 durante 3 turnos | +3 durante 3 turnos | +3 durante 4 turnos |

Adrenalina dura el turno actual. Desarmar requiere ataque cuerpo a cuerpo e impide golpes básicos, lanzamientos normales y críticos durante el próximo turno del enemigo. Puede seguir usando habilidades.

El radio del aura equivale al movimiento del bárbaro y aumenta dos casillas desde el nivel III. Afecta al bárbaro y a sus aliados dentro del radio. Si coinciden varias auras se aplica la más fuerte. Cesa al morir o agotar el Aura.

## Historial

# Tierras Quebradas · 0.25.0

Extrae el ZIP. Abre index.html para jugar la campaña de cinco encuentros o Practica.html para probar las tres definitivas con un grupo de nivel 10. La práctica guarda por separado. Recarga Practica.html para elegir otro ataque.

El bárbaro tiene 25 habilidades y 36 talentos. A nivel 10 puede aprender una única definitiva por 3 puntos de habilidad. Cada una cuesta 3 FV y se usa una vez por combate.

- Disparo de francotirador consume 3 acciones. Elige un arma a distancia o una arrojadiza. Suma 4 de alcance y 15 de daño más Astucia. El crítico activa Puntería letal y conserva el progreso natural.
- Filotormenta consume 2 acciones. Con un arma cuerpo a cuerpo o sin arma, pulsa sobre el bárbaro junto a un enemigo. Tras cada uno de los dos primeros golpes, pulsa una casilla libre adyacente para avanzar o el propio bárbaro para quedarte. Cada giro golpea a todos los enemigos adyacentes y desgasta su armadura.
- Estampida consume 1 acción. Radio de movimiento +4, ampliable con Voz atronadora. Inflige 3 + Astucia y se beneficia de Sinfonía. Director de orquesta puede ahorrar la acción pero mantiene el coste de FV. El siguiente movimiento del bárbaro en este turno y de los aliados alcanzados en su próximo turno es gratis y tiene 5 casillas extra.

# Tierras Quebradas — v0.24.0 · Himno y Ejecutar

Extrae el ZIP y abre index.html. Catalogo.md incluye el recuento actualizado. El bárbaro tiene 22 habilidades y 36 talentos con 80 niveles.

- Himno cuesta 1 acción y 1 FV una vez por combate. El bárbaro y sus aliados a movimiento + 2 casillas recuperan 1 FV y añaden 2/4/6 al daño directo de su siguiente habilidad ofensiva. Voz atronadora amplía el radio.
- Orquesta otorga al bárbaro +1 Astucia por cada aliado afectado durante el combate. En nivel II cada participante recibe +1 por cada uno de los demás.
- Director de orquesta permite usar otro grito sin gastar acción ese turno. En nivel II también es gratis en FV.
- Sinfonía añade 1/2/3 de daño por cada grito anterior del mismo turno.
- Ejecutar cuesta 1 acción y 1 FV. Una vez por turno contra un enemigo adyacente por debajo del 50 % de PS. Añade 4/6/8 y Astucia al golpe.
- Verdugo ignora la mitad de la protección en nivel I y toda en nivel II al ejecutar.
- Masacre devuelve la FV gastada si Ejecutar mata. En nivel II también permite volver a ejecutar. Recuperar FV no restaura el Aura agotada.

## Versión anterior

- Provocar cuesta 1 acción y 1 FV. El enemigo solo persigue y ataca al bárbaro durante 1/2/3 turnos. Una vez por combate. Voz atronadora amplía su alcance.
- Ambos disparos gastan 3 acciones. Puedes elegir un arma a distancia equipada o consumir una arrojadiza. Al daño del ataque se suman Astucia y el bono de nivel.
- Disparo concentrado cuesta 1 FV, añade 2/4/6 de daño y recupera 3 FV al terminar. Gastar la última FV agota el Aura. Concentración I elimina el coste de acciones tras 4 lanzamientos normales. En nivel II requiere 3 y elimina también el coste de FV.
- Disparo potente cuesta 3 FV y añade 10/15/20 de daño. Puntería letal permite disparar sin gastar acciones tras un crítico una vez por turno. En nivel II ese disparo cuesta 1 FV.
- Berserker requiere un arma cuerpo a cuerpo y cuesta 1 acción y 1 FV. Una vez por combate concede dos acciones físicas en ese turno y 2 cargas si tienes Ira. Frenesí duplica la Ira por daño recibido hasta tu turno siguiente. En nivel II cada golpe básico cuerpo a cuerpo de Berserker también da 1 de Ira.
- Acorralado concede acciones físicas adicionales al comenzar el turno. Sus niveles añaden una acción física si tienes como máximo 50 %, 25 % y 75 % de PS respectivamente. Los umbrales se acumulan.

# Tierras Quebradas — v0.22.0 · Talentos del bárbaro

Extrae el ZIP y abre index.html. Consulta Catalogo.md para el recuento por clase. El bárbaro tiene 27 talentos, 60 niveles de talento y 16 habilidades.

- Onda de choque golpea al salir con Carga o Intervención y en nivel III también al llegar. Ímpetu amplía Carga. Guardaespaldas refuerza la intercepción.
- Voz atronadora amplía los cuatro gritos de alcance limitado. Grito desafiante ya cubre el tablero.
- Superreflejos añade un salvamento y en nivel II permite un contraataque por combate. A distancia necesita munición.
- Iniciativa acelera los críticos. Hendidura destruye armadura y Desgarrar causa hemorragia durante tres turnos. Fuerza descomunal mejora el daño de las piedras.
- Segundo aliento restaura la FV al quedar con 25 % de salud o menos una vez por combate. No restaura el Aura agotada.
- Sed de combate devuelve FV por baja. En nivel II la primera baja concede una acción, que se guarda para tu turno si la obtienes fuera de él. Aullido de victoria añade Ira por baja si aprendiste Ira.

# Tierras Quebradas — v0.21.0 · Auras II

Extrae el ZIP y abre index.html. Catalogo.md contiene el recuento y los nombres de las habilidades y talentos de cada clase.

Las diez auras del bárbaro dan +1 a todo el grupo en nivel I. En nivel II dan +3 al propio bárbaro y +2 a cada aliado. Los aportes de distintos bárbaros se suman.

- Potencia física. Ganas 1 de Destreza por cada 3 de Fuerza en nivel I y por cada 2 en nivel II. En nivel III, tras tres golpes básicos o lanzamientos normales en el mismo turno, obtienes una acción física. Se activa una vez por turno.
- Ingenio. Ganas 1 de Astucia por cada 3 de Intelecto en nivel I y por cada 2 en nivel II. En nivel III la primera habilidad de cada combate cuesta 0 FV y sigue consumiendo su acción.

Ambos talentos cuentan las auras activas al calcular los atributos.

# Tierras Quebradas — v0.20.3 · Rebuscar IV

Extrae el ZIP y abre index.html. Recoger piedras cuesta una acción. Rebuscar I da 7 piedras y Rebuscar II da 10 piedras y 2 cuchillos. Rebuscar III da 5 piedras, 5 cuchillos y 2 shurikens. Rebuscar IV da 5 piedras, 5 cuchillos, 3 shurikens y 1 tomahawk (+8 de daño, alcance movimiento +1). La primera recolección de cada combate concede una acción física durante ese turno.

# Tierras Quebradas — v0.20.0 · Ira

Extrae el ZIP y abre index.html. El bárbaro puede aprender dos gritos nuevos. Cada lanzamiento cuesta 1 acción y 1 FV.

- Conmocionar. Elige un enemigo a movimiento +3 o menos. Inflige 2/3/4 de daño más Astucia y aplica Atontamiento de 1/2/3 durante un turno. Una vez por turno.
- Furia. Selecciona al bárbaro para golpear a los enemigos en un radio de movimiento +1. Inflige 4/5/6 de daño más Astucia. Una vez por combate salvo reactivación con Ira. Es independiente de Furia de Aura.

## Ira

1. Cada impacto que cause daño al bárbaro genera 1 punto. Al reunir 5, recupera Furia con +3 de daño y +2 de radio. Si todavía está disponible, los puntos se conservan hasta lanzarla. Se puede repetir durante el combate.
2. Cada Zurrar y Rebanacabezas suma 1 punto, incluido el lanzamiento gratuito de Acrobacia II.
3. Al inicio de cada turno propio gana 1 punto. Cada ataque recibido que le inflija daño avanza su contador de críticos. Si completa el contador, reserva el crítico para el próximo impacto.

Recuperar Furia no restaura el Aura agotada.

# Tierras Quebradas — v0.19.0 · Separación y Acrobacia

Extrae el ZIP y abre index.html. Aprende Separación en el catálogo del bárbaro y Acrobacia en sus talentos.

Separación cuesta 1 acción y 1 FV, una vez por combate. Elige un enemigo adyacente para saltar en sentido contrario exactamente 2, 3 o 4 casillas según el nivel. Puedes pasar sobre personajes y obstáculos. La casilla de destino, señalada en turquesa, debe quedar libre dentro del tablero.

Si tienes munición, elige una arrojadiza. La lanzas desde la casilla de origen. Sin munición, realizas únicamente el salto.

Acrobacia I suma 3 de daño al lanzamiento. Acrobacia II conserva esos 3 puntos y utiliza Rebanacabezas al nivel aprendido, con doble progreso crítico, sin gastar más acciones ni FV. Solo consume una arrojadiza. Si no conoces Rebanacabezas, conservas el lanzamiento normal mejorado.

# Tierras Quebradas — v0.18.0 · Derribar y Patada

Extrae el ZIP y abre index.html. En la creación del bárbaro o en la base puedes aprender ambas técnicas. Cada una tiene tres niveles, requiere un enemigo adyacente y cuesta 1 acción y 1 FV. Puedes usar cada una una vez por combate.

- Derribar inflige el daño de un golpe cuerpo a cuerpo más Astucia y 2/4/6 según el nivel. Aturde al objetivo durante un turno completo.
- Patada inflige el daño de un golpe cuerpo a cuerpo más Astucia y 4/6/8 según el nivel. Durante su siguiente turno el enemigo puede moverse, pero pierde su acción de ataque y no puede usar habilidades.

# Tierras Quebradas — v0.17.0 · Maniobra

Extrae el ZIP y abre index.html. Las tres habilidades del bárbaro tienen tres niveles y cuestan 1 acción y 1 FV. Cada una se puede usar una vez por turno.

- Maniobra. Elige un arma arrojadiza y el primer objetivo. Si hay otro enemigo a dos casillas o menos del primero, elige el rebote para confirmar. Solo se consume un proyectil. El segundo recibe el 50 %, 75 % o 100 % del daño original con el crítico incluido, redondeado hacia abajo antes de aplicar su propia protección.
- Fuerza implacable. Apunta a una casilla para orientar un cono de 90 grados con alcance de movimiento +2. Inflige 2/3/4 de daño más Astucia. Atonta durante un turno y reduce movimiento y alcance en 1/1/2 sin desplazar a nadie.
- Preparación. Selecciona al bárbaro. Hasta su siguiente turno, evita un ataque directo, incluso si lo intercepta con Intervención. Contraataca con un golpe adyacente o una arrojadiza a distancia, con 0/2/4 de daño adicional. Si el arma seleccionada no alcanza, elige automáticamente la de menor daño que llegue. Sin munición válida solo esquiva.

# Tierras Quebradas — v0.16.0 · Bárbaro

Extrae el ZIP y abre index.html. Las cinco técnicas tienen tres niveles y cuestan 1 acción y 1 FV. Embestida pasa a llamarse Carga. Golpe de Aura sigue disponible.

- Carga requiere una ruta libre y un enemigo a entre 2 casillas y movimiento +2. Golpe cuerpo a cuerpo + Astucia + 2/3/4.
- Intervención te coloca junto al aliado. Interceptas su próximo ataque recibido antes de tu siguiente turno con tus defensas y 0/2/4 de protección adicional.
- Rebanacabezas permite elegir la munición al seleccionar la habilidad. Suma Astucia + 2/3/4 al lanzamiento y avanza dos posiciones hacia el crítico.
- Grito de guerra potencia el siguiente impacto de cada integrante a movimiento +2 de distancia, incluido el bárbaro. Otorga Astucia + 3/4/5. Se conserva solo el mayor bono.
- Zurrar añade Astucia al golpe cuerpo a cuerpo y reduce en 1/2/3 el daño del enemigo durante su próximo turno. No se acumula.

Paliza I añade 2 de daño al siguiente Zurrar contra el último enemigo alcanzado por Carga. Paliza II también ahorra la acción. Reserva al menos 2 FV para encadenar ambas técnicas.

# Tierras Quebradas — v0.15.1 · Presencia bélica

Extrae el ZIP y abre index.html. Cada bárbaro aporta +1 al daño directo del grupo por cada 3 puntos de Maestría efectiva. Su aporte se suspende al caer o agotar el Aura. Esta Maestría sustituye el daño personal y la reducción de daño provisionales.

# Tierras Quebradas — v0.15.0 · Auras del bárbaro

Extrae el ZIP y abre index.html. Al crear un bárbaro elige una de las diez auras. Puedes aprender otras al subir de nivel. Cada una aporta +1 a todo el grupo desde la creación. Las auras iguales de distintos bárbaros se suman.

Si el bárbaro cae o agota su Aura, el grupo conserva el equipo y las habilidades aprendidas. Las bonificaciones se recuperan en la base.

# Tierras Quebradas — v0.14.2 · Agotamiento del Aura

Extrae el ZIP y abre index.html. Los bárbaros y encantadores necesitan cubrir el coste completo. Al gastar la última FV ejecutan la habilidad y pierden el acceso a sus habilidades hasta el siguiente combate, aunque recuperen FV.

# Tierras Quebradas — v0.14.0 · Surf y Excavar

Extrae la carpeta y abre index.html. Aprende Surf con Agua o Excavar con Tierra.

Surf cuesta 1 FV y una acción. Elige hasta tres casillas en línea recta. Contracorriente reduce el movimiento de los enemigos arrastrados y Tsunami ensancha la ola.

Excavar cuesta 2 FV y una acción. Selecciona al zahorí para terminar el turno bajo tierra. Al comenzar el siguiente, elige una casilla iluminada para emerger gratis. Dos usos por combate. Derrumbe aturde, Subterráneo recupera 2 FV y Emboscada garantiza un crítico en el primer impacto cuerpo a cuerpo de ese turno.

# Tierras Quebradas — v0.13.1 · Senda espectral

Extrae el ZIP y abre index.html. La Senda reduce la amenaza sin dar inmunidad. Mover añade 1 casilla y atraviesa obstáculos y criaturas en línea recta. Cada enemigo atravesado recibe 2 + Astucia del lanzador. Moverse o atacar consume la Senda. El descanso, el apoyo y los consumibles la conservan. Si se concede fuera del turno, el objetivo dispone de su próximo turno para aprovecharla y se pierde al empezar el posterior.

Tránsito espectral añade otra casilla y en rango II ahorra FV en el primer lanzamiento. Aparición activa la Senda al inicio del combate y en rango II permite el primer lanzamiento sin acción, incluso sobre aliados. Escalofrío aplica 1 o 2 cargas de Entumecimiento. Pavor resta 1 al siguiente ataque y en rango II también 1 al próximo movimiento enemigo. Materialización marca enemigos atravesados hasta terminar el turno. Un ataque cuerpo a cuerpo posterior suma 3 o 3 + nivel del lanzador una sola vez por enemigo y combate.

# Tierras Quebradas — v0.13.0 · Teurgo

Extrae el ZIP y abre index.html. Parras estranguladoras y Desgarro cuestan 1 acción y 1 FV e infligen 2 + arma completa + Astucia + bonificación de Fuerza. Las parras inmovilizan dos turnos enemigos y tus golpes básicos cuerpo a cuerpo suman 2. Desgarro causa 1 de daño por casilla durante dos turnos enemigos, incluidos desplazamientos forzados. Sacrificio cuesta 3 PS y 1 FV, sin acción, una vez por turno. Requiere 4 PS y otorga +2/+3/+4 de daño cuerpo a cuerpo hasta transformarse o acabar el turno.

Carne viva suma el nivel al daño directo con la mitad de PS o menos. Zarza ardiente consume las parras con Latigazo de dolor y causa el nivel del personaje de daño al prender y durante dos finales de turno enemigo. En rango II conserva las parras y permite renovar la quemadura sin repetir el daño inicial. Corregido el turno de enemigos bajo Furia o Posesión.

# Tierras Quebradas — v0.12.10 · Enredadera

Extrae el ZIP y abre index.html. Enredadera es una habilidad de Virtud de nivel único del teurgo. Cuesta 1 acción y 1 FV, una vez por turno. Alcance de movimiento + 3. Ambos avanzan hasta quedar adyacentes, con la casilla sobrante a cargo del teurgo. Si uno está inmovilizado, el otro cubre el trayecto. Cada uno se detiene ante obstáculos y criaturas. El daño se aplica incluso si el camino queda bloqueado: 2 + Astucia + arma completa + 1 por cada 3 de Fuerza. Sin talentos nuevos.

# Tierras Quebradas — v0.12.9 · Destreza

Extrae el ZIP y abre index.html. Destreza es el décimo atributo y está disponible para las siete clases. Cada 2 puntos añade 1 de daño a los golpes básicos de cualquier alcance y a las arrojadizas lanzadas directamente. Se suma después de calcular la contribución del arma. No mejora habilidades ni concede acciones adicionales. Las partidas anteriores reciben 0 de Destreza.

# Tierras Quebradas — v0.12.8 · Combate

Extrae el ZIP y abre index.html. Cada 3 puntos de Fuerza efectiva añaden 1 al daño del arma antes de aplicar el coeficiente: 100 % cuerpo a cuerpo y 50 % a distancia, redondeado hacia abajo. Se conserva el daño propio del proyectil. El tipo depende de la técnica o del arma básica, incluso en casillas adyacentes. La pica y Embestida cuentan como cuerpo a cuerpo. Sin cambios en la durabilidad.

# Tierras Quebradas — v0.12.7 · Místicos

Extrae el ZIP y abre index.html. Simbiosis III otorga +3 de protección a ambos mientras estén adyacentes. Reflejo III añade 6 de daño al siguiente golpe básico tras usar una técnica copiada. El místico tiene 25 talentos y 43 niveles.

# Tierras Quebradas — v0.12.6 · Místicos

Extrae el ZIP y abre index.html. 25 talentos del místico y 41 niveles.

- Introspección concede una acción física al descansar una vez por turno. La acción caduca al terminar ese turno. En nivel II el primer descanso del combate es gratuito.
- Individualidad añade 1/2/3 casillas a Mover sin vínculo ni imitación.
- Autoconocimiento otorga 1 Versatilidad por cada 3/2 puntos de habilidad libres.
- Legado aporta 2 de Agilidad, Aguante y Versatilidad por compañero caído.
- Alter ego permite seleccionar al propio místico con Vínculo una vez por combate. Compensa la acción gastada y duplica la recuperación del Eco durante el turno. Descansar o cambiar de copia lo cancela.
- Persistencia convierte cada FV sobrante de la Maestría en 1/2 de daño adicional.
- Reverberación inflige 2 + Astucia a enemigos adyacentes al objetivo de Vínculo. En nivel II también emite una onda desde el místico. Las dos ondas pueden coincidir, incluso con Alter ego.

# Tierras Quebradas — v0.12.5 · Místicos

Extrae el ZIP y abre index.html. El Místico tiene 18 talentos con 28 niveles en total.

- Simbiosis concede +1/+2 de protección a ambos mientras estén adyacentes. Si coinciden varios vínculos, se aplica el mayor bono.
- Disociación elimina automáticamente el primer efecto negativo disipable al romper Vínculo, una vez por turno.
- Resonancia devuelve 1 FV al aliado (a ambos en nivel II) al repetir una técnica usada por el místico en la misma ronda.
- Usurpación anula el siguiente ataque del imitado durante su próximo turno y permite el desplazamiento.
- Parasitación desvía la mitad de la curación efectiva, redondeando hacia abajo y limitada por los PS que le faltan al místico.
- Represalia desvía daño real tras las defensas. Límites por impacto de 2, nivel (mínimo 2) y nivel + 2, sin exceder la vida del imitado.

# Tierras Quebradas — v0.12.4 · Talentos del Eco

Extrae el ZIP y abre index.html. Potencia del Eco, Concentración y Resistencia del Eco son exclusivas del místico. Se retira Agilidad del Eco y se devuelve el punto invertido. Afinidad reemplaza la antigua Maestría de clase. El bárbaro y el encantador empiezan sin talentos. Los puntos de talentos retirados se devuelven al cargar una partida y quedan disponibles para cuando haya talentos de su clase.

# Tierras Quebradas — v0.12.2 · Místicos

Extrae el ZIP y abre index.html. Las notas anteriores son históricas.

Vínculo e Imitar se sustituyen y duran hasta el inicio del próximo turno del místico. Vínculo termina antes de un golpe básico, una arrojadiza o un descanso, y al quedarse sin FV. Moverse y consumir pociones lo conservan. Imitar inflige 4 + Astucia de daño base y copia protección, alcance y ataques disponibles.

- Enlace transfiere daño tras las defensas, limitado por los PS del místico. Límites de 2, nivel (mínimo 2) y nivel + 2.
- Unísono añade 2/4 de daño al atacar a un enemigo ya dañado por el compañero de vínculo en la ronda.
- Adaptación sustituye la Maestría del Eco. Curación o estrellas se activan al vincularse una vez por turno. Se aplican las propiedades de Éter, Barión y las bonificaciones genéricas de las clases de Aura.
- Versatilidad innata añade 1/2 por aliado distinto vinculado durante el combate.
- Suplantación impide que el imitado elija directamente al místico.
- Plagio añade la Agilidad del imitado. Si falta, se estiman 3 puntos por casilla de movimiento por encima de la primera.
- Impostor permite una segunda imitación por 3 FV contra otro enemigo.
- Reflejo suma 2/4 al siguiente golpe básico tras una técnica copiada, sin acumularse.

# Tierras Quebradas — v0.12.1 (Místicos)

Extrae el ZIP y abre index.html. Aprende Vínculo o Imitar. Cada técnica cuesta una acción y 1 FV de base. Cada técnica propia se aprende una sola vez por 1 PA. Reserva 1, 3, 6, 10 o 15 puntos para copiar rangos I a V con Vínculo. El rango copiado tampoco supera el del aliado. Las copias se sustituyen. Vínculo y Afinidad duran hasta el inicio del siguiente turno del místico. Imitar termina al cerrar el turno actual. Imitar hace 4 de daño base una vez por combate. Copia el alcance y ataque del enemigo, incluida la variante mágica en encuentros posteriores al primero si no está sellado.

Cada 3 de Maestría recuperas 1 FV por golpe básico o arrojadiza. Afinidad I comparte toda tu Maestría mientras dure Vínculo. Afinidad II te suma 3 y añade 1 más al valor compartido.

# Tierras Quebradas — v0.11.2 (Hechicero)

Liderar mejora Mover en una casilla y concede una acción de movimiento en rango II. Ofensiva concede una acción física por rango. Cada rango de ambos talentos suma 1 Agilidad. Las acciones restringidas se gastan primero.

# Tierras Quebradas — v0.11.1 (Afinidades)

Base: v0.11.0 Arcano. Abrir index.html en el navegador.

- Devoción (Teurgo): tres rangos. +2/+4/+6 Espíritu total y +1/+1/+2 FV al descansar. Se suma a Luz interior II sin incrementar su sanación. Agua y pociones sin cambios.
- Adaptabilidad (Zahorí): rango único. +2/+5/+9/+14 Versatilidad total con primera, segunda, tercera especialización y Tempestad. La primera especialización sigue siendo obligatoria al crear el personaje.
- Hechiceroes sin cambios, incluidos sus talentos y estadísticas. No se han añadido los talentos de combate básico ni Levedad. Se conservan Lluvia de estrellas y Desvanecimiento de v0.11.0.

## Verificación
Sintaxis JavaScript válida y 57 comprobaciones directas en Chromium cargando el HTML en una página de prueba (navegación directa bloqueada). Sin errores JavaScript. No se ha jugado una campaña completa.


En la práctica de Misil rápido, el personaje empieza con 18 de Agilidad para actuar antes que los enemigos y evitar que Reserva de emergencia altere la munición inicial.
