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

  function itemAllowed(p,k,conj){
      const {personalUsable, getStats, evBonus, THROW_ITEMS}=context;
      if(!personalUsable(p))return false;
    let st=getStats(p),free=conj?['conjpotion','conjwill'].includes(k):['potion','incense'].includes(k);
    if(!free&&p.actions<1&&!evBonus(p,conj?(k==='conjknives'?'throwConj':''):THROW_ITEMS[k]?.skill))return false;
    if(conj?!(p.conjured?.[k]?.length):!(p.inventory?.[k]>0))return false;
    if((conj?['conjbread','conjpotion']:['bread','potion']).includes(k))return p.hp<st.hp;
    if((conj?['conjwater','conjwill']:['water','incense']).includes(k))return p.fv<st.fv;
    return true}

  function selectKnife(){
      const {current}=context;
      let p=current();
    if(itemAllowed(p,'knife',false))context.selected='throwKnife';
    else if(itemAllowed(p,'conjknives',true))context.selected='throwConj';
    else return;
    context.render()}

  function useTach(){
      const {current, getStats, alive, log, save, render}=context;
      let p=current();if(p.cls==='arcanista'&&p.tach>=3&&p.fv<getStats(p).fv&&alive(p)){p.tach-=3;p.fv++;log(p.name+' consume un taquión y recupera voluntad.');save();render()}}

  function startingAmmo(p,k){
      const {AMMO_BAGS, bagLevel}=context;
      if(k==='tomahawk')return 0;return AMMO_BAGS[k].counts[bagLevel(p,k)]}

  function refillAmmo(p){
      const {THROW_ITEMS}=context;
      p.inventory??={};for(const k of Object.keys(THROW_ITEMS))p.inventory[k]=startingAmmo(p,k)}

  function ammoDamage(p,k,direct=true){
      const {weapon32, combatRank, general58, dexBonus, battlePresence, scaleArm, WEAP, weaponDamageBonus, THROW_ITEMS, THROW_SKILLS}=context;
      return weapon32(p,'enDrive')+(k==='throwStone'?combatRank(p,'baStone'):0)+(direct?general58(p)+dexBonus(p)+battlePresence(p):0)+scaleArm((WEAP[p.weapon]?.[1]||0)+weaponDamageBonus(p),false)+(k==='throwConj'?(p.conjured?.conjknives?.[0]||2):THROW_ITEMS[THROW_SKILLS[k]].bonus)}

  function ammoRange(p,k){
      const {aim44, tier40, weapon32, getStats, THROW_ITEMS, THROW_SKILLS}=context;
      return (aim44?.ammo?aim44.extra:0)+tier40(weapon32(p,'enDrive'))+getStats(p).move+(k==='throwConj'?1:THROW_ITEMS[THROW_SKILLS[k]].range)}

  function canThrow(p,k){
      const {personalUsable, evBonus, THROW_SKILLS}=context;
      return personalUsable(p)&&(p.actions>0||evBonus(p,k))&&(k==='throwConj'?!!p.conjured?.conjknives?.length:(p.inventory?.[THROW_SKILLS[k]]||0)>0)}

  function itemUse(k){
    const {current,THROW_ITEMS,canThrow,getStats,restValue,restore,ITEMS,log,save,render}=context;
    if(Object.hasOwn(THROW_ITEMS,k)){
      const p=current(),skill=THROW_ITEMS[k].skill;
      if(!canThrow(p,skill))return;
      context.selected=skill;render();return
    }
    const p=current();
    if(!itemAllowed(p,k,false))return;
    if(k==='knife'||k==='gel'){context.selected=k==='knife'?'throwKnife':'gel';render();return}
    const st=getStats(p);
    if(k==='water'||k==='incense')p.fv=Math.min(st.fv,p.fv+restValue(p)+2);
    else restore(p,4);
    p.inventory[k]--;
    if(!['potion','incense'].includes(k))p.actions--;
    log(p.name+' utiliza '+ITEMS[k].name+'.');save();render()
  }

  return {repairAllowed,repairAction,restAction,gatheredAmmo,collectStones,itemAllowed,selectKnife,useTach,startingAmmo,refillAmmo,ammoDamage,ammoRange,canThrow,itemUse};
}
