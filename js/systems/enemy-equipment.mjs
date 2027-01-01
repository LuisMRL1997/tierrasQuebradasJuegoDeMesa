import { UNIQUE_WEAPONS } from '../data/weapons.mjs';
import { WEAP, WREQ, LEGACY_WEAPON_COUNT } from '../data/weapons.mjs';
import { ENEMY_ARM as ARM, ARMOR_BUCKETS_55 } from '../data/armor.mjs';
import { OFFHAND } from '../data/offhands.mjs';
import { THROW_ITEMS } from '../data/throwables.mjs';
import { COSTS_55 } from '../data/equipment-progression.mjs';
import { ENEMY_AMMO, DUELIST_FAMILIES } from '../data/enemy-equipment.mjs';
import { pick52 } from './enemy-stats.mjs';

export function equipment52(e, rules, random = Math.random) {
  const { weaponClassOK, weaponFamily, offhandItem, scaleArm } = rules;
  const role = e.archetype;
  const dual = role === 'duelista';
  const tank = role === 'centinela';
  const heavy = role === 'devastador';
  const reserve = (tank || dual) && e.strength ? 1 : 0;

  const allowed = WEAP.slice(0,LEGACY_WEAPON_COUNT).map((_, i) => i).filter(i =>
    // Desbloquear la pistola al jugador no altera los repertorios enemigos.
    !UNIQUE_WEAPONS.has(i) &&
    (weaponFamily(i) !== 3 || e.enemyClass === 'encantador') &&
    (e.enemyClass !== 'encantador' || weaponFamily(i) === 3 || WEAP[i][2] === 1) &&
    weaponClassOK({ cls: e.enemyClass }, i) && WREQ[i] <= e.strength - reserve);

  const hand = i => WEAP[i][3];
  const close = i => WEAP[i][2] === 1;

  let pool = allowed.filter(i => {
    if (tank || dual) return close(i) && hand(i) === 1 && (!dual || DUELIST_FAMILIES.includes(weaponFamily(i)));
    if (heavy) return close(i) && hand(i) === 2;
    if (role === 'hostigador') return hand(i) === 1;
    if (role === 'zahori') return !close(i);
    if (role === 'auxiliar') return hand(i) === 1;
    return true;
  });

  if (!pool.length) pool = allowed.filter(i => close(i) && hand(i) === 1);

  const setups = []; let bestCost = -1;

  for (const weapon of pool) {
    const secondary = reserve ? Object.keys(OFFHAND).filter(k => k.startsWith(tank ? 'shield' : 'knife')) : ['none'];
    for (const offhand of secondary) {
      const spent = WREQ[weapon] + OFFHAND[offhand].req;
      if (spent > e.strength) continue;
      const budget = COSTS_55.findLast(c => c <= e.strength - spent);
      const cost = spent + budget;
      if (cost < bestCost) continue;
      if (cost > bestCost) { bestCost = cost; setups.length = 0 }
      for (const i of ARMOR_BUCKETS_55.get(budget)) {
        const kit = { weapon, offhand, gear: { armor: i } };
        const defense = ARM[i].armor * 2 + ARM[i].dur / 3 + (OFFHAND[offhand].block || 0);
        const offense = WEAP[weapon][1] + (OFFHAND[offhand].knifeBonus || 0);
        const score = cost * 2 + defense * (tank || role === 'auxiliar' ? 1 : 0.35) + offense * (heavy || dual ? 1.5 : 0.6);
        setups.push({ kit, score });
      }
    }
  }

  setups.sort((a, b) => b.score - a.score);
  const chosen = pick52(setups.slice(0, Math.max(1, Math.ceil(setups.length / 4))), random);
  Object.assign(e, chosen.kit);

  const armor = ARM[e.gear.armor];
  e.armor = armor.armor;
  e.armorDur = armor.dur ? armor.dur + Math.floor(e.agility / 5) : 0;

  if (role === 'mistico') e.range = WEAP[e.weapon][2];

  const melee = e.range === 1;
  const power = WEAP[e.weapon][1] + (offhandItem(e).knifeBonus || 0);

  if (role === 'hostigador') {
    e.ammo52 = pick52(ENEMY_AMMO.slice(0, 2 + Math.floor(e.strength / 2)), random);
  }

  // La corrección de Fuerza de la fase 2.4 se aplica antes de redondear a distancia.
  e.dmg = 1 + Math.floor((e.level - 1) / 2) +
    scaleArm(power + Math.floor(e.strength / 3), melee) + (THROW_ITEMS[e.ammo52]?.bonus || 0);
}

export function valid52(e, strengthUsed) {
  if (!e?.stats52) return true;
  const values = [e.strength, e.cunning, e.luck, e.critBonus52, e.progress44,
    e.critEvery44, e.maxActions, e.weapon, e.gear?.armor];
  if (!values.every(v => Number.isSafeInteger(v) && v >= 0)) return false;
  if (!WEAP[e.weapon] || !ARM[e.gear.armor] || !Object.hasOwn(OFFHAND, e.offhand) ||
      (e.ammo52 && !Object.hasOwn(THROW_ITEMS, e.ammo52))) return false;
  const used = strengthUsed(e);
  const spare = e.gear.medallion56;
  return used <= e.strength &&
    (spare === undefined || (Number.isSafeInteger(spare) && spare > 0 && used + spare === e.strength)) &&
    e.maxActions >= 1 && e.maxActions <= 40 && e.critEvery44 > 0;
}
