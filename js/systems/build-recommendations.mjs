// Clasifica habilidades y talentos según la build. Solo aconseja: nunca decide si se pueden adquirir.
import { BUILD_CATEGORIES, BUILD_STATUSES } from '../data/progression-categories.mjs';
import { matchesCondition } from './build-conditions.mjs';
import { isDiscarded } from './build-discards.mjs';

const STATUS_ORDER = Object.keys(BUILD_STATUSES);
// Las relaciones mutuas valen aunque solo una de las dos partes las declare.
const MUTUAL = ['synergies', 'incompatibleWith'];

export function createBuildRecommendations({ rules, rank, attribute, weaponFamily, weaponHands,
  maxRank, prerequisite, nameOf, relicKeys, requiredLevel = rules.requiredLevel, initialRequirement = () => false, conflict = () => undefined }) {
  const owns = (player, kind, key) =>
    kind === 'skill' ? rank(player, key) > 0 : (player.talents ?? []).includes(key);
  const build = {
    rank, attribute, weaponFamily, weaponHands, relicKeys,
    countCategory: (player, category) => ['skill', 'talent'].reduce((total, kind) =>
      total + rules.keys(kind).filter(key =>
        rules.categories(kind, key).includes(category) && owns(player, kind, key)).length, 0)
  };

  function describe(condition) {
    for (const kind of ['skill', 'talent']) {
      if (condition[kind]) return nameOf(kind, condition[kind]);
    }
    if (condition.category) return `categoría ${BUILD_CATEGORIES[condition.category]}`;
    return 'tu atributo o equipo actual';
  }

  // Indexar una vez por instancia: conservar el orden original y las condiciones dinámicas.
  const reverse = new Map(MUTUAL.map(relation => [relation, { skill: new Map(), talent: new Map() }]));
  for (const otherKind of ['skill', 'talent']) {
    for (const other of rules.keys(otherKind)) {
      const entry = rules.entry(otherKind, other);
      for (const relation of MUTUAL) {
        for (const rule of entry[relation] ?? []) {
          if (rule.when.minRank) continue;
          for (const kind of ['skill', 'talent']) {
            const key = rule.when[kind];
            if (key === undefined) continue;
            const index = reverse.get(relation)[kind];
            if (!index.has(key)) index.set(key, []);
            index.get(key).push({ when: { [otherKind]: other }, reason: rule.reason });
          }
        }
      }
    }
  }

  function mirrored(kind, key, relation) {
    return reverse.get(relation)[kind].get(key) ?? [];
  }

  function matching(player, kind, key, relation, fallback) {
    const declared = rules.entry(kind, key)[relation] ?? [];
    const all = MUTUAL.includes(relation) ? [...declared, ...mirrored(kind, key, relation)] : declared;
    return [...new Set(all.filter(rule => matchesCondition(rule.when, player, build))
      .map(rule => rule.reason ?? `${fallback} ${describe(rule.when)}.`))];
  }

  function requirements(player, kind, key) {
    const list = [];
    const next = kind === 'skill' ? rank(player, key) + 1 : 1;
    if (kind === 'skill' && next > maxRank(key)) return list;
    if (kind === 'talent' && owns(player, kind, key)) return list;
    const initial = initialRequirement(player,kind,key);
    if (initial) list.push(`Aprende primero una ${typeof initial==='string'?initial:'ofensiva inicial'}.`);
    const level = requiredLevel(kind, key, next);
    if ((player.level ?? 1) < level) list.push(`Requiere nivel ${level}.`);
    const needed = prerequisite(kind, key);
    if (needed && !owns(player, kind, needed)) list.push(`Requiere ${nameOf(kind, needed)}.`);
    const other = conflict(player, kind, key);
    if (other) list.push(`Ya tienes otra habilidad definitiva: ${other}.`);
    return list;
  }

  function evaluate(player, kind, key) {
    const affinity = rules.entry(kind, key).affinity ?? [];
    const affinities = matching(player, kind, key, 'affinity', 'Afín a');
    const found = [
      ['obsolete', matching(player, kind, key, 'obsoletedBy', 'Queda obsoleto por')],
      ['notRecommended', [
        ...matching(player, kind, key, 'incompatibleWith', 'Incompatible con'),
        ...matching(player, kind, key, 'redundantWith', 'Redundante con')
      ]],
      ['lowCompat', affinity.length && !affinities.length
        ? affinity.map(rule => rule.reason ? `No se cumple: ${rule.reason}` : `No encaja con ${describe(rule.when)}.`)
        : []],
      ['recommended', [...matching(player, kind, key, 'synergies', 'Sinergia con'), ...affinities]]
    ].filter(([, reasons]) => reasons.length);
    const discarded = isDiscarded(player, kind, key);
    if (discarded) found.unshift(['discarded', ['Lo has descartado. Sigue disponible si cumples sus requisitos.']]);
    return {
      status: found[0]?.[0] ?? 'neutral',
      reasons: found.flatMap(([, reasons]) => reasons),
      categories: rules.categories(kind, key),
      requirements: requirements(player, kind, key),
      discarded
    };
  }

  // Primero lo que cumple los requisitos; dentro de cada bloque, el consejo de build.
  // Los puntos disponibles no afectan al orden y los empates conservan el catálogo.
  const sort = (player, kind, keys) => keys
    .map(key => {
      const advice = evaluate(player, kind, key);
      return [key, Number(advice.requirements.length > 0), STATUS_ORDER.indexOf(advice.status)];
    })
    .sort((a, b) => a[1] - b[1] || a[2] - b[2])
    .map(([key]) => key);

  return Object.freeze({ evaluate, sort });
}
