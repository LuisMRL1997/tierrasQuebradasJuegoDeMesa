import { S as DEFAULT_ABILITIES } from '../data/abilities.mjs';
import { ULT as DEFAULT_ULTS } from '../data/class-catalog.mjs';
import {
  ONCE_PER_COMBAT as DEFAULT_ONCE_PER_COMBAT,
  MELEE_ONLY as DEFAULT_MELEE_ONLY
} from '../data/enemy-repertoires.mjs';
import {
  THROW_ITEMS as DEFAULT_THROW_ITEMS,
  THROW_SKILLS as DEFAULT_THROW_SKILLS
} from '../data/throwables.mjs';
import { prepareFoeStrike, resolveFoeStrike } from './region-foe-strikes.mjs';
import { approachCell, beginEnemyTargeting, endEnemyTargeting, interceptedTarget } from './enemy-turn-targets.mjs';
import { callBurrowRat } from './rat-summons.mjs';
import { regionalTargetPreference, wantsDistance, regionalMoveCell } from './regional-enemy-tactics.mjs';

const BOARD_SIZE = 10;
const MAX_ENEMY_COUNT = 80;
const SCHOOL_OPENERS = [
  'baExecute', 'separate', 'enSkate', 'charge', 'evpath',
  'acTeleport', 'acPull', 'acPush', 'acSwap', 'intervene'
];
const SCHOOL_PRIORITY = [
  'baExecute', 'evSleep', 'evraise', 'evDivine', 'adrenaline', 'enMissile',
  'acVamp', 'berserk', 'evimpact', 'evshock', 'evGrowth', 'acEmbed',
  'baFury', 'enCharged', 'heavyShot', 'focusShot'
];
const DISARMED_BLOCKED_SKILLS = ['separate', 'focusShot', 'heavyShot', 'headhunter', 'maneuver'];
const CHALLENGE_ALLOWED_SKILLS = ['charge', 'pulse', 'acDis', 'headhunter'];
const SUMMONER_MELEE_SKILLS = ['stonehit', 'stomp', 'crush', 'waterlash', 'hydraulic', 'arrival'];
const SUMMONER_SUPPORT_SKILLS = ['eartharmor', 'summondemon', 'unstablemutation', 'poisonblade', 'hydrahead'];
const SUMMONER_PURGE_FIELDS = ['evPath', 'baReady', 'evShield', 'acVamp', 'thorns'];
const SUPPORT_TARGET_FIELDS = {
  enRepair: 'repair62',
  enShoulder: 'device62',
  enLife: 'life62',
  enWill: 'will62',
  enLight: 'light62',
  enAdapt: 'adapt62',
  acHaste: 'haste62',
  evshield: 'shield62'
};
const STATS52_SUPPORT_SKILLS = ['enWill', 'enShoulder', 'enRepair', 'enLight', 'enAdapt', 'enLife'];
const LONG_RANGE_SCHOOL_SKILLS = [
  'evraise', 'evHaven', 'evAegis', 'evSleep', 'enImprove', 'enSuper', 'enFocus',
  'enCrit', 'enEdge', 'enBlunt', 'enSkate', 'acTeleport', 'evpath', 'charge',
  'guardAura', 'intervene', 'cry', 'baHymn', 'turret'
];

export function enemyTraitRank(e, name) {
  return e?.ai62?.talent === name ? e.ai62.rank : 0;
}

// --- Selección de objetivos (funciones puras) ---

export function targetPriority(e, t, getMaxHp) {
  return (e.rad61 || e.ai62) && e.archetype === 'duelista' && t.cls
    ? t.hp / getMaxHp(t)
    : 0;
}

export function summonerTargetPreference(e, t, getOwner) {
  if (e.pet57 === 'duelista' || e.pet57 === 'centinela') {
    return getOwner(e)?.focus63 === t.id ? -3 : 0;
  }
  if (e.enemyClass !== 'conjurador') return 0;
  if (e.archetype === 'zahori') return t.burn62 ? -2 : 0;
  if (e.archetype === 'hostigador') return t.venom63 ? 2 : 0;
  if (e.archetype === 'auxiliar') return -(t.marks63 || 0);
  return 0;
}

export function selectEnemyTargets(e, candidates, { prefer, priority, distance }) {
  return [...candidates].sort((a, b) =>
    ((b.taunt || 0) + (b.bear ? 1 : 0)) - ((a.taunt || 0) + (a.bear ? 1 : 0)) ||
    prefer(e, a) - prefer(e, b) ||
    priority(e, a) - priority(e, b) ||
    distance(a, e) - distance(b, e)
  );
}

export function chooseBaseEnemyTarget(e, targets, { enemyRange, enemyMove, reachable, distance }) {
  const r = enemyRange(e);
  const cells = e.root ? [] : reachable(e, enemyMove(e));
  const reach = t => distance(e, t) <= r || cells.some(a => distance(a, t) <= r);
  const available = targets.filter(reach);
  const forced = targets.find(t => t.id === e.earthTaunt);
  if (forced) {
    const bear = available.find(t => t.element === 'earth' && t.owner === forced.id);
    if (bear) return bear;
    if (reach(forced)) return forced;
  }
  const bear = available.find(t => t.element === 'earth' && t.manual);
  if (bear) return bear;
  return available.find(t => !t.subtle) || available[0] || targets.find(t => !t.subtle) || targets[0];
}

// --- Decisiones de movimiento (funciones puras) ---

export function selectRadianceMoveCell(e, t, { enemyMove, enemyRange, reachable, distance, isChallenged, free }) {
  const cells = reachable(e, enemyMove(e));
  const d = distance(e, t);
  const range = enemyRange(e);
  if (e.archetype === 'hostigador' && d < range && !isChallenged()) {
    return cells
      .filter(c => distance(c, t) <= range && distance(c, t) > d)
      .sort((a, b) => distance(b, t) - distance(a, t))[0] || null;
  }
  if (d > range) {
    return approachCell(e, t, cells, { distance, free, range });
  }
  return null;
}

export function selectDashCell(
  e,
  t,
  { away = false, extra = 0, blink = false } = {},
  { enemyMove, enemyRange, reachable, free, distance,
  near62 = (a,b,r) => distance(a,b) <= r }
) {
  const limit = enemyMove(e) + extra;
  const options = [];
  if (blink) {
    for (let x = 0; x < BOARD_SIZE; x++) {
      for (let y = 0; y < BOARD_SIZE; y++) {
        if (free(x, y) && near62(e, { x, y }, limit)) options.push({ x, y });
      }
    }
  } else {
    options.push(...reachable(e, limit));
  }
  if (!away && !blink) return approachCell(e, t, options, { distance, free, range: enemyRange(e) });
  return options
    .filter(c => away
      ? distance(c, t) > distance(e, t) && near62(c, t, enemyRange(e))
      : distance(c, t) < distance(e, t))
    .sort((a, b) => (away ? -1 : 1) * (distance(a, t) - distance(b, t)))[0] || null;
}

// --- Selección ordenada de habilidades (funciones puras) ---

export function* getSchoolActionCandidates(
  e, t, {
    pre = false,
    isChallenged,
    hasInjuredCloserAlly,
    meleeOnly = DEFAULT_MELEE_ONLY,
    distance,
    d = distance(e,t)
  }
) {
  const r = e.ai62;
  if (!r) return;

  const cursor = r.cursor || 0;
  const order = pre
    ? SCHOOL_OPENERS
    : [
        ...SCHOOL_PRIORITY,
        ...r.skills.slice(cursor),
        ...r.skills.slice(0, cursor)
      ];

  for (const k of new Set(order)) {
    if (!r.skills.includes(k) ||
        (e.disarmed26 && DISARMED_BLOCKED_SKILLS.includes(k))) continue;

    if (k === 'prepare' && r.preparedLast === r.turn - 1) continue;

    if (isChallenged() &&
        !meleeOnly.has(k) &&
        !CHALLENGE_ALLOWED_SKILLS.includes(k)) continue;

    if (k === 'evimpact' &&
        !t.res62 &&
        r.skills.includes('evshock') &&
        !r.used.includes('evshock')) continue;

    if (k === 'acSwap' &&
        e.archetype !== 'centinela' &&
        !hasInjuredCloserAlly()) continue;

    if (k === 'evpath' &&
        e.archetype === 'hostigador' &&
        d === 3) continue;

    yield k;
  }
}
export function getSummonerActionCandidates(e, t) {
  const r = e.ai62;
  if (!r) return [];
  const cursor = r.cursor || 0;
  const list = [
    'summondemon', 'unstablemutation', 'eartharmor', 'poisonblade',
    ...(t.burn62 ? ['combustion', 'incinerate'] : []),
    ...(t.marks63 ? ['corruption'] : []),
    ...r.skills.slice(cursor),
    ...r.skills.slice(0, cursor)
  ];
  return [...new Set(list)];
}

// --- Sistema completo de IA acoplado explícitamente al motor ---

export function createEnemyAI(context, deps) {
  const {
    abilities = DEFAULT_ABILITIES,
    isUlt = k => DEFAULT_ULTS.includes(k),
    oncePerCombat = DEFAULT_ONCE_PER_COMBAT,
    meleeOnly = DEFAULT_MELEE_ONLY,
    throwItems = DEFAULT_THROW_ITEMS,
    throwSkills = DEFAULT_THROW_SKILLS,
    alive, distance, free, reachable, enemyMove, enemyRange, enemyBudget33, enemyTravel,
    herbalCell61, wounded61, foes62, party62, near62, owner63, child63,
    trait62 = enemyTraitRank, getStats, chooseEnemyTarget,
    challenged, evImmobile, evAnchor, anchored38, immune31, distCount, distBoss,
    remove38, normMax, spent57, calmValue, enemyAirWeak, fearCut,
    damage, normEnemyDamage, normEnemyCast, normInitEnemy, normTrigger, attack57,
    hit62, impact61, recover61, pullVines, name61, step62, wear62, crystal62,
    burn63, venom63, spawn63, bonus35, aura57,
    interceptAttack, territoryIntercept, preparedCounter, earthRetaliate,
    wildSpinesAttack, evOffense, setAttackShieldOwner,
    airEnemyTick, start57, clawEnd, evPossessedTurn, furyTurn, device62, log,
    onCombatActor, onCombatLabel
  } = deps;

  function chooseBaseTarget(e, targets) {
    return chooseBaseEnemyTarget(e, targets, { enemyRange, enemyMove, reachable, distance });
  }

  function priority61(e, t) {
    return targetPriority(e, t, unit => getStats(unit).hp);
  }

  function prefer63(e, t) {
    return summonerTargetPreference(e, t, owner63);
  }

  function move61(e, t) {
    if (e.root || evImmobile(e) || anchored38(e) || !alive(e) || !alive(t)) return;
    const q = selectRadianceMoveCell(e, t, {
      enemyMove, enemyRange, reachable, distance, free, isChallenged: () => challenged(e)
    });
    if (q) {
      if (e.acGravity) e.acGravity.travel = q.d;
      enemyTravel(e, q);
    }
  }

  function dash62(e, t, away = false, extra = 0, blink = false) {
    if (e.root || evImmobile(e) || anchored38(e) || !alive(e)) return false;
    const q = selectDashCell(e, t, { away, extra, blink }, {
      enemyMove, enemyRange, reachable, free, distance, near62
    });
    if (q) enemyTravel(e, q);
    return !!q;
  }

  function cast61(e, k, t) {
    const state = context.state;
    const r = e.rad61;
    const once = ['fury'].includes(k);
    if (k === 'expiation' && r.expiated?.includes(t.id)) return false;
    if (isUlt(k) || !r.skills.includes(k) || r.used.includes(k) || r.spent.includes(k) || e.sealed || normMax(e, 'normNull')) return false;
    const cost = (abilities[k]?.[3] ?? 1) + normMax(e, 'normInterf');
    if (e.fv < cost) return false;
    const cell = k === 'herbal' && herbalCell61(e);
    if (k === 'herbal' && (!cell || state.enemies.some(a => a.plant61 === e.id && alive(a)))) return false;
    if ((k === 'bloodPrice' && e.hp <= 3) || (k === 'knives61' && (e.hp <= 1 || e.disarmed26))) return false;
    if (k === 'expiation') (r.expiated ??= []).push(t.id);
    onCombatLabel?.(state, e, name61(k));
    e.fv -= cost;
    r.used.push(k);
    if (once) r.spent.push(k);
    log(e.name + ' · ' + name61(k) + ' (−' + cost + ' FV).');
    normTrigger(e, 0);
    if (!alive(e)) return true;
    const reach = enemyMove(e) + 3;
    if (k === 'penance' && state.enemies.includes(t)) { recover61(t, 4); return true; }
    switch (k) {
      case 'bear':
      case 'tiger': r.form = k; break;
      case 'bloodPrice': e.hp -= 3; r.price = 2; break;
      case 'knives61': e.hp--; impact61(e, t, k, e.dmg - Math.floor((e.versatility53 || 0) / 3) + 1); break;
      case 'heal': recover61(t, 3); break;
      case 'rejuvenate': recover61(t, 2); t.renew61 = 2; break;
      case 'seed': t.seed61 = 3; break;
      case 'herbal':
        state.enemies.push({
          ...cell, id: 'eHerbal' + state.enemies.length, plant61: e.id, name: 'Herbal',
          hp: 3, max: 3, armor: 0, armorDur: 0, stationary: true, range: 1, agility: 0, dmg: 0, stun: 0
        });
        break;
      case 'thorns': t.spines61 = e.id; break;
      case 'calm': t.calm61 = true; break;
      case 'agony': t.pain61 = (t.pain61 || 0) + 3; break;
      case 'fury': t.fury61 = true; break;
      case 'vine': pullVines(e, t); if (alive(e)) impact61(e, t, k, 2); break;
      case 'wounds': {
        const loss = Math.min(
          t.hp - 1,
          Math.max(1, Math.floor((getStats(t).hp - t.hp) / 2)) +
          (t.pain61 || 0) + Math.floor(e.cunning / 2) +
          Math.floor(e.versatility53 / 3) + (e.spell53 || 0) + aura57()
        );
        t.hp -= loss;
        log(t.name + ' sufre ' + loss + ' de daño no letal.');
        break;
      }
      default: {
        const melee = ['scratch', 'lash', 'bindVines', 'tearFlesh'].includes(k);
        let base = { scratch: 2, lash: 1, bindVines: 2, tearFlesh: 2, spiral: 2, penance: 4, expiation: 5 }[k];
        if (melee) base += e.dmg - Math.floor(e.versatility53 / 3) + (r.price || 0) + (r.form === 'wolf' ? 4 : r.form === 'tiger' ? 2 : 0);
        if (k === 'lash') base += t.pain61 || 0;
        impact61(e, t, k, base);
        if (k === 'spiral') recover61(wounded61(e, reach), 1);
      }
    }
    return true;
  }

  function radiance61(e, t, setup = false) {
    const state = context.state;
    const r = e.rad61;
    const d = distance(e, t);
    const range = enemyMove(e) + 1;
    const role = e.archetype;
    if (!alive(e) || !alive(t) || t.id.startsWith('e') || e.sealed || normMax(e, 'normNull')) return false;
    const use = (k, a = t) => cast61(e, k, a);
    if (setup) {
      if (d <= range + 1 && e.hp > 3) use('bloodPrice', e);
      if (alive(e) && !r.form && d <= range + 3) use('tiger', e);
      return false;
    }
    const hurt = wounded61(e, range + 2);
    const front = state.enemies
      .filter(a => alive(a) && !a.plant61 && distance(a, e) <= range)
      .sort((a, b) => distance(a, t) - distance(b, t))[0] || e;
    if (!challenged(e)) {
      if (hurt && hurt.hp * 3 < hurt.max && use('penance', hurt)) return true;
      if (role === 'auxiliar') {
        if (hurt && use('heal', hurt)) return true;
        if (hurt && !hurt.renew61 && use('rejuvenate', hurt)) return true;
        if (use('herbal', e)) return true;
        if (!front.seed61 && use('seed', front)) return true;
        if (!front.spines61 && use('thorns', front)) return true;
      }
      if (e.hp < e.max && !e.renew61 && use('rejuvenate', e)) return true;
      if (role === 'centinela' && ((front !== e && distance(front, e) <= 1) || e.hp * 2 <= e.max) && d <= 2 && !r.form && use('bear', e)) return true;
      if (d <= 2 && !e.spines61 && use('thorns', e)) return true;
    }
    if (immune31(t)) return false;
    if (d > 1 && d <= range && use('vine')) return true;
    if (d === 1) {
      if (!t.root && use('bindVines')) return true;
      if (!t.bleed61 && use('tearFlesh')) return true;
      if (['tiger', 'wolf'].includes(r.form) && use('scratch')) return true;
      if (use('lash')) return true;
    }
    if (d <= range && t.cls) {
      if (!t.fury61 && state.party.some(a => a !== t && alive(a)) && use('fury')) return true;
      if (role === 'hostigador' && d <= 2 && !t.calm61 && use('calm')) return true;
      if (t.hp > 1 && t.hp < getStats(t).hp && (t.pain61 || 0) > 0 && use('wounds')) return true;
      if (use('agony')) return true;
      if (d <= enemyRange(e) && use('knives61')) return true;
      if (use('expiation') || use('penance') || use('spiral')) return true;
      if (t.hp > 1 && t.hp < getStats(t).hp && use('wounds')) return true;
    }
    return false;
  }

  function cast62(e, t, k, b) {
    const state = context.state;
    const r = e.ai62;
    const d = distance(e, t);
    const rank = r.rank;
    if (!r.skills.includes(k) || isUlt(k) || r.used.includes(k) || !alive(t) || !alive(e) || spent57(e) || e.sealed || normMax(e, 'normNull')) return false;
    const powered = k === 'baFury' && r.spent.includes(k) && r.rage >= 5;
    if (r.spent.includes(k) && !powered) return false;
    // La Ráfaga simplificada de la IA reparte tres impactos de 1 punto: conserva su coste de 2 FV.
    const cost = (k === 'acVolley' ? 2 : abilities[k][3]) + normMax(e, 'normInterf');
    let actions = ['adrenaline', 'enSkate', 'enMissile', 'acVamp'].includes(k)
      ? 0
      : ['heavyShot', 'focusShot'].includes(k)
        ? 3
        : k === 'enCharged' ? 2 : 1;
    const gratis = trait62(e, 'Artífice') && ['enAdapt', 'enWill', 'enLight'].includes(k) && (r.free || 0) < rank;
    if (gratis) actions = 0;
    if (e.fv < cost || actions > b.left || (meleeOnly.has(k) && d !== 1)) return false;
    const range = enemyMove(e) + 2 + trait62(e, 'Firmamento') + (t.flare62 ? 2 : 0);
    const all = foes62().filter(a => near62(a, e, range));
    const front = all.slice().sort((x, y) => distance(x, t) - distance(y, t))[0] || e;
    const hurt = wounded61(e, range);
    const cell = ['turret', 'enContact', 'enProximity'].includes(k) && herbalCell61(e);
    const freeCell = a => near62(a, e, range) && free(a.x, a.y);
    const corpse = k === 'evraise' && state.enemies.find(a => !alive(a) && a.stats52 && !a.raised62 && freeCell(a));
    const ally = all.find(a => a !== e && a.hp * 2 < a.max && distance(a, t) < d);
    const swap = ally || all.find(a => a !== e && distance(a, t) < d && a.archetype !== 'centinela');
    const field = SUPPORT_TARGET_FIELDS[k];
    const a = field && [front, ...all].find(u => !u[field] && (!STATS52_SUPPORT_SKILLS.includes(k) || u.stats52));
    const move = !e.root && !evImmobile(e) && !anchored38(e);
    const wall = k === 'evwall' && reachable(e, 1).find(c => distance(c, t) < d);
    if (field && !a) return false;
    if (k === 'acSwap' && swap?.lock62) return false;
    if (d > range && !field && !LONG_RANGE_SCHOOL_SKILLS.includes(k)) return false;
    if (immune31(t) && !field) return false;
    if (({
      evDivine: e.hp * 2 > e.max,
      evSleep: !hurt || hurt.hp * 3 > hurt.max || hurt.sleep62,
      evwall: !wall || d < 2,
      evraise: !corpse,
      evpath: !move || e.ghost62 || d < 2,
      evimpact: !t.res62 && !r.used.includes('evshock') && r.skills.includes('evshock') && e.fv >= 2,
      evprison: t.root || t.prison62,
      evmortify: t.mort62,
      evtear: t.tear62,
      acTeleport: !move || d === enemyRange(e),
      acPull: d === 1,
      acPush: d > 3,
      acSwap: !swap || !move || swap.root || anchored38(swap) || evImmobile(swap),
      acEmbed: !t.embedded62,
      acVamp: d > enemyMove(e) + 1,
      acSlow: t.debt62,
      acGravity: t.gravity62,
      enSuper: e.super62,
      enImprove: (e.improve62 || 0) >= 3,
      enBlunt: e.blunt62,
      enCrit: e.precise62,
      enEdge: e.edge62,
      enFocus: e.focus62,
      enSkate: !move || d === 1,
      enHeavy: k === 'enHeavy' && (t.heavy62 || !t.cls || getStats(t).actions < 2),
      enHarpoon: t.lock62,
      enDismantle: !t.armorDur || t.break62,
      enContact: r.mine,
      enProximity: r.mine,
      turret: !cell || state.enemies.some(u => u.id === e.station62 && alive(u)),
      enFlare: t.flare62,
      enGrenade: r.grenade,
      baExecute: k === 'baExecute' && (!t.cls || 2 * t.hp >= getStats(t).hp),
      intervene: front === e || !move,
      prepare: d > 2,
      charge: !move || d <= 1 || d > enemyMove(e) + 1 + trait62(e, 'Ímpetu') * 2,
      separate: !move,
      berserk: d > 1,
      baProvoke: t.taunt62,
      roar: t.taunt62,
      cry: e.war62,
      disarm: t.disarm62,
      knockdown: t.stunned62,
      baFury: d > (powered ? 4 : 2),
      shout: d > 3
    })[k]) return false;
    if (['evraise', 'turret'].includes(k) && state.enemies.length >= MAX_ENEMY_COUNT) return false;
    onCombatLabel?.(state, e, abilities[k][0]);
    e.fv -= cost;
    b.left -= actions;
    r.used.push(k);
    if (gratis) r.free = (r.free || 0) + 1;
    if (oncePerCombat.has(k) && !powered) r.spent.push(k);
    log(e.name + ' · ' + abilities[k][0] + ' (−' + cost + ' FV).');
    normTrigger(e, 0);
    spent57(e);
    if (!alive(e)) return true;
    const hit = (n, m = false) => hit62(e, t, n, false, m);
    const area = (c, n, power) => {
      for (const u of party62(e)) if (near62(c, u, n)) hit62(e, u, power, true);
    };
    const shield = u => { u.shield62 = 2 + trait62(e, 'Refuerzo de escudos'); };
    const shot = (u, n) => {
      if (!e.disarmed26) hit62(e, u, e.dmg - Math.floor(e.versatility53 / 3) + n);
    };
    const weapon = () => ({
      ammo: 3,
      power: (k === 'turret' ? 2 : bonus35(1)) +
        (throwItems[e.ammo52]?.bonus ?? throwItems[throwSkills.throwStone].bonus)
    });
    switch (k) {
      case 'evshield': shield(a); break;
      case 'evguard': hit(1, true); shield(e); break;
      case 'evHaven': e.haven62 = { x: e.x, y: e.y }; break;
      case 'evwall': state.walls.push({ x: wall.x, y: wall.y, ttl: 2 }); break;
      case 'evDivine': e.safe62 = true; break;
      case 'evAegis': all.forEach(shield); break;
      case 'evSleep': hurt.sleep62 = true; break;
      case 'evraise': {
        corpse.raised62 = true;
        const u = {
          id: 'eBone' + state.enemies.length, x: corpse.x, y: corpse.y, name: 'Esqueleto',
          hp: 3, max: 3, dmg: 2, agility: 0, range: 1, armor: 0, armorDur: 0, stun: 0, skeleton62: true
        };
        state.enemies.push(u);
        state.timeline51?.push({ id: u.id, ag: 0 });
        if (trait62(e, 'Osamenta')) {
          e.fv = Math.min(e.maxFV, e.fv + 1);
          if (rank === 2) b.left++;
        }
        break;
      }
      case 'evshock': if (hit(1, true)) t.res62 = 2 + trait62(e, 'Resonancia mejorada'); break;
      case 'evimpact': hit(2 + (t.res62 || 0), true); delete t.res62; break;
      case 'evchill': if (hit(2, true)) t.daze62 = 2; break;
      case 'evtear': if (hit(2, true)) t.tear62 = 2; break;
      case 'evprison': t.prison62 = 2; break;
      case 'evpath': e.ghost62 = true; dash62(e, t, e.archetype === 'hostigador' && d < 3, 1, true); break;
      case 'evcrystal': if (hit(2)) crystal62(t); break;
      case 'evGrowth': crystal62(t); t.growth62 = { id: e.id, left: 2 }; break;
      case 'evlance': hit(3 + (t.crystal62 || 0)); break;
      case 'evWither': t.wither62 = 2; break;
      case 'evmortify': t.mort62 = 2; break;
      case 'evmist':
      case 'evrupture':
        if (hit(k === 'evmist' ? 2 : 1)) {
          t.numb62 = (t.numb62 || 0) + (k === 'evmist' ? 1 : 2) + trait62(e, 'Potenciación espiritual');
        }
        break;
      case 'acPull': step62(t, e, false, 3); break;
      case 'acPush': step62(t, e, true, 3); break;
      case 'acGravity': t.gravity62 = 2; break;
      case 'acSlow': t.debt62 = 1; break;
      case 'acSwap': {
        const { x, y } = e;
        e.x = swap.x; e.y = swap.y;
        swap.x = x; swap.y = y;
        break;
      }
      case 'acDrain': recover61(e, Math.min(2, hit(2))); break;
      case 'acVoid': hit(3, true); break;
      case 'acTouch': if (hit(1, true)) t.debt62 = 1; break;
      case 'acVamp': e.vamp62 = 2; break;
      case 'acCollision': step62(t, e, true, 2); hit(4); break;
      case 'acHaste': a.haste62 = 1; break;
      case 'acTeleport': dash62(e, t, d < enemyRange(e), 3, true); break;
      case 'acEmbed': hit(3 * t.embedded62); delete t.embedded62; break;
      case 'acVolley': {
        const arr = party62(e).filter(u => near62(e, u, range));
        for (let i = 0; i < 3 && arr.length; i++) hit62(e, arr[i % arr.length], 1, true);
        break;
      }
      case 'acCollapse': area(t, 1, 3); break;
      case 'acDis': hit(3); break;
      case 'acZone': r.zone = { x: t.x, y: t.y, left: 2 }; break;
      case 'acSing': {
        const c = { x: t.x, y: t.y };
        area(c, 2, 4);
        for (const u of party62(e)) if (near62(u, c, 2)) step62(u, c, false, 1);
        break;
      }
      case 'acSheep': t.mute62 = 1; t.disarm62 = 1; break;
      case 'enHarpoon': hit(1, true); t.lock62 = e.id; break;
      case 'enHeavy': t.heavy62 = true; break;
      case 'enDismantle': t.break62 = 3; break;
      case 'enRepair': a.repair62 = { cap: Math.max(2, (a.armorDur || 0) + 1), armor: a.armor || 0 }; break;
      case 'enLife': a.max += 4; a.hp += 4; a.life62 = true; a.armorDur += trait62(e, 'Revestimiento'); break;
      case 'enWill': a.maxFV += 2; a.fv += 2; a.will62 = true; break;
      case 'enLight': a.light62 = true; break;
      case 'enAdapt': a.adapt62 = 1; a.max++; a.hp++; break;
      case 'enSuper': e.super62 = true; break;
      case 'enImprove': e.improve62 = (e.improve62 || 0) + 1; break;
      case 'enBlunt': e.blunt62 = true; break;
      case 'enEdge': e.edge62 = true; break;
      case 'enCrit': e.precise62 = true; break;
      case 'enFocus': e.focus62 = 1; break;
      case 'enSkate':
        if (trait62(e, 'Combustión')) {
          for (const u of party62(e)) {
            if (near62(u, e, rank === 3 ? 2 : 1)) u.burn62 = { n: Math.min(2, rank), left: rank === 3 ? 3 : 2 };
          }
        }
        dash62(e, t, false, 5);
        break;
      case 'enShoulder': a.device62 = weapon(); break;
      case 'turret': {
        const id = 'eGun' + state.enemies.length;
        state.enemies.push({
          ...cell, id, name: 'Torreta', stationary62: e.id, device62: weapon(),
          hp: 3, max: 3, agility: 0, armor: 0, armorDur: 0, dmg: 0, range: 4
        });
        e.station62 = id;
        break;
      }
      case 'enContact':
      case 'enProximity': {
        const c = reachable(t, 1).sort((x, y) => distance(x, e) - distance(y, e))[0] || cell || e;
        r.mine = {
          x: c.x, y: c.y,
          trigger: k === 'enContact' ? 0 : 1,
          radius: k === 'enContact' ? 0 : 1,
          power: 4
        };
        break;
      }
      case 'enGrenade':
        r.grenade = { x: t.x, y: t.y, radius: rank === 3 ? 2 : 1, power: 4, follow: rank ? t.id : null };
        if (rank >= 2) damage(t, rank - 1);
        break;
      case 'enFlare': for (const u of party62(e)) if (near62(u, t, 2)) u.flare62 = 2; break;
      case 'enMissile': area(t, 1, 4); break;
      case 'pulse':
      case 'enIntense':
      case 'enCharged':
        if (hit(k === 'pulse' ? 2 : k === 'enIntense' ? 4 : 6) && k === 'enCharged') t.debt62 = 1;
        if (k !== 'enCharged' && trait62(e, 'Disparo rápido') && (r.pulses = (r.pulses || 0) + 1) >= (rank === 1 ? 4 : 3)) {
          r.pulses = 0;
          hit62(e, party62(e).find(u => u !== t && near62(e, u, range)) || t, rank === 3 ? 4 : 2);
        }
        break;
      case 'baProvoke': t.taunt62 = e.id; break;
      case 'roar': for (const u of party62(e)) if (near62(e, u, range)) u.taunt62 = e.id; break;
      case 'intervene': dash62(e, front); e.protect62 = front.id; break;
      case 'prepare': r.preparedLast = r.turn; e.ready62 = true; break;
      case 'guardAura': e.aura62 = 2; break;
      case 'disarm': if (hit(0, true)) t.disarm62 = 1; break;
      case 'charge': dash62(e, t, false, 2 * trait62(e, 'Ímpetu')); if (near62(e, t, 1)) hit(1, true); break;
      case 'pummel': if (hit(1, true)) t.calm61 = true; break;
      case 'knockdown': if (hit(2, true)) t.stunned62 = 1; break;
      case 'lowKick': if (hit(3, true)) { t.debt62 = 1; t.mute62 = 1; } break;
      case 'baExecute': hit(5, true); break;
      case 'berserk': b.basic += 2; break;
      case 'adrenaline': b.left++; break;
      case 'headhunter': shot(t, 3); break;
      case 'maneuver': {
        shot(t, 1);
        const other = party62(e).find(u => u !== t && near62(u, t, 2));
        if (other) shot(other, 0);
        break;
      }
      case 'separate':
        dash62(e, t, true, 2);
        shot(t, trait62(e, 'Acrobacia') === 2 && r.skills.includes('headhunter') ? 3 : rank);
        break;
      case 'focusShot': shot(t, 3); e.fv = Math.min(e.maxFV, e.fv + 3); break;
      case 'heavyShot': shot(t, 8); break;
      case 'baShock': t.daze62 = 2; break;
      case 'shout': for (const u of party62(e)) if (near62(e, u, 3)) u.daze62 = 2; break;
      case 'baFury': area(e, powered ? 4 : 2, powered ? 6 : 3); if (powered) r.rage -= 5; break;
      case 'cry': for (const u of all) u.war62 = 2; break;
      case 'baHymn':
        for (const u of all) {
          u.fv = Math.min(u.maxFV, u.fv + 1);
          u.song62 = 1 + (trait62(e, 'Orquesta') ? (u === e || rank === 2 ? all.length - 1 : 0) : 0);
        }
        break;
      default: throw Error(k);
    }
    return true;
  }

  function plan62(e, t, b, pre = false) {
    if (e.enemyClass === 'conjurador') return plan63(e, t, b);
    const r = e.ai62;
    const d = distance(e, t);
    if (!alive(e) || !alive(t) || !r || spent57(e)) return false;
    const candidates = getSchoolActionCandidates(e, t, {
      pre,
      isChallenged: () => challenged(e),
      hasInjuredCloserAlly: () => foes62().some(
        a => a !== e && a.hp * 2 < a.max && distance(a,t) < d
      ),
      meleeOnly,
      distance,
      d
    });
    for (const k of candidates) {
      if (cast62(e, t, k, b)) {
        r.cursor = (r.skills.indexOf(k) + 1) % r.skills.length;
        return true;
      }
    }
    return false;
  }

  function opening62(e, t, b) {
    if (e.enemyClass === 'conjurador') return open63(e, t, b);
    if (e.ghost62 && distance(e, t) > 1) {
      dash62(e, t, false, 1, true);
      return;
    }
    const moved = plan62(e, t, b, true);
    const state = context.state;
    if (!alive(e) || !alive(t) || moved || e.stun || state.party.some(a => alive(a) && a.lock62 === e.id)) return;
    if (e.archetype === 'hostigador' && distance(e, t) < enemyRange(e) && !challenged(e)) dash62(e, t, true);
    else if (distance(e, t) > enemyRange(e)) dash62(e, t);
  }

  function end62(e) {
    if (trait62(e, 'Brazo acuático') && alive(e) && !e.disarmed26) {
      const u = party62(e).find(p => near62(e, p, 1));
      if (u) { log(e.name + ' · Brazo acuático.'); hit62(e, u, 1, false, true); }
    }
    if (!alive(e)) return;
    if (e.ai62?.zone && !--e.ai62.zone.left) delete e.ai62.zone;
    device62(e);
  }

  function open63(e, t, b) {
    e.focus63 = t.id;
    if (e.archetype === 'devastador' && distance(e, t) > 1 && cast63(e, t, 'surf', b)) return;
    if (e.archetype === 'hostigador' && distance(e, t) < 3 && !challenged(e)) dash62(e, t, true);
    else if (distance(e, t) > enemyRange(e)) dash62(e, t);
  }

  function plan63(e, t, b) {
    const r = e.ai62;
    for (const k of getSummonerActionCandidates(e, t)) {
      if (cast63(e, t, k, b)) {
        r.cursor = (r.skills.indexOf(k) + 1) % r.skills.length;
        return true;
      }
    }
    return false;
  }

  function cast63(e, t, k, b) {
    const state = context.state;
    const r = e.ai62;
    if (!alive(e) || !alive(t) || !r.skills.includes(k) || isUlt(k) || r.used.includes(k) || r.spent.includes(k) || e.sealed || normMax(e, 'normNull') || b.left < 1) return false;
    const cost = abilities[k][3] + normMax(e, 'normInterf');
    const d = distance(e, t);
    const range = enemyMove(e) + 2;
    const demons = child63(e, 'demon').length;
    if (e.fv < cost + demons + Number(k === 'summondemon')) return false;
    const melee = SUMMONER_MELEE_SKILLS.includes(k);
    const support = SUMMONER_SUPPORT_SKILLS.includes(k);
    if ((!support && (immune31(t) || d > (melee ? 1 : k === 'surf' ? 4 : k === 'quake' ? range - 1 : range))) || (support && challenged(e))) return false;
    const pet = state.enemies.filter(a => a.owner57 && alive(a) && !a.mutate63 && near62(e, a, range)).sort((a, b2) => b2.dmg - a.dmg)[0];
    const purge = SUMMONER_PURGE_FIELDS.find(x => t[x]);
    if (({
      eartharmor: e.rock63,
      hydrahead: child63(e, 'head').length >= 2,
      surf: d < 2 || e.root || anchored38(e) || evImmobile(e) || !reachable(e, 3).some(q => distance(q, t) < d),
      poisonblade: e.coated63,
      corrosive: !t.armorDur,
      parasite: t.parasite63 || !t.cls,
      neurotoxin: t.debt62,
      incinerate: !t.burn62,
      combustion: !t.burn62,
      purge: !purge,
      summondemon: demons >= Math.min(3, 1 + r.rank),
      unstablemutation: !pet,
      progressivecorruption: t.progress63 || !t.cls,
      corruption: !t.marks63 && r.skills.includes('curse') && !r.used.includes('curse'),
      vortex: d > range,
      airzone: r.zone
    })[k]) return false;
    if (['hydrahead', 'summondemon'].includes(k) && (!herbalCell61(e) || state.enemies.length >= MAX_ENEMY_COUNT)) return false;
    onCombatLabel?.(state, e, abilities[k][0]);
    e.fv -= cost;
    b.left--;
    r.used.push(k);
    if (['crush', 'quake'].includes(k)) r.spent.push(k);
    log(e.name + ' · ' + abilities[k][0] + ' (−' + cost + ' FV).');
    normTrigger(e, 0);
    if (!alive(e)) return true;
    const hit = (n, u = t, area = false) => hit62(e, u, n, area, melee);
    const group = (c, n) => party62(e).filter(u => near62(c, u, n));
    const fire = 1 + trait62(e, 'Ignición');
    switch (k) {
      case 'eartharmor': e.rock63 = 2; break;
      case 'stonehit': hit(2); break;
      case 'stomp': if (hit(2)) t.daze62 = 2; break;
      case 'crush': if (hit(5)) t.stunned62 = 1; break;
      case 'quake': for (const u of group(e, range - 1)) if (hit(3, u, true)) u.taunt62 = e.id; break;
      case 'waterlash': hit(3); break;
      case 'hydraulic': hit(2 + Math.min(2, t.armor || 0)); break;
      case 'surf': {
        const q = reachable(e, 3).sort((a, b2) => distance(a, t) - distance(b2, t))[0];
        if (q) enemyTravel(e, q);
        break;
      }
      case 'hydrahead': spawn63(e, 'head'); break;
      case 'geyser': r.spring = { x: t.x, y: t.y }; break;
      case 'windcut': for (const u of [t, ...group(t, 1).filter(u => u !== t).slice(0, 2)]) hit(2, u, true); break;
      case 'airblast': for (const u of group(t, 1)) if (hit(2, u, true)) u.daze62 = 2; break;
      case 'vortex': for (const u of group(e, range)) hit(2, u, true); break;
      case 'airzone': r.zone = { x: t.x, y: t.y, left: 3, wind: true }; break;
      case 'arrival': hit(2); break;
      case 'poisonblade': e.coated63 = true; break;
      case 'corrosive': wear62(t); wear62(t); break;
      case 'neurotoxin': if (hit(1)) t.debt62 = 1; break;
      case 'parasite': t.parasite63 = { id: e.id, left: 2 }; break;
      case 'arachbomb': for (const u of group(t, 1)) if (hit(2, u, true)) venom63(u, e); break;
      case 'fireball': if (hit(3)) burn63(t, fire); break;
      case 'immolate': burn63(t, fire + 1); break;
      case 'incinerate': if (hit(3 + t.burn62.n)) burn63(t, fire); break;
      case 'combustion': {
        const n = t.burn62.n * t.burn62.left;
        delete t.burn62;
        hit(2 + n);
        break;
      }
      case 'purge': delete t[purge]; break;
      case 'summondemon': spawn63(e, 'demon'); break;
      case 'curse': if (hit(1)) t.marks63 = (t.marks63 || 0) + 1; break;
      case 'progressivecorruption': t.progress63 = 2; break;
      case 'corruption': hit(2 + 2 * (t.marks63 || 0)); break;
      case 'unstablemutation': pet.hp += 2; pet.max += 2; pet.dmg += 2; pet.mutate63 = 3; break;
      default: throw Error(k);
    }
    if (trait62(e, 'Corriente favorable') && alive(t) && alive(e) && !e.root && !evImmobile(e) && !anchored38(e)) {
      const q = reachable(e, r.rank).filter(a => distance(a, t) < d).sort((a, b2) => distance(a, t) - distance(b2, t))[0];
      if (q) enemyTravel(e, q);
    }
    return true;
  }

  function runEnemyTurns(enemies) {
    for (const enemy of enemies) {
      beginEnemyTargeting(enemy);
      const jawRoot = enemy.crocodileJawRoot === true;
      const rootBefore = enemy.root || 0;
      try {
        if (runEnemyTurn(enemy) === false) break;
      } finally {
        if (jawRoot) {
          // El efecto dura también durante las acciones posteriores al desplazamiento inicial.
          if (enemy.root > 0 && enemy.root >= rootBefore) enemy.root--;
          delete enemy.crocodileJawRoot;
        }
        endEnemyTargeting(enemy);
      }
    }
  }

  function runEnemyTurn(e) {
    const state = context.state;
    if (!alive(e) || e.plant61 || e.stationary62) return;
    onCombatActor?.(state, e, 'Turno enemigo');
    callBurrowRat(state, e, free, log);
    if (e.sleep62) delete e.sleep62;
    let budget33 = enemyBudget33(e) + (e.haste62 || 0);
    if (e.acSleepActions) {
      budget33 = Math.max(0, budget33 - e.acSleepActions);
      delete e.acSleepActions;
      if (!budget33) log(e.name + ' pierde sus acciones por Dormir.');
    }
    delete e.haste62;
    delete e.pulseDebt;
    normInitEnemy(e, state.stage);
    spent57(e);
    if (e.regen53) e.fv = Math.min(e.maxFV, e.fv + e.regen53);
    airEnemyTick(e, 'start');
    if (!alive(e)) return;
    start57(e);
    if (!alive(e)) return;
    if (!state.party.some(alive)) return false;
    let skip = e.ecoSkip || e.baKicked;
    delete e.ecoSkip;
    if (skip) {
      log(e.name + ' pierde su ataque por ' + (e.baKicked ? 'Patada' : 'Usurpación') + '.');
      delete e.evPossess;
      e.fury = false;
    }
    if (e.stun) {
      e.stun--;
      delete e.evPossess;
      log(e.name + ' pierde su turno por aturdimiento.');
      clawEnd(e);
      return;
    }
    if (!skip) budget33 = remove38(e, budget33);
    if (!budget33) {
      if (e.root && !e.crocodileJawRoot) e.root--;
      clawEnd(e);
      return;
    }
    const provoked = challenged(e);
    if (provoked) {
      delete e.evPossess;
      e.fury = false;
    }
    if (evPossessedTurn(e)) { clawEnd(e); return; }
    if (e.fury && !(distCount(e) >= 4 && !distBoss(e))) { furyTurn(e); clawEnd(e); return; }
    const choose = (inRange = false) => {
      const targets = [...state.party, ...state.fam].filter(unit =>
        alive(unit) && (!inRange || distance(e, unit) <= enemyRange(e)));
      const prefer = regionalTargetPreference(e, targets, { enemies: state.enemies, alive, distance, enemyRange }) ?? prefer63;
      return chooseEnemyTarget(e, selectEnemyTargets(e, targets, {
        prefer, priority: priority61, distance
      }));
    };
    let strategicTarget = choose();
    let t = strategicTarget;
    if (!t) { clawEnd(e); return; }
    const rad = e.rad61 && !skip && !(distCount(e) >= 4 && !distBoss(e));
    const ai = e.ai62 && !skip && !(distCount(e) >= 4 && !distBoss(e)) && !t.id.startsWith('e');
    const b = { left: budget33, basic: 0 };
    if (ai) opening62(e, t, b);
    else if (rad) {
      radiance61(e, t, true);
      if (alive(e) && !e.root && !evImmobile(e) && distance(e, t) > 1 && distance(e, t) <= enemyMove(e) + 1 && e.archetype === 'centinela' && !immune31(t) && cast61(e, 'vine', t)) {
        budget33--;
      }
      move61(e, t);
    } else if ((distance(e, t) > enemyRange(e) ||
        !provoked && wantsDistance(e, distance(e, t), enemyRange(e))) && !e.root && !evImmobile(e)) {
      const r = regionalMoveCell(e, t, reachable(e, enemyMove(e)), {
        distance, free, range: enemyRange(e), enemies: state.enemies, alive, provoked
      });
      if (r) {
        if (e.acGravity) e.acGravity.travel = r.d;
        enemyTravel(e, r);
      }
    }
    if (e.root && !e.crocodileJawRoot) e.root--;
    if (e.stun) { e.stun--; clawEnd(e); return; }
    if (!ai) b.left = budget33;
    while (alive(e) && (b.left > 0 || b.basic > 0)) {
      const forced = interceptedTarget(e);
      if (!alive(strategicTarget)) strategicTarget = choose(!ai && !rad);
      t = forced && alive(forced) && !forced.burrow && !immune31(forced) &&
          (ai || rad || distance(e, forced) <= enemyRange(e)) ? forced : strategicTarget;
      if (!t || !alive(t)) break;
      if (ai && b.left > 0 && plan62(e, t, b)) continue;
      if (b.left > 0) b.left--;
      else { b.basic--; if (distance(e, t) !== 1) break; }
      if (rad && alive(e) && radiance61(e, t)) continue;
      if (alive(e) && !skip && distance(e, t) <= enemyRange(e) && !(distCount(e) >= 4 && !distBoss(e))) {
        const magic = !e.foeKind && !e.rad61 && !e.ai62 && !e.skeleton62 && normEnemyCast(e);
        onCombatLabel?.(state, e, magic ? 'Ataque mágico' : 'Ataque básico');
        if (e.disarmed26 && !magic) {
          log(e.name + ' no puede atacar por Desarmar.');
          break;
        }
        if (!alive(e)) break;
        const [recipient, armorBonus] = interceptAttack(territoryIntercept(t), e);
        if (recipient.baReady) {
          preparedCounter(recipient, e);
          if (e.cjCurse) { e.corrupt = 0; e.cjCurse = false; }
          else if (e.corrupt) e.corrupt--;
          break;
        }
        setAttackShieldOwner(recipient.evShield?.owner);
        const technique = prepareFoeStrike(e, state.round);
        if (technique) log(e.name + ' · ' + technique.name + '.');
        const v = normEnemyDamage(
          e,
          recipient,
          Math.max(
            0,
            attack57(e, magic) + (technique?.damage || 0) +
            (magic ? Math.floor((e.cunning || 0) / 2) + (e.spell53 || 0) : 0) -
            (e.corrupt || 0) - calmValue(e) - enemyAirWeak(e) -
            (e.evChill?.damage || 0) - (magic ? e.acForceDebuff?.penalty || 0 : 0) - fearCut(e) - armorBonus
          ),
          magic
        );
        earthRetaliate(recipient, v);
        wildSpinesAttack(e, recipient, v);
        log(e.name + (magic && e.school57 ? ' · ' + e.school57 : '') + ' golpea a ' + recipient.name + ' por ' + v + '.');
        if (v > 0 && distance(e, recipient) === 1 && recipient.thorns) {
          const th = Object.values(recipient.thorns).reduce((a, b2) => a + b2, 0);
          if (th > 0) {
            const d = damage(e, th);
            log(e.name + ' recibe ' + d + ' daño de Espinas.');
          }
        }
        if (e.cjCurse) { e.corrupt = 0; e.cjCurse = false; }
        else if (e.corrupt) e.corrupt--;
        if (v > 0 && magic && recipient.id.startsWith('p') && alive(recipient) && !recipient.dodged && !evAnchor(recipient)) {
          recipient.root = 2;
          recipient.normRootMagic = true;
          log(recipient.name + ' queda inmovilizado.');
        }
        resolveFoeStrike(e, recipient, v, technique, { alive, log, timeline: state.timeline51, getStats });
        evOffense(e, recipient);
        setAttackShieldOwner(null);
      }
    }
    end62(e);
    clawEnd(e);
  }

  return {
    chooseBaseTarget,
    priority61,
    prefer63,
    move61,
    dash62,
    cast61,
    radiance61,
    cast62,
    plan62,
    opening62,
    end62,
    open63,
    plan63,
    cast63,
    runEnemyTurns
  };
}
