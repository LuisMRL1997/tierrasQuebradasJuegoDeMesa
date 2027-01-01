// Operaciones de campaña y progresión sobre la sesión vigente.
import { CROCODILE_CUIRASS_ID, UNIQUE_ARMOR } from '../data/armor.mjs';
import { UNIQUE_WEAPONS } from '../data/weapons.mjs';
import { grantEncounterLoot } from './encounter-loot.mjs';
import * as playerProgression from './player-progression.mjs';
import * as relicSystem from './relics.mjs';
import * as traitSystem from './traits.mjs';
import * as bookSystem from './books.mjs';
import * as rewardSystem from './rewards.mjs';
import {ATTR, WEAP} from '../data/catalogs.mjs';
import {ARM} from '../data/armor.mjs';

export function createCampaignSessionOperations(sessionState, platform, getDependencies) {
  const remaining = p => playerProgression.getRemainingInitialAttributePoints(p);

  function relicCap(p) {
    const {partyAura} = getDependencies();
    return relicSystem.relicCapacity(p, {traitAttribute, partyAura});
  }

  function hasRelic(p, key) {
    return relicSystem.hasRelic(p, key, sessionState.state?.relicInventory);
  }

  function allocate(p, index, delta) {
    const {normalizeEquipment, trimWisdom} = getDependencies();
    playerProgression.adjustInitialAttribute(p, index, delta);
    normalizeEquipment(p);
    trimWisdom(p);
  }

  function allocateUpgradePoint(p, index, refresh) {
    if (!playerProgression.allocateAttribute(p, index)) return false;
    getDependencies().save();
    refresh();
    return true;
  }

  function start() {
    const {creationIssues, load} = getDependencies();
    if (sessionState.draft.some(p => creationIssues(p).length)) return;
    if (load() && !platform.confirm('¿Iniciar otra partida? Se reemplazará la partida guardada.')) return;
    // Mantener el esquema y el orden de inicialización de la campaña histórica.
    sessionState.state = {
      fireStandard0103: true, scale55: true, stats58: true, physicalVersion59: true,
      ...(sessionState.draft.some(p=>p.cls==='conjurador'&&p.talents.includes('wild'))?{wildStandard0110:true}:{}),
      stage: 0, round: 1,
      party: sessionState.draft.map((d, i) => ({
        ...d,
        name: d.name.trim() || 'Aprendiz ' + (i + 1),
        id: 'p' + i, level: 1, attrs: [...d.attrs], learned: {...d.learned},
        hp: 5, fv: 1, actions: 0, attacks: 0, tach: 0, boost: 0, shield: 0,
        root: 0, echo: 'laser', upgrade: 0, saves: 0, talents: [...d.talents], tp: 0,
        gear: {armor: d.gear?.armor ?? 1, relics: [], weaponLevels: {}, armorLevels: {}}
      })),
      log: [], phase: 'camp', active: 0, enemies: [], fam: [], walls: [], gold: 24,
      stock: {
        armor: [...new Set([...ARM.keys()].filter(i => ARM[i].req === 0 && !UNIQUE_ARMOR.has(i))
          .concat(sessionState.draft.map(p => p.gear.armor)))],
        relic: ['none'], weapons: [...WEAP.keys()].filter(i => !UNIQUE_WEAPONS.has(i))
      }
    };
    initState(sessionState.state);
    sessionState.campTab = 'party';
    getDependencies().save();
    getDependencies().render();
  }

  function traitAttribute(p, index) {
    return traitSystem.traitAttribute(p, index, sessionState.state?.party, sessionState.state?.traits);
  }

  function relicRecord(uid) {
    return relicSystem.relicRecord(sessionState.state?.relicInventory, uid);
  }

  function relicDefinition(value) {
    return relicSystem.relicDefinition(value, sessionState.state?.relicInventory);
  }

  function equippedRelicDefs(p) {
    return relicSystem.equippedRelicDefs(p, sessionState.state?.relicInventory);
  }

  function traitCounts() {
    return traitSystem.traitCounts(sessionState.state?.traits);
  }

  function addRelic(key) {
    return relicSystem.addRelic(sessionState.state, key);
  }

  function initState(game) {
    if (!game) return game;
    const {initializeProgression, initDisplayNames, trimWisdom} = getDependencies();
    const previous = sessionState.state;
    sessionState.state = game;
    try {
      const legacy = game.rewardGearBalance === undefined && Array.isArray(game.party);
      const previousGear = legacy ? game.party.map(p => [p.weapon, p.gear?.armor, p.offhand]) : [];
      const result = initializeProgression(initDisplayNames(game));
      if (legacy && Array.isArray(result?.party)) {
        let adjusted = false;
        for (const [i, p] of result.party.entries()) {
          const budget = relicSystem.legacyRewardGearBudget(p, result.relicInventory);
          if (budget.strength && previousGear[i].some((value, index) => value !== [p.weapon, p.gear.armor, p.offhand][index])) {
            result.log.unshift(p.name + ' · Equipo ajustado al retirar las bonificaciones antiguas de Fuerza de las reliquias.');
          }
          if (budget.wisdom && getDependencies().wisdomFree(p) < 0) {
            trimWisdom(p);
            result.log.unshift(p.name + ' · Habilidades ajustadas al retirar la bonificación antigua de Intelecto de la reliquia.');
          }
          if (budget.strength || budget.wisdom || p.gear.armor === CROCODILE_CUIRASS_ID) {
            progressionClamp(p);
            adjusted = true;
          }
        }
        // Las campañas sin objetos afectados no necesitan versión de migración.
        if (adjusted) result.rewardGearBalance = 1;
      }
      return result;
    } finally {
      sessionState.state = previous;
    }
  }

  function addBook(p, key) {
    return bookSystem.consumeBook(sessionState.state, p, key);
  }

  function bookResult(p, key) {
    const {effectiveAttr, wisdomFree} = getDependencies();
    return bookSystem.bookResult(p, key, {attributeNames: ATTR, effectiveAttr, wisdomFree});
  }

  function progressionClamp(p) {
    const stats = getDependencies().getStats(p);
    p.hp = Math.min(p.hp, stats.hp);
    p.fv = Math.min(p.fv, stats.fv);
    p.actions = Math.min(p.actions, stats.actions);
    p.saves = Math.min(p.saves, stats.saves);
    p.armorDur = Math.min(p.armorDur, stats.dur);
    if (!p.armorDur) p.armor = 0;
    else p.armor = Math.min(p.armor, stats.armor);
  }

  function relicMetrics(p) {
    const {wisdom, wisdomUsed, strengthTotal, strengthUsed} = getDependencies();
    return {wisdom: wisdom(p), wisdomUsed: wisdomUsed(p), strengthTotal: strengthTotal(p), strengthUsed: strengthUsed(p)};
  }

  function relicRemovalBlock(p, uid) {
    return relicSystem.relicRemovalBlockFor(sessionState.state, p, uid, {metrics: relicMetrics});
  }

  function equipRelic(p, uid) {
    const game = sessionState.state;
    const equipped = relicSystem.equipRelic(game, p, uid, {capacity: relicCap, clamp: progressionClamp});
    if (equipped) {
      const budget = relicSystem.legacyRewardGearBudget(p, game.relicInventory);
      if (budget.strength || budget.wisdom) game.rewardGearBalance = 1;
    }
    return equipped;
  }

  function unequipRelic(p, uid) {
    const result = relicSystem.unequipRelic(sessionState.state, p, uid, {metrics: relicMetrics, clamp: progressionClamp});
    if (result.message) sessionState.relicMessage = result.message;
    return result.ok;
  }

  function awardCombatReward(id) {
    return sessionState.state.encounterReward
      ? grantEncounterLoot(sessionState.state, id, sessionState.random)
      : rewardSystem.awardCombatReward(sessionState.state, id, {random: sessionState.random});
  }

  function updateTraitChoices() {
    return traitSystem.updateTraitChoices(sessionState.state, {random: sessionState.random});
  }

  return {
    remaining, relicCap, hasRelic, allocate, allocateUpgradePoint, start, traitAttribute, relicRecord,
    relicDefinition, equippedRelicDefs, traitCounts, addRelic, initState, addBook, bookResult,
    progressionClamp, relicRemovalBlock, equipRelic, unequipRelic, awardCombatReward, updateTraitChoices
  };
}
