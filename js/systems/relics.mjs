import { closeRelicLoot } from '../campaign/spoils.mjs';
import { specializationAttributeBonus } from './baryon-affinity.mjs';
import { REL, RELIC_CATALOG } from '../data/relics.mjs';

export function isStoreRelic(key, catalog = RELIC_CATALOG) {
  return !!catalog[key]?.store;
}

export function relicRecord(inventory, uid) {
  return (inventory || []).find(r => r.id === uid) || null;
}

export function relicKey(value, inventory, catalog = REL) {
  const record = relicRecord(inventory, value);
  return record?.key || (Object.hasOwn(catalog, value) ? value : null);
}

export function relicDefinition(value, inventory, catalog = REL) {
  const key = relicKey(value, inventory, catalog);
  return key ? catalog[key] : null;
}

export function equippedRelicDefs(p, inventory, catalog = REL) {
  return (p?.gear?.relics || []).map(value => relicDefinition(value, inventory, catalog)).filter(Boolean);
}

export function equippedRelicKeys(p, inventory, catalog = REL) {
  return (p?.gear?.relics || []).map(value => relicKey(value, inventory, catalog)).filter(Boolean);
}

// Compatibilidad de importación: solo presupuestos que existían antes del rebalance.
export function legacyRewardGearBudget(p, inventory) {
  const keys = new Set(equippedRelicKeys(p, inventory));
  return {
    strength: 2 * Number(keys.has('colossusGauntlet')) + Number(keys.has('raiderClaw')) + Number(keys.has('veteranInsignia')),
    wisdom: 2 * Number(keys.has('foresightCrystal'))
  };
}

export function hasRelic(p, key, inventory, catalog = REL) {
  return equippedRelicKeys(p, inventory, catalog).includes(key);
}

export function relicOwner(party, uid) {
  return (party || []).find(p => (p.gear?.relics || []).includes(uid)) || null;
}

export function nextRelicId(state) {
  state.nextRelicId = Math.max(1, Number.isInteger(state.nextRelicId) ? state.nextRelicId : 1);
  return 'relic-' + state.nextRelicId++;
}

export function addRelic(state, key, catalog = REL) {
  if (!state || !Object.hasOwn(catalog, key) || key === 'none') return null;
  const item = { id: nextRelicId(state), key };
  state.relicInventory.push(item);
  return item;
}

export function relicCapacity(p, { traitAttribute = () => 0, partyAura = () => 0 } = {}) {
  const strength = (p?.attrs?.[0] || 0) + (p?.bookAttrs?.[0] || 0) + traitAttribute(p, 0) + partyAura(p, 0, true) + specializationAttributeBonus(p, 0);
  return 2 + Math.floor(strength / 4);
}

export function relicAttributeBonus(defs, i) {
  return (defs || []).reduce((sum, r) => {
    const value = r?.attrs?.[i];
    return sum + (Number.isInteger(value) ? Math.max(0, value) : 0);
  }, 0);
}

export function relicGeneralBonus(defs, hp, maxHp) {
  return (defs || []).reduce((sum, r) => sum + (r.lowHealthGeneral && hp < maxHp * .25 ? r.lowHealthGeneral : 0), 0);
}

export function relicWeaponDamageBonus(defs) {
  return (defs || []).reduce((sum, r) => sum + (r.weaponDamage || 0), 0);
}

export function relicAbilityRangeBonus(defs) {
  return (defs || []).reduce((sum, r) => sum + (r.abilityRange || 0), 0);
}

export function relicThrowRangeBonus(defs) {
  return (defs || []).reduce((sum, r) => sum + (r.throwRange || 0), 0);
}

export function relicStartingAmmoBonus(defs, ammoKey) {
  return ammoKey === 'knife' && (defs || []).some(r => r.effect === 'hunterQuiver') ? 2 : 0;
}

export function relicGoldBonusCount(defs) {
  return (defs || []).filter(r => r.gold).length;
}

export function relicStatBonuses(defs, { hp, maxHp } = {}) {
  const bonuses = {
    maxFV: 0,
    move: 0,
    durability: 0,
    crit: 0,
    general: relicGeneralBonus(defs, hp, maxHp)
  };
  for (const r of defs || []) {
    if (!r) continue;
    bonuses.maxFV += r.maxFV || 0;
    bonuses.move += r.move || 0;
    bonuses.durability += r.durability || 0;
    bonuses.crit += r.crit || 0;
  }
  return bonuses;
}

export function relicRemovalBlock(relic, metrics = {}) {
  if (!relic) return 'La reliquia no está en el inventario.';
  const lostWisdom = relic.attrs?.[2] || 0;
  const remainingWisdom = metrics.wisdom - lostWisdom;
  const spent = metrics.wisdomUsed;
  if (spent > remainingWisdom) {
    return 'Libera ' + (spent - remainingWisdom) + ' punto(s) de habilidad antes de retirar esta reliquia.';
  }
  const lostStrength = relic.attrs?.[0] || 0;
  const remainingStrength = metrics.strengthTotal - lostStrength;
  const used = metrics.strengthUsed;
  if (used > remainingStrength) {
    return 'Necesitas ' + (used - remainingStrength) + ' punto(s) de Fuerza para mantener el equipamiento actual.';
  }
  return '';
}

export function relicRemovalBlockFor(state, p, uid, { catalog = REL, metrics }) {
  const item = relicRecord(state?.relicInventory, uid);
  const relic = item && catalog[item.key];
  if (!relic) return 'La reliquia no está en el inventario.';
  return relicRemovalBlock(relic, metrics(p));
}

export function equipRelic(state, p, uid, { phase = state?.phase, catalog = REL, capacity = () => 0, clamp = () => {} } = {}) {
  if (!p || !['camp', 'victory', 'won', 'lost'].includes(phase)) return false;
  const item = relicRecord(state?.relicInventory, uid);
  if (!item || relicOwner(state?.party, uid) || (item.owner && item.owner !== p.id)) return false;
  if ((p.gear?.relics || []).filter(v => v !== 'none').length >= capacity(p)) return false;
  if (equippedRelicKeys(p, state?.relicInventory, catalog).includes(item.key)) return false;
  p.gear.relics.push(uid);
  closeRelicLoot(state, uid, p.id);
  clamp(p);
  return true;
}

export function unequipRelic(state, p, uid, { phase = state?.phase, catalog = REL, metrics, clamp = () => {} } = {}) {
  if (!p || !['camp', 'victory', 'won', 'lost'].includes(phase) || !p.gear?.relics?.includes(uid)) {
    return { ok: false, message: '' };
  }
  const block = relicRemovalBlockFor(state, p, uid, { catalog, metrics });
  if (block) return { ok: false, message: block };
  p.gear.relics = p.gear.relics.filter(v => v !== uid);
  clamp(p);
  return { ok: true, message: '' };
}

export function ensureRelicInventory(x) {
  x.relicInventory = Array.isArray(x.relicInventory) ? x.relicInventory : [];
}

export function ensureNextRelicId(x) {
  if (!Number.isInteger(x.nextRelicId) || x.nextRelicId < 1) x.nextRelicId = 1;
}

export function initializePartyRelicState(p) {
  p.gear ??= { armor: 0, relics: [], weaponLevels: {}, armorLevels: {} };
  p.gear.relics = Array.isArray(p.gear.relics) ? p.gear.relics : [];
  p.relicBattle = p.relicBattle && typeof p.relicBattle === 'object' ? p.relicBattle : {};
  p.relicTurn = p.relicTurn && typeof p.relicTurn === 'object' ? p.relicTurn : {};
}

export function migrateLegacyRelics(x, catalog = REL) {
  if (x.progressionVersion) return;
  const owned = new Set();
  for (const p of x.party || []) {
    p.gear.relics = p.gear.relics.map(value => {
      if (value === 'none') return value;
      const key = relicKey(value, x.relicInventory, catalog);
      if (!key) return 'none';
      const item = x.relicInventory.find(r => r.id === value);
      if (item) {
        owned.add(item.key);
        return item.id;
      }
      const record = { id: nextRelicId(x), key };
      x.relicInventory.push(record);
      owned.add(key);
      return record.id;
    });
  }
  for (const key of x.stock?.relic || []) {
    if (key !== 'none' && Object.hasOwn(catalog, key) && !owned.has(key)) {
      const record = { id: nextRelicId(x), key };
      x.relicInventory.push(record);
      owned.add(key);
    }
  }
}

export function reconcileRelicInventory(x, catalog = REL) {
  const ids = new Set();
  for (const item of x.relicInventory) {
    if (!item || typeof item !== 'object' || !Object.hasOwn(catalog, item.key) || item.key === 'none' || typeof item.id !== 'string' || ids.has(item.id)) continue;
    ids.add(item.id);
    const match = /^relic-(\d+)$/.exec(item.id);
    if (match) x.nextRelicId = Math.max(x.nextRelicId, +match[1] + 1);
  }
  x.relicInventory = x.relicInventory.filter(r => r && ids.has(r.id));
  for (const p of x.party || []) {
    p.gear.relics = p.gear.relics.map(value =>
      relicRecord(x.relicInventory, value)?.id ||
      (Object.hasOwn(catalog, value) && value !== 'none'
        ? x.relicInventory.find(r => r.key === value && !x.party.some(q => q !== p && q.gear.relics.includes(r.id)))?.id
        : 'none')
    ).filter((v, i, a) => v === 'none' || a.indexOf(v) === i);
  }
}

// Comprobar la identidad de cada copia antes de convertir sus ID a claves heredadas.
export function validateRelicInventory(state, catalog = REL) {
  if (!Array.isArray(state?.relicInventory) || !Array.isArray(state.party)) return false;
  const ids = new Set();
  for (const r of state.relicInventory) {
    if (typeof r?.id !== 'string' || !Object.hasOwn(catalog, r.key) ||
        r.key === 'none' || ids.has(r.id)) return false;
    ids.add(r.id);
  }
  const owners = new Set();
  for (const p of state.party) {
    if (!p || !Array.isArray(p.gear?.relics ?? [])) return false;
    for (const uid of p.gear?.relics ?? []) {
      if (uid === 'none') continue;
      if (!ids.has(uid) || owners.has(uid)) return false;
      owners.add(uid);
    }
  }
  return true;
}
