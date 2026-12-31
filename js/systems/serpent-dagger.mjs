// Los dos efectos de la Daga de la serpiente, con recargas independientes contadas en rondas.
import { SERPENT_DAGGER_ID } from '../data/weapons.mjs';
import { REGION_FOES } from '../data/region-foes.mjs';

const CRITICAL_RELOAD = 2;
const SNAKE_RELOAD = 5;

function summonSnake(owner, { state, free, distance, log }) {
  const cells = [];
  for (let x = 0; x < 10; x++) {
    for (let y = 0; y < 10; y++) {
      if (free(x, y)) cells.push({ x, y });
    }
  }
  const cell = cells.sort((a, b) => distance(owner, a) - distance(owner, b))[0];
  if (!cell) return false;
  const { hp, dmg } = REGION_FOES.serpent;
  state.fam.push({ ...cell, id: 'fSnake' + owner.id + '-' + state.round, owner: owner.id, name: 'Serpiente aliada', foeKind: 'serpent', icon: '🐍', hp, max: hp, dmg, armor: 0, venomous: true });
  log(owner.name + ' invoca una serpiente aliada.');
  return true;
}

export function triggerSerpentDagger(wielder, { offensive, skill }, context) {
  const { state, log } = context;
  if (wielder.weapon !== SERPENT_DAGGER_ID || state?.phase !== 'battle') return;
  if (offensive && state.round >= (wielder.daggerCritRound ?? 0)) {
    wielder.attacks = (wielder.attacks || 0) + 1;
    wielder.daggerCritRound = state.round + CRITICAL_RELOAD;
    log(wielder.name + ' · la daga acelera el siguiente crítico.');
  }
  if (skill && state.round >= (wielder.daggerSnakeRound ?? 0) && summonSnake(wielder, context)) {
    wielder.daggerSnakeRound = state.round + SNAKE_RELOAD;
  }
}
