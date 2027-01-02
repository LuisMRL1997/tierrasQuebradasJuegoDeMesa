import { validContainers } from '../campaign/containers.mjs';
import { validExperience } from '../campaign/experience.mjs';
import { isGearKey, validAccessories, validUniqueGear } from './unique-gear.mjs';
import {migrateRadianceFury,migrateBarbarianStrike,migrateMysticRanks} from './save-class-migrations.mjs';
import {validRewindState} from './arcane-rules.mjs';
import {isValidAppearance, sanitizeAppearance} from '../characters3d/appearance-contract.mjs';
// Validación histórica del JSON de campaña. Las migraciones solo operan sobre la copia candidata.
import {BARBARIAN_IRA_CAPACITY} from '../data/classes/barbaro/rules.mjs';
import { parseState } from '../exploration/state.mjs';
import { validDiscards } from './build-discards.mjs';
import { validCombatPreferences } from './combat-preferences.mjs';
const integer = (n, min = 0, max = 100000) => Number.isInteger(n) && n >= min && n <= max;

const radFlags=['radDeerMove','radGrassUsed','radPrayerUsed','radFlourishUsed','radFuneralUsed','radLastWillUsed'];
function validRadianceHero(p){
  const hasState=radFlags.some(k=>p[k]!==undefined)||p.radGrass!==undefined||p.radTransfusionPower!==undefined;
  if(hasState&&p.cls!=='aruspice')return false;
  if(radFlags.some(k=>p[k]!==undefined&&typeof p[k]!=='boolean'))return false;
  if(p.radDeerMove&&!p.talents?.some?.(k=>k==='deer'||k==='deer2'||k==='deer3'))return false;
  if(p.radJudgments!==undefined&&(p.cls!=='aruspice'||!integer(p.radJudgments,1,2)||!p.judgmentUsed||!p.talents?.includes?.('holyjudgment3')))return false;
  if(p.radTransfusionPower!==undefined&&!integer(p.radTransfusionPower,0,6))return false;
  const f=p.radGrass;
  return f===undefined||!!f&&integer(f.x,0,9)&&integer(f.y,0,9)&&integer(f.radius,1,3)&&
    integer(f.heal)&&integer(f.expiresRound,1)&&!!f.healed&&typeof f.healed==='object'&&
    !Array.isArray(f.healed)&&Object.entries(f.healed).every(([id,n])=>/^p[0-3]$/.test(id)&&integer(n,1));
}

const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const isCount = value => Number.isSafeInteger(value) && value >= 0;
const validCounts = counts => counts === undefined || (isRecord(counts) && Object.values(counts).every(isCount));
// Campo opcional: las partidas anteriores no anotaban el botín.
const validSpoils = spoils => spoils === undefined || (isRecord(spoils) && Object.values(spoils).every(entry =>
  isRecord(entry) && [entry.xp, entry.level].every(isCount) && (entry.coins === null || isCount(entry.coins)) && typeof entry.seen === 'boolean'
  && (entry.levels === undefined || isCount(entry.levels))
  && Array.isArray(entry.loot) && entry.loot.every(item => isRecord(item) && typeof item.id === 'string'
    && ['relic', 'book', 'gear'].includes(item.category) && typeof item.key === 'string'
    && (item.category !== 'gear' || isGearKey(item.key)))));

// Composiciones ya sorteadas de encuentros explorados; las partidas anteriores no las tienen.
const validRosters = rosters => rosters === undefined || (isRecord(rosters) && Object.keys(rosters).length <= 64 &&
  Object.values(rosters).every(list => Array.isArray(list) && list.length <= 80 && list.every(enemy =>
    isRecord(enemy) && typeof enemy.id === 'string' && typeof enemy.name === 'string' && enemy.name.length <= 120 &&
    !/[<>]/.test(enemy.name) && Number.isFinite(enemy.hp) && Number.isFinite(enemy.max) && enemy.max > 0)));

export function validTimeline51(x){
 if(x.timeline51==null)return true;
 if(!Array.isArray(x.timeline51)||!Array.isArray(x.order)||!Array.isArray(x.enemies))return false;
 const ids=new Set([...x.party,...x.enemies].map(u=>u?.id)),seen=new Set();
 for(const t of x.timeline51){
  if(!t||!ids.has(t.id)||seen.has(t.id)||!Number.isFinite(t.ag))return false;
  seen.add(t.id)
 }
 return x.order.every(id=>seen.has(id))&&x.enemies.every(e=>Number.isInteger(e?.agility)&&e.agility>=0)
}

export function createSaveValidation(context, deps) {
  const {
    C, MAPS, ATTR, weaponClassOK, strengthUsed, strengthTotal, effectiveAttr, combatRank,
    hasTalent, ARM, relicCap, REL, WEAP, equipCap, S, ITEMS, CJ_ITEMS, valid52, OFFHAND,
    AMMO_BAGS, TAL, skillPool, maxSkill26, rank, ULT, BA25, EN37, wisdomFree, hasLearned,
    validSpecs, distMigrate, migrateFireStandard0103, migrateWildStandard0110, stormMigrate, evMigrate, acMigrate,
    ecoMigrate, migrateDex, auraContext, migrate40, migrate55, relicSystem, bookSystem,
    traitSystem,
  } = deps;

  function validTalentId(p,k){
    return Object.hasOwn(TAL,k)||(p.cls==='aruspice'&&k==='wild2')
  }

  function validLearned(p, legacyWisdom = 0) {
    return validCombatPreferences(p.combatPrefs) &&
      validDiscards(p.discarded, {skills: k => Object.hasOwn(S, k), talents: k => validTalentId(p, k)}) &&
      !!p.learned && typeof p.learned === 'object' && !Array.isArray(p.learned) &&
      Object.entries(p.learned).every(([k, n]) =>
        skillPool(p).includes(k) && Number.isInteger(n) && n >= 1 && n <= maxSkill26(k)) &&
      (!rank(p, 'scratch') || rank(p, 'tiger') > 0) &&
      ULT.every(k => rank(p, k) <= 1) &&
      ULT.filter(k => rank(p, k)).length <= 1 &&
      // Las definitivas ya adquiridas antes de la revisión se conservan, pero solo se usan desde nivel 20.
      ULT.every(k => !rank(p, k) || p.level >= ((BA25.includes(k) || EN37.includes(k)) ? 10 : 5)) &&
      wisdomFree(p) + legacyWisdom >= 0 &&
      (hasLearned(p) || (p.cls === 'encantador' && p.refund42 === true)) &&
      (p.cls !== 'conjurador' || validSpecs(p, true));
  }

  function validExploration(value) {
    try {
      return !!parseState(JSON.stringify(value));
    } catch {
      return false;
    }
  }

  function validateBaseState(x) {
    if (!x || x.version !== 5 || !Array.isArray(x.party) ||
        x.party.length < 1 || x.party.length > 4 ||
        !integer(x.stage, 0, MAPS.length - 1) ||
        !['camp', 'battle', 'victory', 'won', 'lost'].includes(x.phase) ||
        !Array.isArray(x.log) || !x.log.every(l => typeof l === 'string')) return false;
    if (!x.party.every((p, i) => validateHero(p, i, x))) return false;
    if (x.gold !== undefined && !integer(x.gold)) return false;
    if (x.exploration !== undefined && !validExploration(x.exploration)) return false;
    if (!validSpoils(x.spoils) || !x.party.every(unit => validCounts(unit?.books))) return false;
    if (!validExperience(x.campaignExperience) || (x.encounterReward?.xp !== undefined && !integer(x.encounterReward.xp))) return false;
    if (!validRosters(x.encounterRosters) || !validContainers(x.containers)) return false;
    if (x.items && Object.keys(ITEMS).some(k => !integer(x.items[k] || 0))) return false;
    if (x.stock && (!Array.isArray(x.stock.armor) ||
        !x.stock.armor.every(a => integer(a, 0, ARM.length - 1)) ||
        !Array.isArray(x.stock.relic) ||
        !x.stock.relic.every(k => Object.hasOwn(REL, k)))) return false;
    if (x.phase === 'battle' && !validateBattle(x)) return false;
    return true;
  }

  function validateHero(p, i, x) {
    const legacy = x.rewardGearBalance === undefined && Array.isArray(p.gear?.relics)
      ? relicSystem.legacyRewardGearBudget(p, Array.isArray(x.relicInventory) ? x.relicInventory : [])
      : { strength: 0, wisdom: 0 };
    return p.id === 'p' + i &&
      typeof p.name === 'string' &&
      Object.hasOwn(C, p.cls) &&
      Array.isArray(p.attrs) &&
      p.attrs.length === ATTR.length &&
      p.attrs.every(n => integer(n, 0, 100)) &&
      integer(p.level, 1, 100) &&
      weaponClassOK(p, p.weapon) &&
      (!x.balance093 || strengthUsed(p) <= strengthTotal(p) + legacy.strength) &&
      integer(p.saves, 0, x.stats58
        ? Math.floor(effectiveAttr(p, 9) / 10) + Number(!!combatRank(p, 'baReflex'))
        : Math.floor((effectiveAttr(p, 1) + (hasTalent(p, 'agile') ? 2 : 0)) /
          (x.balance === 1 ? 10 : 7)) + Number(!!combatRank(p, 'baReflex'))) &&
      validLearned(p, legacy.wisdom) &&
      validRadianceHero(p) &&
      ['equipmentTurnRound','equipmentAmmoRound','equipmentWeaponRound','equipmentFocusRound','equipmentShieldRound'].every(k=>p[k]===undefined||integer(p[k])) &&
      (p.auxAmmoActions===undefined||integer(p.auxAmmoActions,0,3)) &&
      (p.burnPain === undefined || integer(p.burnPain)) &&
      (p.chaosLoads === undefined || integer(p.chaosLoads)) &&
      (p.distortionMarks === undefined || integer(p.distortionMarks)) &&
      integer(p.portrait, 1, 8) &&
      isValidAppearance(p.appearance3d) &&
      integer(p.upgrade) &&
      ['hp', 'fv', 'actions', 'attacks', 'shield', 'boost', 'root'].every(k => integer(p[k])) &&
      (p.tach === undefined || integer(p.tach)) &&
      (!p.gear || validateHeroEquipment(p)) &&
      validUniqueGear(p) &&
      validCounts(p.extraAmmo) &&
      (!p.talents || (Array.isArray(p.talents) && p.talents.every(k => validTalentId(p, k)))) &&
      (!p.echo || Object.hasOwn(S, p.echo)) &&
      (p.tp === undefined || integer(p.tp)) &&
      (p.cls!=='barbaro'||p.baIraPoints===undefined||integer(p.baIraPoints,0,BARBARIAN_IRA_CAPACITY)) &&
      (p.armorDur === undefined || integer(p.armorDur));
  }

  function validateHeroEquipment(p) {
    return integer(p.gear.armor, 0, ARM.length - 1) &&
      validAccessories(p) &&
      Array.isArray(p.gear.relics) &&
      p.gear.relics.length <= relicCap(p) &&
      p.gear.relics.every(k => Object.hasOwn(REL, k)) &&
      new Set(p.gear.relics.filter(k => k !== 'none')).size ===
        p.gear.relics.filter(k => k !== 'none').length &&
      ['weaponLevels', 'armorLevels'].every(k => p.gear[k] &&
        Object.entries(p.gear[k]).every(([id, n]) =>
          integer(+id, 0, (k === 'weaponLevels' ? WEAP : ARM).length - 1) &&
          integer(n, 0, equipCap(p))));
  }

  function validateBattle(x) {
    if (!validTimeline51(x) || !x.enemies?.every?.(valid52) ||
        !Array.isArray(x.order) || x.order.length !== x.party.length ||
        !x.order.every(id => x.party.some(p => p.id === id)) ||
        !integer(x.active, 0, x.order.length - 1) ||
        !integer(x.round, 1) || !Array.isArray(x.enemies) ||
        !Array.isArray(x.fam) || !Array.isArray(x.walls)) return false;
    const units = [...x.party, ...x.enemies, ...x.fam];
    if (!units.every(u => typeof u.name === 'string' && typeof u.id === 'string' &&
        integer(u.x, 0, 9) && integer(u.y, 0, 9) && integer(u.hp) && integer(u.armor) &&
        (!u.dmg || integer(u.dmg)) && (!u.range || integer(u.range, 1, 9)) &&
        (!u.armorDur || integer(u.armorDur)))) return false;
    if (x.enemies.some(e => e.crocodileJawRoot !== undefined && e.crocodileJawRoot !== true)) return false;
    if(x.enemies.some(e=>(e.equipmentDaze!==undefined&&!integer(e.equipmentDaze,1,5))||
      (e.equipmentBleed!==undefined&&(!isRecord(e.equipmentBleed)||!integer(e.equipmentBleed.power,1,5)||!integer(e.equipmentBleed.turns,1,2)))))return false;
    if(x.enemies.some(e=>(e.radTemptation!==undefined&&!integer(e.radTemptation,1,5))||
      (e.radSeedOwners!==undefined&&(!Array.isArray(e.radSeedOwners)||new Set(e.radSeedOwners).size!==e.radSeedOwners.length||
        e.radSeedOwners.some(id=>!x.party.some(p=>p.id===id&&p.cls==='aruspice'))))))return false;
    if(x.fam.some(f=>f.radPosthumous!==undefined&&
      (f.radPosthumous!==true||!f.herbal||!integer(f.radExpiresRound,1)||!x.party.some(p=>p.id===f.owner&&p.cls==='aruspice'))))return false;
    return x.walls.every(w => integer(w.x, 0, 9) && integer(w.y, 0, 9) && integer(w.ttl, 1));
  }

  function validatePersonalInventory(x) {
    if (!validateBaseState(x)) return false;
    if (!x.personalInventory) return true;
    return x.party.every(p =>
      p.inventory && typeof p.inventory === 'object' &&
      Object.entries(p.inventory).every(([k, n]) =>
        Object.hasOwn(ITEMS, k) && Number.isSafeInteger(n) && n >= 0 && n <= 100000) &&
      p.conjured && typeof p.conjured === 'object' &&
      Object.entries(p.conjured).every(([k, a]) =>
        Object.hasOwn(CJ_ITEMS, k) && Array.isArray(a) &&
        a.every(n => Number.isSafeInteger(n) && n > 0 && n <= 100000)));
  }

  function validateOffhandEquipment(x){
    return validatePersonalInventory(x)&&x.party.every(p=>p.offhand===undefined||Object.hasOwn(OFFHAND,p.offhand))
  }

  function validateAmmunition(x) {
    return validateOffhandEquipment(x) && x.party.every(p =>
      p.ammoBags === undefined || (p.ammoBags && typeof p.ammoBags === 'object' &&
        !Array.isArray(p.ammoBags) && Object.entries(p.ammoBags).every(([k, n]) =>
          Object.hasOwn(AMMO_BAGS, k) && Number.isInteger(n) && n >= 0 && n < AMMO_BAGS[k].counts.length)));
  }

  function validateDistortionState(x){
    return validateAmmunition(distMigrate(x))
  }

  function validateFireState(x){
    return validateDistortionState(migrateWildStandard0110(migrateFireStandard0103(x)))
  }

  function validateStormState(x){
    return validateFireState(stormMigrate(x))
  }

  function validateEvocationState(x){
    return validateStormState(evMigrate(x))
  }

  function validateEvocationControl(x) {
    if (!validateEvocationState(x)) return false;
    const charge = n => n === undefined || Number.isSafeInteger(n) && n >= 0;
    const protection = s => s === undefined || !!s && typeof s === 'object' && charge(s.resonance);
    const refuerzo = s => s === undefined || protection(s) &&
      [s.prot,s.dur,s.max].every(n=>Number.isSafeInteger(n)&&n>=0) &&
      s.prot>0 && s.max>0 && s.dur<=s.max && typeof s.owner==='string';
    const units = [...x.party, ...(Array.isArray(x.fam)?x.fam:[])];
    if (!units.every(t => !!t && charge(t.evInnate) && charge(t.evWallResonance) &&
      protection(t.evShield) && refuerzo(t.evArmor))) return false;
    const structures = (map, prison) =>
      map === undefined || (
        !!map && typeof map === 'object' && !Array.isArray(map) &&
        Object.values(map).every(effect =>
          !!effect && typeof effect === 'object' &&
          Number.isSafeInteger(effect.turns) && effect.turns > 0 &&
          charge(effect.resonance) &&
          (!prison || Number.isSafeInteger(effect.damage) && effect.damage >= 0)
        )
      );
    if (![...units, ...(x.enemies || [])].every(t =>
      structures(t.evPrison, true) &&
      structures(t.evBind, false) &&
      Object.values(t.wither31 || {}).every(effect => effect && charge(effect.resonance)))) return false;
    return (x.party || []).every(p =>
      ['evNumbLoads', 'evActionDebt'].every(k => p[k] === undefined ||
        (Number.isSafeInteger(p[k]) && p[k] >= 0 && (k !== 'evNumbLoads' || p[k] < 5))) &&
      (p.evFrozenTurn === undefined || typeof p.evFrozenTurn === 'boolean'));
  }

  function validateArcaneState(x){
    return validateEvocationControl(acMigrate(x)) && (x.party || []).every(p =>
      ['acTachions', 'acOverload'].every(k => p[k] === undefined ||
        (Number.isSafeInteger(p[k]) && p[k] >= 0 && p[k] <= (k === 'acTachions' ? 5 : 2))) &&
      ((p.acTachions||0)<5 || !(p.acOverload||0)) &&
      (p.acPrevState===undefined || validRewindState(p.acPrevState)))
  }

  function validateMysticState(x){
    return validateArcaneState(ecoMigrate(x))
  }

  function validateDexterityState(x){
    return validateMysticState(migrateDex(x))
  }

  function validateAuraState(x){
    return auraContext(x,validateDexterityState)
  }

  function validateEnchantmentState(x){
    return validateAuraState(migrate40(x))
  }

  function validateScaledEquipment(x){
    return validateEnchantmentState(migrate55(x))
  }

  function validatePhysicalState(x) {
    return validateScaledEquipment(x) && x.party.every(p =>
      [p.physical59, p.berserk59, p.drive46].every(n => n === undefined || (Number.isSafeInteger(n) && n >= 0)) &&
      (p.berserk59 || 0) <= (p.physical59 || 0));
  }

  function validImport(x){
   if(!x||!Array.isArray(x.party))return false;
   if(x.rewardGearBalance!==undefined&&x.rewardGearBalance!==1)return false;
   const candidate=JSON.parse(JSON.stringify(x));
   for (const hero of candidate.party) {
     migrateRadianceFury(hero);
      migrateBarbarianStrike(hero);
      migrateMysticRanks(hero);
     if (hero && !isValidAppearance(hero.appearance3d)) {
       hero.appearance3d = sanitizeAppearance(hero.appearance3d, hero.cls);
     }
   }
   if(candidate.progressionVersion===1){
    if(!relicSystem.validateRelicInventory(candidate))return false;
    const records=new Map(candidate.relicInventory.map(r=>[r.id,r]));
    for(const p of candidate.party)if(p.gear?.relics)p.gear.relics=p.gear.relics.map(uid=>records.get(uid)?.key||uid);
   }
   const previous=context.state;
   context.state=candidate;
   let valid=false;
   try{valid=validatePhysicalState(candidate)}finally{context.state=previous}
   if(!valid)return false;
   if(x.progressionVersion!==undefined&&x.progressionVersion!==1)return false;
   if(x.progressionVersion===1){
    if(!Array.isArray(x.relicInventory)||!x.books||!Array.isArray(x.traits)||!Array.isArray(x.traitChoices)||!Array.isArray(x.resolvedEncounters))return false;
    if(!x.party.every(p=>bookSystem.validatePartyBookAttrs(p,ATTR.length)))return false;
    if(!bookSystem.validateBookInventory(x.books))return false;
    if(!traitSystem.validateTraitIds(x.traits)||!traitSystem.validateTraitChoices(x.traitChoices))return false;
   }
   return true
  }

  return { validImport, validLearned, validTalentId };
}
