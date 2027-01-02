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
    save: () => ({ charges, ...(imprint ? { imprint: { ...imprint } } : {}),
      boosts: Object.fromEntries([...boosts].map(([id, boost]) => [id, { ...boost }])) }),
    resource: () => ({ name: definition.name, value: charges, max: definition.cap }),
    prepare(skill) {
      if ((skill.resource ?? 0) > charges || ((skill.copy || skill.requiresImprint) && !imprint)) return;
      if (!skill.copy) return skill;
      const type = skill.type === 'beam' ? imprint.type : skill.type;
      return {
        ...skill, type, range: type === 'arc' ? Math.min(2.5, imprint.range) : imprint.range,
        angle: imprint.angle ?? 0.65, speed: imprint.speed ?? 18, damage: skill.damage + imprint.bonus
      };
    },
    imprint(target) {
      const { type, range, angle, speed } = target.pattern;
      imprint = { type, range, angle, speed, bonus: Math.floor(target.damage / 2) };
      gain(3);
    },
    cast(skill, time, id = skill.name ?? JSON.stringify(skill)) {
      charges -= skill.resource ?? 0;
      if (skill.type === 'boost') {
        const { guard, reflect, speed, empower } = skill;
        boosts.set(id, { guard, reflect, speed, empower, until: time + skill.duration });
      }
      if (cls === 'aruspice' && skill.type === 'heal') gain();
      if (cls === 'evocador' && ['barrier', 'boost'].includes(skill.type)) gain();
    },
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
