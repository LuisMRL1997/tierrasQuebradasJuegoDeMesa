// Jerarquía, paginación y atajos del menú de combate. No calcula reglas: ordena lo que ofrece el motor.
import { THROW_SKILLS } from '../data/throwables.mjs';
import { AMMO_SKILLS, ammoCount, ammoCountLabel, ammoPriority } from '../systems/ammunition.mjs';

export const PAGE_SIZE = 4;
const BASE_ACTIONS = new Set(['move', 'hit', 'rest', 'repair']);
const OFFENSIVE_TARGETS = new Set(['enemy', 'area']);
const FOOD = ['bread', 'conjbread', 'water', 'conjwater'];
const POTIONS = ['potion', 'conjpotion', 'incense', 'conjwill'];

export const MENU_TITLES = {
  '': 'Acciones',
  skills: 'Habilidades',
  'skills/favorites': 'Favoritas',
  'skills/offensive': 'Ofensivas',
  'skills/other': 'Otras',
  items: 'Consumibles',
  'items/food': 'Comida y agua',
  'items/potions': 'Pociones',
  'items/throwables': 'Armas arrojadizas'
};

export function favoriteSkills(skills, prefs = {}) {
  const chosen = (prefs.favorites || []).map(key => skills.find(skill => skill.key === key)).filter(Boolean);
  if (chosen.length) return chosen;
  const uses = prefs.uses || {};
  return [...skills].sort((a, b) => (uses[b.key] || 0) - (uses[a.key] || 0));
}

function unavailable(p, disabled) {
  if (!disabled) return '';
  return p.actions > 0 ? 'No disponible ahora' : 'Sin acciones disponibles';
}

// Las categorías declaradas mandan; sin ellas decide el tipo de objetivo de la habilidad.
function isOffensive(categories, target) {
  if (categories.some(category => category === 'offense' || category === 'initialOffense')) return true;
  if (categories.some(category => category !== 'ultimate')) return false;
  return OFFENSIVE_TARGETS.has(target);
}

// Las habilidades salen de los botones que la sesión ya habilita o deshabilita.
function learnedSkills(p, buttons, skillDef, categories = () => []) {
  return buttons.filter(button => button.skillKey && !BASE_ACTIONS.has(button.skillKey) && !button.item)
    .map(button => ({
      kind: 'skill',
      key: button.skillKey,
      title: button.title,
      meta: button.meta,
      cost: button.cost,
      disabled: button.disabled,
      reason: button.reason || unavailable(p, button.disabled),
      active: button.active,
      offensive: isOffensive(categories(button.skillKey), skillDef(button.skillKey)?.[1]),
      favorite: Boolean(p.combatPrefs?.favorites?.includes(button.skillKey))
    }));
}

export function quickSkills({ actor, buttons, skillDef, skillCategories }) {
  const skills = learnedSkills(actor, buttons, skillDef, skillCategories);
  const prefs = actor.combatPrefs;
  const preferred = favoriteSkills(skills, prefs);
  const habitual = favoriteSkills(skills, { uses: prefs?.uses });
  const ordered = [...preferred, ...habitual.filter(skill => !preferred.includes(skill))];
  // En móvil solo se ve el primer atajo: no desperdiciarlo si hay otra acción legal.
  return ordered.sort((a, b) => Number(a.disabled) - Number(b.disabled)).slice(0, 3);
}

function consumables(p, keys, { items, conjured, itemAllowed, itemEffect }) {
  return keys.flatMap(key => {
    const conj = Object.hasOwn(conjured, key);
    const count = conj ? p.conjured?.[key]?.length || 0 : p.inventory?.[key] || 0;
    const definition = conj ? conjured[key] : items[key];
    if (!definition || (conj && !count)) return [];
    const disabled = !itemAllowed(p, key, conj);
    const reason = !disabled ? '' : !count ? 'No te quedan' : p.actions > 0 ? 'No hace falta ahora' : 'Sin acciones';
    return [{ kind: conj ? 'conjItem' : 'item', key, title: `${definition.name} ×${count}`,
      meta: itemEffect(key, conj), disabled, reason }];
  });
}

function throwables(p, { skillDef, items, itemAllowed }) {
  const next = ammoPriority(p).find(skill => ammoCount(p, skill) > 0);
  const chosen = p.combatPrefs?.ammo || [];
  const ammo = ammoPriority(p, AMMO_SKILLS)
    .filter(skill => ammoCount(p, skill) > 0 || chosen.includes(skill))
    .map(skill => {
      const definition = skillDef(skill) || [THROW_SKILLS[skill]];
      return { kind: 'ammo', key: skill, title: `${definition[0]} ×${ammoCountLabel(ammoCount(p, skill))}`,
        meta: definition[4] || '', favorite: chosen.includes(skill), next: skill === next, disabled: false, reason: '' };
    });
  if (!(p.inventory?.gel > 0)) return ammo;
  const disabled = !itemAllowed(p, 'gel', false);
  return [...ammo, { kind: 'item', key: 'gel', title: `${items.gel.name} ×${p.inventory.gel}`,
    meta: 'Efecto especial: elige objetivo', disabled, reason: unavailable(p, disabled) }];
}

const folder = (path, title, icon, count) => ({ kind: 'folder', path, title, icon, disabled: false, meta: count });

export function menuEntries(path, { actor: p, buttons, ...catalog }) {
  const skills = learnedSkills(p, buttons, catalog.skillDef, catalog.skillCategories);
  switch (path) {
    case 'skills':
      return [
        folder('skills/favorites', 'Favoritas', '★', ''),
        folder('skills/offensive', 'Ofensivas', '⚔', `${skills.filter(skill => skill.offensive).length}`),
        folder('skills/other', 'Otras', '✦', `${skills.filter(skill => !skill.offensive).length}`)
      ];
    case 'skills/favorites': return favoriteSkills(skills, p.combatPrefs);
    case 'skills/offensive': return skills.filter(skill => skill.offensive);
    case 'skills/other': return skills.filter(skill => !skill.offensive);
    case 'items':
      return [
        folder('items/food', 'Comida y agua', '🍞', ''),
        folder('items/potions', 'Pociones', '🧪', ''),
        folder('items/throwables', 'Armas arrojadizas', '🗡', '')
      ];
    case 'items/food': return consumables(p, FOOD, catalog);
    case 'items/potions': return consumables(p, POTIONS, catalog);
    case 'items/throwables': return throwables(p, catalog);
    default: return rootEntries(p, buttons);
  }
}

function rootEntries(p, buttons) {
  const direct = (key, title, icon, idleReason) => {
    const button = buttons.find(item => item.skillKey === key);
    const disabled = !button || button.disabled;
    return { kind: 'skill', key, title, icon, disabled, meta: '',
      reason: !disabled ? '' : p.actions > 0 ? idleReason : 'Sin acciones' };
  };
  return [
    folder('skills', 'Habilidades', '✨', ''),
    folder('items', 'Consumibles', '🎒', ''),
    direct('rest', 'Descansar', '💤', 'No disponible ahora'),
    direct('repair', 'Reparar armadura', '🔧', 'Armadura intacta')
  ];
}

export function paginate(entries, page) {
  const pages = Math.max(1, Math.ceil(entries.length / PAGE_SIZE));
  const current = Math.max(0, Math.min(page, pages - 1));
  return { page: current, pages, visible: entries.slice(current * PAGE_SIZE, (current + 1) * PAGE_SIZE) };
}

const TEXT_INPUTS = new Set(['text', 'search', 'number', 'password', 'email', 'url', 'tel']);

// Acciones semánticas: otros dispositivos de entrada pueden producir las mismas.
export function keyIntent(event) {
  if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return null;
  const target = event.target;
  const tag = target?.tagName;
  if (target?.isContentEditable || tag === 'TEXTAREA' || tag === 'SELECT' ||
    (tag === 'INPUT' && TEXT_INPUTS.has(target.type))) return null;
  const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
  if (/^[1-4]$/.test(key)) return { type: 'option', slot: Number(key) - 1 };
  if (key === 'a' || key === 'ArrowLeft') return { type: 'page', delta: -1 };
  if (key === 'd' || key === 'ArrowRight') return { type: 'page', delta: 1 };
  if (key === 'f') return { type: 'favorite' };
  if (key === 'Escape') return { type: 'cancel' };
  return null;
}
