import { abilities as aruspiceAbilities } from './classes/aruspice/abilities.mjs';
import { SPECIALIZATION_RANGE_RULES } from './classes/conjurador/ranges.mjs';
import { abilities as conjuradorAbilities, primaryAbilities, specializationAbilities, travelAbilities } from './classes/conjurador/abilities.mjs';
import { abilities as evocadorAbilities } from './classes/evocador/abilities.mjs';
import { abilities as arcanistaAbilities, ARC_RANGE_RULES } from './classes/arcanista/abilities.mjs';
import { abilities as barbaroAbilities } from './classes/barbaro/abilities.mjs';
import { abilities as encantadorAbilities } from './classes/encantador/abilities.mjs';
import { abilities as misticoAbilities } from './classes/mistico/abilities.mjs';
import { commonAbilities, commonActions } from './common-abilities.mjs';

const earlyAbilities = {
  "lily": aruspiceAbilities.lily,
  "blood": aruspiceAbilities.blood,
  "tempest": conjuradorAbilities.tempest,
  "deform": conjuradorAbilities.deform,
  "ward": evocadorAbilities.ward,
  "dominate": evocadorAbilities.dominate,
  "stars": arcanistaAbilities.stars,
  "drain": arcanistaAbilities.drain,
  "roar": barbaroAbilities.roar,
  "rage": barbaroAbilities.rage,
  "turret": encantadorAbilities.turret,
  "overload": encantadorAbilities.overload,
  "mirror": misticoAbilities.mirror,
  "echoWave": misticoAbilities.echoWave,
  "gel": commonAbilities.gel,
};

export const S = {
  "gold": commonAbilities.gold,
  "heal": aruspiceAbilities.heal,
  "boost": aruspiceAbilities.boost,
  "bomb": conjuradorAbilities.bomb,
  "beetle": conjuradorAbilities.beetle,
  "normal": conjuradorAbilities.normal,
  "viridian": evocadorAbilities.viridian,
  "barrier": evocadorAbilities.barrier,
  "liberate": evocadorAbilities.liberate,
  "laser": arcanistaAbilities.laser,
  "teleport": arcanistaAbilities.teleport,
  "chrono": arcanistaAbilities.chrono,
  "strike": barbaroAbilities.strike,
  "cry": barbaroAbilities.cry,
  "charge": barbaroAbilities.charge,
  "pulse": encantadorAbilities.pulse,
  "jet": encantadorAbilities.jet,
  "echo": misticoAbilities.echo,
  "link": misticoAbilities.link,
  "echoGuard": misticoAbilities.echoGuard,
  "hit": commonAbilities.hit,
  "move": commonAbilities.move,
  ...earlyAbilities,
  ...Object.fromEntries(Object.entries(aruspiceAbilities).filter(([k])=>!k.startsWith('rad'))),
  ...primaryAbilities,
  ...commonActions,
  ...specializationAbilities,
  ...evocadorAbilities,
  ...arcanistaAbilities,
  ...misticoAbilities,
  ...travelAbilities,
  ...barbaroAbilities,
  ...encantadorAbilities,
  "relicDrain": commonAbilities.relicDrain,
  ...Object.fromEntries(Object.entries(aruspiceAbilities).filter(([k])=>k.startsWith('rad')))
};

export const RANGE_RULES = {
  "tiger": {
    "fixed": 0
  },
  "bear": {
    "fixed": 0
  },
  "lash": {
    "fixed": 1
  },
  "scratch": {
    "fixed": 1
  },
  "spiral": {
    "move": 1,
    "bonus": 1,
    "perRank": 1
  },
  "heal": {
    "move": 1,
    "bonus": 1,
    "perRank": 1
  },
  "boost": {
    "move": 1,
    "bonus": 1,
    "perRank": 1
  },
  "calm": {
    "move": 1,
    "bonus": 1,
    "perRank": 1
  },
  "herbal": {
    "move": 1,
    "bonus": 1,
    "perRank": 1
  },
  "wounds": {
    "move": 1,
    "bonus": 1,
    "perRank": 1
  },
  "agony": {
    "move": 1,
    "bonus": 1,
    "perRank": 1
  },
  "fury": {
    "move": 1,
    "bonus": 1,
    "perRank": 1
  },
  "gold": {
    "fixed": 1
  },
  "lily": {
    "move": 1,
    "bonus": 1
  },
  "blood": {
    "move": 1,
    "bonus": 1
  },
  "bomb": {
    "move": 1,
    "bonus": 1
  },
  "beetle": {
    "move": 1,
    "bonus": 1
  },
  "normal": {
    "move": 1,
    "bonus": 1
  },
  "tempest": {
    "move": 1,
    "bonus": 1
  },
  "deform": {
    "move": 1,
    "bonus": 1
  },
  "viridian": {
    "move": 1,
    "bonus": 1
  },
  "barrier": {
    "move": 1,
    "bonus": 1
  },
  "liberate": {
    "move": 1,
    "bonus": 1
  },
  "ward": {
    "move": 1,
    "bonus": 1
  },
  "dominate": {
    "move": 1,
    "bonus": 1
  },
  "laser": {
    "move": 1,
    "bonus": 1
  },
  "teleport": {
    "move": 1,
    "bonus": 1
  },
  "chrono": {
    "move": 1,
    "bonus": 1
  },
  "stars": {
    "move": 1,
    "bonus": 1
  },
  "drain": {
    "move": 1,
    "bonus": 1
  },
  "strike": {
    "fixed": 1
  },
  "cry": {
    "fixed": 0
  },
  "charge": {
    "move": 1,
    "bonus": 1
  },
  "roar": {
    "fixed": 0
  },
  "rage": {
    "fixed": 1
  },
  "pulse": {
    "move": 1,
    "bonus": 3
  },
  "jet": {
    "move": 1,
    "bonus": 1,
    "perRank": 1
  },
  "turret": {
    "move": 1,
    "bonus": 1,
    "perRank": 1
  },
  "overload": {
    "move": 1,
    "bonus": 1
  },
  "link": {
    "move": 1,
    "bonus": 1
  },
  "echoGuard": {
    "fixed": 0
  },
  "mirror": {
    "move": 1,
    "bonus": 1
  },
  "echoWave": {
    "move": 1,
    "bonus": 1
  },
  "gel": {
    "fixed": 3
  },
  "move": {
    "move": 1
  },
  "vine": {
    "move": 1,
    "bonus": 3
  },
  "bindVines": {
    "fixed": 1
  },
  "tearFlesh": {
    "fixed": 1
  },
  "bloodPrice": {
    "fixed": 0
  },
  "thorns": {
    "move": 1,
    "bonus": 1,
    "perRank": 1
  },
  "seed": {
    "move": 1,
    "bonus": 1,
    "perRank": 1
  },
  "flower": {
    "move": 1,
    "bonus": 2,
    "perRank": 1
  },
  "bird": {
    "move": 1,
    "bonus": 3,
    "perRank": 1
  },
  "rejuvenate": {
    "move": 1,
    "bonus": 1,
    "perRank": 1
  },
  "expiation": {
    "move": 1,
    "bonus": 1,
    "perRank": 1
  },
  "penance": {
    "move": 1,
    "bonus": 1,
    "perRank": 1
  },
  "familiar_fire": {
    "move": 1,
    "bonus": 1,
    "perRank": 1
  },
  "familiar_water": {
    "move": 1,
    "bonus": 1,
    "perRank": 1
  },
  "familiar_air": {
    "move": 1,
    "bonus": 1,
    "perRank": 1
  },
  "familiar_earth": {
    "move": 1,
    "bonus": 1,
    "perRank": 1
  },
  "familiar_normality": {
    "move": 1,
    "bonus": 1,
    "perRank": 1
  },
  "familiar_distortion": {
    "move": 1,
    "bonus": 1,
    "perRank": 1
  },
  "immolate": {
    "move": 1,
    "bonus": 1,
    "perRank": 1
  },
  "purge": {
    "move": 1,
    "bonus": 1,
    "perRank": 1
  },
  "curse": {
    "move": 1,
    "bonus": 1,
    "perRank": 1
  },
  "summon": {
    "move": 1,
    "bonus": 1,
    "perRank": 1
  },
  "throwConj": {
    "move": 1,
    "bonus": 1,
    "perRank": 0
  },
  "waterlash": {
    "fixed": 1
  },
  "stonehit": {
    "fixed": 1
  },
  "fireball": {
    "move": 1,
    "bonus": 3,
    "perRank": 1
  },
  "incinerate": {
    "move": 1,
    "bonus": 1,
    "perRank": 1
  },
  "combustion": {
    "move": 1,
    "bonus": 1,
    "perRank": 1
  },
  "arrival": {
    "move": 1,
    "bonus": 1,
    "perRank": 1
  },
  "windcut": {
    "move": 1,
    "bonus": 3,
    "perRank": 1
  },
  "airzone": {
    "move": 1,
    "bonus": 1,
    "perRank": 1
  },
  "airblast": {
    "fixed": 0
  },
  "geyser": {
    "fixed": 1
  },
  "tidal": {
    "fixed": 0
  },
  "hydraulic": {
    "fixed": 1
  },
  "hydrahead": {
    "fixed": 1
  },
  "eartharmor": {
    "fixed": 1
  },
  "crush": {
    "fixed": 1
  },
  "stomp": {
    "fixed": 1
  },
  "quake": {
    "fixed": 0
  },
  "fortify": {
    "move": 1,
    "bonus": 1,
    "perRank": 1
  },
  "throwKnife": {
    "move": 1,
    "bonus": 1,
    "perRank": 0
  },
  "conjbread": {
    "move": 1,
    "bonus": 1,
    "perRank": 1
  },
  "conjwater": {
    "move": 1,
    "bonus": 1,
    "perRank": 1
  },
  "conjpotion": {
    "move": 1,
    "bonus": 1,
    "perRank": 1
  },
  "conjwill": {
    "move": 1,
    "bonus": 1,
    "perRank": 1
  },
  "conjknives": {
    "move": 1,
    "bonus": 1,
    "perRank": 1
  },
  "throwStone": {
    "move": 1,
    "bonus": 0,
    "perRank": 0
  },
  "throwShuriken": {
    "move": 1,
    "bonus": 2,
    "perRank": 0
  },
  "throwDisc": {
    "move": 1,
    "bonus": 3,
    "perRank": 0
  },
  "throwTomahawk": {
    "move": 1,
    "bonus": 1,
    "perRank": 0
  },
  "familiar_wild": {
    "move": 1,
    "bonus": 1,
    "perRank": 1
  },
  "arachbomb": {
    "move": 1,
    "bonus": 2,
    "perRank": 1
  },
  "parasite": {
    "move": 1,
    "bonus": 1,
    "perRank": 1
  },
  ...SPECIALIZATION_RANGE_RULES,
  "corrosive": {
    "move": 1,
    "bonus": 1
  },
  "neurotoxin": {
    "move": 1,
    "bonus": 1
  },
  "protoray": {
    "move": 1,
    "bonus": 1,
    "perRank": 1
  },
  "banish": {
    "move": 1,
    "bonus": 1,
    "perRank": 1
  },
  "nullmagic": {
    "move": 1,
    "bonus": 1,
    "perRank": 1
  },
  "interference": {
    "move": 1,
    "bonus": 1,
    "perRank": 1
  },
  "inhibition": {
    "move": 1,
    "bonus": 2,
    "perRank": 1
  },
  "chaosblast": {
    "move": 1,
    "bonus": 2,
    "perRank": 1
  },
  "summondemon": {
    "move": 1,
    "bonus": 1,
    "perRank": 1
  },
  "corruption": {
    "move": 1,
    "bonus": 1,
    "perRank": 1
  },
  "demonsacrifice": {
    "move": 1,
    "bonus": 1,
    "perRank": 1
  },
  "unstablemutation": {
    "move": 1,
    "bonus": 1,
    "perRank": 1
  },
  "progressivecorruption": {
    "move": 1,
    "bonus": 1,
    "perRank": 1
  },
  "invokedragon": {
    "move": 1,
    "bonus": 1,
    "perRank": 0
  },
  "evAegis": {
    "fixed": 0
  },
  "evHaven": {
    "move": 1,
    "bonus": 2,
    "perRank": 1
  },
  "evBurst": {
    "move": 1,
    "bonus": 2,
    "perRank": 1
  },
  "evWither": {
    "move": 1,
    "bonus": 2,
    "perRank": 1
  },
  "evBone": {
    "move": 1,
    "bonus": 2,
    "perRank": 0
  },
  "evGrowth": {
    "move": 1,
    "bonus": 2,
    "perRank": 1
  },
  "evSleep": {
    "move": 1,
    "bonus": 1,
    "perRank": 1
  },
  "evDivine": {
    "fixed": 0
  },
  "evFinal": {
    "move": 1,
    "bonus": 2,
    "perRank": 1
  },
  "evshield": {
    "move": 1,
    "bonus": 1,
    "perRank": 1
  },
  "evwall": {
    "move": 1,
    "bonus": 2,
    "perRank": 1
  },
  "evpreserve": {
    "move": 1,
    "bonus": 1,
    "perRank": 1
  },
  "evanchor": {
    "move": 1,
    "bonus": 1,
    "perRank": 1
  },
  "evcrystal": {
    "move": 1,
    "bonus": 2,
    "perRank": 1
  },
  "evlance": {
    "move": 1,
    "bonus": 3,
    "perRank": 1
  },
  "evpath": {
    "move": 1,
    "bonus": 1,
    "perRank": 1
  },
  "evchill": {
    "fixed": 1
  },
  "evmist": {
    "move": 1,
    "bonus": 2,
    "perRank": 1
  },
  "evShockWave": {"fixed": 2},
  "evEnergyDischarge": {"fixed": 2},
  "evbind": {
    "fixed": 2
  },
  "evprison": {
    "move": 1,
    "bonus": 1,
    "perRank": 1
  },
  "evraise": {
    "move": 1,
    "bonus": 1,
    "perRank": 1
  },
  "evmortify": {
    "move": 1,
    "bonus": 1,
    "perRank": 1
  },
  "evshock": {
    "fixed": 1
  },
  "evimpact": {
    "fixed": 1
  },
  "evguard": {
    "fixed": 1
  },
  "evwave": {
    "fixed": 0
  },
  "evrupture": {
    "fixed": 1
  },
  "evtear": {
    "fixed": 1
  },
  "evrain": {
    "fixed": 0
  },
  "evrevive": {
    "move": 1,
    "bonus": 2,
    "perRank": 0
  },
  "evpossess": {
    "move": 1,
    "bonus": 2,
    "perRank": 0
  },
  "acDis": {
    "move": 1,
    "bonus": 3,
    "perRank": 1
  },
  "acVoid": {
    "move": 1,
    "bonus": 1,
    "perRank": 1
  },
  "acSing": {
    "move": 1,
    "bonus": 2,
    "perRank": 1
  },
  "acDrain": {
    "move": 1,
    "bonus": 1,
    "perRank": 1
  },
  "acGather": {
    "fixed": 0
  },
  "acVolley": {
    "move": 1,
    "bonus": 0,
    "perRank": 1
  },
  "acExtract": {
    "move": 1,
    "bonus": 2,
    "perRank": 1
  },
  "acEmbed": {
    "move": 1,
    "bonus": 2,
    "perRank": 1
  },
  "acPush": {
    "move": 1,
    "bonus": 1,
    "perRank": 1
  },
  "acPull": {
    "move": 1,
    "bonus": 3,
    "perRank": 1
  },
  "acCollision": {
    "move": 1,
    "bonus": 2,
    "perRank": 1
  },
  "acTeleport": {
    "move": 1,
    "bonus": 2,
    "perRank": 1
  },
  "acSlow": {
    "move": 1,
    "bonus": 2,
    "perRank": 1
  },
  "acHaste": {
    "move": 1,
    "bonus": 1,
    "perRank": 1
  },
  "acZone": {
    "move": 1,
    "bonus": 2,
    "perRank": 1
  },
  "acSheep": {
    "move": 1,
    "bonus": 2,
    "perRank": 1
  },
  "acClone": {
    "move": 1,
    "bonus": 1,
    "perRank": 1
  },
  "acGravity": {
    "fixed": 1
  },
  "acSwap": {
    "fixed": 1
  },
  "acCollapse": {
    "fixed": 1
  },
  "acHug": {
    "fixed": 1
  },
  "acTouch": {
    "fixed": 1
  },
  "acVamp": {
    "fixed": 0
  },
  "acChrono": {
    "fixed": 0
  },
  "acHyper": {
    "move": 1,
    "bonus": 0,
    "perRank": 0
  },
  "acWish": {
    "move": 1,
    "bonus": 3,
    "perRank": 0
  },
  "acHole": {
    "move": 1,
    "bonus": 3,
    "perRank": 0
  },
  "acOmni": {
    "move": 1,
    "bonus": 2,
    "perRank": 0
  },
  "acUbi": {
    "move": 1,
    "bonus": 2,
    "perRank": 0
  },
  "imitate": {
    "move": 1,
    "bonus": 1
  },
  "enRepair": {
    "move": 1,
    "bonus": 2,
    "perRank": 0
  },
  "enShoulder": {
    "move": 1,
    "bonus": 2,
    "perRank": 0
  },
  "enIntense": {
    "move": 1,
    "bonus": 3
  },
  "enCharged": {
    "move": 1,
    "bonus": 5
  },
  "enSuper": {
    "fixed": 0
  },
  "enSkate": {
    "fixed": 0
  },
  "enGrenade": {
    "move": 1,
    "bonus": 2,
    "perRank": 0
  },
  "enContact": {
    "move": 1,
    "bonus": 2,
    "perRank": 0
  },
  "enProximity": {
    "move": 1,
    "bonus": 2,
    "perRank": 0
  },
  "enEdge": {
    "move": 1,
    "bonus": 2,
    "perRank": 0
  },
  "enCrit": {
    "move": 1,
    "bonus": 2,
    "perRank": 0
  },
  "enFocus": {
    "move": 1,
    "bonus": 2,
    "perRank": 0
  },
  "enBlunt": {
    "move": 1,
    "bonus": 2,
    "perRank": 0
  },
  "enDrive": {
    "move": 1,
    "bonus": 2,
    "perRank": 0
  },
  "enChannel": {
    "move": 1,
    "bonus": 2,
    "perRank": 0
  },
  "enLife": {
    "move": 1,
    "bonus": 2,
    "perRank": 0
  },
  "enWill": {
    "move": 1,
    "bonus": 2,
    "perRank": 0
  },
  "enInsight": {
    "move": 1,
    "bonus": 2,
    "perRank": 0
  },
  "enAdapt": {
    "move": 1,
    "bonus": 2,
    "perRank": 0
  },
  "enSkill": {
    "move": 1,
    "bonus": 2,
    "perRank": 0
  },
  "enLight": {
    "move": 1,
    "bonus": 2,
    "perRank": 0
  },
  "enTime": {
    "fixed": 0
  },
  "enSuit": {
    "fixed": 0
  },
  "enMaster": {
    "move": 1,
    "bonus": 3
  },
  "enEject": {
    "fixed": 4
  },
  "enHarpoon": {
    "fixed": 1
  },
  "enDismantle": {
    "move": 1,
    "bonus": 3
  },
  "enMissile": {
    "move": 1,
    "bonus": 3
  },
  "enFlare": {
    "move": 1,
    "bonus": 5
  },
  "enHeavy": {
    "fixed": 1
  },
  "enImprove": {
    "fixed": 0
  },
  ...ARC_RANGE_RULES
};

export const FIXED_WEAPON_SKILLS = new Set(["bindVines","tearFlesh","vine","spiral","expiation","penance","immolate","fireball","arrival","combustion","waterlash","hydraulic","stonehit","eartharmor","crush","stomp","venomslash","intoxicate","arachbomb","shockstrike","voltcharge","protoray","purge","inhibition","curse","chaosblast","corruption","stormCombined","evcrystal","evlance","evchill","evmist","evshock","evimpact","evguard","evrupture","evtear","evShockWave","evEnergyDischarge","baFury","stampede","shout","baShock","baClamor","surf","dig","emerge","sparkbolt"]);
