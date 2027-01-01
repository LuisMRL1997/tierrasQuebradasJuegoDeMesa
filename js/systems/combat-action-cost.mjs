import {ammoReserve} from './equipment-combat.mjs';
// Reglas extraídas del motor histórico. Las dependencias se reciben de la sesión vigente.

export function spendBase(context, p, k){
  const {
    skillDef, useAmmo33, geniusFree, log, adaptationFree, airRank, quickFree,
    fireRank, skillPool, isShout24, isShot, payShot, freePath, evBonus, evPay, burnPenalty,
    usesAura, syncPartyAura, acFadeGain, evOverexert, chaosCount, immune31, hasTalent
  } = context;
  delete p.baExtra26;
  let cost=skillDef(p,k)[3];
  if(k==='enCharged')p.actions--;
  if(useAmmo33(p,k)){
    // Munición alternativa ahorra FV automáticamente; el proyectil se gasta al disparar.
    (p.altUsed33??={})[k]=p.altUsed33[k]?Number(p.altUsed33[k])+1:true;
    if(p.ammoChoice33)delete p.ammoChoice33[k];
    log(p.name+' · Munición alternativa: disparo sin coste de FV.')
  }
  if(geniusFree(p,k)){
    p.geniusUsed=true;
    log(p.name+' · Ingenio: habilidad sin coste de FV.')
  }
  p.chaosDue=0;
  p.casting=k;
  p.castBonus=0;
  p.burnDue=0;
  p.burnUnits=0;
  p.castOver=false;
  p.castMagic=cost>0;
  if(adaptationFree(p,k)){
    p.adapted??=[];
    p.adapted.push(k);
    cost=0;
    log(p.name+' · Adaptación: transformación gratuita.');
  }else if(!(k==='airzone'&&airRank(p,'windpersist')===2&&!p.airZoneFreeUsed)&&!(k==='arrival'&&quickFree(p,k)&&fireRank(p,'quickFire')===2)&&!['move','hit','gel','radPrayer','radTransfusion'].includes(k)&&p.empower&&!(k==='enImprove'&&p.hot45>=2)){
    cost=0;
    p.castBonus=p.empower;
    p.empower=0;
    log(p.name+' consume Potenciación.');
  }
  if(context.action24){
    context.action24.cost=cost;
    context.action24.skill=skillPool(p).includes(k)
  }
  if(isShout24(k))p.baSongs=(p.baSongs||0)+1;
  if(context.action24&&k==='turret')context.action24.skill=true;
  if(context.EN37.includes(k)){
    p.ultUsed=true;
    p.actions-=2
  }
  if(context.BA25.includes(k))p.ultUsed=true;
  if(k==='bladeStorm')p.actions-=2;else if(isShot(k))payShot(p,k);else if(k==='pummel'&&p.baFreeCast){
    delete p.baFreeCast;
    log(p.name+' · Paliza sin gastar acción.')
  }else if(freePath(p,k)){
    log(p.name+' · Aparición: Senda sin gastar acción.')
  }else if(evBonus(p,k))evPay(p,k);else if(k==='arrival'&&quickFree(p,k)){
    p.talTurn.quickFire=true;
    log(p.name+' · Magia rápida: sin gastar acción.');
  }else if(!['tiger','bear','wolf','bloodPrice','blowdart'].includes(k))p.actions--;
  if(['tiger','bear','wolf'].includes(k))p.bloodPower=0;
  if(p.cls==='aruspice'&&cost>p.fv){
    p.burnUnits=cost-p.fv;
    p.burnDue=burnPenalty(p);
    p.castOver=true;
    p.fv=0;
    return;
  }
  if(usesAura(p)&&cost>0&&p.fv===cost){
    p.fv=0;
    p.auraSpent=true;
    syncPartyAura();
    log(p.name+' gasta su última FV al usar '+context.S[k][0]+'. Aura agotada hasta el próximo combate.');
    return
  }
  if(cost>0&&p.fv<cost){
    let deficit=cost-p.fv;
    p.fv=0;
    let n=3*deficit;
    if(p.cls==='arcanista'){
      acFadeGain(p,deficit);
      p.castOver=true;
    }else if(p.cls==='evocador'){
      evOverexert(p,deficit);
      p.castOver=true;
    }else if(p.cls==='conjurador'){
      p.chaosLoads=chaosCount(p)+deficit;
      p.chaosDue=deficit;
      p.castOver=true;
      log(p.name+' acumula '+deficit+' carga(s) de inestabilidad · Total ×'+p.chaosLoads+'.')
    }else if(!immune31(p)){
      p.hp=Math.max(0,p.hp-n);
      log(p.name+' sufre '+n+' de daño por sobreesfuerzo.')
    }
  }else p.fv-=cost;
  if(cost>0&&hasTalent(p,'focus')&&p.fv===0&&!p.focusUsed){
    p.fv=1;
    p.focusUsed=true;
    log(p.name+' recupera voluntad por Concentración.');
  }
}

export function spendRelicAction(context, delegate, p, k, ...args){
  if(k==='relicDrain'){
    p.casting=k;
    p.castBonus=0;
    p.relicBattle.beggarCore=true;
    return
  }
  if(k==='move'&&!p.radDeerMove&&context.effectSystem.consumeHourglassMove(p)){
    p.casting=k;
    return
  }
  return delegate(p,k,...args)
}

export function createPhysicalReserve(context){
  // Una sola reserva. La marca de Berserker identifica qué golpes conservan sus efectos.
  function grantPhysical(p,n=1){
   if(n>0)p.physical59=(p.physical59||0)+n
  }
  function physicalFor(p,k){
   if(!p?.physical59||p.evFrozenTurn)return 0;
   return context.normalThrow(k)||(k==='hit'&&context.contactBasic(p))?p.physical59:0
  }
  function spendPhysical(p,k){
   if(!physicalFor(p,k))return false;
   --p.physical59;
   if(p.berserk59&&(k==='hit'||p.berserk59>p.physical59)){
    --p.berserk59;
    if(k==='hit'){
     p.baExtra26=Math.max(0,context.rank(p,'berserk')-1);
     if(context.combatRank(p,'baFrenzyTal')>=2)context.generateIra(p)
    }
   }
   return true
  }
  function clearPhysical(p){p.physical59=0;delete p.berserk59}
  return {grantPhysical,physicalFor,spendPhysical,clearPhysical};
}

export function extraActionBonus(context, p,k) {
  const {
    free44, free37, physicalFor, ossFree31, freeShout, freeEchoRest, evRank
  } = context;
if(ammoReserve(p,k))return ammoReserve(p,k);
if(p?.cls==='aruspice'&&!p.evFrozenTurn&&['radPrayer','radTransfusion'].includes(k))return 1;
if(p?.cls==='aruspice'&&!p.evFrozenTurn&&k==='move'&&p.radDeerMove)return 1;
if(k==='enImprove'&&p?.hot45)return 1;
    if(free44(p,k))return 1;
    if(k==='enMissile')return 1;
    if(free37(p,k))return p.bullets37;
    if(k==='enSkate'||(k==='move'&&p?.rollers32))return 1;
    if(physicalFor(p,k))return p.physical59;
    if(ossFree31(p,k))return 1;
    if(k==='adrenaline')return 1;
    if(k==='move'&&p?.stamp25)return 1;
    if(freeShout(p,k))return 1;

 if(p?.cls==='mistico'&&!p.evFrozenTurn){
 if(k==='rest')return Number(freeEchoRest(p));
 return 0
 }
 if(p?.cls!=='evocador'||p.evFrozenTurn)return 0;
 if(k==='move')return Number(evRank(p,'evLead')>=2&&!p.talTurn?.leadUsed);

 return 0;
}

export function payExtraAction(context, p,k) {
  const {
    free44, free37, spendPhysical, ossFree31, freeShout, evBonus
  } = context;
if(ammoReserve(p,k)){p.auxAmmoActions--;return;}
if(p.cls==='aruspice'&&['radPrayer','radTransfusion'].includes(k))return;
if(p.cls==='aruspice'&&k==='move'&&p.radDeerMove){delete p.radDeerMove;p.radDeerSpent=true;return}
if(k==='enImprove'&&p.hot45)return;
    if(free44(p,k)){p.art44=(p.art44||0)+1;
    return}
    if(k==='enMissile')return;
    if(free37(p,k)){p.bullets37--;
    return}
    if(k==='enSkate')return;
    if(k==='move'&&p.rollers32){delete p.rollers32;
    return}
    if(spendPhysical(p,k))return;
    if(ossFree31(p,k)){p.ossUsed31=true;
    return}
    if(k==='adrenaline')return;
    if(k==='move'&&p.stamp25){delete p.stamp25;
    return}
    if(freeShout(p,k)){if(p.baDirector===3)p.baDirector=1;else delete p.baDirector;
    return}

 if(!evBonus(p,k)){p.actions--;return}
 p.talTurn??={};
 if(k==='move')p.talTurn.leadUsed=true;

}
