// Operaciones personales que consumen acciones o alteran recursos en combate.
export function createCombatPersonalActions(context) {
  function repairAllowed(p) {
    return context.state?.phase === 'battle' && context.alive(p) && p.actions > 0 &&
      !p.windPending && !p.tiger && !p.bear && !p.wolf &&
      p.armorDur < context.getStats(p).dur;
  }

  function repairAction() {
    const p = context.current();
    if (!repairAllowed(p)) return;
    const stats = context.getStats(p);
    const oldDurability = p.armorDur;
    p.actions--;
    p.armorDur = Math.min(stats.dur, oldDurability + 3);
    p.armorBroken = false;
    p.armor = stats.armor;
    context.log(p.name + ' repara ' + (p.armorDur - oldDurability) + ' puntos de durabilidad.');
    context.selected = 'move';
    context.save();
    context.render();
  }

  function restAction() {
    const p = context.current();
    if (!context.alive(p) || context.state.phase !== 'battle' || p.windPending ||
      (p.actions < 1 && !context.freeEchoRest(p))) return;
    const stats = context.getStats(p);
    const rank = context.restRank(p);
    const recovery = context.restValue(p);
    const oldWill = p.fv;
    p.fv = Math.min(stats.fv, p.fv + recovery + (rank === 2 ? 1 : 0) + context.devotionRest(p));
    if (context.freeEchoRest(p)) p.ecoRestFreeUsed = true;
    else p.actions--;
    if (p.cls === 'mistico' && context.echoRank(p, 'ecoRest') && !p.talTurn?.echoRestUsed) {
      p.talTurn ??= {};
      p.talTurn.echoRestUsed = true;
      context.grantPhysical(p);
      context.log(p.name + ' · Introspección: +1 acción física.');
    }
    if (context.acFade(p)) context.acFadeRest(p);
    const healed = rank ? context.restore(p, recovery + (rank === 2 ? 1 : 0)) : 0;
    context.log(p.name + ' descansa: +' + (p.fv - oldWill) + ' FV' +
      (rank ? ' · Luz interior: +' + healed + ' PS' : '') + '.');
    context.selected = 'move';
    context.save();
    context.render();
  }

  function gatheredAmmo(p) {
    const rank = !context.scavenger(p) ? 0 : context.hasTalent(p, 'baScavenge4') ? 4 :
      context.hasTalent(p, 'baScavenge3') ? 3 : context.hasTalent(p, 'baScavenge2') ? 2 : 1;
    const loot = [{stone:5},{stone:7},{stone:10,knife:2},{stone:5,knife:5,shuriken:2},
      {stone:5,knife:5,shuriken:3,tomahawk:1}][rank];
    const names = {stone:'piedras',knife:'cuchillos',shuriken:'shurikens',tomahawk:'tomahawk'};
    const parts = Object.entries(loot).map(([key, amount]) => amount + ' ' + names[key]);
    return {loot,label:parts.join(', ').replace(/, ([^,]+)$/,' y $1')};
  }

  function collectStones() {
    const p = context.current();
    if (!context.canUseSkill(p, 'collectStones')) return;
    const {loot,label} = gatheredAmmo(p);
    for (const [key, amount] of Object.entries(loot)) {
      p.inventory[key] = (p.inventory[key] || 0) + amount;
    }
    context.evPay(p, 'collectStones');
    context.log(p.name + ' recoge ' + label + '.');
    if (context.scavenger(p) && !p.baScavenged) {
      p.baScavenged = true;
      context.grantPhysical(p);
      context.log(p.name + ' · Rebuscar permite una acción física adicional este turno.');
    }
    context.selected = 'move';
    context.save();
    context.render();
  }

  return {repairAllowed,repairAction,restAction,gatheredAmmo,collectStones};
}
