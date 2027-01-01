# Cobertura de efectos por habilidad

Archivo generado con `node scripts/vfx3d/coverage-matrix.mjs`; no editarlo a mano.
La arquitectura, los niveles y las limitaciones están en [vfx-3d.md](vfx-3d.md).

## Teurgo (36)

específico: 2 · composición: 34 · genérico: 0 · pendiente: 0.

| ID | Habilidad | Objetivo | Nivel | Cuerpo (laboratorio) | Preparación | Trayecto | Impacto |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `gold` | Tajo dorado | enemy | Composición | attack_melee | — | — | corte@chest + destello@chest |
| `heal` | Curación | ally | Composición | cast | — | vinculo@hand_r | curacion@chest + luz@chest |
| `boost` | Potenciación | ally | Composición | cast | — | vinculo@hand_r | potenciacion@chest + bendicion@chest |
| `lily` | Hervital | ally | Composición | cast | — | — | curacion@chest + enredaderas@ground |
| `blood` | Sangre lacerante | enemy | Composición | cast | — | proyectil@hand_r | salpicadura@chest |
| `tiger` | Forma de tigre | self | Composición | cast | transformacion@chest + potenciacion@ground | — | — |
| `spiral` | Espiral sagrada | enemy | Composición | cast | — | proyectil@hand_r | transformacion@chest + destello@chest |
| `calm` | Calma | enemy | Composición | cast | — | — | bendicion@chest + debilitamiento@chest |
| `herbal` | Herbal | empty | Composición | cast | luz@hand_r | — | enredaderas@ground |
| `lash` | Latigazo de dolor | enemy | Composición | cast | — | cadena@hand_r | corte@chest |
| `wounds` | Explosión de heridas | enemy | Composición | cast | — | — | salpicadura@chest + explosion@chest |
| `bear` | Forma de oso | self | Composición | cast | transformacion@chest + escudo@chest | — | — |
| `agony` | Agonía | enemy | Composición | cast | — | — | corrupcion@chest + anillos@chest |
| `fury` | Furia | enemy | Composición | cast | — | — | corrupcion@chest + aura@chest |
| `scratch` | Arañazo doliente | enemy | Composición | attack_melee | — | — | zarpazo@chest + salpicadura@chest |
| `rejuvenate` | Rejuvenecimiento | ally | Composición | cast | — | — | curacion@chest + transformacion@chest |
| `expiation` | Expiación | enemy | Composición | cast | destello@head | — | destello@chest + onda@ground |
| `penance` | Penitencia | any | Composición | cast | — | — | destello@chest + curacion@chest |
| `thorns` | Espinas | ally | Composición | cast | — | — | enredaderas@ground + escudo@chest |
| `seed` | Semilla vital | ally | Composición | cast | — | piedra@hand_r | luz@chest + anillos@chest |
| `flower` | Floración | herb | Composición | cast | luz@chest | — | enredaderas@ground + curacion@chest + onda@ground |
| `bird` | Forma de cuervo | empty | Composición | cast | transformacion@chest | — | disolucion@chest |
| `vine` | Enredadera | enemy | Composición | cast | — | cadena@hand_r | enredaderas@ground |
| `bindVines` | Parras estranguladoras | enemy | Composición | cast | — | cadena@hand_r | enredaderas@ground + enredaderas@chest |
| `tearFlesh` | Desgarro | enemy | Composición | attack_melee | — | — | zarpazo@chest + salpicadura@chest |
| `bloodPrice` | Sacrificio | self | Composición | cast | salpicadura@chest + aura@chest | — | — |
| `corona` | Explosión coronaria | self | Composición | cast | destello@chest + onda@ground | — | destello@chest + curacion@chest |
| `bloodcorrupt` | Corromper sangre | self | Composición | cast | corrupcion@chest + onda@ground | — | salpicadura@chest + corrupcion@chest |
| `wolf` | Licantropía | self | Composición | cast | transformacion@chest + potenciacion@ground + escudo@chest | — | — |
| `relicDrain` | Súplica del Núcleo | enemy | Composición | cast | — | drenaje@hand_r | corrupcion@chest |
| `radTransfusion` | Transfusión de poder | self | Composición | cast | salpicadura@chest + recurso@chest | — | — |
| `radPrayer` | Rezo desesperado | self | Composición | cast | destello@chest + recurso@chest | — | — |
| `radConsecration` | Consagración | self | Específico | cast | destello@chest + onda@ground | — | destello@chest + curacion@chest |
| `radGrass` | Campo de hierba | area | Específico | cast | luz@hand_r | — | enredaderas@ground + circulo@ground |
| `radDrainingSeeds` | Semillas drenadoras | enemy | Composición | attack_melee | — | — | corrupcion@chest + enredaderas@ground |
| `radTempt` | Tentar | enemy | Composición | cast | — | vinculo@hand_r | corrupcion@chest |

## Zahorí (84)

específico: 0 · composición: 84 · genérico: 0 · pendiente: 0.

| ID | Habilidad | Objetivo | Nivel | Cuerpo (laboratorio) | Preparación | Trayecto | Impacto |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `bomb` | Aracnobomba | enemy | Composición | cast | recurso@hand_r | piedra@hand_r | acido@chest + explosion@chest |
| `arachbomb` | Aracnobomba | enemy | Composición | cast | recurso@hand_r | piedra@hand_r | acido@chest + explosion@chest |
| `beetle` | Familiar escarabajo | empty | Composición | cast | circulo@ground + luz@hand_r | — | invocacion@ground |
| `summon` | Conjurar familiar | empty | Composición | cast | circulo@ground + luz@hand_r | — | invocacion@ground |
| `familiar_wild` | Invocar Escarabajo espinoso | empty | Composición | cast | circulo@ground + luz@hand_r | — | invocacion@ground |
| `familiar_fire` | Invocar León de fuego | empty | Composición | cast | circulo@ground + luz@hand_r | — | invocacion@ground |
| `familiar_water` | Invocar Hidra de agua | empty | Composición | cast | circulo@ground + luz@hand_r | — | invocacion@ground |
| `familiar_air` | Invocar Halcón de aire | empty | Composición | cast | circulo@ground + luz@hand_r | — | invocacion@ground |
| `familiar_earth` | Invocar Oso de tierra | empty | Composición | cast | circulo@ground + luz@hand_r | — | invocacion@ground |
| `familiar_normality` | Invocar Zorro blanco | empty | Composición | cast | circulo@ground + luz@hand_r | — | invocacion@ground |
| `familiar_distortion` | Invocar Aberración de Disformidad | empty | Composición | cast | circulo@ground + luz@hand_r | — | invocacion@ground |
| `familiar_frost` | Invocar Lobo de hielo | empty | Composición | cast | circulo@ground + luz@hand_r | — | invocacion@ground |
| `familiar_electric` | Invocar Lince de tormenta | empty | Composición | cast | circulo@ground + luz@hand_r | — | invocacion@ground |
| `summondemon` | Invocar demonio | empty | Composición | cast | circulo@ground + luz@hand_r | — | invocacion@ground |
| `invokedragon` | Invocar dragón | empty | Composición | cast | circulo@ground + tornado@ground | — | invocacion@ground + explosion@chest |
| `famMove` | Mover familiar | empty | Composición | cast | — | — | polvo@ground |
| `famHit` | Atacar con familiar | enemy | Composición | cast | — | — | zarpazo@chest |
| `normal` | Normalidad | any | Composición | cast | anillos@hand_r | proyectil@hand_r | destello@chest + anillos@chest |
| `purge` | Purgar | any | Composición | cast | anillos@hand_r | proyectil@hand_r | destello@chest + disolucion@chest |
| `banish` | Desterrar | enemy | Composición | cast | anillos@hand_r | proyectil@hand_r | portal@chest + disolucion@chest |
| `nullmagic` | Anulación mágica | enemy | Composición | cast | anillos@hand_r | proyectil@hand_r | debilitamiento@chest + anillos@chest |
| `interference` | Interferencia | enemy | Composición | cast | anillos@hand_r | proyectil@hand_r | distorsion@chest + debilitamiento@chest |
| `inhibition` | Inhibición | enemy | Composición | cast | anillos@hand_r | proyectil@hand_r | cadenas@chest + anillos@chest |
| `protoray` | Protorayo | enemy | Composición | cast | recurso@hand_r | rayo@hand_r | destello@chest |
| `deform` | Deformidad | enemy | Composición | cast | corrupcion@hand_r + distorsion@chest | cadena@hand_r | corrupcion@chest + distorsion@chest + chispas@chest |
| `curse` | Deformar | enemy | Composición | cast | corrupcion@hand_r + distorsion@chest | cadena@hand_r | corrupcion@chest + distorsion@chest + chispas@chest |
| `corruption` | Corrupción | enemy | Composición | cast | corrupcion@hand_r + distorsion@chest | cadena@hand_r | corrupcion@chest + explosion@chest + distorsion@chest + chispas@chest |
| `progressivecorruption` | Corrupción progresiva | enemy | Composición | cast | corrupcion@hand_r + distorsion@chest | cadena@hand_r | corrupcion@chest + anillos@chest + distorsion@chest + chispas@chest |
| `chaosblast` | Descarga de caos | enemy | Composición | cast | corrupcion@hand_r + distorsion@chest | cadena@hand_r | explosion@chest + distorsion@chest + chispas@chest |
| `demonsacrifice` | Sacrificio demoníaco | any | Composición | cast | corrupcion@hand_r + distorsion@chest | cadena@hand_r | explosion@chest + onda@ground + distorsion@chest + chispas@chest |
| `unstablemutation` | Mutación inestable | any | Composición | cast | corrupcion@hand_r + distorsion@chest | cadena@hand_r | transformacion@chest + distorsion@chest + chispas@chest |
| `tempest` | Tempestad | area | Composición | cast | recurso@hand_r | descenso@hand_r | tornado@chest + chispas@chest + onda@ground |
| `conjbread` | Conjurar pan | ally | Composición | cast | — | — | invocacion@ground |
| `conjwater` | Conjurar agua | ally | Composición | cast | — | — | invocacion@ground + salpicadura@chest |
| `conjpotion` | Conjurar poción de sanación | ally | Composición | cast | — | — | invocacion@ground + curacion@chest |
| `conjwill` | Conjurar calmante | ally | Composición | cast | — | — | invocacion@ground + recurso@chest |
| `conjknives` | Conjurar cuchillos arrojadizos | ally | Composición | cast | — | — | invocacion@ground + chispas@chest |
| `throwConj` | Arrojar cuchillo | enemy | Composición | attack_ranged | — | arrojadiza@hand_r | punetazo@chest |
| `immolate` | Inmolación | enemy | Composición | cast | recurso@hand_r | proyectil@hand_r | llamas@chest |
| `fireball` | Bola de fuego | enemy | Composición | cast | recurso@hand_r | proyectil@hand_r | explosion@chest + llamas@chest |
| `incinerate` | Incinerar | enemy | Composición | cast | recurso@hand_r | rayo@hand_r | llamas@chest |
| `combustion` | Combustión | enemy | Composición | cast | recurso@hand_r | — | explosion@chest + llamas@chest |
| `arrival` | Golpe de arraibo | enemy | Composición | attack_melee | — | — | contundente@chest + llamas@chest |
| `waterlash` | Latigazo acuático | enemy | Composición | cast | recurso@hand_r | cadena@hand_r | salpicadura@chest |
| `geyser` | Géiser | area | Composición | cast | recurso@hand_r | — | circulo@ground + salpicadura@chest + destello@chest |
| `tidal` | Maremoto | self | Composición | cast | recurso@chest | proyectil@hand_r | salpicadura@chest + onda@ground |
| `hydraulic` | Impacto hidráulico | enemy | Composición | cast | recurso@hand_r | rayo@hand_r | salpicadura@chest + onda@chest |
| `hydrahead` | Cabeza de hidra | empty | Composición | cast | circulo@ground + luz@hand_r | — | invocacion@ground |
| `waterArmHit` | Brazo acuático · golpe | enemy | Composición | attack_melee | — | — | mordisco@chest + salpicadura@chest |
| `headHit` | Cabeza · ataque | enemy | Composición | attack_melee | — | — | mordisco@chest + salpicadura@chest |
| `waterArmLash` | Brazo acuático · Latigazo | enemy | Composición | cast | recurso@hand_r | cadena@hand_r | salpicadura@chest |
| `headLash` | Cabeza · Latigazo | enemy | Composición | cast | recurso@hand_r | cadena@hand_r | salpicadura@chest |
| `surf` | Surf | empty | Composición | cast | salpicadura@ground | — | salpicadura@chest + onda@ground |
| `windcut` | Corte de viento | enemy | Composición | cast | recurso@hand_r | disco@hand_r | corte@chest |
| `windcopy` | Corte de viento · copia | enemy | Composición | cast | recurso@hand_r | disco@hand_r | corte@chest |
| `vortex` | Ciclón | self | Composición | cast | tornado@ground | — | tornado@chest |
| `airzone` | Vórtice | area | Composición | cast | recurso@hand_r | — | tornado@chest |
| `airblast` | Explosión de aire | self | Composición | cast | onda@ground | — | corriente@chest + polvo@ground |
| `stonehit` | Golpe terrenal | enemy | Composición | cast | recurso@hand_r | piedra@hand_r | escombros@chest |
| `eartharmor` | Armadura terrestre | enemy | Composición | cast | escombros@ground + escudo@chest | — | — |
| `quake` | Terremoto | self | Composición | cast | onda@ground | — | escombros@chest + onda@ground |
| `crush` | Aplastar | enemy | Composición | cast | — | — | prision@chest + escombros@chest |
| `stomp` | Pisotón | enemy | Composición | attack_melee | polvo@ground | — | onda@ground + escombros@chest |
| `fortify` | Fortificación | any | Composición | cast | escudo@chest + escombros@ground | — | — |
| `dig` | Excavar | self | Composición | cast | escombros@ground + polvo@ground | — | — |
| `emerge` | Emerger | empty | Composición | cast | — | — | escombros@chest + polvo@ground |
| `venomslash` | Tajo venenoso | enemy | Composición | attack_melee | — | — | corte@chest + acido@chest |
| `poisonblade` | Arma envenenada | enemy | Composición | cast | acido@weapon_tip + potenciacion@weapon_tip | — | — |
| `corrosive` | Filo corrosivo | enemy | Composición | cast | acido@weapon_tip + potenciacion@weapon_tip | — | — |
| `blowdart` | Cerbatana | enemy | Composición | attack_ranged | — | flecha@head | acido@chest |
| `intoxicate` | Intoxicación | enemy | Composición | cast | recurso@hand_r | proyectil@hand_r | acido@chest + anillos@chest |
| `neurotoxin` | Toxina paralizante | enemy | Composición | cast | recurso@hand_r | proyectil@hand_r | acido@chest + debilitamiento@chest |
| `parasite` | Parásito | enemy | Composición | cast | recurso@hand_r | piedra@hand_r | acido@chest + corrupcion@chest |
| `icebow` | Conjurar arco de hielo | self | Composición | cast | esquirlas@hand_l + recurso@hand_l | — | — |
| `frostshot` | Tiro helado | enemy | Composición | attack_ranged | — | flecha@weapon_muzzle | esquirlas@chest |
| `icecone` | Cono de hielo | area | Composición | cast | recurso@hand_r | multiple@hand_r | esquirlas@chest |
| `iceprison` | Prisión de hielo | enemy | Composición | cast | recurso@hand_r | — | prision@chest + esquirlas@chest |
| `glacialbolt` | Proyectil glacial | enemy | Composición | cast | recurso@hand_r | proyectil@hand_r | esquirlas@chest |
| `shockstrike` | Choque eléctrico | enemy | Composición | attack_melee | — | — | contundente@chest + chispas@chest |
| `electricpulse` | Pulso eléctrico | self | Composición | cast | recurso@hand_r | cadena@hand_r | chispas@chest + onda@chest |
| `voltcharge` | Embestida voltaica | enemy | Composición | cast | chispas@ground | cadena@chest | chispas@chest + onda@ground |
| `sparkbolt` | Descarga eléctrica | enemy | Composición | cast | recurso@hand_r | cadena@hand_r | chispas@chest |
| `overcharge` | Sobrecarga | self | Composición | cast | recurso@chest + chispas@chest + aura@chest | — | — |
| `dragonbreath` | Aliento de tempestad | enemy | Composición | cast | recurso@head | rayo@head | tornado@chest + chispas@chest + explosion@chest |

## Hechicero (38)

específico: 5 · composición: 33 · genérico: 0 · pendiente: 0.

| ID | Habilidad | Objetivo | Nivel | Cuerpo (laboratorio) | Preparación | Trayecto | Impacto |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `viridian` | Lanza viridian | enemy | Composición | cast | anillos@hand_r | proyectil@hand_r | esquirlas@chest |
| `barrier` | Barrera de Éter | empty | Composición | cast | anillos@hand_r | — | esquirlas@chest |
| `liberate` | Liberación | ally | Composición | cast | luz@hand_r + anillos@ground | — | escudo@chest |
| `ward` | Santuario | ally | Composición | cast | destello@chest + anillos@ground | — | escudo@chest |
| `dominate` | Dominación | enemy | Composición | cast | — | cadena@hand_r | cadenas@chest + corrupcion@chest |
| `evAegis` | Égida | self | Composición | cast | escudo@chest + anillos@ground | — | escudo@chest |
| `evHaven` | Santuario | area | Composición | cast | anillos@hand_r | — | circulo@ground + luz@ground |
| `evBurst` | Explosión cadavérica | skeleton | Composición | cast | — | — | explosion@chest + esquirlas@chest + onda@ground |
| `evWither` | Marchitamiento espiritual | enemy | Composición | cast | — | cadena@hand_r | debilitamiento@chest + almas@chest |
| `evBone` | Armadura ósea | ally | Composición | cast | almas@hand_r | — | escudo@chest + esquirlas@chest |
| `evGrowth` | Cristalización forzada | enemy | Composición | cast | — | cadena@hand_r | esquirlas@chest + anillos@chest |
| `evSleep` | Hibernación | ally | Composición | cast | prision@chest + anillos@ground | — | escudo@chest |
| `evDivine` | Escudo divino | self | Composición | cast | destello@chest + escudo@chest + anillos@ground | — | escudo@chest |
| `evFinal` | Sacrificio final | ally | Composición | cast | almas@chest + disolucion@chest | — | escudo@chest + destello@chest |
| `evshield` | Escudo | ally | Composición | cast | esquirlas@hand_r + anillos@ground | — | escudo@chest |
| `evwall` | Muro de cristal | empty | Composición | cast | anillos@hand_r | — | esquirlas@chest + circulo@ground |
| `evpreserve` | Preservación | ally | Composición | cast | almas@hand_r + anillos@ground | — | escudo@chest |
| `evanchor` | Anclaje espiritual | ally | Composición | cast | cadenas@ground + anillos@ground | — | escudo@chest |
| `evcrystal` | Misil de cristal | enemy | Composición | cast | anillos@hand_r | proyectil@hand_r | esquirlas@chest |
| `evlance` | Lanza de cristal | enemy | Composición | cast | — | flecha@hand_r | prision@chest + esquirlas@chest |
| `evpath` | Senda espectral | ally | Composición | cast | almas@hand_r | — | eco@chest + almas@chest |
| `evchill` | Toque gélido | enemy | Composición | cast | — | cadena@hand_r | debilitamiento@chest |
| `evmist` | Misil de niebla | enemy | Composición | cast | anillos@hand_r | proyectil@hand_r | almas@chest + debilitamiento@chest |
| `evprison` | Aprisionar | enemy | Específico | cast | anillos@hand_r | proyectil@hand_r | prision@chest + anillos@chest |
| `evbind` | Ataduras | enemy | Específico | cast | anillos@hand_r | cadena@hand_r | cadenas@chest |
| `evraise` | Levantar muerto | corpseEnemy | Composición | cast | circulo@ground + almas@hand_r | — | invocacion@ground + almas@chest |
| `evmortify` | Mortificar | enemy | Composición | cast | — | cadena@hand_r | corrupcion@chest + anillos@chest |
| `evshock` | Choque etéreo | enemy | Composición | cast | anillos@hand_r | proyectil@hand_r | anillos@chest |
| `evimpact` | Impacto resonante | enemy | Composición | cast | anillos@hand_r | proyectil@hand_r | onda@chest + explosion@chest |
| `evguard` | Golpe protector | enemy | Composición | attack_melee | — | — | contundente@chest + escudo@chest |
| `evwave` | Onda etérea | self | Específico | cast | onda@ground + anillos@chest | — | anillos@chest + destello@chest |
| `evrupture` | Ruptura espiritual | enemy | Composición | cast | — | cadena@hand_r | almas@chest + debilitamiento@chest |
| `evtear` | Desgarro espiritual | enemy | Composición | cast | — | cadena@hand_r | corte@chest + almas@chest |
| `evrain` | Lluvia de cristales | self | Composición | cast | anillos@head | descenso@hand_r | esquirlas@chest + onda@ground |
| `evrevive` | Reanimar | corpseAlly | Composición | cast | circulo@ground + destello@chest | — | destello@chest + almas@chest + curacion@chest |
| `evpossess` | Posesión | enemy | Composición | cast | — | cadena@hand_r | almas@chest + cadenas@chest + transformacion@chest |
| `evShockWave` | Onda de choque | enemy | Específico | cast | anillos@hand_r | proyectil@hand_r | onda@chest + anillos@chest + destello@chest |
| `evEnergyDischarge` | Descarga de energía | enemy | Específico | cast | anillos@chest | rayo@hand_r | onda@chest + anillos@chest + destello@chest |

## Arcanista (49)

específico: 41 · composición: 8 · genérico: 0 · pendiente: 0.

| ID | Habilidad | Objetivo | Nivel | Cuerpo (laboratorio) | Preparación | Trayecto | Impacto |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `acDis` | Desintegrar | enemy | Específico | cast | recurso@hand_r | rayo@hand_r | chispas@chest |
| `laser` | Desintegrar | enemy | Composición | cast | recurso@hand_r | rayo@hand_r | chispas@chest |
| `acVoid` | Corte de vacío | enemy | Específico | attack_melee | — | — | corte@chest + distorsion@chest |
| `acSing` | Singularidad | empty | Específico | cast | recurso@hand_r | — | singularidad@chest + anillos@chest |
| `acDrain` | Drenar vida | enemy | Específico | cast | — | drenaje@hand_r | corrupcion@chest |
| `drain` | Vampirismo | enemy | Composición | cast | — | drenaje@hand_r | corrupcion@chest |
| `acGather` | Recolectar | self | Específico | cast | reparacion@hand_r + escombros@ground | — | — |
| `acVolley` | Ráfaga | enemy | Específico | cast | — | multiple@hand_r | chispas@chest |
| `acExtract` | Extracción | enemy | Específico | cast | — | drenaje@hand_r | chispas@chest |
| `acEmbed` | Incrustar | enemy | Específico | cast | — | proyectil@hand_r | chispas@chest |
| `acPush` | Empuje | enemy | Específico | cast | — | proyectil@hand_r | onda@chest + polvo@chest |
| `acPull` | Atracción | enemy | Específico | cast | recurso@hand_r | — | anillos@chest + corrupcion@chest |
| `acCollision` | Colisión | enemy | Específico | cast | — | proyectil@hand_r | onda@chest |
| `acTeleport` | Teletransporte | empty | Específico | cast | recurso@chest + portal@chest + chispas@chest | — | portal@chest + destello@chest + chispas@chest |
| `teleport` | Teletransporte | empty | Composición | cast | recurso@chest + portal@chest + chispas@chest | — | portal@chest + destello@chest + chispas@chest |
| `acSlow` | Ralentizar | enemy | Específico | cast | — | — | anillos@chest + eco@chest |
| `acHaste` | Aceleración | ally | Específico | cast | — | — | eco@chest + chispas@ground |
| `acZone` | Distorsión | empty | Específico | cast | recurso@hand_r | — | distorsion@chest + circulo@ground |
| `acSheep` | Polimorfia | enemy | Específico | cast | estrellas@chest | — | transformacion@chest + anillos@chest |
| `acClone` | Reflejo exacto | empty | Específico | cast | estrellas@chest | — | eco@chest + invocacion@ground |
| `acGravity` | Gravedad | enemy | Específico | cast | — | proyectil@hand_r | circulo@ground + onda@chest |
| `acSwap` | Intercambio | enemy | Específico | cast | anillos@ground | — | anillos@ground + chispas@chest |
| `acCollapse` | Colapso | enemy | Específico | cast | — | — | singularidad@chest + explosion@chest |
| `acHug` | Abrazo del vacío | enemy | Específico | cast | — | drenaje@hand_r | cadenas@chest |
| `acTouch` | Toque del vacío | enemy | Específico | attack_melee | — | — | corrupcion@chest + chispas@chest |
| `acVamp` | Vampirismo | self | Específico | cast | corrupcion@chest + aura@chest | drenaje@hand_r | — |
| `acChrono` | Cronósfera | self | Específico | cast | distorsion@chest + onda@ground | — | eco@chest |
| `chrono` | Cronosfera | area | Composición | cast | distorsion@chest | — | anillos@chest + eco@chest |
| `acHyper` | Hipernova | empty | Específico | cast | recurso@chest | rayo@hand_r | explosion@chest |
| `acWish` | Deseo | enemy | Específico | cast | — | — | singularidad@chest + disolucion@chest |
| `acHole` | Agujero negro | empty | Específico | cast | estrellas@chest | — | singularidad@chest + onda@ground |
| `acOmni` | Omnicorte | enemy | Específico | attack_melee | — | rayo@chest | corte@chest + eco@chest |
| `acOmniNext` | Continuar Omnicorte | enemy | Composición | attack_melee | — | rayo@chest | corte@chest |
| `acUbi` | Ubicuidad | empty | Específico | cast | eco@chest | — | eco@chest |
| `acUbiSwap` | Intercambiar reflejo | ally | Composición | cast | anillos@ground | — | anillos@ground |
| `stars` | Lluvia de estrellas | area | Composición | cast | recurso@chest | descenso@hand_r | chispas@chest |
| `acStar` | Lluvia de estrellas | area | Composición | cast | — | descenso@hand_r | chispas@chest |
| `acSleep` | Dormir | enemy | Específico | cast | — | — | debilitamiento@chest |
| `acPhotonGeyser` | Géiser fotónico | enemy | Específico | cast | estrellas@chest | rayo@hand_r | tornado@chest + explosion@chest |
| `acTransfusion` | Transfusión de taquiones | self | Específico | cast | estrellas@chest + recurso@chest | — | curacion@chest |
| `acStrangle` | Estrangulamiento | enemy | Específico | cast | estrellas@chest | — | anillos@chest + cadenas@chest |
| `acDrainForce` | Drenar fuerza | enemy | Específico | cast | — | drenaje@hand_r | debilitamiento@chest |
| `acDrainWill` | Drenar voluntad | enemy | Específico | cast | — | drenaje@hand_r | debilitamiento@chest |
| `acAbyssDevour` | Devoración abisal | enemy | Específico | cast | — | drenaje@hand_r | corrupcion@chest + estrellas@chest |
| `acDrainSoul` | Drenar alma | enemy | Específico | cast | estrellas@chest | drenaje@hand_r | almas@chest |
| `acSingularCut` | Corte singular | enemy | Específico | attack_melee | — | — | corte@chest + distorsion@chest |
| `acGravityPull` | Atracción gravitatoria | enemy | Específico | cast | estrellas@chest | — | anillos@chest + corrupcion@chest + onda@ground |
| `acPetrify` | Petrificación | enemy | Específico | cast | estrellas@chest | — | estrellas@chest + corrupcion@chest + prision@chest |
| `acTimeRewind` | Retroceso temporal | ally | Específico | cast | — | — | anillos@chest + transformacion@chest + curacion@chest |

## Bárbaro (33)

específico: 7 · composición: 26 · genérico: 0 · pendiente: 0.

| ID | Habilidad | Objetivo | Nivel | Cuerpo (laboratorio) | Preparación | Trayecto | Impacto |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `strike` | Golpe de Aura | enemy | Composición | attack_melee | aura@chest | — | contundente@chest + onda@chest |
| `cry` | Grito de guerra | self | Composición | cast | onda@ground + aura@head | — | — |
| `charge` | Carga | enemy | Específico | attack_melee | polvo@ground | — | onda@chest + polvo@ground + contundente@chest |
| `roar` | Grito desafiante | self | Composición | cast | aura@head + onda@ground | — | — |
| `rage` | Furia de Aura | enemy | Específico | attack_melee | aura@chest | — | contundente@chest + onda@chest |
| `sniper` | Disparo de francotirador | enemy | Composición | attack_ranged | recurso@weapon_muzzle | disparo@weapon_muzzle | critico@chest |
| `bladeStorm` | Filotormenta | self | Composición | attack_melee | tornado@ground | — | corte@chest + polvo@ground |
| `stampede` | Estampida | self | Composición | cast | onda@ground + polvo@ground | — | polvo@ground |
| `adrenaline` | Adrenalina | self | Composición | cast | aura@chest + potenciacion@ground | — | — |
| `disarm` | Desarmar | enemy | Composición | attack_melee | — | — | corte@chest + debilitamiento@chest |
| `guardAura` | Aura de protección | self | Composición | cast | aura@chest | — | escudo@chest |
| `baHymn` | Himno | self | Composición | cast | aura@head | — | recurso@chest |
| `baExecute` | Ejecutar | enemy | Composición | attack_melee | aura@weapon_tip | — | corte@chest + critico@chest |
| `baProvoke` | Provocar | enemy | Composición | cast | aura@head | — | onda@chest + debilitamiento@chest |
| `focusShot` | Disparo concentrado | enemy | Composición | attack_ranged | — | disparo@weapon_muzzle | punetazo@chest |
| `heavyShot` | Disparo potente | enemy | Composición | attack_ranged | aura@weapon_muzzle | flecha@weapon_muzzle | contundente@chest + onda@chest |
| `berserk` | Berserker | self | Composición | cast | aura@chest + polvo@ground + onda@ground | — | — |
| `baShock` | Conmocionar | enemy | Composición | cast | aura@head | proyectil@head | onda@chest |
| `baClamor` | Clamor de combate | enemy | Específico | cast | aura@head | proyectil@head | onda@chest + polvo@ground |
| `baRage` | Rabia | self | Específico | cast | aura@chest + aura@hand_r | — | — |
| `baFrenzyCombat` | Frenesí de combate | self | Específico | cast | aura@hand_r + aura@hand_l + potenciacion@weapon_tip | — | — |
| `baFrenzyWar` | Frenesí de guerra | self | Específico | cast | aura@chest + onda@ground + aura@head | — | — |
| `baFrenzyChallenge` | Frenesí de desafío | self | Específico | cast | aura@chest + escudo@chest | — | — |
| `baFury` | Furia | self | Composición | cast | aura@head + onda@ground | — | onda@chest + polvo@ground |
| `separate` | Separación | enemy | Composición | cast | — | arrojadiza@hand_r | punetazo@chest |
| `knockdown` | Derribar | enemy | Composición | attack_melee | — | — | contundente@chest + polvo@ground |
| `lowKick` | Patada | enemy | Composición | attack_melee | — | — | punetazo@chest + polvo@ground |
| `shout` | Fuerza implacable | area | Composición | cast | aura@head | proyectil@head | onda@chest |
| `maneuver` | Maniobra | enemy | Composición | attack_ranged | — | rebote@hand_r | corte@chest |
| `prepare` | Preparación | self | Composición | cast | escudo@chest + esquiva@chest | — | — |
| `intervene` | Intervención | ally | Composición | cast | polvo@ground | — | escudo@chest |
| `headhunter` | Rebanacabezas | enemy | Composición | attack_ranged | aura@hand_r | arrojadiza@hand_r | corte@chest + critico@chest |
| `pummel` | Zurrar | enemy | Composición | attack_melee | — | — | punetazo@chest + debilitamiento@chest |

## Encantador (36)

específico: 0 · composición: 36 · genérico: 0 · pendiente: 0.

| ID | Habilidad | Objetivo | Nivel | Cuerpo (laboratorio) | Preparación | Trayecto | Impacto |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `pulse` | Disparo de pulsos | enemy | Composición | attack_ranged | recurso@weapon_muzzle | proyectil@weapon_muzzle | chispas@chest |
| `enIntense` | Disparo de pulsos intensificado | enemy | Composición | attack_ranged | recurso@weapon_muzzle | rayo@weapon_muzzle | chispas@chest + onda@chest |
| `enCharged` | Disparo de pulsos cargado | enemy | Composición | attack_ranged | recurso@weapon_muzzle | proyectil@weapon_muzzle | explosion@chest + chispas@chest |
| `jet` | Propulsor | empty | Composición | cast | llamas@ground + polvo@ground | — | polvo@ground |
| `turret` | Torreta automática | empty | Composición | cast | chispas@hand_r | — | invocacion@ground + reparacion@chest |
| `overload` | Sobrecarga | area | Composición | cast | recurso@hand_r | — | explosion@chest + chispas@chest + onda@ground |
| `repair` | Reparar | self | Composición | cast | reparacion@hand_r + chispas@chest | — | — |
| `enRepair` | Robot de reparación | ally | Composición | cast | chispas@hand_r | — | reparacion@chest + chispas@chest |
| `enShoulder` | Torreta de hombro | ally | Composición | cast | chispas@hand_r | — | reparacion@chest + chispas@chest |
| `enSuper` | Superencantamiento | self | Composición | cast | recurso@weapon_tip + potenciacion@weapon_tip | — | — |
| `enSkate` | Patines propulsores | self | Composición | cast | chispas@ground + llamas@ground | — | — |
| `enGrenade` | Granada mágica | area | Composición | cast | — | piedra@hand_r | trampa@ground + chispas@chest |
| `enContact` | Mina de contacto | empty | Composición | cast | chispas@hand_r | — | trampa@ground + chispas@ground |
| `enProximity` | Mina de proximidad | empty | Composición | cast | chispas@hand_r | — | trampa@ground + anillos@ground |
| `enEdge` | Filo encantado | ally | Composición | cast | chispas@hand_r | vinculo@hand_r | potenciacion@chest + circulo@ground |
| `enCrit` | Precisión | ally | Composición | cast | chispas@hand_r | vinculo@hand_r | potenciacion@chest + circulo@ground |
| `enFocus` | Amplificación | ally | Composición | cast | chispas@hand_r | vinculo@hand_r | potenciacion@chest + circulo@ground |
| `enBlunt` | Contundencia | ally | Composición | cast | chispas@hand_r | vinculo@hand_r | potenciacion@chest + circulo@ground |
| `enDrive` | Propulsión | ally | Composición | cast | chispas@hand_r | vinculo@hand_r | potenciacion@chest + circulo@ground |
| `enChannel` | Canalización | ally | Composición | cast | chispas@hand_r | vinculo@hand_r | potenciacion@chest + circulo@ground |
| `enLife` | Fortaleza | ally | Composición | cast | chispas@hand_r | vinculo@hand_r | escudo@chest + circulo@ground |
| `enWill` | Serenidad | ally | Composición | cast | chispas@hand_r | vinculo@hand_r | escudo@chest + circulo@ground |
| `enInsight` | Clarividencia | ally | Composición | cast | chispas@hand_r | vinculo@hand_r | escudo@chest + circulo@ground |
| `enAdapt` | Adaptabilidad | ally | Composición | cast | chispas@hand_r | vinculo@hand_r | escudo@chest + circulo@ground |
| `enSkill` | Habilidad | ally | Composición | cast | chispas@hand_r | vinculo@hand_r | escudo@chest + circulo@ground |
| `enLight` | Ligereza | ally | Composición | cast | chispas@hand_r | vinculo@hand_r | escudo@chest + circulo@ground |
| `enTime` | Tiempo bala | self | Composición | cast | distorsion@chest + eco@chest | — | — |
| `enSuit` | Exotraje | self | Composición | cast | circulo@ground + transformacion@chest + tecnologico@chest | — | — |
| `enMaster` | Obra maestra | ally | Composición | cast | chispas@hand_r | — | potenciacion@chest + tecnologico@chest |
| `enEject` | Eyección | empty | Composición | cast | explosion@chest + llamas@ground | — | polvo@ground |
| `enHarpoon` | Arpón | enemy | Composición | cast | — | cadena@hand_r | estocada@chest + chispas@chest |
| `enDismantle` | Robot desmantelador | enemy | Composición | cast | — | proyectil@hand_r | reparacion@chest + debilitamiento@chest |
| `enMissile` | Misil rápido | enemy | Composición | cast | — | flecha@hand_r | explosion@chest + llamas@chest |
| `enFlare` | Bengala | area | Composición | cast | — | piedra@hand_r | destello@chest + chispas@chest |
| `enHeavy` | Encantamiento pesado | enemy | Composición | cast | — | vinculo@hand_r | debilitamiento@chest + cadenas@chest |
| `enImprove` | Mejorar arma | self | Composición | cast | chispas@weapon_tip + potenciacion@weapon_tip | — | — |

## Místico (8)

específico: 0 · composición: 8 · genérico: 0 · pendiente: 0.

| ID | Habilidad | Objetivo | Nivel | Cuerpo (laboratorio) | Preparación | Trayecto | Impacto |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `echo` | Eco aprendido | enemy | Composición | cast | eco@chest | proyectil@hand_r | eco@chest |
| `echoWave` | Eco resonante | enemy | Composición | cast | eco@chest + anillos@hand_r | proyectil@hand_r | onda@chest + eco@chest |
| `echoGuard` | Eco protector | self | Composición | cast | eco@chest + escudo@chest | — | — |
| `mirror` | Eco de un aliado | ally | Composición | cast | — | vinculo@hand_r | eco@chest + potenciacion@chest |
| `link` | Vínculo | ally | Composición | cast | — | vinculo@hand_r | anillos@chest + luz@chest |
| `imitate` | Imitar | enemy | Composición | cast | eco@chest | vinculo@hand_r | eco@chest + transformacion@chest |
| `echoBlow` | Ataque imitado | enemy | Composición | attack_melee | — | — | corte@chest + eco@chest |
| `echoCast` | Magia imitada | enemy | Composición | cast | — | proyectil@hand_r | eco@chest + chispas@chest |

## Acciones universales y armas (10)

específico: 0 · composición: 9 · genérico: 1 · pendiente: 0.

| ID | Habilidad | Objetivo | Nivel | Cuerpo (laboratorio) | Preparación | Trayecto | Impacto |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `hit` | Ataque básico | enemy | Genérico | cast | — | — | corte@chest |
| `move` | Mover | empty | Composición | cast | — | — | polvo@ground |
| `gel` | Gel congelante | enemy | Composición | cast | — | piedra@hand_r | esquirlas@chest + prision@chest |
| `rest` | Descansar | self | Composición | cast | luz@chest + recurso@chest | — | — |
| `collectStones` | Recoger piedras | self | Composición | cast | escombros@ground + polvo@ground | — | — |
| `throwKnife` | Lanzar cuchillo | enemy | Composición | attack_ranged | — | arrojadiza@hand_r | punetazo@chest |
| `throwStone` | Lanzar piedra | enemy | Composición | attack_ranged | — | piedra@hand_r | punetazo@chest |
| `throwShuriken` | Lanzar shuriken | enemy | Composición | attack_ranged | — | disco@hand_r | punetazo@chest |
| `throwDisc` | Lanzar disco cortante | enemy | Composición | attack_ranged | — | disco@hand_r | punetazo@chest |
| `throwTomahawk` | Lanzar tomahawk | enemy | Composición | attack_ranged | — | arrojadiza@hand_r | punetazo@chest |
