// Condiciones declarativas sobre la build de un personaje.
const listIncludes = (list, value) => list.includes(value);

// Cada clave de condición es un predicado independiente: añadir una nueva no toca las demás.
const PREDICATES = {
  skill: (value, player, build, condition) => build.rank(player, value) >= (condition.minRank ?? 1),
  talent: (value, player) => (player.talents ?? []).includes(value),
  category: (value, player, build, condition) => build.countCategory(player, value) >= (condition.count ?? 1),
  attribute: (value, player, build, condition) => {
    const points = build.attribute(player, value);
    return points >= (condition.min ?? 0) && points <= (condition.max ?? Infinity);
  },
  weapon: (value, player) => listIncludes(value, player.weapon),
  weaponFamily: (value, player, build) => listIncludes(value, build.weaponFamily(player.weapon)),
  weaponHands: (value, player, build) => build.weaponHands(player.weapon) === value,
  armor: (value, player) => listIncludes(value, player.gear?.armor),
  offhand: (value, player) => listIncludes(value, player.offhand ?? 'none'),
  // El equipo guarda instancias del inventario; la condición nombra claves del catálogo.
  relic: (value, player, build) => {
    const equipped = build.relicKeys?.(player) ?? player.gear?.relics ?? [];
    return value.some(key => equipped.includes(key));
  },
  all: (value, player, build) => value.every(item => matchesCondition(item, player, build)),
  any: (value, player, build) => value.some(item => matchesCondition(item, player, build)),
  not: (value, player, build) => !matchesCondition(value, player, build)
};

const MODIFIERS = { skill: ['minRank'], category: ['count'], attribute: ['min', 'max'] };

function predicateOf(condition) {
  return Object.keys(condition).find(key => Object.hasOwn(PREDICATES, key));
}

export function matchesCondition(condition, player, build) {
  const kind = predicateOf(condition);
  return !!kind && PREDICATES[kind](condition[kind], player, build, condition);
}

export function conditionErrors(condition, known, path) {
  if (!condition || typeof condition !== 'object' || Array.isArray(condition)) return [`${path}: condición no válida`];
  const kinds = Object.keys(condition).filter(key => Object.hasOwn(PREDICATES, key));
  if (kinds.length !== 1) return [`${path}: se espera una sola clase de condición`];
  const [kind] = kinds;
  const value = condition[kind];
  const unknown = Object.keys(condition).filter(key => key !== kind && !MODIFIERS[kind]?.includes(key));
  const errors = unknown.map(key => `${path}: campo desconocido «${key}»`);
  if (kind === 'skill' && !known.skills(value)) errors.push(`${path}: habilidad desconocida «${value}»`);
  if (kind === 'talent' && !known.talents(value)) errors.push(`${path}: talento desconocido «${value}»`);
  if (kind === 'category' && !known.categories(value)) errors.push(`${path}: categoría desconocida «${value}»`);
  if (kind === 'attribute' && !Number.isInteger(value)) errors.push(`${path}: el atributo es un índice`);
  if (['weapon', 'weaponFamily', 'armor', 'offhand', 'relic'].includes(kind) && !Array.isArray(value)) {
    errors.push(`${path}: «${kind}» espera una lista`);
  }
  if (kind === 'all' || kind === 'any') {
    if (!Array.isArray(value) || !value.length) errors.push(`${path}: «${kind}» espera una lista`);
    else value.forEach((item, i) => errors.push(...conditionErrors(item, known, `${path}.${kind}[${i}]`)));
  }
  if (kind === 'not') errors.push(...conditionErrors(value, known, `${path}.not`));
  return errors;
}
