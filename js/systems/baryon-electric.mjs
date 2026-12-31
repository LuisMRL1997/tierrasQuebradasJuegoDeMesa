// Reglas de Barión: Electricidad, relámpagos encadenados y movilidad voltaica.
export const ELECTRIC_CHAIN_RANGE = 2;

export function createBaryonElectric(context) {
  function electricChainTargets(n) {
    return Math.min(3, Math.max(1, n || 1));
  }

  function chainLightning(origin, startTarget, rawPrimary, maxSecondary, label = 'Choque eléctrico') {
    if (!origin || !startTarget || maxSecondary <= 0 || rawPrimary <= 0) return [];
    const secondaryRaw = Math.max(1, Math.floor(rawPrimary / 2));
    const visited = new Set([startTarget.id]);
    const hits = [];
    let current = startTarget;
    for (let i = 0; i < maxSecondary; i++) {
      const next = context.state.enemies
        .filter(e => context.alive(e) && !visited.has(e.id) &&
          context.distance(current, e) <= ELECTRIC_CHAIN_RANGE)
        .sort((a, b) =>
          context.distance(current, a) - context.distance(current, b) ||
          a.hp - b.hp ||
          a.id.localeCompare(b.id)
        )[0];
      if (!next) break;
      visited.add(next.id);
      const dealt = context.damage(next, secondaryRaw);
      context.log(origin.name + ' · ' + label + ' (cadena): ' + dealt + ' daño a ' + next.name + '.');
      hits.push({ target: next, dealt });
      current = next;
    }
    return hits;
  }

  function voltChargeCell(p, t) {
    if (context.distance(p, t) === 1) return p;
    if (p.root || context.evImmobile(p)) return null;
    const range = context.abilityRange(p, 'voltcharge');
    return context.reachable(p, range)
      .filter(q => context.distance(q, t) === 1)
      .sort((a, b) =>
        context.distance(p, a) - context.distance(p, b) ||
        a.y - b.y ||
        a.x - b.x
      )[0] || null;
  }

  const electricDescLayer = delegate => function(p, k, n = context.rank(p, k) || 1) {
    const bonusChain = p?.electricOvercharge ? 1 : 0;
    switch (k) {
      case 'shockstrike':
        return `Cuerpo a cuerpo (alcance 1). 100 % del daño con arma + ${n + 1} (+ Astucia y mejora). Al impactar encadena hasta ${electricChainTargets(n) + bonusChain} enemigo(s) a distancia ≤${ELECTRIC_CHAIN_RANGE} desde el último alcanzado por el 50 % del daño previo a sus protecciones. Sin repetir objetivos ni dañar aliados. Flavor: El zahorí electrifica su arma mediante el Barión y libera una descarga que salta entre los enemigos cercanos.`;
      case 'electricpulse':
        return `Área personal (radio 1, sin dañar aliados). ${n + 1} daño (+ Versatilidad y Astucia de área) a todos los enemigos adyacentes. Una vez por turno. Flavor: El zahorí libera una onda de electricidad que se expande alrededor de su cuerpo.`;
      case 'voltcharge':
        return `Avanza hasta una casilla libre adyacente al objetivo (alcance ${context.abilityRange(p, 'voltcharge', n)}, respeta obstáculos e inmovilización) y golpea cuerpo a cuerpo (100 % arma + ${n + 1}). Una vez por turno. Flavor: El zahorí se impulsa mediante una descarga eléctrica y alcanza al enemigo con un golpe electrificado.`;
      case 'sparkbolt':
        return `A distancia (alcance ${context.abilityRange(p, 'sparkbolt', n)}). ${n} daño (+50 % arma, Astucia y Versatilidad) contra un único enemigo. No encadena; menor daño que Fuego. Flavor: El zahorí genera un relámpago concentrado que descarga directamente contra el enemigo.`;
      case 'overcharge':
        return `Personal (alcance 0). Potencia el siguiente Choque eléctrico: +1 objetivo secundario en la cadena. No se acumula consigo mismo. Una vez por turno. Flavor: El zahorí concentra una cantidad adicional de electricidad en su arma antes de liberar su siguiente descarga.`;
    }
    return delegate(p, k, n);
  };

  const electricDefLayer = delegate => function(p, k) {
    const d = delegate(p, k);
    if (!d) return d;
    if (k === 'shockstrike' || context.ELECTRIC_SKILLS.includes(k)) {
      return [d[0], d[1], d[2], d[3], context.skillDescription(p, k)];
    }
    return d;
  };

  const electricCanLayer = delegate => function(p, k) {
    if (k === 'shockstrike' || context.ELECTRIC_SKILLS.includes(k)) {
      if (!context.personalUsable(p) || p.actions < 1 || p.cls !== 'conjurador' ||
          !context.hasTalent(p, 'electric') || !context.rank(p, k)) return false;
      if (k !== 'shockstrike' && k !== 'sparkbolt' && p.used?.[k]) return false;
      if (k === 'overcharge' && p.electricOvercharge) return false;
      return true;
    }
    return delegate(p, k);
  };

  const electricValidLayer = delegate => function(p, k, x, y) {
    if (k === 'voltcharge') {
      const t = context.at(x, y);
      if (!context.canUseSkill(p, k) || !context.alive(t) || !t.id.startsWith('e')) return false;
      const d = context.distance(p, t);
      return d >= 1 && d <= context.abilityRange(p, k) && !!voltChargeCell(p, t);
    }
    return delegate(p, k, x, y);
  };

  const electricAdvancedLayer = delegate => function(p, k, t, x, y, st) {
    const n = Math.max(1, context.rank(p, k) || 1);
    if (k === 'shockstrike') {
      const bonus = p.electricOvercharge ? 1 : 0;
      if (p.electricOvercharge) delete p.electricOvercharge;
      let rawPrimary = 0;
      const dealt = context.hurt(p, t, 2, 0, true, true, raw => { rawPrimary = raw; });
      if (dealt > 0 && !t.dodged) {
        chainLightning(p, t, rawPrimary, electricChainTargets(n) + bonus, 'Choque eléctrico');
      }
      return;
    }
    if (k === 'electricpulse') {
      p.used[k] = true;
      for (const e of context.state.enemies.filter(e => context.alive(e) && context.distance(p, e) <= 1)) {
        const dealt = context.presenceHit(p, e, n + 1 + context.weaponPower(p,k) + context.area58(p) + (p.castBonus || 0));
        context.log(p.name + ' · Pulso eléctrico: ' + dealt + ' daño a ' + e.name + '.');
      }
      return;
    }
    if (k === 'voltcharge') {
      const cell = voltChargeCell(p, t);
      if (!cell) return;
      p.used[k] = true;
      if (cell !== p) {
        p.x = cell.x;
        p.y = cell.y;
        context.log(p.name + ' se embiste hacia ' + t.name + '.');
      }
      context.hurt(p, t, 2);
      return;
    }
    if (k === 'sparkbolt') {
      context.hurt(p, t, 1);
      return;
    }
    if (k === 'overcharge') {
      p.used[k] = true;
      p.electricOvercharge = true;
      context.log(p.name + ' activa Sobrecarga (+1 objetivo en su próximo Choque eléctrico).');
      return;
    }
    return delegate(p, k, t, x, y, st);
  };

  function resetElectricEncounter() {
    for (const p of context.state?.party || []) {
      delete p.electricOvercharge;
    }
  }

  return {
    ELECTRIC_CHAIN_RANGE,
    electricChainTargets,
    chainLightning,
    voltChargeCell,
    electricDescLayer,
    electricDefLayer,
    electricCanLayer,
    electricValidLayer,
    electricAdvancedLayer,
    resetElectricEncounter
  };
}
