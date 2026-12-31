# Arcanista: dirección artística

Este documento recoge las referencias visuales y de terminología para futuras ilustraciones y efectos de **lo Arcano**. No define reglas ni implementa animaciones. Los identificadores se conservan aunque cambie el texto visible.

## Identidad común y terminología

- Toda la magia del Firmamento y del Abismo se denomina **energía arcana** (nunca «energía cósmica»).
- La disciplina se denomina **lo Arcano** (nunca «el Arcano»), y sus practicantes dominan **poderes arcanos**.
- **Firmamento**: azul marino, azul eléctrico y blanco azulado. Evoca estrellas, nebulosas y chorros de energía concentrada.
- **Abismo**: violeta profundo y morado azulado. Evoca corrientes convergentes y sifones de energía.
- Evitar el rosa y el magenta dominantes, reservados para los Místicos.

## Recursos y manifestación visual

| Recurso | Generación | Consumo | Manifestación visual |
| --- | --- | --- | --- |
| **Sobrecarga taquiónica** (`acOverload`, 0–2) | Cada habilidad mágica ofensiva generadora ejecutada con éxito concede 1 carga (una sola vez por ejecución, incluso en área o múltiples impactos). Hambre del Abismo I otorga 2 cargas al primer drenaje del turno. | Al alcanzar 3 cargas se convierten en 1 taquión y la sobrecarga se reinicia conservando el resto. Al llegar a 5 taquiones no se acumulan cargas adicionales. | Chispas y partículas azuladas que convergen brevemente hacia el personaje y se apilan alrededor de sus hombros o antebrazos. |
| **Taquiones** (`acTachions`, 0–5) | Cada 3 cargas de sobrecarga. Convergencia taquiónica transforma un crítico generador en 1 taquión; Hambre del Abismo II hace lo mismo con el primer drenaje del turno; Devoración abisal genera 1 taquión directo. Nunca se acumulan bonos de generación en una misma ejecución. | Lluvia de estrellas (1), Polimorfia (1), Reflejo exacto (1), Géiser fotónico (1), Transfusión de taquiones (1), Estrangulamiento (1), Corte singular (1), Atracción gravitatoria (1), Drenar alma (2), Retroceso temporal (2), Agujero negro (2) y Petrificación (3). | Pequeñas estrellas luminosas orbitando alrededor del Arcanista. Al consumir uno o varios taquiones, las estrellas abandonan la órbita y participan en el efecto de la técnica. |
| **Maestría de Arcano** (`talTurn.acMasteryUsed`) | +1 daño directo por cada 3 de Maestría efectiva. | Primer ataque de habilidad individual del turno; no se activa con ataques básicos ni áreas. | Un destello azul blanco en el impacto. |
| **Lluvia de estrellas** (`acStar`) | Habilidad aprendida de 5 rangos. | 1 acción, 1 taquión, 2/2/3/3/4 FV; daño base 3/4/5/6/7, área de radio 1. Escala como habilidad de área. | Destellos azul blanco que descienden sobre la zona marcada. |
| **Desvanecimiento** (`acFadeLoads`) | Independiente de los taquiones. Aparece al gastar FV por encima de la reserva disponible. | Se reduce 1 carga cada 2 descansos o cada 2 turnos propios sin nuevo sobreesfuerzo. | Los bordes de la silueta del Arcanista pierden nitidez y se vuelven ligeramente translúcidos, reflejando la pérdida de sentidos. |

**No generan taquiones:** golpes normales, armas arrojadizas normales, habilidades de apoyo, teletransporte, Corte de vacío (incluso con crítico garantizado), Dormir ni ninguna habilidad consumidora (incluido Agujero negro).

## Repertorio

| ID | Habilidad | Concepto, movimiento y efecto |
| --- | --- | --- |
| `acDis` | Desintegrar | Chorro relativista de energía arcana en azul eléctrico con núcleo blanco azulado, estela recta y dispersión luminosa al impactar. |
| `acVoid` | Corte de vacío | Movimiento de corte breve; fisura azul violácea que sigue el arma y se cierra. No mostrar ni alterar taquiones. |
| `acSing` | Singularidad | Centro oscuro y anillos de distorsión; partículas y enemigos convergen hacia el punto elegido. |
| `acDrain` | Drenar vida | Filamentos violetas profundos salen del enemigo y recorren las manos y el cuerpo del Arcanista. |
| `acGather` | Recolectar | Extiende una mano; piedras o cuchillos emergen del suelo y quedan en órbita breve. |
| `acVolley` | Ráfaga | Proyectiles físicos salen en sucesión desde la mano o el arma, con estelas cortas azules. |
| `acExtract` | Extracción | Gesto de tracción que retira los proyectiles incrustados; cada uno regresa como partícula azul. |
| `acEmbed` | Incrustar | Impulso de la mano; los proyectiles se hunden en el objetivo y dejan una chispa azul eléctrico. |
| `acPush` | Empuje | Pulso frontal azul; el enemigo se desplaza y una onda marca el choque. |
| `acPull` | Atracción | Anillo gravitatorio azul; partículas convergen y el objetivo se desliza hacia el Arcanista. |
| `acCollision` | Colisión | Fuerza direccional visible como una onda breve que acompaña al objetivo hasta el impacto. |
| `acTeleport` | Teletransporte | El objetivo se disuelve en partículas azul marino y violetas y reaparece en la casilla destino. |
| `acSlow` | Ralentizar | Ondas temporales azules retrasan el movimiento; imágenes residuales quedan detrás del objetivo. |
| `acHaste` | Aceleración | El aliado deja imágenes residuales hacia delante; partículas azules se mueven en sentido inverso junto a sus pies. |
| `acZone` | Distorsión | Rejilla espacial azul violácea se curva sobre el área y altera visualmente sus bordes. |
| `acSheep` | Polimorfia | Consume 1 estrella orbital; ondas azules y violetas deforman la silueta hasta revelar la nueva forma. |
| `acClone` | Reflejo exacto | Consume 1 estrella orbital; silueta traslúcida azul claro se forma junto al Arcanista y atrae la atención enemiga. |
| `acGravity` | Gravedad | Marca violeta azulada en el objetivo; cada paso deja una onda comprimida en el espacio. |
| `acSwap` | Intercambio | Dos anillos enlazados se encienden y las posiciones intercambian mediante un salto de partículas. |
| `acCollapse` | Colapso | Energía gravitatoria se comprime en torno al blanco y estalla en un pulso azul marino. |
| `acHug` | Abrazo del vacío | Filamentos violetas envuelven al objetivo y regresan al Arcanista si la energía vital es absorbida. |
| `acTouch` | Toque del vacío | Contacto breve con una chispa violeta profunda que se transforma en energía absorbida. |
| `acVamp` | Vampirismo | Velo violeta azulado conecta al Arcanista con su presa durante sus golpes cuerpo a cuerpo. |
| `acChrono` | Cronósfera | Esfera azul eléctrico se expande; imágenes residuales de los enemigos se congelan y se desvanecen. |
| `acHyper` | Hipernova | Haz azul intenso cruza el tablero en línea recta, con núcleo blanco azulado y partículas detrás. |
| `acWish` | Deseo | La geometría del objetivo se pliega hacia dentro y desaparece sin cadáver visible. |
| `acHole` | Agujero negro | Consume 2 estrellas orbitales; centro oscuro, disco de acreción azul violáceo y partículas en espiral. |
| `acOmni` | Omnicorte | Saltos breves entre objetivos con estelas azules y cortes luminosos independientes. |
| `acUbi` | Ubicuidad | Varias copias azuladas ocupan puntos cercanos; cada una se disuelve al expirar. |
| `acSleep` | Dormir | Niebla tenue azul marino se posa sobre el blanco y atenúa su postura; no invoca estrellas orbitales. |
| `acPhotonGeyser` | Géiser fotónico | Consume 1 estrella orbital; concentración de energía arcana con apariencia de galaxia en azul marino, azul eléctrico y blanco azulado que erupciona hacia el objetivo. |
| `acTransfusion` | Transfusión de taquiones | Una estrella orbital desciende hacia el pecho del Arcanista y se disuelve en finos haces blanco azulados que restauran PS y FV. |
| `acStrangle` | Estrangulamiento | Consume 1 estrella orbital; anillos estrechos azul violáceos se cierran en torno al cuello o torso del objetivo. |
| `acDrainForce` | Drenar fuerza | Filamentos violeta profundo extraen el ímpetu ofensivo del enemigo y lo transfieren como halo morado azulado al Arcanista. |
| `acDrainWill` | Drenar voluntad | Una corriente del Abismo en violeta profundo arranca una chispa pálida de voluntad del blanco y la absorbe. |
| `acAbyssDevour` | Devoración abisal | Corrientes intensas del Abismo drenan vitalidad y condensan directamente una estrella brillante que entra en órbita. |
| `acDrainSoul` | Drenar alma | Consume 2 estrellas orbitales; doble sifón violeta profundo y blanco azulado que absorbe vitalidad y voluntad a la vez. |
| `acSingularCut` | Corte singular | Consume 1 estrella orbital; tajo cuerpo a cuerpo que abre una fisura estrecha de bordes blanco azulados y violetas. |
| `acGravityPull` | Atracción gravitatoria | Consume 1 estrella orbital; anillo gravitatorio azul eléctrico más intenso que arrastra y golpea al blanco. |
| `acPetrify` | Petrificación | Consume 3 estrellas orbitales; los tres taquiones rodean al blanco, colapsan hacia dentro y apagan su silueta en tono gris azulado pétreo. |
| `acTimeRewind` | Retroceso temporal | Consume 2 estrellas orbitales; arcos de reloj azul marino y blanco azulado rodean al aliado mientras una estela inversa recompone su posición y estado previo. |

## Sobrecarga taquiónica: clasificación vigente

- **Generadores (1 carga):** `acDis`, `acSing`, `acDrain`, `acPush`, `acPull`, `acCollision`, `acGravity`, `acSwap`, `acCollapse`, `acHug`, `acTouch`, `acHyper`, `acDrainForce`, `acDrainWill`.
- **Drenajes básicos elegibles para Hambre del Abismo:** `acDrain`, `acDrainForce`, `acDrainWill`.
- **Generador directo (1 taquión, no acumula Hambre/Convergencia):** `acAbyssDevour`.
- **Consumidores (nunca generan):** `acSheep` (1), `acClone` (1), `acHole` (2), `acPhotonGeyser` (1), `acTransfusion` (1), `acStrangle` (1), `acDrainSoul` (2), `acSingularCut` (1), `acGravityPull` (1), `acPetrify` (3), `acTimeRewind` (2).
- **Neutrales (no generan ni consumen):** `acVoid`, `acGather`, `acVolley`, `acExtract`, `acEmbed`, `acTeleport`, `acSlow`, `acHaste`, `acZone`, `acVamp`, `acChrono`, `acWish`, `acOmni`, `acUbi`, `acSleep`.

## Notas provisionales

Géiser fotónico cuesta 1 FV en todos los rangos; Drenar fuerza roba provisionalmente rango + 1 + ⌊Astucia / 2⌋, con un único efecto de robo por lanzador y sin acumularlo entre objetivos. Su penalización expira al concluir el siguiente turno del enemigo, incluso si lo pierde por aturdimiento. Retroceso temporal restaura el registro del inicio del último turno propio de un aliado vivo (no resucita ni recupera acciones). Los valores de daño, alcance, escalado y el coste provisional de 2 taquiones para Agujero negro y Drenar alma deben revisarse tras pruebas de equilibrio; también debe confirmarse la clasificación neutral de Ráfaga, Extracción, Incrustar, Omnicorte y Deseo. Ninguno de los efectos descritos aquí está animado todavía.
