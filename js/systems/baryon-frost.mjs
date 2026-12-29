// Reglas de Barión: Frío, Enfriamiento, munición arrojadiza y control.
export const FROST_AMMO = [
  'throwStone',
  'throwKnife',
  'throwConj',
  'throwShuriken',
  'throwDisc',
  'throwTomahawk'
];

export const FROST_AMMO_SKILLS = ['frostshot', 'glacialbolt'];
export const FROST_CONE_RANGE = 3;

export function createBaryonFrost(context) {
  function frostAmmoCount(p, k) {
    return k === 'throwConj'
      ? (p.conjured?.conjknives?.length || 0)
      : (p.inventory?.[context.THROW_SKILLS[k]] || 0);
  }

  function frostAmmoOptions(p) {
    return FROST_AMMO.filter(k => frostAmmoCount(p, k) > 0);
  }

  function frostSelected(p) {
    return FROST_AMMO.includes(context.wildChoice) && frostAmmoCount(p, context.wildChoice) > 0
      ? context.wildChoice
      : null;
  }

  function frostAmmoConsume(p, k) {
    if (k === 'throwConj') p.conjured.conjknives.shift();
    else p.inventory[context.THROW_SKILLS[k]]--;
  }

  function frostChillApply(t, turns = 1) {
    if (!context.alive(t)) return false;
    t.frostChill = Math.max(t.frostChill || 0, turns);
    context.log(t.name + ' · Enfriamiento (−1 movimiento durante su próximo turno).');
    return true;
  }

  function frostConeEnemies(p, x, y) {
    const dx = x - p.x;
    const dy = y - p.y;
    if (!dx && !dy) return [];
    return context.state.enemies.filter(e => {
      if (!context.alive(e)) return false;
      const a = e.x - p.x;
      const b = e.y - p.y;
      const dot = a * dx + b * dy;
      return context.distance(p, e) <= FROST_CONE_RANGE && dot > 0 && Math.abs(a * dy - b * dx) <= dot;
    });
  }

  function frostShotPreview(p, k, a) {
    const base = context.ammoDamage(p, a, false) + (k === 'glacialbolt' ? 3 : 0);
    return base + context.skill58(p, k) + Math.max(0, context.rank(p, k) - 1) +
      (!context.echoMagic && context.hasTalent(p, 'power') ? 2 * context.echoRank(p, 'power') : 0) +
      (p.empower || 0) + (p.boost || 0);
  }

  const frostMoveLayer = delegate => e =>
    e?.frostChill > 0 ? Math.max(0, delegate(e) - 1) : delegate(e);

  const frostDescLayer = delegate => function(p, k, n = context.rank(p, k) || 1) {
    switch (k) {
      case 'frostshot':
        return `A distancia. Consume 1 munición arrojadiza (piedras, cuchillos u otras). Daño habitual de munición +${Math.max(0, n - 1)} (+ Astucia y Versatilidad). Aplica Enfriamiento (−1 movimiento, no acumula reducción). Repetible. Flavor: El zahorí recubre el proyectil de hielo conjurado mediante el Barión antes de lanzarlo.`;
      case 'icebow':
        return `Personal (alcance 0). Dura todo el encuentro: +1 daño de armas arrojadizas y +1 alcance en armas y habilidades con munición arrojadiza. No crea munición, no sustituye tu arma ni se acumula consigo mismo ni con la Pistola. Flavor: El zahorí conjura un arco de hielo capaz de impulsar sus proyectiles con mayor fuerza y precisión.`;
      case 'icecone':
        return `Cono de corto alcance (${FROST_CONE_RANGE} casillas) en la dirección elegida. ${n} daño reducido de área (+ Versatilidad y Astucia de área) y aplica Enfriamiento a todos los enemigos alcanzados. Sin munición. Una vez por turno. Flavor: El zahorí libera una ráfaga de aire extremadamente frío acompañado de cristales de hielo.`;
      case 'iceprison':
        return `A distancia (alcance ${context.abilityRange(p, 'iceprison', n)}). Congela los pies del objetivo e impide su desplazamiento durante su siguiente turno (no aturde). Una vez por turno. Flavor: El zahorí congela el terreno bajo los pies del enemigo, atrapándolo en una formación de hielo.`;
      case 'glacialbolt':
        return `A distancia. Consume 1 munición arrojadiza; solo contra enemigos con Enfriamiento activo. Daño de munición +${n + 2} (+ Astucia y Versatilidad). Contribuye el doble al progreso de crítico (sin duplicar daño crítico ni garantizarlo) y elimina Enfriamiento tras impactar. Una vez por turno. Flavor: El zahorí crea un proyectil cubierto por una densa formación de hielo que se fragmenta violentamente al impactar contra un enemigo previamente enfriado.`;
    }
    return delegate(p, k, n);
  };

  const frostDefLayer = delegate => function(p, k) {
    const d = delegate(p, k);
    if (!d) return d;
    if (FROST_AMMO_SKILLS.includes(k)) {
      const a = context.selected === k ? frostSelected(p) : null;
      const opts = frostAmmoOptions(p);
      const range = a
        ? context.ammoRange(p, a)
        : Math.max(0, ...opts.map(x => context.ammoRange(p, x)));
      const extra = a ? ' · ' + context.wildAmmoName(a) + ' · ' + frostShotPreview(p, k, a) + ' daño antes de protección' : '';
      return [d[0], d[1], range, d[3], context.skillDescription(p, k) + extra];
    }
    if (context.FROST_SKILLS.includes(k)) {
      return [d[0], d[1], d[2], d[3], context.skillDescription(p, k)];
    }
    return d;
  };

  const frostCanLayer = delegate => function(p, k) {
    if (k === 'frostshot' || context.FROST_SKILLS.includes(k)) {
      if (!context.personalUsable(p) || p.actions < 1 || p.cls !== 'conjurador' ||
          !context.hasTalent(p, 'frost') || !context.rank(p, k)) return false;
      if (k !== 'frostshot' && k !== 'icebow' && p.used?.[k]) return false;
      if (k === 'icebow' && p.frostBow) return false;
      if (FROST_AMMO_SKILLS.includes(k) && !frostAmmoOptions(p).length) return false;
      if (k === 'glacialbolt' && !context.state?.enemies?.some(e => context.alive(e) && e.frostChill > 0)) return false;
      return true;
    }
    return delegate(p, k);
  };

  const frostValidLayer = delegate => function(p, k, x, y) {
    if (FROST_AMMO_SKILLS.includes(k)) {
      const a = frostSelected(p);
      const t = context.at(x, y);
      if (!a || !context.canUseSkill(p, k) || !context.alive(t) || !t.id.startsWith('e')) return false;
      if (k === 'glacialbolt' && !(t.frostChill > 0)) return false;
      return context.distance(p, t) <= context.ammoRange(p, a);
    }
    if (k === 'icecone') {
      const d = context.distance(p, { x, y });
      return context.canUseSkill(p, k) && d > 0 && d <= FROST_CONE_RANGE &&
        !context.wall(x, y) && frostConeEnemies(p, x, y).length > 0;
    }
    return delegate(p, k, x, y);
  };

  const frostAdvancedLayer = delegate => function(p, k, t, x, y, st) {
    const n = Math.max(1, context.rank(p, k) || 1);
    if (k === 'frostshot') {
      const a = frostSelected(p);
      if (!a) return;
      const base = context.ammoDamage(p, a, false);
      frostAmmoConsume(p, a);
      const dealt = context.hurt(p, t, base);
      if (dealt > 0 && context.alive(t) && !t.dodged) frostChillApply(t, 1);
      return;
    }
    if (k === 'icebow') {
      p.frostBow = true;
      context.log(p.name + ' conjura un Arco de hielo (+1 daño y +1 alcance arrojadizo).');
      return;
    }
    if (k === 'icecone') {
      p.used[k] = true;
      const targets = frostConeEnemies(p, x, y);
      for (const e of targets) {
        const dealt = context.presenceHit(p, e, n + context.area58(p) + (p.castBonus || 0));
        context.log(p.name + ' · Cono de hielo: ' + dealt + ' daño a ' + e.name + '.');
        if (dealt > 0 && context.alive(e)) frostChillApply(e, 1);
      }
      return;
    }
    if (k === 'iceprison') {
      p.used[k] = true;
      if (context.alive(t) && !t.divine31) {
        t.root = Math.max(t.root || 0, 1);
        context.log(t.name + ' queda atrapado por Prisión de hielo (sin movimiento su próximo turno).');
      }
      return;
    }
    if (k === 'glacialbolt') {
      const a = frostSelected(p);
      if (!a || !(t.frostChill > 0)) return;
      p.used[k] = true;
      const base = context.ammoDamage(p, a, false) + 3;
      frostAmmoConsume(p, a);
      const dealt = context.hurt(p, t, base);
      if (!t.dodged) {
        delete t.frostChill;
        context.log(t.name + ' · Proyectil glacial consume Enfriamiento (' + dealt + ' daño).');
      }
      return;
    }
    return delegate(p, k, t, x, y, st);
  };

  function resetFrostEncounter() {
    for (const p of context.state?.party || []) {
      delete p.frostBow;
    }
  }

  return {
    FROST_AMMO,
    FROST_AMMO_SKILLS,
    FROST_CONE_RANGE,
    frostAmmoCount,
    frostAmmoOptions,
    frostSelected,
    frostAmmoConsume,
    frostChillApply,
    frostConeEnemies,
    frostShotPreview,
    frostMoveLayer,
    frostDescLayer,
    frostDefLayer,
    frostCanLayer,
    frostValidLayer,
    frostAdvancedLayer,
    resetFrostEncounter
  };
}
