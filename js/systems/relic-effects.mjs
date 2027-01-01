import { REL, RELIC_EVENTS, RELIC_EVENT_EFFECTS } from '../data/relics.mjs';
import { equippedRelicKeys, hasRelic } from './relics.mjs';

export const ORDINARY_THROW_ATTACK_KEYS = Object.freeze([
  'throwStone',
  'throwKnife',
  'throwShuriken',
  'throwDisc',
  'throwTomahawk'
]);

export function isOrdinaryThrowAttack(attackKey) {
  return ORDINARY_THROW_ATTACK_KEYS.includes(attackKey);
}

export function resetRelicTurnEffects(p) {
  p.relicTurn = {};
}

export function resetRelicCombatEffects(p) {
  p.relicBattle = {};
  p.relicTurn = {};
}

export function resetPartyRelicCombatEffects(party) {
  for (const p of party || []) resetRelicCombatEffects(p);
}

export function claimDestinyFeatherFirstAttack(p) {
  p.relicBattle ??= {};
  if (p.relicBattle.firstAttack) return false;
  p.attacks = (p.attacks || 0) + 1;
  p.relicBattle.firstAttack = true;
  return true;
}

export function shouldForceSilentEyeCritical(p, naturalCrit, hasRelicFlag) {
  return !!(hasRelicFlag && !p?.relicBattle?.silentEye && !naturalCrit);
}

export function markSilentEyeUsed(p) {
  p.relicBattle.silentEye = true;
}

export function activateCrackedHourglass(p) {
  if (p.relicBattle?.firstTurn === true) return false;
  p.relicBattle ??= {};
  p.relicBattle.firstTurn = true;
  p.relicBattle.hourglassMove = 1;
  return true;
}

export function hasPendingHourglassMove(p) {
  return p?.relicBattle?.hourglassMove > 0;
}

export function consumeHourglassMove(p) {
  if (!hasPendingHourglassMove(p)) return false;
  p.relicBattle.hourglassMove--;
  p.relicBattle.hourglassMoveActive = true;
  return true;
}

export function expireHourglassMove(p) {
  if (!p?.relicBattle?.firstTurn) return false;
  p.relicBattle.hourglassMove = 0;
  delete p.relicBattle.hourglassMoveActive;
  return true;
}

export function shouldActivateStagnantRelic(p, c) {
  return !!(p && !p.relicBattle?.stagnant && !p.heartUsed && c.before >= c.max * .5 && c.after < c.max * .5);
}

export function canUseRelicDrain(p, state, catalog = REL) {
  return state?.phase === 'battle' && hasRelic(p, 'beggarCore', state?.relicInventory, catalog) && !p?.relicBattle?.beggarCore;
}

export function createRelicEventHandlers({
  catalog = REL,
  events = RELIC_EVENTS,
  effectEvents = RELIC_EVENT_EFFECTS,
  rawDamage,
  restore,
  getStats,
  log,
  grantPhysical,
  chooseRandom,
  alive,
  distance
}) {
  const handlers = {
    start_combat() {},
    start_turn(state, p) {
      resetRelicTurnEffects(p);
      const has = key => hasRelic(p, key, state?.relicInventory, catalog);
      if (has('starFragment')) {
        const enemies = (state?.enemies || []).filter(e => alive(e) && distance(p, e) <= getStats(p).move);
        if (enemies.length) {
          const target = chooseRandom(enemies);
          const lost = rawDamage(target, 1);
          if (lost) log(p.name + ' · Fragmento de Estrella daña a ' + target.name + ' por 1 PS fijo.');
        }
      }
      if (has('crackedHourglass')) activateCrackedHourglass(p);
    },
    damage_received(state, p, c) {
      const has = key => hasRelic(p, key, state?.relicInventory, catalog);
      p.relicBattle ??= {};
      p.relicTurn ??= {};
      if (c.attacker && has('heartShadow') && !p.relicTurn.penumbra) {
        p.relicTurn.penumbra = true;
        const stolen = rawDamage(c.attacker, 1);
        if (stolen) {
          restore(p, stolen);
          log(p.name + ' · Corazón de la Penumbra roba ' + stolen + ' PS a ' + c.attacker.name + '.');
        }
      }
      if (has('heart') && shouldActivateStagnantRelic(p, c)) {
        p.relicBattle.stagnant = true;
        p.heartUsed = true;
        p.fv = Math.min(getStats(p).fv, p.fv + 2);
        log(p.name + ' · Corazón Estancado recupera 2 FV.');
      }
    },
    attack(state, p, c) {
      if (c.amount <= 0) return;
      const has = key => hasRelic(p, key, state?.relicInventory, catalog);
      p.relicBattle ??= {};
      p.relicTurn ??= {};
      const key = c.attackKey;
      if (has('boneDagger') && !p.relicBattle.boneDagger) {
        p.relicBattle.boneDagger = true;
        const extra = rawDamage(c.target, 1);
        if (extra) restore(p, extra);
        log(p.name + ' · Daga de Hueso Translúcido activa su daño directo.');
      }
      if (has('predatorFang') && key === 'hit' && c.melee && !p.relicTurn.predatorFang) {
        p.relicTurn.predatorFang = true;
        rawDamage(c.target, 1);
      }
      if (has('crocodileJaw') && !p.relicBattle.crocodileJaw && alive(c.target)) {
        p.relicBattle.crocodileJaw = true;
        c.target.root = Math.max(c.target.root || 0, 1);
        c.target.crocodileJawRoot = true;
        log(p.name + ' · Mandíbula de cocodrilo inmoviliza a ' + c.target.name + '.');
      }
      const ordinaryThrow = isOrdinaryThrowAttack(key);
      if (has('raiderClaw') && ((key === 'hit' && c.melee) || ordinaryThrow) && !p.relicTurn.raiderClaw) {
        p.relicTurn.raiderClaw = true;
        const stolen = rawDamage(c.target, 1);
        if (stolen) restore(p, stolen);
      }
    },
    enemy_defeated(state, p) {
      if (hasRelic(p, 'duelistBracer', state?.relicInventory, catalog) && !p.relicBattle?.duelistBracer) {
        p.relicBattle ??= {};
        p.relicBattle.duelistBracer = true;
        grantPhysical(p, 1);
        log(p.name + ' · Brazalete del Duelista concede una acción física.');
      }
    },
    rest(state, p) {
      if (hasRelic(p, 'serenityStone', state?.relicInventory, catalog) && !p.relicBattle?.serenityStone) {
        p.relicBattle ??= {};
        p.relicBattle.serenityStone = true;
        const before = p.fv;
        p.fv = Math.min(getStats(p).fv, p.fv + 2);
        log(p.name + ' · Piedra de la Serenidad recupera ' + (p.fv - before) + ' FV.');
      }
    },
    lethal(state, p) {
      if (hasRelic(p, 'persistenceRing', state?.relicInventory, catalog) && !p.relicBattle?.persistenceRing) {
        p.relicBattle ??= {};
        p.relicBattle.persistenceRing = true;
        p.hp = 1;
        log(p.name + ' · Anillo de la Persistencia evita la derrota.');
      }
    }
  };

  function emit(state, event, payload, isResolving = false) {
    if (isResolving || !events.includes(event)) return;
    const p = payload?.p;
    if (!p) return;
    const handler = handlers[event];
    if (!handler) return;
    const keys = equippedRelicKeys(p, state?.relicInventory, catalog);
    if (keys.some(key => (effectEvents[catalog[key]?.effect] || []).includes(event))) handler(state, p, payload);
  }

  function drain(state, p) {
    const targets = state.enemies.filter(e => alive(e) && distance(p, e) <= 3).slice(0, 3);
    let stolen = 0;
    for (const target of targets) stolen += rawDamage(target, 1);
    let pool = stolen;
    const allies = state.party.filter(a => alive(a) && a.hp < getStats(a).hp)
      .sort((a, b) => a.hp / getStats(a).hp - b.hp / getStats(b).hp);
    for (const ally of allies) {
      if (pool <= 0) break;
      pool -= restore(ally, pool);
    }
    log(p.name + ' · Núcleo del Pedigüeño roba ' + stolen + ' PS y los reparte entre el grupo.');
  }

  return { emit, drain };
}
