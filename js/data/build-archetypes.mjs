// Estilos orientativos: ninguna definición concede habilidades, talentos ni especializaciones.
const style = (id, name, description, skills, talents, attributes, schools = []) =>
  ({ id, name, description, skills, talents, attributes, schools });

export const BUILD_ARCHETYPES = {
  arcanista: [
    style('taquiones', 'Taquiónico', 'Genera taquiones y conviértelos en daño o recuperación.',
      ['acDis', 'acTransfusion', 'acPhotonGeyser', 'acStar'], ['acConvergence', 'acCrit', 'acSky'], [2, 3, 5]),
    style('proyectiles', 'Proyectilista', 'Potencia Ráfaga y aprovecha las incrustaciones de tus proyectiles.',
      ['acVolley', 'acExtract', 'acEmbed'], ['acCarve', 'acMass', 'acPierce', 'acPost'], [9, 2, 5]),
    style('vacio', 'Esgrimista del vacío', 'Acércate, golpea y drena vitalidad.',
      ['acVoid', 'acDrain', 'acHug', 'acTouch', 'acCollapse', 'acAbyssDevour'], ['acReap', 'acDeep', 'acVoracious', 'acConsume'], [9, 4, 3]),
    style('espacio', 'Manipulador espacial', 'Controla el posicionamiento de aliados y enemigos.',
      ['acPush', 'acPull', 'acTeleport', 'acSing', 'acGravity', 'acGravityPull'], ['acForce', 'acViolent', 'acJump', 'acPressure'], [2, 1, 5]),
    style('tiempo', 'Cronomante', 'Modifica la movilidad y el ritmo del encuentro.',
      ['acSlow', 'acHaste', 'acTimeRewind', 'acChrono'], ['acInertia', 'acDilation', 'acLock'], [2, 5, 3])
  ],
  aruspice: [
    style('sanador', 'Sanador', 'Recupera la vitalidad de tu grupo.',
      ['heal', 'rejuvenate', 'boost'], ['renew', 'solace', 'empathy'], [3, 5, 2]),
    style('luz', 'Portador de luz', 'Combina ofensiva sagrada y recuperación.',
      ['spiral', 'expiation', 'penance'], ['blazing', 'redemption', 'conviction'], [3, 5, 2]),
    style('druida', 'Druida', 'Crea zonas de sanación y controla el terreno mediante vegetación.',
      ['herbal', 'vine', 'radGrass', 'flower', 'radDrainingSeeds'], ['field', 'photosynthesis', 'pollination'], [3, 5, 2]),
    style('metamorfo', 'Metamorfo', 'Alterna formas animales según la situación.',
      ['tiger', 'bear', 'bird', 'scratch'], ['wildAruspice', 'adaptation', 'jugular', 'territory'], [4, 9, 1]),
    style('martir', 'Mártir', 'Aprovecha sufrimiento y sacrificio sin descuidar tu supervivencia.',
      ['lash', 'agony', 'bloodPrice', 'wounds', 'radConsecration'], ['radMartyr', 'rawFlesh', 'painful', 'critical'], [4, 3, 5])
  ],
  evocador: [
    style('cristal', 'Cristalizador', 'Acumula y detona cristales de Éter.',
      ['evcrystal', 'evlance', 'evGrowth', 'evrain'], ['evCrystalRes', 'evFragment', 'evCritCrystal'], [3, 2, 5]),
    style('espiritista', 'Espiritista', 'Debilita enemigos mediante Entumecimiento.',
      ['evmist', 'evrupture', 'evanchor', 'evWither'], ['evDeepMist', 'evFracture', 'evTorment'], [3, 2, 5]),
    style('resonancia', 'Resonante', 'Aplica y detona marcas de Resonancia.',
      ['evshock', 'evimpact', 'evbind', 'evwave'], ['evPersist', 'evRepercussion', 'evReverb'], [3, 5, 2]),
    style('guardian', 'Guardián espectral', 'Protege la primera línea con escudos y barreras.',
      ['evshield', 'evguard', 'evAegis', 'evHaven', 'evwall'], ['evFreeGuard', 'evBurst', 'evRepair'], [4, 5, 3]),
    style('nigromante', 'Invocador de osamentas', 'Invoca esqueletos y aprovecha sus sacrificios.',
      ['evraise', 'evBurst', 'evBone'], ['evArmy', 'evOssuary', 'evBones'], [5, 2, 3]),
    style('senda', 'Caminante espectral', 'Utiliza Senda espectral y combate cercano para alterar posiciones.',
      ['evpath', 'evchill', 'evrupture'], ['evApparition', 'evFear', 'evMaterial', 'evTransit'], [1, 3, 5])
  ],
  barbaro: [
    style('berserker', 'Berserker', 'Entra en combate, acumula Ira y remata objetivos.',
      ['pummel', 'charge', 'berserk', 'baExecute'], ['baIra', 'baCombo', 'baFrenzyTal', 'baMassacre'], [9, 4, 5]),
    style('guardian', 'Guardián', 'Intercepta ataques y protege a tus compañeros.',
      ['intervene', 'baProvoke', 'guardAura', 'baFrenzyChallenge'], ['baBodyguard', 'baProtectInstinct', 'baReflex', 'baEndurance'], [4, 0, 5]),
    style('tirador', 'Tirador', 'Encadena proyectiles y ataques concentrados.',
      ['headhunter', 'focusShot', 'heavyShot', 'sniper'], ['baScavenge', 'baFocus', 'baAim', 'baStone'], [9, 1, 7]),
    style('caudillo', 'Caudillo', 'Potencia al grupo y encadena gritos.',
      ['baClamor', 'cry', 'baHymn', 'baFrenzyWar'], ['baVoice', 'baSymphony', 'baOrchestra', 'baConductor'], [3, 5, 2]),
    style('duelista', 'Duelista', 'Utiliza técnicas físicas y controla a un objetivo cercano.',
      ['baFrenzyCombat', 'baShock', 'disarm', 'knockdown'], ['baPower', 'baInitStrike', 'baCleave'], [9, 0, 7])
  ],
  encantador: [
    style('artillero', 'Artillero', 'Potencia la cadencia y los proyectiles de Aura.',
      ['pulse', 'enIntense', 'enCharged', 'enTime'], ['enRapid', 'enAlt', 'enFeedback', 'enCollector'], [9, 3, 5]),
    style('ingeniero', 'Ingeniero', 'Despliega torretas y robots para controlar posiciones.',
      ['turret', 'enShoulder', 'enRepair', 'enDismantle'], ['enRobotics', 'enArtillery', 'enMaintenance', 'enDestruct'], [3, 5, 2]),
    style('demoledor', 'Demoledor', 'Prepara granadas y minas, y combina explosiones.',
      ['enGrenade', 'enContact', 'enProximity', 'enMissile'], ['enPlasma', 'enStunMine', 'enBombard', 'enCluster'], [3, 5, 2]),
    style('herrero', 'Herrero arcano', 'Mejora tu arma durante el encuentro.',
      ['enImprove', 'enSuper'], ['enSmith', 'enSteel', 'enHot', 'enPerfect'], [9, 7, 0]),
    style('apoyo', 'Encantador de apoyo', 'Potencia armas y armaduras del grupo.',
      ['enEdge', 'enFocus', 'enLife', 'enWill', 'enCrit'], ['enArt', 'enImbue', 'enCoat', 'enRes'], [5, 3, 2]),
    style('movilidad', 'Especialista en movilidad', 'Reposiciona enemigos con propulsores y Arpón.',
      ['jet', 'enSkate', 'enHarpoon'], ['enDrag', 'enCable', 'enCombust'], [1, 3, 5])
  ],
  mistico: [
    style('simbionte', 'Simbionte', 'Comparte protección y capacidades con un aliado.',
      ['link'], ['ecoSym', 'ecoGuard', 'echoBond', 'ecoPair'], [8, 4, 2]),
    style('resonante', 'Resonante', 'Convierte la creación y ruptura de vínculos en ofensiva.',
      ['link'], ['ecoWave', 'ecoDiscord', 'ecoInterference', 'ecoRes'], [3, 5, 2]),
    style('imitador', 'Imitador', 'Aprovecha las capacidades de los enemigos.',
      ['imitate'], ['ecoSpeed', 'ecoUsurp', 'ecoFake', 'ecoHide', 'ecoSwap'], [3, 4, 8]),
    style('parasito', 'Parásito', 'Desvía curación y daño efectivo del enemigo imitado.',
      ['imitate'], ['ecoParasite', 'ecoReturn', 'vigor'], [4, 8, 5]),
    style('individualista', 'Individualista', 'Combate de manera autónoma; conserva Sabiduría y usa Vínculo puntual.',
      ['link'], ['ecoSolo', 'ecoKnow', 'ecoOverflow', 'ecoSelf', 'ecoRest'], [2, 8, 6])
  ],
  conjurador: [
    style('fuego', 'Fuego', 'Acumula quemaduras y detónalas.',
      ['fireball', 'immolate', 'incinerate', 'combustion'], ['pyromaniac', 'pyroclast', 'deflagration'], [3, 5, 8], ['fire']),
    style('agua', 'Agua', 'Encadena ataques próximos y mantén presencia con la hidra.',
      ['waterlash', 'hydraulic', 'hydrahead', 'tidal'], ['waterArm', 'waterFlow', 'waterTentacle'], [9, 4, 5], ['water']),
    style('aire', 'Aire', 'Controla zonas y daña a varios enemigos.',
      ['vortex', 'airzone', 'windcut', 'airblast'], ['whirlwind', 'stormeye', 'turbulence'], [3, 1, 5], ['air']),
    style('tierra', 'Tierra', 'Resiste, provoca y protege posiciones.',
      ['stonehit', 'eartharmor', 'quake', 'fortify'], ['earthSkin', 'earthShell', 'earthGuardian'], [4, 5, 0], ['earth']),
    style('salvaje', 'Salvaje', 'Combina venenos distintos y aprovecha Intoxicación.',
      ['venomslash', 'blowdart', 'intoxicate', 'poisonblade'], ['wildToxic', 'wildIntox', 'wildPersist'], [9, 3, 5], ['wild']),
    style('frio', 'Frío', 'Enfría, inmoviliza y remata con proyectiles.',
      ['frostshot', 'icebow', 'iceprison', 'glacialbolt'], [], [9, 7, 5], ['frost']),
    style('electricidad', 'Electricidad', 'Encadena descargas entre enemigos próximos.',
      ['shockstrike', 'overcharge', 'electricpulse', 'voltcharge'], [], [9, 3, 5], ['electric']),
    style('normalidad', 'Normalidad', 'Interfiere con la magia y las invocaciones enemigas.',
      ['protoray', 'nullmagic', 'interference', 'banish'], ['normErosion', 'normNeutral', 'normRupture'], [5, 3, 2], ['normality']),
    style('disformidad', 'Disformidad', 'Acumula marcas y utiliza criaturas disformes.',
      ['curse', 'progressivecorruption', 'corruption', 'summondemon'], ['distCrit', 'distDegeneration', 'distLegion'], [5, 3, 2], ['distortion']),
    style('tierra-agua', 'Bastión elemental', 'Combina resistencia de Tierra y ofensiva cercana de Agua.',
      ['stonehit', 'eartharmor', 'waterlash', 'hydraulic'], ['earthSkin', 'waterArm'], [4, 9, 5], ['earth', 'water']),
    style('aire-electricidad', 'Tormenta elemental', 'Combina áreas de Aire y descargas encadenadas.',
      ['vortex', 'airzone', 'shockstrike', 'overcharge'], ['stormeye', 'whirlwind'], [3, 1, 5], ['air', 'electric']),
    style('salvaje-frio', 'Cazador', 'Mantén distancia y desgasta con venenos y ralentización.',
      ['venomslash', 'blowdart', 'frostshot', 'iceprison'], ['wildToxic', 'wildPersist'], [9, 7, 5], ['wild', 'frost']),
    style('fuego-aire', 'Devastador elemental', 'Agrupa objetivos y aprovecha quemaduras y áreas.',
      ['fireball', 'immolate', 'airzone', 'windcut'], ['pyromaniac', 'deflagration', 'stormeye'], [3, 5, 2], ['fire', 'air']),
    style('normalidad-tierra', 'Antimago', 'Protege al grupo y limita la magia enemiga.',
      ['protoray', 'nullmagic', 'stonehit', 'eartharmor'], ['normErosion', 'earthSkin'], [4, 5, 2], ['normality', 'earth']),
    style('disformidad-salvaje', 'Corruptor', 'Desgasta objetivos con venenos y marcas de Disformidad.',
      ['curse', 'corruption', 'venomslash', 'intoxicate'], ['distDegeneration', 'wildToxic'], [3, 5, 2], ['distortion', 'wild'])
  ]
};

// Combinaciones ilustrativas con requisitos de aprendizaje explícitos.
// Que estén aprendidos no garantiza su activación: el combate conserva sus condiciones.
const combo = (skills, talents, explanation) => ({ skills, talents, explanation });

export const ARCHETYPE_SYNERGIES = {
  arcanista: {
    taquiones: [combo(['acDis', 'acTransfusion'], [], 'Desintegrar genera taquiones; Transfusión utiliza una carga para recuperar recursos.')],
    proyectiles: [combo(['acVolley', 'acExtract'], ['acCarve3'], 'Tallado III incrusta las piedras de Ráfaga; Extracción aprovecha proyectiles propios incrustados.')],
    vacio: [combo(['acPull', 'acVoid', 'acDrain'], [], 'Atrae un enemigo, golpea de cerca y recupera vitalidad con Drenar vida.')],
    espacio: [combo(['acSing', 'acStar'], [], 'Agrupa enemigos con Singularidad y aprovecha Lluvia de estrellas si dispones de un taquión.')]
  },
  aruspice: {
    sanador: [combo(['heal'], ['solace', 'empathy'], 'La sanación directa aprovecha Consuelo y Empatía.')],
    luz: [combo(['spiral'], ['blazing', 'conviction'], 'Espiral sagrada se beneficia de Luz abrasadora y Convicción.')],
    druida: [combo(['herbal'], ['field', 'photosynthesis'], 'Mantén Herbal activa y permanece a su alcance para aprovechar Jardín vital y Fotosíntesis.')],
    metamorfo: [combo(['herbal', 'bear'], ['territory'], 'Protege aliados cerca de Herbal mientras mantienes una forma animal.')]
  },
  evocador: {
    cristal: [combo(['evcrystal', 'evlance'], ['evCrystalRes'], 'Acumula cristales y aumenta el daño de Misil de cristal mediante Resonancia cristalina.')],
    resonancia: [combo(['evshock', 'evimpact'], [], 'Aplica una marca con Choque etéreo y activa Resonancia mediante Impacto resonante.')],
    guardian: [combo(['evshield', 'evguard'], ['evFreeGuard'], 'Genera o repara el Escudo propio con Golpe protector y reduce el gasto de FV con Combate protegido.')],
    senda: [combo(['evpath'], ['evFear'], 'Atraviesa enemigos mediante Senda espectral y aplícales Pavor.')]
  },
  barbaro: {
    berserker: [combo(['charge', 'pummel'], ['baCombo'], 'Carga y utiliza Zurrar contra el mismo objetivo para activar Paliza.')],
    caudillo: [combo(['baHymn', 'cry'], ['baConductor'], 'Tras Himno, Director de orquesta reduce el coste de otro grito.')],
    tirador: [combo(['focusShot'], ['baFocus'], 'Los lanzamientos normales acumulan Concentración para mejorar el coste de Disparo concentrado.')]
  },
  encantador: {
    artillero: [combo(['pulse'], ['enRapid', 'enFeedback'], 'Disparo rápido produce pulsos adicionales; Retroalimentación potencia esos proyectiles.')],
    ingeniero: [combo(['turret'], ['enDestruct'], 'La torreta automática explota tras su último disparo con Autodestrucción.')],
    demoledor: [combo(['enGrenade', 'enMissile'], ['enBombard'], 'El misil detona las granadas propias dentro de su radio con Bombardeo.')],
    movilidad: [combo(['enHarpoon', 'enSkate'], ['enDrag'], 'Arponea a un enemigo, arrástralo mediante Patines propulsores y causa daño con Arrastre.')]
  },
  mistico: {
    simbionte: [combo(['link'], ['ecoSym', 'ecoGuard'], 'Vincúlate y mantente adyacente para compartir protección y daño según las condiciones de ambos talentos.')],
    resonante: [combo(['link'], ['ecoWave', 'ecoDiscord', 'ecoInterference'], 'Crear y romper Vínculo provoca ondas; Interferencia amplía su radio.')],
    parasito: [combo(['imitate'], ['ecoReturn', 'ecoParasite'], 'Imitar permite desviar daño y curación efectiva del objetivo según los talentos.')]
  },
  conjurador: {
    fuego: [combo(['immolate', 'incinerate', 'combustion'], [], 'Acumula quemaduras y consúmelas con Combustión.')],
    agua: [combo(['waterlash'], ['waterArm', 'waterFlow'], 'Brazo acuático añade una acción de ataque; Corriente continua potencia golpes consecutivos.')],
    aire: [combo(['airzone', 'vortex'], ['whirlwind'], 'Remolino activa daño de Vórtice con Ciclón sobre enemigos dentro de la zona.')],
    salvaje: [combo(['venomslash', 'blowdart', 'intoxicate'], [], 'Aplica venenos distintos y aprovecha su cantidad con Intoxicación.')],
    frio: [combo(['frostshot', 'glacialbolt'], [], 'Enfría al enemigo y consume Enfriamiento con Proyectil glacial.')],
    electricidad: [combo(['overcharge', 'shockstrike'], [], 'Sobrecarga añade un objetivo secundario al siguiente Choque eléctrico.')]
  }
};
