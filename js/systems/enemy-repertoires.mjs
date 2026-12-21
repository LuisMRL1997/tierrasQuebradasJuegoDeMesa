import { ENEMY_PROFILES, RADIANCE_POOLS, SUMMONER_PROFILES } from '../data/enemy-repertoires.mjs';
import { pick52 } from './enemy-stats.mjs';

// La reserva es local. Cada extracción, incluso la última, consume una tirada.
function draw(pool, level, random, { fixedFirst = false, radiance = false } = {}) {
  const skills = fixedFirst ? [pool.shift()] : [];
  while (pool.length && skills.length < Math.ceil(level / 3)) {
    const choices = radiance && !skills.includes('tiger') ? pool.filter(k => k !== 'scratch') : pool;
    const skill = pick52(choices, random);
    skills.push(skill);
    pool.splice(pool.indexOf(skill), 1);
  }
  return skills;
}

export function learnRadiance(e, random = Math.random) {
  if (!e.master57 || e.enemyClass !== 'aruspice' || e.rad61) return;
  const pool = RADIANCE_POOLS[e.archetype];
  if (!pool) return;
  const skills = draw([...pool], e.level, random, { radiance: true });
  if (e.archetype === 'hostigador') skills.push('knives61');
  e.rad61 = { skills, spent: [], used: [] };
}

function migrateRadiance(record, isUltimate) {
  for (const field of ['skills', 'spent', 'used']) {
    record[field] = record[field].filter(k => !isUltimate(k));
  }
  if (record.form === 'wolf') delete record.form;
  delete record.wolfTurns;
}

// Mantener la estructura histórica de ai62 y rad61 para los guardados.
export function learn(e, abilities, isUltimate, random = Math.random) {
  learnRadiance(e, random);
  const school = e.master57 && e.enemyClass === 'conjurador' && SUMMONER_PROFILES[e.archetype];
  if (!school && e.rad61) migrateRadiance(e.rad61, isUltimate);
  if (!e.master57) return;
  const profile = school || ENEMY_PROFILES[e.enemyClass]?.[e.archetype];
  if (!profile) return;
  const { talent, cap } = profile;
  const pool = school ? [...profile.skills] : profile.skills.filter(k => abilities[k] && !isUltimate(k));
  if (e.ai62) {
    e.ai62.skills = e.ai62.skills.filter(k => pool.includes(k));
    return;
  }

  const fixedFirst = Boolean(school) || pool.includes('pulse');
  const skills = draw(pool, e.level, random, { fixedFirst });
  const rank = Math.min(cap, Math.floor(e.level / 5));
  e.ai62 = { skills, talent, rank, used: [], spent: [] };
  if (!school) e.ai62.rage = 0;
  e.ai62.turn = 0;
  if (rank && talent === 'Firmamento') {
    e.maxFV += rank;
    e.fv += rank;
  }
  if (rank && talent === 'Aparición') e.ghost62 = true;
}
