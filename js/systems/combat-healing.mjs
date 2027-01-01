export function potentialHealing(t, n, getStats, normMax) {
  return Math.min(
    Math.max(0, (t.id.startsWith('p') ? getStats(t).hp : t.max) - t.hp),
    Math.max(0, n + (t.rejuv || []).length - normMax(t, 'normHeal'))
  );
}

export function radiantHealPower(p, rank, hasTalent, skill58) {
  return rank + 2 + Number(hasTalent(p, 'signature')) + skill58(p, 'heal');
}

// Resolucion de curacion y sus efectos asociados.
export function createCombatHealing(
  context,
  {
    alive,
    getStats,
    normMax,
    talRank,
    activeHerbal,
    log,
    echoRank,
    addRenew,
    addRejuv,
    distance,
    presenceHit
  }
) {
  function healMost(p, n, onHeal) {
    let candidates = context.state.party
      .filter((a) => alive(a) && a.hp < getStats(a).hp)
      .sort((a, b) => getStats(b).hp - b.hp - (getStats(a).hp - a.hp))
    let t = candidates[0]
    if (!t) return 0
    let h = restore(t, n)
    log(p.name + ' restaura ' + h + ' PS a ' + t.name + '.')
    if (h > 0 && onHeal) onHeal(t)
    return h
  }

  function restore(t, n) {
    if (!alive(t) || n <= 0) return 0
    let v = potentialHealing(t, n, getStats, normMax)
    v = parasitize(t, v)
    t.hp += v
    if (v > 0 && t.cls === 'aruspice' && (t.tiger || t.bear) && talRank(t, 'wildregen')) {
      const f = activeHerbal(t)
      if (f && f.hp < f.max) {
        const healed = Math.min(f.max - f.hp, talRank(t, 'wildregen'))
        f.hp += healed
        log(t.name + ' · Regeneración silvestre: Herbal recupera ' + healed + ' PS.')
      }
    }
    return v
  }

  function directHeal(p, t, n, k) {
    const v = restore(t, n)
    log(p.name + ' restaura ' + v + ' PS a ' + t.name + '.')
    p.talTurn ??= {}
    if ((k === 'heal' || k === 'rejuvenate') && talRank(p, 'renew')) addRenew(p, t)
    if (talRank(p, 'solace') > (p.talTurn.solace || 0)) {
      p.talTurn.solace = (p.talTurn.solace || 0) + 1
      addRejuv(p, t)
    }
    const empathy = talRank(p, 'empathy')
    if (t !== p && empathy && Number(p.talTurn.empathy || 0) < (empathy >= 3 ? 2 : 1)) {
      p.talTurn.empathy = empathy >= 3 ? Number(p.talTurn.empathy || 0) + 1 : true
      addRenew(p, p)
      if (empathy >= 2) addRejuv(p, p)
    }
    let h = talRank(p, 'holy')
    if (h)
      for (const e of context.state.enemies.filter((e) => alive(e) && distance(e, t) <= Math.min(h, 2))) {
        let v = presenceHit(p, e, p.level + h - 1)
        log(p.name + ' · Explosión sagrada: ' + v + ' daño sagrado a ' + e.name + '.')
      }
    return v
  }

  function parasitize(t, v) {
    if (!t.id.startsWith('e') || v < 2 || context.state?.phase !== 'battle') return v
    let redirected = 0,
      original = v
    for (let m of context.state.party) {
      const r = echoRank(m, 'ecoParasite')
      if (!alive(m) || m.copyEnemy?.id !== t.id || !r) continue
      const left = Math.floor(original * (r === 2 ? 0.75 : 0.5)) - redirected
      if (left <= 0) continue
      let n = Math.min(left, Math.max(0, getStats(m).hp - m.hp))
      if (!n) continue
      m.hp += n
      v -= n
      redirected += n
      log(m.name + ' · Parasitación desvía ' + n + ' PS de ' + t.name + '.')
    }
    return v
  }

  function recover61(t, n) {
    if (!alive(t) || t.hp >= t.max) return
    const v = restore(t, n)
    if (v) log(t.name + ' recupera ' + v + ' PS.')
  }

  return { healMost, restore, directHeal, recover61 }
}
