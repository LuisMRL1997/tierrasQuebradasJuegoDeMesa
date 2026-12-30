// Ataque normal contextual: golpe si el arma llega; si no, la mejor arrojadiza que alcance.
import { AMMO_SKILLS, ammoCount, ammoPriority } from './ammunition.mjs';
import { recordSkillUse } from './combat-preferences.mjs';

export function createBasicAttack(context) {
  function attackSkill(p, x, y) {
    const target = context.at(x, y);
    if (!p || !target?.id.startsWith('e') || !context.alive(target)) return null;
    if (context.valid(p, 'hit', x, y)) return context.canUseSkill(p, 'hit') ? 'hit' : null;
    return ammoPriority(p, AMMO_SKILLS).find(skill =>
      ammoCount(p, skill) > 0 && context.canUseSkill(p, skill) && context.valid(p, skill, x, y)) ?? null;
  }

  // Con «mover» seleccionado, pulsar un enemigo ataca con lo que corresponda.
  function actLayer(delegate) {
    return (x, y, ...args) => {
      const attack = context.selected === 'move' ? attackSkill(context.current(), x, y) : null;
      if (!attack) return delegate(x, y, ...args);
      context.selected = attack;
      const result = delegate(x, y, ...args);
      if (context.selected === attack) {
        context.selected = 'move';
        context.render();
      }
      return result;
    };
  }

  // Solo cuenta lo que llega a pagarse: elegir o cancelar una habilidad no la usa.
  function spendLayer(delegate) {
    return (p, key, ...args) => {
      const learned = context.rank(p, key) > 0;
      const result = delegate(p, key, ...args);
      if (learned) recordSkillUse(p, key);
      return result;
    };
  }

  return { attackSkill, actLayer, spendLayer };
}
