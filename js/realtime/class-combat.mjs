const resources = {
  arcanista: { name: 'Taquiones', cap: 5 },
  aruspice: { name: 'Virtud', cap: 3 },
  conjurador: { name: 'Bariones', cap: 5 },
  evocador: { name: 'Éter', cap: 4 },
  barbaro: { name: 'Ira', cap: 4 },
  encantador: { name: 'Sobremarcha', cap: 4 },
  mistico: { name: 'Eco', cap: 3 }
};

export function createClassCombat(cls, saved = {}) {
  const definition = resources[cls] ?? resources.arcanista;
  let charges = Math.min(saved.charges ?? 0, definition.cap);
  let imprint = saved.imprint;
  let link = saved.link;
  const boosts = new Map(Object.entries(saved.boosts ?? {}));
  const gain = (value = 1) => { charges = Math.min(definition.cap, charges + value); };
  const active = (kind, time) => {
    let strongest;
    for (const [skill, boost] of boosts) {
      if (boost.until <= time) boosts.delete(skill);
      else if ((boost[kind] ?? 0) > (strongest?.[kind] ?? 0)) strongest = boost;
    }
    return strongest;
  };
  return {
    save: () => ({ charges, ...(imprint ? { imprint: { ...imprint } } : {}), ...(link ? { link: { ...link } } : {}),
      boosts: Object.fromEntries([...boosts].map(([id, boost]) => [id, { ...boost }])) }),
    resource: () => ({ name: definition.name, value: charges, max: definition.cap }),
    prepare(skill, time = 0) {
      if (link && link.until <= time) link = undefined;
      const copied = skill.enemyCopy ? imprint ?? link : link ?? imprint;
      if ((skill.resource ?? 0) > charges || (skill.requiresImprint && !imprint) || (skill.copy && !copied)) return;
      if (!skill.copy) return skill;
      const type = skill.type === 'beam' ? copied.type : skill.type;
      return {
        ...skill, type, range: type === 'arc' ? Math.min(2.5, copied.range) : copied.range,
        angle: copied.angle ?? 0.65, speed: copied.speed ?? 18, damage: skill.damage + copied.bonus
      };
    },
    imprint(target, until) {
      const { type, range, angle, speed } = target.pattern;
      const stored = { type, range, angle, speed, bonus: Math.floor(target.damage / 2) };
      if (until === undefined) imprint = stored;
      else link = { ...stored, until };
      gain(3);
    },
    cast(skill, time, id = skill.name ?? JSON.stringify(skill)) {
      charges -= skill.resource ?? 0;
      if (id === 'basic' || skill.thrownBonus !== undefined) link = undefined;
      if (skill.type === 'boost') {
        const { guard, reflect, speed, empower } = skill;
        boosts.set(id, { guard, reflect, speed, empower, until: time + skill.duration });
      }
      if (cls === 'aruspice' && skill.type === 'heal') gain();
      if (cls === 'evocador' && ['barrier', 'boost'].includes(skill.type)) gain();
    },
    breakLink() { link = undefined; },
    successfulHit(id, critical) {
      if (cls === 'arcanista' && id !== 'basic') gain(critical ? 2 : 1);
      if (cls === 'aruspice' && id === 'spiral') gain();
      if (cls === 'conjurador' && id !== 'basic') gain();
      if (cls === 'evocador' && ['viridian', 'evcrystal', 'evchill'].includes(id)) gain();
      if (cls === 'barbaro' && id === 'basic') gain();
      if (cls === 'encantador' && id === 'pulse') gain();
    },
    damageTaken() {
      if (cls === 'barbaro') gain();
    },
    summonBonus() {
      if (cls !== 'conjurador') return 0;
      return Math.floor(charges / 2);
    },
    guard: time => active('guard', time)?.guard ?? 0,
    reflect: time => active('reflect', time)?.reflect ?? 0,
    speed: time => active('speed', time)?.speed ?? 0,
    empowered(time) {
      let bonus = 0;
      for (const [skill, boost] of boosts) {
        if (boost.until <= time) {
          boosts.delete(skill);
        } else if (boost.empower) {
          bonus += boost.empower;
          delete boost.empower;
        }
      }
      return bonus;
    }
  };
}
