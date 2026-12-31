# Auditoría artística de las siete clases de Tierras Quebradas

Informe documental de auditoría, sin cambios de reglas, balance, motor, interfaz ni catálogos. No se han creado animaciones, iconos ni recursos visuales. Fecha de trabajo: 2026-12-29.

## Resumen ejecutivo

El inventario canónico actual suma **236 habilidades aprendibles** y **28 acciones auxiliares** (264 entradas vigentes). Los archivos de clase contienen además **17 entradas heredadas** fuera de `skillPool`, que se separan en el anexo y no cuentan para la cobertura artística. Los siete archivos reúnen 281 registros.

La cobertura artística de las 236 habilidades aprendibles es: **72 suficientes** (30,5 %), **20 parciales** (8,5 %) y **144 ausentes** (61,0 %). Solo Arcanista (41/41) y Bárbaro (31/33) tienen dirección visual suficiente por habilidad. Hechicero tiene 6 entradas parciales; Zahorí tiene 14 entradas parciales por flavor explícito pero sin dirección visual; Teurgo, Encantador y Místico no tienen documentación artística por habilidad.

Hay **45 habilidades aprendibles con flavor explícito**: 31 del Bárbaro en la columna de flavor de `barbaro-art.md` y 14 del Zahorí en el campo `Flavor:` de sus datos. Ninguna otra clase tiene flavor explícito por habilidad. La documentación de recursos del Arcanista es dirección visual, no flavor.

Prioridades recomendadas: (1) crear guías artísticas de Teurgo, Encantador y Místico; (2) convertir la identidad visual del Hechicero en tabla por habilidad; (3) completar Zahorí, donde 47 habilidades no tienen ni flavor; (4) añadir las dos filas ausentes del Bárbaro; (5) corregir los desfases de `Catalogo.md`, `ADV.aruspice` y los identificadores internos citados en `arcanista-art.md`.

## Método y criterios

- **Inventario:** se parte de los catálogos de datos con identificadores estables (`js/data/classes/*/abilities.mjs`, `js/data/class-catalog.mjs`, `js/data/character-rule-definitions.mjs` y `js/systems/character-learning.mjs`). `Catalogo.md` se contrasta como documento, no como fuente de verdad.
- **Aprendibles:** habilidades que pueden entrar en `skillPool` mediante las listas comunes, especializaciones, talentos y reglas de aprendizaje vigentes. **Auxiliares:** acciones generadas o concedidas por habilidades, familiares o estados, necesarias para animar aunque no se aprendan directamente. **Legado:** claves conservadas en catálogos y archivos que no entran en `skillPool`.
- **Flavor explícito:** campo `Flavor:` en la descripción de datos o columna titulada «Flavor» en una guía de clase. La prosa visual de Arcanista no se cuenta como flavor.
- **Cobertura artística suficiente (`S`):** entrada dedicada con concepto, movimiento y efecto visual suficientes para planificar una animación. **Parcial (`P`):** existe flavor, una mención visual concreta o una identidad de clase aplicable, pero falta dirección de movimiento, impacto o realización. **Ausente (`A`):** no hay dirección artística específica de la habilidad; como mucho hay una descripción mecánica o una paleta general de clase.
- **Familias de animación:** agrupaciones documentales propuestas, no reglas de juego. Una habilidad puede pertenecer a varias familias. Se añaden dos familias transversales (`MOV` y `APO`) para no forzar el apoyo, la curación, el movimiento o las marcas dentro de otras.
- **Contradicciones:** solo se señalan desfases comprobados entre documento y código o catálogo. Las sospechas no confirmadas se indican como ambigüedades. No se ha alterado ningún archivo de producción.

## Cobertura por clase

| Clase | Aprendibles | Flavor explícito | S | P | A | Auxiliares (S/P/A) | Legado | Archivo | Documento artístico principal |
| --- | ---: | ---: | ---: | ---: | ---: | --- | ---: | ---: | --- |
| Bárbaro | 33 | 31 | 31 | 0 | 2 | 0 (0/0/0) | 0 | 33 | `docs/classes/barbaro-art.md` |
| Arcanista | 41 | 0 | 41 | 0 | 0 | 3 (1/2/0) | 5 | 49 | `docs/classes/arcanista-art.md` |
| Zahorí | 61 | 14 | 0 | 14 | 47 | 18 (0/0/18) | 5 | 84 | `docs/classes/zahori-verification.md` (verificación, no arte) |
| Hechicero | 33 | 0 | 0 | 6 | 27 | 0 (0/0/0) | 5 | 38 | `docs/classes/hechicero-art.md` (identidad y notas) |
| Teurgo | 32 | 0 | 0 | 0 | 32 | 0 (0/0/0) | 2 | 34 | `docs/classes/teurgo-design.md` (solo mecánica) |
| Encantador | 34 | 0 | 0 | 0 | 34 | 1 (0/0/1) | 0 | 35 | Ninguno |
| Místico | 2 | 0 | 0 | 0 | 2 | 6 (0/0/6) | 0 | 8 | Ninguno |
| **Total** | **236** | **45** | **72** | **20** | **144** | **28 (1/2/25)** | **17** | **281** | — |

La cobertura de auxiliares es independiente: 1 suficiente (`acStar`), 2 parciales (`acOmniNext`, `acUbiSwap`) y 25 ausentes. Los 28 auxiliares no se mezclan con el porcentaje principal de aprendibles.

## Familias de animación propuestas

Las familias sirven para construir plantillas de movimiento, partículas y sonido reutilizables entre clases. La asignación completa está en la columna «Familias» de cada tabla de clase. El recuento siguiente considera solo habilidades aprendibles.

| Código | Familia | Aprendibles | Clases con presencia | Uso reutilizable |
| --- | --- | ---: | --- | --- |
| `MEL` | Cuerpo a cuerpo | 34 | Bárbaro, Arcanista, Zahorí, Hechicero, Teurgo, Encantador | Golpes, tajos, patadas, arrebatos y ataques de arma o garras. |
| `PRO` | Proyectiles | 34 | Bárbaro, Arcanista, Zahorí, Hechicero, Encantador | Disparos, arrojadizas, misiles, lluvias y proyectiles mágicos. |
| `RAY` | Rayos y haces | 9 | Arcanista, Zahorí, Teurgo | Líneas continuas o instantáneas, cadenas eléctricas y chorros. |
| `HEC` | Lanzamiento de hechizo | 95 | Bárbaro, Arcanista, Zahorí, Hechicero, Teurgo, Encantador, Místico | Gestos, sellos, marcas y magia de objetivo sin proyectil dominante. |
| `EXP` | Explosiones y áreas | 42 | Bárbaro, Arcanista, Zahorí, Hechicero, Teurgo, Encantador | Detonaciones, ondas expansivas, conos y pulsos de área. |
| `ESC` | Escudos y barreras | 21 | Bárbaro, Arcanista, Zahorí, Hechicero, Teurgo, Encantador | Protección personal o grupal, muros, interceptación y reflejo. |
| `INV` | Invocaciones y familiares | 16 | Zahorí, Hechicero, Teurgo, Encantador | Aparición, mantenimiento, acciones y desaparición de criaturas u objetos. |
| `TRA` | Transformaciones | 7 | Arcanista, Teurgo, Encantador | Cambio de forma, mutación, licantropía, polimorfia y petrificación. |
| `DRE` | Drenajes y absorción | 8 | Arcanista | Filamentos, sifones, robo de vida, fuerza, voluntad o recursos. |
| `TEL` | Teletransportes y saltos | 6 | Arcanista, Zahorí, Teurgo | Desaparición y reaparición, intercambio de posición y emerger. |
| `PER` | Efectos persistentes y zonas | 30 | Arcanista, Zahorí, Hechicero, Teurgo, Encantador | Zonas, marcas, venenos, quemaduras, prisiones y campos vigentes. |
| `MOV` | Movimiento e impulso | 19 | Bárbaro, Arcanista, Zahorí, Hechicero, Teurgo, Encantador | Familia transversal: cargas, saltos, patines, surf, empujes y arrastres. |
| `APO` | Apoyo, curación y marcas | 129 | Bárbaro, Arcanista, Zahorí, Hechicero, Teurgo, Encantador, Místico | Familia transversal: buffs, debuffs, curación, limpieza y estados. |

Lectura rápida: las familias con más reutilización son `HEC`, `APO`, `EXP`, `PER` y `MEL`; conviene priorizar sus plantillas base. Las familias más especializadas (`TRA`, `DRE`, `TEL`, `INV`, `ESC`) concentran menos habilidades pero son identitarias de clase y tienen huecos documentales grandes.


## Bárbaro (`barbaro`)

**Recuento:** 33 aprendibles · 31 con flavor explícito · cobertura 31 S / 0 P / 2 A · 0 auxiliares · 0 legado · 33 registros en archivo.

**Documentos y archivos relevantes**

- `docs/classes/barbaro-art.md`: identidad de Aura (cobre, bronce, presión, polvo), tabla de flavor y dirección visual de 31 habilidades, valores provisionales y talentos adaptados.
- `js/data/classes/barbaro/abilities.mjs`: 33 habilidades aprendibles.
- `js/data/character-rule-definitions.mjs`, `js/systems/barbarian-techniques.mjs`, `js/systems/aura-rules.mjs`, `js/systems/aura-combat.mjs`.

Cobertura fuerte y directamente utilizable. Las dos ausencias son `strike` (Golpe de Aura) y `baExecute` (Ejecutar); ambas pueden apoyarse en la base de Aura y en golpes ya descritos, pero necesitan fila propia. Ocho filas declaran valores provisionales, lo que no impide su uso visual. No hay auxiliares ni legado.

### Aprendibles

| ID | Habilidad | Flavor | Doc. | Familias | Nota de documentación |
| --- | --- | --- | :---: | --- | --- |
| `strike` | Golpe de Aura | No | A | `MEL` | Sin fila en `barbaro-art.md`; reutilizar la base de Aura y los golpes existentes. |
| `adrenaline` | Adrenalina | Sí (doc) | S | `APO`, `MOV` | — |
| `disarm` | Desarmar | Sí (doc) | S | `MEL`, `APO` | — |
| `guardAura` | Aura de protección | Sí (doc) | S | `ESC`, `APO` | — |
| `sniper` | Disparo de francotirador | Sí (doc) | S | `PRO` | — |
| `bladeStorm` | Filotormenta | Sí (doc) | S | `MEL`, `EXP` | — |
| `stampede` | Estampida | Sí (doc) | S | `APO`, `MOV` | — |
| `baHymn` | Himno | Sí (doc) | S | `APO`, `HEC` | — |
| `baExecute` | Ejecutar | No | A | `MEL` | Sin fila en `barbaro-art.md`; falta el golpe de ejecución y su lectura de PS bajos. |
| `baProvoke` | Provocar | Sí (doc) | S | `APO`, `HEC` | — |
| `focusShot` | Disparo concentrado | Sí (doc) | S | `PRO`, `APO` | — |
| `heavyShot` | Disparo potente | Sí (doc) | S | `PRO` | — |
| `berserk` | Berserker | Sí (doc) | S | `APO`, `MEL` | — |
| `baShock` | Conmocionar | Sí (doc) | S | `HEC`, `APO` | — |
| `baFury` | Furia | Sí (doc) | S | `EXP` | Valores provisionales declarados en `barbaro-art.md`. |
| `separate` | Separación | Sí (doc) | S | `MOV`, `PRO` | — |
| `knockdown` | Derribar | Sí (doc) | S | `MEL`, `APO` | — |
| `lowKick` | Patada | Sí (doc) | S | `MEL`, `APO` | — |
| `shout` | Fuerza implacable | Sí (doc) | S | `EXP`, `APO` | — |
| `maneuver` | Maniobra | Sí (doc) | S | `PRO` | — |
| `prepare` | Preparación | Sí (doc) | S | `MEL`, `APO` | — |
| `charge` | Carga | Sí (doc) | S | `MOV`, `MEL` | Valores provisionales declarados en `barbaro-art.md`. |
| `intervene` | Intervención | Sí (doc) | S | `MOV`, `ESC`, `APO` | — |
| `headhunter` | Rebanacabezas | Sí (doc) | S | `PRO` | — |
| `cry` | Grito de guerra | Sí (doc) | S | `APO`, `HEC` | — |
| `pummel` | Zurrar | Sí (doc) | S | `MEL`, `APO` | — |
| `baClamor` | Clamor de combate | Sí (doc) | S | `HEC`, `EXP` | Valores provisionales declarados en `barbaro-art.md`. |
| `baRage` | Rabia | Sí (doc) | S | `APO`, `HEC` | Valores provisionales declarados en `barbaro-art.md`. |
| `baFrenzyCombat` | Frenesí de combate | Sí (doc) | S | `APO`, `HEC` | Valores provisionales declarados en `barbaro-art.md`. |
| `baFrenzyWar` | Frenesí de guerra | Sí (doc) | S | `APO`, `HEC` | Valores provisionales declarados en `barbaro-art.md`. |
| `baFrenzyChallenge` | Frenesí de desafío | Sí (doc) | S | `APO`, `ESC` | Valores provisionales declarados en `barbaro-art.md`. |
| `roar` | Grito desafiante | Sí (doc) | S | `APO`, `HEC` | — |
| `rage` | Furia de Aura | Sí (doc) | S | `MEL` | Valores provisionales declarados en `barbaro-art.md`. |

## Arcanista (`arcanista`)

**Recuento:** 41 aprendibles · 0 con flavor explícito · cobertura 41 S / 0 P / 0 A · 3 auxiliares · 5 legado · 49 registros en archivo.

**Legado fuera de cobertura (5):** `laser` (Desintegrar), `teleport` (Teletransporte), `chrono` (Cronosfera), `stars` (Lluvia de estrellas), `drain` (Vampirismo).

**Documentos y archivos relevantes**

- `docs/classes/arcanista-art.md`: identidad Firmamento/Abismo, tabla de recursos y tabla visual de 41 habilidades; notas provisionales.
- `js/data/classes/arcanista/abilities.mjs`: 41 aprendibles, 3 auxiliares y 5 claves heredadas.
- `js/systems/arcane-*.mjs` (técnicas, maestría, estrellas, reglas, control, proyectiles, turnos).

Es la referencia más completa: las 41 aprendibles tienen concepto visual y las tres auxiliares están cubiertas de forma desigual. `acStar` tiene descripción visual bajo la fila de recurso «Lluvia de estrellas», aunque el documento cita el ID de estado `acStars`; `acOmniNext` y `acUbiSwap` solo se apoyan en `acOmni` y `acUbi`. Los recursos de Sobrecarga taquiónica, Taquiones y Desvanecimiento están bien definidos para animación de estado. El documento usa minúscula para «energía arcana»; este informe normaliza «Energía Arcana».

### Aprendibles

| ID | Habilidad | Flavor | Doc. | Familias | Nota de documentación |
| --- | --- | --- | :---: | --- | --- |
| `acDis` | Desintegrar | No | S | `RAY` | — |
| `acVoid` | Corte de vacío | No | S | `MEL` | — |
| `acSing` | Singularidad | No | S | `EXP` | — |
| `acDrain` | Drenar vida | No | S | `DRE` | — |
| `acGather` | Recolectar | No | S | `HEC` | — |
| `acVolley` | Ráfaga | No | S | `PRO` | — |
| `acExtract` | Extracción | No | S | `PRO` | — |
| `acEmbed` | Incrustar | No | S | `PRO` | — |
| `acPush` | Empuje | No | S | `EXP`, `MOV` | — |
| `acPull` | Atracción | No | S | `HEC`, `MOV` | — |
| `acCollision` | Colisión | No | S | `HEC`, `MOV` | — |
| `acTeleport` | Teletransporte | No | S | `TEL` | — |
| `acSlow` | Ralentizar | No | S | `HEC`, `APO` | — |
| `acHaste` | Aceleración | No | S | `APO`, `MOV` | — |
| `acZone` | Distorsión | No | S | `PER` | — |
| `acSheep` | Polimorfia | No | S | `TRA`, `HEC` | — |
| `acClone` | Reflejo exacto | No | S | `HEC`, `ESC` | — |
| `acGravity` | Gravedad | No | S | `HEC`, `PER` | — |
| `acSwap` | Intercambio | No | S | `TEL` | — |
| `acCollapse` | Colapso | No | S | `EXP`, `HEC` | — |
| `acHug` | Abrazo del vacío | No | S | `MEL`, `DRE` | — |
| `acTouch` | Toque del vacío | No | S | `MEL`, `DRE` | — |
| `acVamp` | Vampirismo | No | S | `DRE`, `APO` | — |
| `acChrono` | Cronósfera | No | S | `HEC`, `PER` | — |
| `acHyper` | Hipernova | No | S | `RAY` | — |
| `acWish` | Deseo | No | S | `HEC` | — |
| `acHole` | Agujero negro | No | S | `EXP`, `PER` | — |
| `acOmni` | Omnicorte | No | S | `MEL`, `TEL` | — |
| `acUbi` | Ubicuidad | No | S | `HEC`, `TEL` | — |
| `acSleep` | Dormir | No | S | `HEC`, `APO` | — |
| `acPhotonGeyser` | Géiser fotónico | No | S | `RAY`, `EXP` | — |
| `acTransfusion` | Transfusión de taquiones | No | S | `APO`, `HEC` | — |
| `acStrangle` | Estrangulamiento | No | S | `HEC`, `APO` | — |
| `acDrainForce` | Drenar fuerza | No | S | `DRE`, `APO` | — |
| `acDrainWill` | Drenar voluntad | No | S | `DRE` | — |
| `acAbyssDevour` | Devoración abisal | No | S | `DRE`, `HEC` | — |
| `acDrainSoul` | Drenar alma | No | S | `DRE` | — |
| `acSingularCut` | Corte singular | No | S | `MEL` | — |
| `acGravityPull` | Atracción gravitatoria | No | S | `HEC`, `MOV` | — |
| `acPetrify` | Petrificación | No | S | `HEC`, `TRA` | — |
| `acTimeRewind` | Retroceso temporal | No | S | `HEC`, `APO` | — |

### Auxiliares

| ID | Acción auxiliar | Doc. | Familias | Nota de documentación |
| --- | --- | :---: | --- | --- |
| `acOmniNext` | Continuar Omnicorte | P | `MEL` | Se apoya en `acOmni`; falta transición para elegir el siguiente objetivo. |
| `acUbiSwap` | Intercambiar reflejo | P | `TEL` | Se apoya en `acUbi`; falta intercambio visual con la copia. |
| `acStar` | Lluvia de estrellas | S | `PRO` | La tabla de recursos describe «Lluvia de estrellas» con el ID de estado `acStars`; el ID de habilidad es `acStar`. |

## Zahorí (`conjurador`)

**Recuento:** 61 aprendibles · 14 con flavor explícito · cobertura 0 S / 14 P / 47 A · 18 auxiliares · 5 legado · 84 registros en archivo.

**Legado fuera de cobertura (5):** `bomb` (Aracnobomba), `beetle` (Familiar escarabajo), `normal` (Normalidad), `tempest` (Tempestad), `deform` (Deformidad).

**Documentos y archivos relevantes**

- `docs/classes/zahori-verification.md`: verificación de la expansión de Barión; sin dirección artística ni flavor por habilidad.
- `js/data/classes/conjurador/abilities.mjs`: 84 registros; exporta `primaryAbilities`, `specializationAbilities` y `travelAbilities`.
- `js/data/character-rule-definitions.mjs`: listas `CJ_COMMON`, `CJ_LEGACY` y escuelas; `js/systems/baryon-*.mjs`; `js/systems/character-learning.mjs`; `js/data/class-catalog.mjs`.

Es el mayor hueco del inventario: 47 de 61 aprendibles no tienen flavor ni dirección visual, y las 14 restantes solo aportan flavor textual sin movimiento ni efecto. Las 18 acciones auxiliares de familiares, brazos, cabezas y emerger tampoco tienen documentación. `Catalogo.md` está muy desactualizado para esta clase (lista 47 frente a 61 aprendibles) y omite 14 habilidades vigentes. Se recomienda una guía de clase por escuelas elementales y una ficha común de familiares.

### Aprendibles

| ID | Habilidad | Flavor | Doc. | Familias | Nota de documentación |
| --- | --- | --- | :---: | --- | --- |
| `conjbread` | Conjurar pan | No | A | `HEC`, `APO` | Sin flavor ni dirección visual. |
| `conjwater` | Conjurar agua | No | A | `HEC`, `APO` | Sin flavor ni dirección visual. |
| `conjpotion` | Conjurar poción de sanación | No | A | `HEC`, `APO` | Sin flavor ni dirección visual. |
| `conjwill` | Conjurar calmante | No | A | `HEC`, `APO` | Sin flavor ni dirección visual. |
| `conjknives` | Conjurar cuchillos arrojadizos | No | A | `HEC`, `PRO` | Sin flavor ni dirección visual. |
| `summon` | Conjurar familiar | No | A | `INV` | Sin flavor ni dirección visual. |
| `fireball` | Bola de fuego | No | A | `PRO`, `EXP` | Sin flavor ni dirección visual. |
| `waterlash` | Latigazo acuático | No | A | `MEL` | Sin flavor ni dirección visual. |
| `vortex` | Ciclón | No | A | `EXP`, `APO` | Sin flavor ni dirección visual. |
| `stonehit` | Golpe terrenal | No | A | `MEL`, `APO` | Sin flavor ni dirección visual. |
| `protoray` | Protorayo | No | A | `RAY`, `APO` | Sin flavor ni dirección visual. |
| `curse` | Deformar | No | A | `HEC`, `APO` | Sin flavor ni dirección visual. |
| `venomslash` | Tajo venenoso | Sí (datos) | P | `MEL`, `APO` | Flavor explícito en datos; falta dirección visual de movimiento e impacto. |
| `frostshot` | Tiro helado | Sí (datos) | P | `PRO`, `APO` | Flavor explícito en datos; falta dirección visual de movimiento e impacto. |
| `shockstrike` | Choque eléctrico | Sí (datos) | P | `MEL`, `RAY` | Flavor explícito en datos; falta dirección visual de movimiento e impacto. |
| `immolate` | Inmolación | No | A | `HEC`, `PER` | Sin flavor ni dirección visual. |
| `incinerate` | Incinerar | No | A | `HEC`, `PER` | Sin flavor ni dirección visual. |
| `combustion` | Combustión | No | A | `EXP`, `PER` | Sin flavor ni dirección visual. |
| `arrival` | Golpe de arraibo | No | A | `PRO`, `HEC` | Sin flavor ni dirección visual. |
| `windcut` | Corte de viento | No | A | `PRO`, `EXP` | Sin flavor ni dirección visual. |
| `airzone` | Vórtice | No | A | `PER`, `EXP` | Sin flavor ni dirección visual. |
| `airblast` | Explosión de aire | No | A | `EXP`, `APO` | Sin flavor ni dirección visual. |
| `surf` | Surf | No | A | `MOV`, `EXP` | Sin flavor ni dirección visual. |
| `geyser` | Géiser | No | A | `PER`, `EXP` | Sin flavor ni dirección visual. |
| `tidal` | Maremoto | No | A | `EXP` | Sin flavor ni dirección visual. |
| `hydraulic` | Impacto hidráulico | No | A | `PRO` | Sin flavor ni dirección visual. |
| `hydrahead` | Cabeza de hidra | No | A | `INV`, `PER` | Sin flavor ni dirección visual. |
| `dig` | Excavar | No | A | `MOV`, `TEL` | Sin flavor ni dirección visual. |
| `eartharmor` | Armadura terrestre | No | A | `MEL`, `ESC` | Sin flavor ni dirección visual. |
| `quake` | Terremoto | No | A | `EXP`, `APO` | Sin flavor ni dirección visual. |
| `crush` | Aplastar | No | A | `MEL`, `APO` | Sin flavor ni dirección visual. |
| `stomp` | Pisotón | No | A | `MEL`, `EXP`, `APO` | Sin flavor ni dirección visual. |
| `fortify` | Fortificación | No | A | `ESC`, `APO` | Sin flavor ni dirección visual. |
| `poisonblade` | Arma envenenada | Sí (datos) | P | `PRO`, `APO` | Flavor explícito en datos; falta dirección visual de movimiento e impacto. |
| `blowdart` | Cerbatana | Sí (datos) | P | `PRO`, `APO` | Flavor explícito en datos; falta dirección visual de movimiento e impacto. |
| `intoxicate` | Intoxicación | Sí (datos) | P | `MEL`, `APO` | Flavor explícito en datos; falta dirección visual de movimiento e impacto. |
| `arachbomb` | Aracnobomba | No | A | `PRO`, `INV`, `EXP` | Sin flavor ni dirección visual. |
| `corrosive` | Filo corrosivo | No | A | `PRO`, `APO` | Sin flavor ni dirección visual. |
| `neurotoxin` | Toxina paralizante | No | A | `PRO`, `APO` | Sin flavor ni dirección visual. |
| `parasite` | Parásito | No | A | `HEC`, `INV`, `PER` | Sin flavor ni dirección visual. |
| `icebow` | Conjurar arco de hielo | Sí (datos) | P | `HEC`, `APO` | Flavor explícito en datos; falta dirección visual de movimiento e impacto. |
| `icecone` | Cono de hielo | Sí (datos) | P | `EXP`, `APO` | Flavor explícito en datos; falta dirección visual de movimiento e impacto. |
| `iceprison` | Prisión de hielo | Sí (datos) | P | `HEC`, `PER`, `APO` | Flavor explícito en datos; falta dirección visual de movimiento e impacto. |
| `glacialbolt` | Proyectil glacial | Sí (datos) | P | `PRO`, `EXP` | Flavor explícito en datos; falta dirección visual de movimiento e impacto. |
| `electricpulse` | Pulso eléctrico | Sí (datos) | P | `EXP` | Flavor explícito en datos; falta dirección visual de movimiento e impacto. |
| `voltcharge` | Embestida voltaica | Sí (datos) | P | `MOV`, `MEL` | Flavor explícito en datos; falta dirección visual de movimiento e impacto. |
| `sparkbolt` | Descarga eléctrica | Sí (datos) | P | `RAY` | Flavor explícito en datos; falta dirección visual de movimiento e impacto. |
| `overcharge` | Sobrecarga | Sí (datos) | P | `APO`, `RAY` | Flavor explícito en datos; falta dirección visual de movimiento e impacto. |
| `purge` | Purgar | No | A | `HEC`, `APO` | Sin flavor ni dirección visual. |
| `banish` | Desterrar | No | A | `HEC`, `APO` | Sin flavor ni dirección visual. |
| `nullmagic` | Anulación mágica | No | A | `HEC`, `APO` | Sin flavor ni dirección visual. |
| `interference` | Interferencia | No | A | `HEC`, `APO` | Sin flavor ni dirección visual. |
| `inhibition` | Inhibición | No | A | `HEC`, `APO` | Sin flavor ni dirección visual. |
| `chaosblast` | Descarga de caos | No | A | `HEC`, `EXP` | Sin flavor ni dirección visual. |
| `summondemon` | Invocar demonio | No | A | `INV` | Sin flavor ni dirección visual. |
| `corruption` | Corrupción | No | A | `HEC`, `APO` | Sin flavor ni dirección visual. |
| `demonsacrifice` | Sacrificio demoníaco | No | A | `INV`, `EXP` | Sin flavor ni dirección visual. |
| `unstablemutation` | Mutación inestable | No | A | `INV`, `APO` | Sin flavor ni dirección visual. |
| `progressivecorruption` | Corrupción progresiva | No | A | `HEC`, `PER`, `APO` | Sin flavor ni dirección visual. |
| `invokedragon` | Invocar dragón | No | A | `INV` | Sin flavor ni dirección visual. |
| `dragonbreath` | Aliento de tempestad | No | A | `RAY`, `EXP` | Sin flavor ni dirección visual. |

### Auxiliares

| ID | Acción auxiliar | Doc. | Familias | Nota de documentación |
| --- | --- | :---: | --- | --- |
| `famMove` | Mover familiar | A | `INV`, `MOV` | Acción auxiliar sin flavor ni dirección visual. |
| `famHit` | Atacar con familiar | A | `INV`, `MEL` | Acción auxiliar sin flavor ni dirección visual. |
| `throwConj` | Arrojar cuchillo | A | `PRO` | Acción auxiliar sin flavor ni dirección visual. |
| `familiar_fire` | Invocar León de fuego | A | `INV` | Acción auxiliar sin flavor ni dirección visual. |
| `familiar_water` | Invocar Hidra de agua | A | `INV` | Acción auxiliar sin flavor ni dirección visual. |
| `familiar_air` | Invocar Halcón de aire | A | `INV` | Acción auxiliar sin flavor ni dirección visual. |
| `familiar_earth` | Invocar Oso de tierra | A | `INV` | Acción auxiliar sin flavor ni dirección visual. |
| `familiar_normality` | Invocar Zorro blanco | A | `INV` | Acción auxiliar sin flavor ni dirección visual. |
| `familiar_distortion` | Invocar Aberración de Disformidad | A | `INV` | Acción auxiliar sin flavor ni dirección visual. |
| `familiar_wild` | Invocar Escarabajo espinoso | A | `INV` | Acción auxiliar sin flavor ni dirección visual. |
| `familiar_frost` | Invocar Lobo de hielo | A | `INV` | Acción auxiliar sin flavor ni dirección visual. |
| `familiar_electric` | Invocar Lince de tormenta | A | `INV` | Acción auxiliar sin flavor ni dirección visual. |
| `windcopy` | Corte de viento · copia | A | `PRO`, `EXP` | Acción auxiliar sin flavor ni dirección visual. |
| `waterArmHit` | Brazo acuático · golpe | A | `MEL`, `INV` | Acción auxiliar sin flavor ni dirección visual. |
| `waterArmLash` | Brazo acuático · Latigazo | A | `MEL` | Acción auxiliar sin flavor ni dirección visual. |
| `headHit` | Cabeza · ataque | A | `MEL`, `INV` | Acción auxiliar sin flavor ni dirección visual. |
| `headLash` | Cabeza · Latigazo | A | `MEL`, `INV` | Acción auxiliar sin flavor ni dirección visual. |
| `emerge` | Emerger | A | `MOV`, `TEL` | Acción auxiliar sin flavor ni dirección visual. |

## Hechicero (`evocador`)

**Recuento:** 33 aprendibles · 0 con flavor explícito · cobertura 0 S / 6 P / 27 A · 0 auxiliares · 5 legado · 38 registros en archivo.

**Legado fuera de cobertura (5):** `viridian` (Lanza viridian), `barrier` (Barrera de Éter), `liberate` (Liberación), `ward` (Santuario), `dominate` (Dominación).

**Documentos y archivos relevantes**

- `docs/classes/hechicero-art.md`: identidad visual (verde esmeralda, cristales translúcidos, vibraciones, ondas y anillos) y notas de reglas; sin tabla por habilidad.
- `js/data/classes/evocador/abilities.mjs`: 33 aprendibles y 5 claves heredadas.
- `js/systems/ether-*.mjs` (técnicas, ritos, resonancia, protección, nigromancia, espectral, maestría).

La identidad de clase es clara y sugerente, pero no sustituye una tabla por habilidad: 27 aprendibles quedan sin dirección visual propia y 6 son parciales. Las parciales son `evprison`, `evbind`, `evcrystal`, `evWither`, `evShockWave` y `evEnergyDischarge`. `Catalogo.md` omite tres aprendibles vigentes (`Ataduras`, `Onda de choque`, `Descarga de energía`). Se comprobaron coste, alcance y efecto de las dos técnicas de energía contra `ether-techniques.mjs` y coinciden con la documentación; no se confirmó contradicción en ese bloque.

### Aprendibles

| ID | Habilidad | Flavor | Doc. | Familias | Nota de documentación |
| --- | --- | --- | :---: | --- | --- |
| `evAegis` | Égida | No | A | `ESC`, `APO` | Sin dirección visual propia; solo identidad de clase (cristal verde, ondas y anillos). |
| `evHaven` | Santuario | No | A | `ESC`, `PER` | Sin dirección visual propia; solo identidad de clase (cristal verde, ondas y anillos). |
| `evBurst` | Explosión cadavérica | No | A | `EXP`, `INV` | Sin dirección visual propia; solo identidad de clase (cristal verde, ondas y anillos). |
| `evWither` | Marchitamiento espiritual | No | P | `HEC`, `APO` | Mencionado como Marchitamiento espiritual en la sección de Marchitamiento resonante; falta manifestación visual. |
| `evBone` | Armadura ósea | No | A | `ESC`, `INV` | Sin dirección visual propia; solo identidad de clase (cristal verde, ondas y anillos). |
| `evGrowth` | Cristalización forzada | No | A | `HEC`, `PER` | Sin dirección visual propia; solo identidad de clase (cristal verde, ondas y anillos). |
| `evSleep` | Hibernación | No | A | `HEC`, `ESC` | Sin dirección visual propia; solo identidad de clase (cristal verde, ondas y anillos). |
| `evDivine` | Escudo divino | No | A | `ESC`, `APO` | Sin dirección visual propia; solo identidad de clase (cristal verde, ondas y anillos). |
| `evFinal` | Sacrificio final | No | A | `ESC`, `APO` | Sin dirección visual propia; solo identidad de clase (cristal verde, ondas y anillos). |
| `evshield` | Escudo | No | A | `ESC` | Sin dirección visual propia; solo identidad de clase (cristal verde, ondas y anillos). |
| `evwall` | Muro de cristal | No | A | `ESC`, `PER` | Sin dirección visual propia; solo identidad de clase (cristal verde, ondas y anillos). |
| `evpreserve` | Preservación | No | A | `ESC`, `APO` | Sin dirección visual propia; solo identidad de clase (cristal verde, ondas y anillos). |
| `evanchor` | Anclaje espiritual | No | A | `APO`, `HEC` | Sin dirección visual propia; solo identidad de clase (cristal verde, ondas y anillos). |
| `evcrystal` | Misil de cristal | No | P | `PRO`, `HEC` | Describe cristales incrustados y su detonación; falta proyectil, incrustación y explosión. |
| `evlance` | Lanza de cristal | No | A | `PRO`, `APO` | Sin dirección visual propia; solo identidad de clase (cristal verde, ondas y anillos). |
| `evpath` | Senda espectral | No | A | `MOV` | Sin dirección visual propia; solo identidad de clase (cristal verde, ondas y anillos). |
| `evchill` | Toque gélido | No | A | `HEC`, `APO` | Sin dirección visual propia; solo identidad de clase (cristal verde, ondas y anillos). |
| `evmist` | Misil de niebla | No | A | `PRO`, `APO` | Sin dirección visual propia; solo identidad de clase (cristal verde, ondas y anillos). |
| `evprison` | Aprisionar | No | P | `HEC`, `PER`, `APO` | «Aprisionar encierra al objetivo en cristal» + mecánica; falta secuencia de encierro, impacto y liberación. |
| `evbind` | Ataduras | No | P | `HEC`, `PER`, `APO` | «Ataduras utiliza cadenas cristalinas» + mecánica; falta movimiento de cadenas y rotura. |
| `evraise` | Levantar muerto | No | A | `INV` | Sin dirección visual propia; solo identidad de clase (cristal verde, ondas y anillos). |
| `evmortify` | Mortificar | No | A | `HEC`, `PER`, `APO` | Sin dirección visual propia; solo identidad de clase (cristal verde, ondas y anillos). |
| `evshock` | Choque etéreo | No | A | `MEL`, `HEC` | Sin dirección visual propia; solo identidad de clase (cristal verde, ondas y anillos). |
| `evimpact` | Impacto resonante | No | A | `HEC`, `EXP` | Sin dirección visual propia; solo identidad de clase (cristal verde, ondas y anillos). |
| `evguard` | Golpe protector | No | A | `MEL`, `ESC` | Sin dirección visual propia; solo identidad de clase (cristal verde, ondas y anillos). |
| `evwave` | Onda etérea | No | A | `EXP`, `HEC` | Sin dirección visual propia; solo identidad de clase (cristal verde, ondas y anillos). |
| `evrupture` | Ruptura espiritual | No | A | `HEC`, `APO` | Sin dirección visual propia; solo identidad de clase (cristal verde, ondas y anillos). |
| `evtear` | Desgarro espiritual | No | A | `HEC`, `PER`, `APO` | Sin dirección visual propia; solo identidad de clase (cristal verde, ondas y anillos). |
| `evrain` | Lluvia de cristales | No | A | `PRO`, `EXP` | Sin dirección visual propia; solo identidad de clase (cristal verde, ondas y anillos). |
| `evrevive` | Reanimar | No | A | `APO`, `HEC` | Sin dirección visual propia; solo identidad de clase (cristal verde, ondas y anillos). |
| `evpossess` | Posesión | No | A | `HEC`, `APO` | Sin dirección visual propia; solo identidad de clase (cristal verde, ondas y anillos). |
| `evShockWave` | Onda de choque | No | P | `EXP`, `HEC` | Ondas y destellos verdes + mecánica; falta dirección de onda, impacto y carga extra. |
| `evEnergyDischarge` | Descarga de energía | No | P | `EXP`, `HEC` | Ondas y destellos verdes + mecánica; falta liberación de Resonancia alrededor del objetivo. |

## Teurgo (`aruspice`)

**Recuento:** 32 aprendibles · 0 con flavor explícito · cobertura 0 S / 0 P / 32 A · 0 auxiliares · 2 legado · 34 registros en archivo.

**Legado fuera de cobertura (2):** `lily` (Hervital), `blood` (Sangre lacerante).

**Documentos y archivos relevantes**

- `docs/classes/teurgo-design.md`: Poder del sacrificio, Martirio, Entereza y expansión de sacrificio, pecado y naturaleza; solo mecánica y pendientes.
- `js/data/classes/aruspice/abilities.mjs` y `talents.mjs`: 32 aprendibles, 2 entradas heredadas en `ADV.aruspice`.
- `js/systems/radiance-*.mjs`, `js/systems/player-stats.mjs`, `js/systems/combat-action-cost.mjs`, `js/systems/character-learning.mjs`.

No hay dirección artística: `teurgo-design.md` es documentación de mecánicas y pendientes. Las 32 aprendibles están ausentes y las dos entradas de `ADV.aruspice` (`lily`, `blood`) son legado no aprendible. La clase necesita una guía visual que separe y relacione Virtud y Pecado, Radiancia, sacrificio, flora, formas animales y sufrimiento. El flavor y el tratamiento de iconografía son el mayor trabajo pendiente junto con Encantador y Místico.

### Aprendibles

| ID | Habilidad | Flavor | Doc. | Familias | Nota de documentación |
| --- | --- | --- | :---: | --- | --- |
| `tiger` | Forma de tigre | No | A | `TRA`, `APO` | Mecánica mencionada en `teurgo-design.md`; sin dirección visual. |
| `spiral` | Espiral sagrada | No | A | `RAY`, `APO` | Solo mecánica general; sin flavor ni dirección visual. |
| `heal` | Curación | No | A | `APO` | Solo mecánica general; sin flavor ni dirección visual. |
| `boost` | Potenciación | No | A | `APO` | Solo mecánica general; sin flavor ni dirección visual. |
| `calm` | Calma | No | A | `HEC`, `APO` | Solo mecánica general; sin flavor ni dirección visual. |
| `herbal` | Herbal | No | A | `INV`, `APO`, `PER` | Mecánica mencionada en `teurgo-design.md`; sin dirección visual. |
| `bear` | Forma de oso | No | A | `TRA`, `ESC`, `APO` | Mecánica mencionada en `teurgo-design.md`; sin dirección visual. |
| `lash` | Latigazo de dolor | No | A | `MEL`, `APO` | Solo mecánica general; sin flavor ni dirección visual. |
| `wounds` | Explosión de heridas | No | A | `HEC`, `APO` | Solo mecánica general; sin flavor ni dirección visual. |
| `agony` | Agonía | No | A | `HEC`, `APO` | Solo mecánica general; sin flavor ni dirección visual. |
| `fury` | Furia | No | A | `HEC`, `APO` | Solo mecánica general; sin flavor ni dirección visual. |
| `scratch` | Arañazo doliente | No | A | `MEL`, `APO` | Solo mecánica general; sin flavor ni dirección visual. |
| `vine` | Enredadera | No | A | `HEC`, `MOV`, `MEL` | Solo mecánica general; sin flavor ni dirección visual. |
| `bindVines` | Parras estranguladoras | No | A | `HEC`, `PER`, `APO` | Solo mecánica general; sin flavor ni dirección visual. |
| `tearFlesh` | Desgarro | No | A | `MEL`, `PER`, `APO` | Solo mecánica general; sin flavor ni dirección visual. |
| `bloodPrice` | Sacrificio | No | A | `APO` | Mecánica mencionada en `teurgo-design.md`; sin dirección visual. |
| `rejuvenate` | Rejuvenecimiento | No | A | `APO` | Solo mecánica general; sin flavor ni dirección visual. |
| `expiation` | Expiación | No | A | `HEC`, `APO` | Mecánica mencionada en `teurgo-design.md`; sin dirección visual. |
| `penance` | Penitencia | No | A | `HEC`, `APO` | Solo mecánica general; sin flavor ni dirección visual. |
| `thorns` | Espinas | No | A | `ESC`, `APO` | Solo mecánica general; sin flavor ni dirección visual. |
| `seed` | Semilla vital | No | A | `APO`, `PER` | Solo mecánica general; sin flavor ni dirección visual. |
| `flower` | Floración | No | A | `APO`, `EXP` | Solo mecánica general; sin flavor ni dirección visual. |
| `bird` | Forma de cuervo | No | A | `TRA`, `MOV`, `TEL` | Solo mecánica general; sin flavor ni dirección visual. |
| `corona` | Explosión coronaria | No | A | `APO`, `EXP` | Solo mecánica general; sin flavor ni dirección visual. |
| `bloodcorrupt` | Corromper sangre | No | A | `EXP`, `APO` | Solo mecánica general; sin flavor ni dirección visual. |
| `wolf` | Licantropía | No | A | `TRA`, `APO`, `MEL` | Mecánica mencionada en `teurgo-design.md`; sin dirección visual. |
| `radTransfusion` | Transfusión de poder | No | A | `APO` | Mecánica mencionada en `teurgo-design.md`; sin dirección visual. |
| `radPrayer` | Rezo desesperado | No | A | `APO`, `HEC` | Mecánica mencionada en `teurgo-design.md`; sin dirección visual. |
| `radConsecration` | Consagración | No | A | `EXP`, `APO` | Mecánica mencionada en `teurgo-design.md`; sin dirección visual. |
| `radGrass` | Campo de hierba | No | A | `PER`, `APO` | Mecánica mencionada en `teurgo-design.md`; sin dirección visual. |
| `radDrainingSeeds` | Semillas drenadoras | No | A | `HEC`, `APO`, `PER` | Mecánica mencionada en `teurgo-design.md`; sin dirección visual. |
| `radTempt` | Tentar | No | A | `HEC`, `APO` | Mecánica mencionada en `teurgo-design.md`; sin dirección visual. |

## Encantador (`encantador`)

**Recuento:** 34 aprendibles · 0 con flavor explícito · cobertura 0 S / 0 P / 34 A · 1 auxiliares · 0 legado · 35 registros en archivo.

**Documentos y archivos relevantes**

- Sin documento de clase en `docs/classes/`.
- `js/data/classes/encantador/abilities.mjs`: 34 aprendibles y 1 auxiliar (`enEject`); `TECH32_IDS` agrupa 21 IDs para sistemas concretos y no representa el total aprendible.
- `js/systems/enchanter-*.mjs` (dispositivos, encantamientos, equipo, maestría, proyectiles).

Sin documento artístico ni flavor explícito. Las 34 aprendibles y la auxiliar `enEject` quedan ausentes. La clase tiene una oportunidad clara de sistema visual compartido: Aura tecnológica, artilugios, torretas, minas, granadas, encantamientos de arma/armadura y exotraje. `TECH32_IDS` no debe usarse como inventario completo de arte: deja fuera habilidades aprendibles como `enMissile`, `enFlare`, `enHeavy` o `enSuit`.

### Aprendibles

| ID | Habilidad | Flavor | Doc. | Familias | Nota de documentación |
| --- | --- | --- | :---: | --- | --- |
| `pulse` | Disparo de pulsos | No | A | `PRO` | Sin documento de clase ni flavor; solo descripción mecánica. |
| `jet` | Propulsor | No | A | `MOV` | Sin documento de clase ni flavor; solo descripción mecánica. |
| `enRepair` | Robot de reparación | No | A | `INV`, `ESC`, `APO` | Sin documento de clase ni flavor; solo descripción mecánica. |
| `enShoulder` | Torreta de hombro | No | A | `INV`, `PRO` | Sin documento de clase ni flavor; solo descripción mecánica. |
| `enIntense` | Disparo de pulsos intensificado | No | A | `PRO` | Sin documento de clase ni flavor; solo descripción mecánica. |
| `enCharged` | Disparo de pulsos cargado | No | A | `PRO` | Sin documento de clase ni flavor; solo descripción mecánica. |
| `enSuper` | Superencantamiento | No | A | `MEL`, `APO` | Sin documento de clase ni flavor; solo descripción mecánica. |
| `enSkate` | Patines propulsores | No | A | `MOV`, `APO` | Sin documento de clase ni flavor; solo descripción mecánica. |
| `enGrenade` | Granada mágica | No | A | `EXP`, `PER` | Sin documento de clase ni flavor; solo descripción mecánica. |
| `enContact` | Mina de contacto | No | A | `PER`, `EXP` | Sin documento de clase ni flavor; solo descripción mecánica. |
| `enProximity` | Mina de proximidad | No | A | `PER`, `EXP` | Sin documento de clase ni flavor; solo descripción mecánica. |
| `enEdge` | Filo encantado | No | A | `HEC`, `APO` | Sin documento de clase ni flavor; solo descripción mecánica. |
| `enCrit` | Precisión | No | A | `HEC`, `APO` | Sin documento de clase ni flavor; solo descripción mecánica. |
| `enFocus` | Amplificación | No | A | `HEC`, `APO` | Sin documento de clase ni flavor; solo descripción mecánica. |
| `enBlunt` | Contundencia | No | A | `HEC`, `ESC`, `APO` | Sin documento de clase ni flavor; solo descripción mecánica. |
| `enDrive` | Propulsión | No | A | `HEC`, `APO`, `PRO` | Sin documento de clase ni flavor; solo descripción mecánica. |
| `enChannel` | Canalización | No | A | `HEC`, `APO` | Sin documento de clase ni flavor; solo descripción mecánica. |
| `enLife` | Fortaleza | No | A | `HEC`, `APO` | Sin documento de clase ni flavor; solo descripción mecánica. |
| `enWill` | Serenidad | No | A | `HEC`, `APO` | Sin documento de clase ni flavor; solo descripción mecánica. |
| `enInsight` | Clarividencia | No | A | `HEC`, `APO` | Sin documento de clase ni flavor; solo descripción mecánica. |
| `enAdapt` | Adaptabilidad | No | A | `HEC`, `APO` | Sin documento de clase ni flavor; solo descripción mecánica. |
| `enSkill` | Habilidad | No | A | `HEC`, `APO` | Sin documento de clase ni flavor; solo descripción mecánica. |
| `enLight` | Ligereza | No | A | `HEC`, `APO` | Sin documento de clase ni flavor; solo descripción mecánica. |
| `enTime` | Tiempo bala | No | A | `PRO`, `APO` | Sin documento de clase ni flavor; solo descripción mecánica. |
| `enSuit` | Exotraje | No | A | `TRA`, `ESC`, `APO` | Sin documento de clase ni flavor; solo descripción mecánica. |
| `enMaster` | Obra maestra | No | A | `HEC`, `APO` | Sin documento de clase ni flavor; solo descripción mecánica. |
| `enHarpoon` | Arpón | No | A | `PRO`, `MOV`, `MEL` | Sin documento de clase ni flavor; solo descripción mecánica. |
| `enDismantle` | Robot desmantelador | No | A | `INV`, `HEC` | Sin documento de clase ni flavor; solo descripción mecánica. |
| `enMissile` | Misil rápido | No | A | `PRO`, `EXP` | Sin documento de clase ni flavor; solo descripción mecánica. |
| `enFlare` | Bengala | No | A | `HEC`, `PER` | Sin documento de clase ni flavor; solo descripción mecánica. |
| `enHeavy` | Encantamiento pesado | No | A | `HEC`, `APO` | Sin documento de clase ni flavor; solo descripción mecánica. |
| `enImprove` | Mejorar arma | No | A | `HEC`, `APO` | Sin documento de clase ni flavor; solo descripción mecánica. |
| `turret` | Torreta automática | No | A | `INV`, `PRO` | Sin documento de clase ni flavor; solo descripción mecánica. |
| `overload` | Sobrecarga | No | A | `EXP` | Sin documento de clase ni flavor; solo descripción mecánica. |

### Auxiliares

| ID | Acción auxiliar | Doc. | Familias | Nota de documentación |
| --- | --- | :---: | --- | --- |
| `enEject` | Eyección | A | `MOV`, `EXP` | Auxiliar de Exotraje; sin dirección visual. |

## Místico (`mistico`)

**Recuento:** 2 aprendibles · 0 con flavor explícito · cobertura 0 S / 0 P / 2 A · 6 auxiliares · 0 legado · 8 registros en archivo.

**Documentos y archivos relevantes**

- Sin documento de clase en `docs/classes/`.
- `js/data/classes/mistico/abilities.mjs`: 2 aprendibles y 6 auxiliares de eco, imitación y espejo.
- `js/systems/echo-*.mjs` (acciones, préstamo, imitación, vínculos, maestría, reacciones, turnos).

Sin documento artístico ni flavor explícito. Las 2 aprendibles y las 6 auxiliares están ausentes. El reto visual es distinto al de las demás clases: el Místico reproduce técnicas ajenas, por lo que conviene definir un lenguaje de eco, vínculo y espejo superpuesto a las animaciones prestatarias en lugar de crear efectos únicos para cada acción imitada.

### Aprendibles

| ID | Habilidad | Flavor | Doc. | Familias | Nota de documentación |
| --- | --- | --- | :---: | --- | --- |
| `link` | Vínculo | No | A | `HEC`, `APO` | Sin documento de clase ni flavor; solo descripción mecánica. |
| `imitate` | Imitar | No | A | `HEC`, `APO` | Sin documento de clase ni flavor; solo descripción mecánica. |

### Auxiliares

| ID | Acción auxiliar | Doc. | Familias | Nota de documentación |
| --- | --- | :---: | --- | --- |
| `echo` | Eco aprendido | A | `HEC` | Acción auxiliar sin dirección visual; depende de la técnica imitada. |
| `echoGuard` | Eco protector | A | `ESC`, `HEC` | Acción auxiliar sin dirección visual; depende de la técnica imitada. |
| `mirror` | Eco de un aliado | A | `HEC`, `APO` | Acción auxiliar sin dirección visual; depende de la técnica imitada. |
| `echoWave` | Eco resonante | A | `HEC`, `EXP` | Acción auxiliar sin dirección visual; depende de la técnica imitada. |
| `echoBlow` | Ataque imitado | A | `MEL`, `HEC` | Acción auxiliar sin dirección visual; depende de la técnica imitada. |
| `echoCast` | Magia imitada | A | `HEC`, `RAY` | Acción auxiliar sin dirección visual; depende de la técnica imitada. |

## Desfases y contradicciones documentales verificadas

### 1. `Catalogo.md` está desactualizado

El encabezado se identifica como «Catálogo 0.60.3». Su tabla de recuento declara **202 habilidades** cuando el inventario aprendible vigente suma **236**. Las listas de cuatro clases omiten habilidades actuales:

- **Zahorí (47 listadas / 61 aprendibles; faltan 14):** Tajo venenoso, Cerbatana, Intoxicación, Aliento de tempestad, Tiro helado, Conjurar arco de hielo, Cono de hielo, Prisión de hielo, Proyectil glacial, Choque eléctrico, Pulso eléctrico, Embestida voltaica, Descarga eléctrica y Sobrecarga.
- **Bárbaro (28 / 33; faltan 5):** Clamor de combate, Rabia, Frenesí de combate, Frenesí de guerra y Frenesí de desafío.
- **Hechicero (30 / 33; faltan 3):** Ataduras, Onda de choque y Descarga de energía.
- **Arcanista (29 / 41; faltan 12):** Dormir, Géiser fotónico, Transfusión de taquiones, Estrangulamiento, Drenar fuerza, Drenar voluntad, Devoración abisal, Drenar alma, Corte singular, Atracción gravitatoria, Petrificación y Retroceso temporal.

Encantador (34), Teurgo (32) y Místico (2) coinciden en sus aprendibles. Las listas de `Catalogo.md` tampoco incluyen auxiliares; eso explica que falten `Eyección`, las acciones de familiar o los continuadores de eco, pero no las 34 habilidades aprendibles anteriores. La tabla de talentos y niveles no se ha usado como fuente de verdad en esta auditoría.

### 2. `ADV.aruspice` declara dos entradas que no son aprendibles

`js/data/class-catalog.mjs` incluye `lily` (Hervital) y `blood` (Sangre lacerante) en `ADV.aruspice`, y ambas existen en `abilities.mjs` y en `S`. Sin embargo, `js/systems/character-learning.mjs` construye `skillPool` para `aruspice` con `[...context.C.aruspice.skills]` y no añade `ADV.aruspice`. En la práctica son entradas conservadas que no entran en el aprendizaje normal. Deben documentarse como legado o corregirse en una entrega funcional aparte; esta auditoría no cambia catálogos.

### 3. `barbaro-art.md` no cubre dos habilidades vigentes

La tabla de flavor y dirección visual tiene 31 filas. `strike` (Golpe de Aura) y `baExecute` (Ejecutar) están en `C.skills` y en los datos, pero no tienen fila. No es contradicción de reglas, sino hueco de documentación;`strike` puede heredar la base de Aura y `baExecute` necesita un golpe de acabado diferenciado.

### 4. Identificadores de estado citados como habilidades en `arcanista-art.md`

El documento usa `acOverload`, `acTachions`, `acFadeLoads` y `acStars` en tablas de recursos. No son claves de habilidad en `S`: `acOverload`, `acTachions`, `acFadeLoads` y `p.acStars` son campos de estado. La habilidad auxiliar real de Lluvia de estrellas es `acStar`. Conviene separar en la documentación «ID de habilidad» de «campo de estado» para que las futuras herramientas de animación no busquen IDs inexistentes. `acOmniNext` y `acUbiSwap` tampoco tienen fila propia y solo se apoyan en sus habilidades padre.

### 5. Ambigüedad de fórmula en `teurgo-design.md`

La descripción de Transfusión de poder dice «+nivel +1 Poder de habilidad». El motor (`radiance-expansion.mjs`) guarda `radTransfusionPower = n + 1`, donde `n` es el rango de la habilidad, no el nivel del personaje. Si «nivel» quería decir nivel de personaje, el texto y la regla no coinciden; si quería decir rango de habilidad, la redacción es ambigua. Se recomienda escribir «rango de la habilidad +1» o documentar la fórmula exacta en una revisión posterior.

### 6. Puntos comprobados sin contradicción

Se contrastaron las descripciones de Hechicero sobre Aprisionar, Ataduras, estructuras, cristales incrustados, Onda de choque y Descarga de energía con `ether-techniques.mjs`, `ether-rites.mjs` y `ether-innate-resonance.mjs`. Costes, alcances fijos, daño base escalado y cargas de Resonancia coinciden con el texto revisado; la prueba de integración de Onda/Descarga cubre el rango I y la capa de descripción usa `n+2`, coherente con el daño observado. No se encontró una contradicción que justificara cambiar reglas.

### 7. Normalización de terminología

Este informe usa **Energía Arcana** y **lo Arcano** conforme a la terminología del universo. `docs/classes/arcanista-art.md` y dos descripciones de datos del Arcanista aún escriben «energía arcana» en minúscula. No aparecen «energía cósmica» ni «el Arcano» en los documentos revisados. La normalización editorial puede hacerse en una entrega documental posterior.

## Recomendaciones priorizadas

1. **Teurgo, Encantador y Místico:** crear una guía artística por clase antes de producir animaciones. Sin ella, 100 de las 144 habilidades ausentes no tienen ni paleta ni lenguaje de movimiento definido. En Teurgo conviene separar Virtud/Pecado, Radiancia, sacrificio y formas; en Encantador, artilugios y encantamientos; en Místico, capas de eco y préstamo sobre efectos ajenos.
2. **Hechicero:** añadir una tabla de 33 filas que desarrolle las 27 ausentes y las 6 parciales. La identidad visual ya existe (verde esmeralda, cristal translúcido, ondas, anillos, resonancia); falta convertirla en movimientos, impactos, tiempos y estados por habilidad.
3. **Zahorí:** priorizar las 14 habilidades que solo tienen flavor y después las 47 sin documentación, agrupadas por escuela elemental y familiar. Las familias `PRO`, `EXP`, `PER`, `INV` y `HEC` permiten reutilizar mucho entre Fuego, Agua, Tierra, Aire, Frío, Electricidad, Salvaje, Normalidad y Disformidad. Documentar también las 18 auxiliares de familiar, brazo, cabeza y emerger.
4. **Bárbaro:** añadir `strike` y `baExecute`; el resto de la clase ya sirve como referencia de guía por habilidad. Marcar claramente las ocho filas provisionales para que arte no las tome como valores cerrados.
5. **Arcanista:** mantener la tabla existente y separar recursos de habilidades; dar fila propia a `acOmniNext` y `acUbiSwap`, y corregir la referencia `acStars` a `acStar` en la documentación de recursos.
6. **Corregir documentación:** actualizar `Catalogo.md` (202 → 236 y listas por clase), resolver la condición de `lily`/`blood` en `ADV.aruspice`, normalizar la fórmula de Transfusión de poder y unificar «Energía Arcana».
7. **Orden de producción de plantillas:** empezar por las familias de mayor reutilización (`HEC`, `APO`, `EXP`, `PER`, `MEL`), después `PRO`, `ESC`, `INV`, `DRE`, `TRA`, `RAY`, `TEL` y `MOV`; las acciones auxiliares se derivan de la plantilla de su habilidad o familiar padre.

## Anexo: entradas heredadas fuera de `skillPool` (17)

Estas claves se conservan en los catálogos y archivos, pero no se aprenden con las reglas actuales. No se incluyen en los totales de cobertura. Las dos primeras son las que además figuran en `ADV.aruspice`.

| Clase | ID | Nombre visible | Observación |
| --- | --- | --- | --- |
| Arcanista | `laser` | Desintegrar | Fuera de `skillPool`; conservada para compatibilidad. |
| Arcanista | `teleport` | Teletransporte | Fuera de `skillPool`; conservada para compatibilidad. |
| Arcanista | `chrono` | Cronosfera | Fuera de `skillPool`; conservada para compatibilidad. |
| Arcanista | `stars` | Lluvia de estrellas | Fuera de `skillPool`; conservada para compatibilidad. |
| Arcanista | `drain` | Vampirismo | Fuera de `skillPool`; conservada para compatibilidad. |
| Zahorí | `bomb` | Aracnobomba | Fuera de `skillPool`; conservada para compatibilidad. |
| Zahorí | `beetle` | Familiar escarabajo | Fuera de `skillPool`; conservada para compatibilidad. |
| Zahorí | `normal` | Normalidad | Fuera de `skillPool`; conservada para compatibilidad. |
| Zahorí | `tempest` | Tempestad | Fuera de `skillPool`; conservada para compatibilidad. |
| Zahorí | `deform` | Deformidad | Fuera de `skillPool`; conservada para compatibilidad. |
| Hechicero | `viridian` | Lanza viridian | Fuera de `skillPool`; conservada para compatibilidad. |
| Hechicero | `barrier` | Barrera de Éter | Fuera de `skillPool`; conservada para compatibilidad. |
| Hechicero | `liberate` | Liberación | Fuera de `skillPool`; conservada para compatibilidad. |
| Hechicero | `ward` | Santuario | Fuera de `skillPool`; conservada para compatibilidad. |
| Hechicero | `dominate` | Dominación | Fuera de `skillPool`; conservada para compatibilidad. |
| Teurgo | `lily` | Hervital | Figura en `ADV.aruspice`, pero `skillPool` no la incluye. |
| Teurgo | `blood` | Sangre lacerante | Figura en `ADV.aruspice`, pero `skillPool` no la incluye. |

---

Informe generado a partir de los catálogos y documentos existentes. No se ejecutaron cambios ni se crearon recursos visuales; la única entrega es este documento.
