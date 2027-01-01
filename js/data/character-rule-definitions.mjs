// El catálogo de familias se genera a partir de las entradas históricas.
export function createTalentFamily(TAL) {
  return keys=>Object.fromEntries(keys.map(k=>[
    k,[TAL[k][0].replace(/ I$/,''),TAL[k][1],TAL[k+'2']?.[1],TAL[k+'3']?.[1],
      ...[4,5].filter(n=>TAL[k+n]).map(n=>TAL[k+n][1])]
  ]));
}

// Metadatos de aprendizaje compartidos por las reglas de personaje.
export function createCharacterRuleDefinitions(TAL,TALENT_GROUPS){
  const talentFamily=createTalentFamily(TAL);
  const ECHO_PASSIVES=TALENT_GROUPS.mistico.passives;
  const RT=talentFamily(TALENT_GROUPS.aruspice.radiant);
  const CJ_SPEC={fire:{name:'Fuego',skill:'fireball',familiar:'León de fuego',icon:'🦁',hp:1,dmg:1,move:2,range:2},water:{name:'Agua',skill:'waterlash',familiar:'Hidra de agua',icon:'🐉',hp:1,dmg:1,move:2,range:1},air:{name:'Aire',skill:'vortex',familiar:'Halcón de aire',icon:'🦅',hp:1,dmg:1,move:3,range:1},earth:{name:'Tierra',skill:'stonehit',familiar:'Oso de tierra',icon:'🐻',hp:3,dmg:1,move:1,range:1},normality:{name:'Normalidad',skill:'purge',familiar:'Zorro blanco',icon:'🦊',hp:1,dmg:1,move:2,range:1},distortion:{name:'Disformidad',skill:'curse',familiar:'Aberración de Disformidad',icon:'🕷',hp:1,dmg:1,move:2,range:1}};
  const CJ_COMMON=['conjbread','conjwater','conjpotion','conjwill','conjknives','summon'];
  const CJ_LEGACY=['bomb','beetle','normal','tempest','deform'];
  const FIRE_SKILLS=['immolate','incinerate','combustion','arrival'];
  const FIRE_TAL=talentFamily(TALENT_GROUPS.conjurador.fire);
  const AIR_SKILLS=['windcut','airzone','airblast'];
  const AIR_TAL=talentFamily(TALENT_GROUPS.conjurador.air);
  const WATER_SKILLS=['surf','geyser','tidal','hydraulic','hydrahead'];
  const WATER_TAL=talentFamily(TALENT_GROUPS.conjurador.water);
  const EARTH_SKILLS=['dig','eartharmor','quake','crush','stomp','fortify'];
  const EARTH_TAL=talentFamily(TALENT_GROUPS.conjurador.earth);
  const WILD_SKILLS=['poisonblade','blowdart','intoxicate','arachbomb','corrosive','neurotoxin','parasite'];
  const WILD_TAL=talentFamily(TALENT_GROUPS.conjurador.wild);
  const FROST_SKILLS=['icebow','icecone','iceprison','glacialbolt'];
  const ELECTRIC_SKILLS=['electricpulse','voltcharge','sparkbolt','overcharge'];
  const NORMAL_SKILLS=['purge','banish','nullmagic','interference','inhibition'];
  const NORMAL_TAL=talentFamily(TALENT_GROUPS.conjurador.normality);
  const DIST_SKILLS=['chaosblast','summondemon','corruption','demonsacrifice','unstablemutation','progressivecorruption'];
  const DIST_TAL=talentFamily(TALENT_GROUPS.conjurador.distortion);
  const TEMPEST_TAL=talentFamily(TALENT_GROUPS.conjurador.tempest);
  const EV_MELEE=['evchill','evshock','evimpact','evguard','evrupture','evtear'];
  const EV_TAL=talentFamily(TALENT_GROUPS.evocador.entries);
  const AC_TAL=talentFamily(TALENT_GROUPS.arcanista.entries);
  const ecoTree=talentFamily(TALENT_GROUPS.mistico.echoBases);
  const ecoKeys=TALENT_GROUPS.mistico.echo;
  const partyAuraKeys=TALENT_GROUPS.barbaro.auras;
  const BA25=['sniper','bladeStorm','stampede'];
  const new26=['adrenaline','disarm','guardAura'];
  const barbarianSkills=[...new26,...BA25,'baHymn','baExecute','baProvoke','focusShot','heavyShot','berserk','baShock','baClamor','baRage','baFrenzyCombat','baFrenzyWar','baFrenzyChallenge','baFury','separate','knockdown','lowKick','shout','maneuver','prepare','charge','intervene','headhunter','cry','pummel'];
  const EN37=['enTime','enSuit','enMaster'];
  const areas58=new Set('tempest stars overload lily flower radConsecration corona bloodcorrupt vortex airzone airblast windcut geyser tidal quake icecone electricpulse demonsacrifice evwave evrain evBurst evpath acStar acSing acHole acHyper acCollision surf dig emerge bladeStorm stampede baFury shout maneuver enGrenade enProximity enMissile'.split(' '));
  const AC_MELEE=['acGravity','acSwap','acCollapse','acHug','acTouch','acSingularCut'];
  CJ_SPEC.wild={name:'Salvaje',skill:'venomslash',familiar:'Escarabajo espinoso',icon:'🪲',hp:1,dmg:1,move:2,range:1};
  CJ_SPEC.frost={name:'Frío',skill:'frostshot',familiar:'Lobo de hielo',icon:'🐺',hp:1,dmg:1,move:2,range:1};
  CJ_SPEC.electric={name:'Electricidad',skill:'shockstrike',familiar:'Lince de tormenta',icon:'🐱',hp:1,dmg:1,move:2,range:1};
  CJ_SPEC.normality.skill='protoray';
  RT.devotion=['Devoción','+2 Espíritu; Descansar recupera +1 FV.','+4 Espíritu en total; conserva +1 FV al descansar.','+6 Espíritu en total; Descansar recupera +2 FV.'];
  return {
    ECHO_PASSIVES,RT,CJ_SPEC,CJ_COMMON,CJ_LEGACY,FIRE_SKILLS,FIRE_TAL,
    AIR_SKILLS,AIR_TAL,WATER_SKILLS,WATER_TAL,EARTH_SKILLS,EARTH_TAL,WILD_SKILLS,
    WILD_TAL,FROST_SKILLS,ELECTRIC_SKILLS,NORMAL_SKILLS,NORMAL_TAL,DIST_SKILLS,DIST_TAL,TEMPEST_TAL,EV_MELEE,
    EV_TAL,AC_TAL,ecoTree,ecoKeys,partyAuraKeys,BA25,new26,
    barbarianSkills,EN37,areas58,AC_MELEE
  };
}
