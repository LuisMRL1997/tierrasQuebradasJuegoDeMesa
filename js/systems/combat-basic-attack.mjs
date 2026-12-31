// Ataque normal contextual: golpe si el arma llega; si no, la mejor arrojadiza que alcance.
import { AMMO_SKILLS, ammoCount, ammoPriority } from './ammunition.mjs';
import { recordSkillUse } from './combat-preferences.mjs';
import { triggerSerpentDagger } from './serpent-dagger.mjs';

export function createBasicAttack(context) {
  let aimed = null;
  let aimedCell = null;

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
      aimed = context.at(x, y);
      aimedCell = { x, y };
      const attack = context.selected === 'move' ? attackSkill(context.current(), x, y) : null;
      if (attack) context.selected = attack;
      const result = delegate(x, y, ...args);
      aimed = null;
      aimedCell = null;
      if (attack && context.selected === attack) {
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
      if (result !== false) {
        const offensive = key === 'hit' || AMMO_SKILLS.includes(key) || !!aimed?.id?.startsWith('e');
        triggerSerpentDagger(p, { offensive, skill: learned }, {
          state: context.state, distance: context.distance, log: context.log,
          // La casilla elegida queda para lo que la habilidad vaya a colocar.
          free: (x, y) => !(aimedCell?.x === x && aimedCell.y === y) && context.free(x, y)
        });
      }
      return result;
    };
  }

  return { attackSkill, actLayer, spendLayer };
}
