// Preferencias de combate que cada héroe conserva en la partida.
import { AMMO_SKILLS } from './ammunition.mjs';

const MAX_KEYS = 200;
const isKey = key => typeof key === 'string' && /^[A-Za-z0-9_]{1,40}$/.test(key);
const isKeyList = list => Array.isArray(list) && list.length <= MAX_KEYS && list.every(isKey) &&
  new Set(list).size === list.length;

export function validCombatPreferences(value) {
  if (value === undefined) return true;
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  return Object.entries(value).every(([field, data]) => {
    if (field === 'confirm') return typeof data === 'boolean';
    if (field === 'favorites' || field === 'ammo') return isKeyList(data);
    if (field !== 'uses' || !data || typeof data !== 'object' || Array.isArray(data)) return false;
    return Object.entries(data).every(([key, count]) => isKey(key) && Number.isInteger(count) && count >= 0);
  });
}

export const confirmsActions = p => p?.combatPrefs?.confirm !== false;

function preferences(p) {
  p.combatPrefs ??= {};
  return p.combatPrefs;
}

export function recordSkillUse(p, key) {
  const uses = preferences(p).uses ??= {};
  uses[key] = (uses[key] || 0) + 1;
}

// Cambios pedidos por la interfaz. Devuelve false ante una orden que no se entiende.
export function changeCombatPreference(p, { op, value }) {
  if (op === 'confirm') {
    if (typeof value !== 'boolean') return false;
    preferences(p).confirm = value;
    return true;
  }
  if (!isKey(value)) return false;
  if (op === 'favorite') {
    const list = preferences(p).favorites ?? [];
    preferences(p).favorites = list.includes(value) ? list.filter(key => key !== value) : [...list, value];
    return true;
  }
  if (!AMMO_SKILLS.includes(value)) return false;
  const list = preferences(p).ammo ?? [];
  const index = list.indexOf(value);
  if (op === 'ammoFavorite') {
    preferences(p).ammo = index < 0 ? [...list, value] : list.filter(key => key !== value);
    return true;
  }
  if (op !== 'ammoUp' && op !== 'ammoDown') return false;
  const target = index + (op === 'ammoUp' ? -1 : 1);
  if (index < 0 || target < 0 || target >= list.length) return false;
  const next = [...list];
  [next[index], next[target]] = [next[target], next[index]];
  preferences(p).ammo = next;
  return true;
}
