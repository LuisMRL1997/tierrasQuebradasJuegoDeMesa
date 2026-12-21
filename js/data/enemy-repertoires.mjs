// Cada perfil conserva su propio límite de rango y el orden de sorteo de sus técnicas.
const profile = (talent, cap, ids) => ({ talent, cap, skills: ids.split(' ') });

export const ENEMY_PROFILES = {
  evocador: {
    centinela: profile('Refuerzo de escudos', 2, 'evshield evguard evHaven evwall evDivine'),
    devastador: profile('Resonancia mejorada', 2, 'evimpact evshock evchill evtear evguard'),
    duelista: profile('Aparición', 1, 'evpath evchill evimpact evprison evshock'),
    hostigador: profile('Proyectiles de cristal', 1, 'evcrystal evGrowth evlance evpath evwall'),
    zahori: profile('Potenciación espiritual', 2, 'evmist evWither evmortify evrupture evprison'),
    auxiliar: profile('Osamenta', 2, 'evshield evAegis evHaven evraise evSleep'),
  },
  arcanista: {
    centinela: profile('Bloqueo temporal', 3, 'acPull acGravity acSlow acSwap acDrain'),
    devastador: profile('Segar', 1, 'acVoid acTouch acVamp acPull acCollision'),
    duelista: profile('Segar', 1, 'acTeleport acHaste acVoid acVamp acSwap'),
    hostigador: profile('Firmamento', 2, 'acPush acTeleport acSlow acEmbed acHaste'),
    zahori: profile('Forzar el destino', 3, 'acVolley acCollapse acDis acZone acSing'),
    auxiliar: profile('Firmamento', 2, 'acHaste acSwap acSlow acSheep acPush'),
  },
  encantador: {
    centinela: profile('Revestimiento', 2, 'enHarpoon enRepair enHeavy enLife enContact'),
    devastador: profile('Acero encantado', 2, 'enSuper enImprove enBlunt enHarpoon enDismantle'),
    duelista: profile('Combustión', 3, 'enSkate enEdge enCrit enImprove enSuper'),
    hostigador: profile('Granadas de plasma', 3, 'turret enShoulder enGrenade enProximity enFlare'),
    zahori: profile('Disparo rápido', 3, 'pulse enIntense enCharged enMissile enFocus'),
    auxiliar: profile('Artífice', 3, 'enRepair enShoulder enAdapt enWill enLight'),
  },
  barbaro: {
    centinela: profile('Guardaespaldas', 2, 'baProvoke intervene prepare guardAura disarm'),
    devastador: profile('Hendidura', 1, 'charge pummel knockdown baExecute berserk'),
    duelista: profile('Ímpetu', 2, 'charge adrenaline lowKick berserk pummel'),
    hostigador: profile('Acrobacia', 2, 'headhunter maneuver separate focusShot heavyShot'),
    zahori: profile('Ira', 3, 'baShock shout baFury cry baProvoke'),
    auxiliar: profile('Orquesta', 2, 'baHymn cry guardAura intervene roar'),
  },
};

export const SUMMONER_PROFILES = {
  centinela: profile('Guardián pétreo', 2, 'eartharmor stonehit stomp crush quake'),
  devastador: profile('Brazo acuático', 1, 'waterlash hydraulic surf hydrahead geyser'),
  duelista: profile('Corriente favorable', 2, 'windcut airblast vortex airzone arrival'),
  hostigador: profile('Toxicidad', 2, 'poisonblade corrosive neurotoxin parasite arachbomb'),
  zahori: profile('Ignición', 2, 'fireball incinerate combustion immolate purge'),
  auxiliar: profile('Legión', 3, 'summondemon curse progressivecorruption corruption unstablemutation'),
};

export const RADIANCE_POOLS = {
 centinela: ['bear', 'thorns', 'bindVines', 'rejuvenate', 'vine'],
 devastador: ['bloodPrice', 'lash', 'tearFlesh', 'bindVines', 'vine'],
 duelista: ['tiger', 'scratch', 'deer', 'tearFlesh', 'lash'],
 hostigador: ['wounds', 'agony', 'calm', 'rejuvenate', 'deer'],
 zahori: ['spiral', 'expiation', 'penance', 'wounds', 'fury'],
 auxiliar: ['heal', 'rejuvenate', 'seed', 'herbal', 'thorns']
};

export const FAMILIARS = {
 centinela: ['Tierra', 'Oso', '🐻'], zahori: ['Fuego', 'León', '🦁'], hostigador: ['Salvaje', 'Escarabajo', '🪲'],
 devastador: ['Agua', 'Hidra', '🐉'], auxiliar: ['Deformidad', 'Bestia del caos', '🐾'], duelista: ['Aire', 'Halcón', '🦅']
};

export const MASTERY_LABELS = {aruspice: 'Regeneración', arcanista: 'Lluvia de estrellas', barbaro: 'Aura de guerra', evocador: 'Preservación', encantador: 'Imbuir', conjurador: 'Familiar'};

export const ONCE_PER_COMBAT = new Set('evDivine evAegis evSleep evGrowth evWither acZone acSheep acVamp acSing enHeavy baProvoke baHymn guardAura adrenaline berserk knockdown lowKick separate baFury disarm'.split(' '));
export const MELEE_ONLY = new Set('evguard evchill evshock evimpact evtear acVoid acTouch enHarpoon enHeavy disarm knockdown lowKick pummel baExecute separate'.split(' '));
