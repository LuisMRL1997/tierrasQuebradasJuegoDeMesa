import { isValidAppearance, sanitizeAppearance } from '../characters3d/appearance-contract.mjs';
import { KITS } from './kits.mjs';
import { defaultLoadout, SESSION_ATTRIBUTES, validStartingEquipment, validateLoadout } from './loadout.mjs';

export const ATTRIBUTE_LABELS = {
  aguante: 'Aguante', espiritu: 'Espíritu', pericia: 'Pericia', agilidad: 'Agilidad',
  suerte: 'Suerte', fuerza: 'Fuerza', intelecto: 'Intelecto', astucia: 'Astucia',
  versatilidad: 'Versatilidad', maestria: 'Maestría'
};
export const ATTRIBUTE_BUDGET = Object.values(SESSION_ATTRIBUTES).reduce((total, value) => total + value, 0);
export const ATTRIBUTE_MAX = 10;

export function validCharacter(character) {
  if (!character || typeof character.name !== 'string' || !character.name.trim()
      || character.name !== character.name.trim() || character.name.length > 32
      || !Object.hasOwn(KITS, character.cls) || !character.appearance || !isValidAppearance(character.appearance)) return false;
  const stats = character.attributes;
  const keys = Object.keys(ATTRIBUTE_LABELS);
  const { equipment, cls } = character;
  return Boolean(stats && Object.keys(stats).length === keys.length && keys.every(key =>
    Object.hasOwn(stats, key) && Number.isInteger(stats[key]) && stats[key] >= 0 && stats[key] <= ATTRIBUTE_MAX)
    && Object.values(stats).reduce((total, value) => total + value, 0) === ATTRIBUTE_BUDGET
    && (equipment === undefined || (validStartingEquipment(equipment)
      && !validateLoadout({ ...defaultLoadout(cls, stats, KITS[cls].skills), ...equipment }, cls, stats, KITS[cls].skills))));
}

export function createCharacter({ name, cls, attributes, appearance, equipment }) {
  const hero = { name: name.trim(), cls, attributes: { ...attributes }, appearance: sanitizeAppearance(appearance, cls),
    ...(equipment === undefined ? {} : { equipment: { ...equipment } }) };
  if (!validCharacter(hero)) throw new Error('Elige un nombre y reparte todos los puntos antes de entrar en Cazal.');
  return hero;
}
