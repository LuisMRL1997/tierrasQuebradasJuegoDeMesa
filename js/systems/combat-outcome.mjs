// Resolución de encuentros: el orden de limpieza precede al resultado jugable.
import { awardExperience } from '../campaign/experience.mjs';
import { ENCOUNTERS } from '../data/encounter-scaling.mjs';
import { regionZone } from '../exploration/region-encounters.mjs';

export function createCombatOutcome(context, {
  MAPS, alive, log, spawn63, enforceHerbalLinks, advancePartyLevel, radiationDeaths=()=>{},
  syncPartyAura, reconcileEcho, clearEchoAfterResult, cleanupEther,
  cleanupTempest, cleanupDistortion, restoreDistortionAfterResult, cleanupWild,
  awardCombatReward, equippedRelicDefs, relicGoldBonusCount, emitRelicEvent,
  updateTraitChoices, recoverParty=()=>{}, save
}) {
  function resolveParasite(p) {
    if (!p.parasite63 || alive(p)) return;
    const owner = context.state.enemies.find(e => e.id === p.parasite63.id && alive(e));
    delete p.parasite63;
    if (owner) spawn63(owner, 'bug');
  }

  function releaseOrphanedUnits() {
    const state = context.state;
    const livingOwner = id => state.enemies.some(e => e.id === id && alive(e));
    for (const p of state.party) resolveParasite(p);
    for (const e of state.enemies) {
      if (e.stationary62 && !livingOwner(e.stationary62)) e.hp = 0;
    }
    for (const e of state.enemies) {
      if (e.plant61 && !livingOwner(e.plant61)) e.hp = 0;
      if (e.spines61 && !livingOwner(e.spines61)) delete e.spines61;
    }
    for (const e of state.enemies) {
      if (e.owner57 && alive(e) && !livingOwner(e.owner57)) {
        e.hp = 0;
        log(e.foeKind === 'rat' ? e.name + ' huye a la madriguera.' : e.name + ' desaparece al caer su zahorí.');
      }
    }
  }

  function decideOutcome(id) {
    releaseOrphanedUnits();
    radiationDeaths();
    enforceHerbalLinks();
    const state = context.state;
    if (!state.party.some(alive)) {
      state.phase = 'lost';
      log('El grupo ha caído.');
      return true;
    }
    if (state.enemies.some(alive)) return false;
    state.phase = state.stage === MAPS.length - 1 ? 'won' : 'victory';
    const combat = state.exploration?.combat;
    const zone = combat && regionZone(combat.scenario, combat.encounter);
    const experience = state.exploration
      ? awardExperience(state, id, state.encounterReward?.xp ?? (zone ? ENCOUNTERS[zone.encounter].xp : MAPS[state.stage].xp ?? 0))
      : null;
    const levels = state.exploration ? experience?.levels ?? 0 : 1;
    if (!state.exploration) advancePartyLevel(state.party);
    const reward = state.encounterReward?.coins ?? MAPS[state.stage].reward;
    state.gold += reward;
    if (!state.exploration) log('Encuentro superado. El grupo sube de nivel y recibe ' + reward + ' monedas.');
    else {
      log(`Encuentro superado. El grupo recibe ${experience?.xp ?? 0} XP y ${reward} monedas.`);
      if (levels) log(`El grupo sube de nivel: +${levels}.`);
    }
    return true;
  }

  function grantVictoryRewards(state, id) {
    if (!state.practice && !state.isPractice && !state.training) {
      awardCombatReward(id);
      const coinCount = state.party.reduce((n, p) => n + relicGoldBonusCount(equippedRelicDefs(p)), 0);
      const reward = state.encounterReward?.coins ?? MAPS[state.stage].reward;
      const extra = Math.floor(reward * (1 + .1 * coinCount)) - reward;
      if (extra > 0) {
        state.gold += extra;
        log('Moneda del Mercenario: +' + extra + ' monedas.');
      }
      emitRelicEvent('combat_end', {p: state.party[0], victory: true});
    }
    updateTraitChoices();
  }

  function check() {
    const state = context.state;
    if (!state || state.phase !== 'battle') {
      return ['victory', 'won', 'lost'].includes(state?.phase);
    }
    const id = state.encounterId || 1;
    state.resolvedEncounters ??= [];
    if (state.resolvedEncounters.includes(id)) return true;

    // Antes eran seis capas anidadas. Los efectos posteriores siguen
    // el orden inverso: primero Deformidad y después Eco.
    syncPartyAura();
    reconcileEcho();
    cleanupEther();
    cleanupTempest();
    cleanupDistortion();
    cleanupWild();
    const done = decideOutcome(id);
    restoreDistortionAfterResult(done);
    clearEchoAfterResult();

    if (!done) return false;
    state.resolvedEncounters.push(id);
    if (state.phase === 'victory' || state.phase === 'won') {
      grantVictoryRewards(state, id);
      recoverParty(state);
      if (state.side) state.phase = state.side.returnPhase;
    }
    delete state.side;
    save();
    return true;
  }

  return {check, releaseOrphanedUnits};
}
