import {frenzyRank,useCount,grantRewardAction} from './barbarian-progression-effects.mjs';
// Reglas de combate extraídas sin alterar sus claves ni su orden histórico.
export function createBarbarianCombatTalents(context) {
  function combatRank(p,k){
    if(p?.cls!=='barbaro'||context.ecoCtx?.p===p)return 0;
    return (0,context.hasTalent)(p,k+'3')?3:(0,context.hasTalent)(p,k+'2')?2:(0,context.hasTalent)(p,k)?1:0
  }
  function recoverBattleFV(p,n,label){
    const before=p.fv;
    p.fv=Math.min((0,context.getStats)(p).fv,before+n);
    if(p.fv>before)(0,context.log)(p.name+' · '+label+' recupera '+(p.fv-before)+' FV.')
  }
  function secondWind(p){
    if(!(0,context.alive)(p)||!(0,context.combatRank)(p,'baWind')||p.baWindUsed||p.hp*4>(0,context.getStats)(p).hp)return;
    p.baWindUsed=true;
    (0,context.recoverBattleFV)(p,(0,context.getStats)(p).fv,'Segundo aliento')
  }
  function battleReward(p,t){
    if(!(0,context.alive)(p)||!t.id.startsWith('e')||(0,context.alive)(t)||p.cls!=='barbaro')return;
    const n=(0,context.combatRank)(p,'baThirst');
    if(n)(0,context.recoverBattleFV)(p,1,'Sed de combate');
    if(n>=2&&useCount(p.baThirstUsed)<n-1){
      p.baThirstUsed=useCount(p.baThirstUsed)+1;
      grantRewardAction(p,(0,context.current)());
      (0,context.log)(p.name+' · Sed de combate concede una acción adicional.')
    }
    if((0,context.combatRank)(p,'baHowl')&&(0,context.iraRank)(p))(0,context.generateIra)(p,(0,context.combatRank)(p,'baHowl'))
  }
  function battleHit(p,t,n,ignore=0,direct=false){
    const was=(0,context.alive)(t),v=(0,context.ownedDamage40)(p,t,n,ignore);
    if(direct&&v>0&&(0,context.alive)(t)&&t.id?.startsWith('e')&&p.baFrenzyState?.type==='baFrenzyChallenge'){
      const ids=p.baFrenzyProvokedIds||[],count=p.baFrenzyProvoked?Math.max(1,ids.length):0;
      if(!t.tauntImmune&&count<(frenzyRank(p)>=4?2:1)&&!ids.includes(t.id)){
        p.baFrenzyProvoked=true;
        p.baFrenzyProvokedIds=p.baFrenzyProvokedIds?.length?[...ids,t.id]:[t.id];
        t.baChallenge={id:p.id,turns:1};
        (0,context.log)(p.name+' provoca a '+t.name+' con Frenesí de desafío.')
      }
    }
    if(was&&!(0,context.alive)(t))(0,context.battleReward)(p,t);
    return v
  }
  function shockWave(p,arrival){
    const n=(0,context.combatRank)(p,'baWave');
    if(!n||arrival&&n<3)return;
    for(const e of context.state.enemies.filter(e=>(0,context.alive)(e)&&(0,context.distance)(p,e)===1)){
      const v=(0,context.battleHit)(p,e,Math.min(n,2));
      (0,context.log)('Onda de choque · '+e.name+' recibe '+v+' de daño.')
    }
  }
  function basicSteps(p){
    if(p.casting==='hit'&&(p.crit32||0)<(0,context.tier40)((0,context.weapon32)(p,'enCrit'))){
      p.crit32=(p.crit32||0)+1;
      return 2
    }
    if(p.casting==='headhunter')return 2;
    if(p.casting==='hit'&&(p.baOpening||0)<(0,context.combatRank)(p,'baInitStrike')){
      p.baOpening=(p.baOpening||0)+1;
      return 2
    }
    return 1
  }
  function meleeEffects(p,t,crit,v){
    if(!(0,context.alive)(t)||t.dodged||!t.id.startsWith('e'))return;
    if(p.casting==='hit'&&(0,context.contactBasic)(p))(0,context.weaponHit40)(p,t);
    const c=(0,context.combatRank)(p,'baCleave'),r=(0,context.combatRank)(p,'baRend');
    if(c&&(p.baCleaveHits||0)<(c>=2?3:1)&&(p.casting==='hit'?(0,context.contactBasic)(p):(0,context.contactSkill)(p.casting))){
      p.baCleaveHits=(p.baCleaveHits||0)+1;
      if(t.armor>0){
        const loss=Math.min(t.armor,c>=3?2:1);
        t.armor-=loss;
        if(!t.armor)t.armorDur=0;
        (0,context.log)('Hendidura · '+t.name+' pierde '+loss+' de armadura.')
      }
    }
    if(crit&&v>0&&r){
      (t.baRends??={})[p.id]={n:r,turns:3};
      (0,context.log)(t.name+' · Desgarrar: '+r+' de daño durante 3 turnos.')
    }
  }
  function beginCombatTalentTurn(next, p){
    next(p);
    if(p.cls==='barbaro'){delete p.baFrenzyProvoked;delete p.baFrenzyProvokedIds;delete p.baFrenzyGuardUsed;}
    if(p.baPendingAction&&(0,context.alive)(p)){
      p.actions+=useCount(p.baPendingAction);
      delete p.baPendingAction;
      (0,context.log)(p.name+' · Acción de Sed de combate disponible.')
    }
  }
  function isShot(k){
    return k==='sniper'||k==='focusShot'||k==='heavyShot'
  }
  function focusLimit(p){
    return 5-Math.max(1,(0,context.combatRank)(p,'baFocus'))
  }
  function loadedShot(p,k){
    if(k==='focusShot')return !!(0,context.combatRank)(p,'baFocus')&&p.baFocusCount>=(0,context.focusLimit)(p);
    return k==='heavyShot'&&!!p.baAim&&!p.talTurn?.aimUsed
  }
  function shotCost(p,k){
    if(k==='focusShot')return (0,context.loadedShot)(p,k)&&(0,context.combatRank)(p,'baFocus')>=2?0:1;
    return (0,context.loadedShot)(p,k)&&(0,context.combatRank)(p,'baAim')>=2?3-(0,context.combatRank)(p,'baAim'):3
  }
  function shotOptions(p){
    return [...((0,context.contactBasic)(p)?[]:['equipped']),...(0,context.barbAmmo)(p)]
  }
  function shotChoice(p){
    const keys=(0,context.shotOptions)(p);
    return keys.includes(p.baShotWeapon)?p.baShotWeapon:keys[0]
  }
  function shotReach(p,a){
    return a==='equipped'?(0,context.getStats)(p).move+1:a?(0,context.ammoRange)(p,a):0
  }
  function shotName(p,a){
    return a==='equipped'?context.WEAP[p.weapon][0]:a?(0,context.wildAmmoName)(a)+' ×'+(0,context.wildAmmoCount)(p,a):'Sin arma ni munición'
  }
  function shotBonus(k,n){
    if(k==="sniper")return 15;
    return k==='focusShot'?2*n:5*(n+1)
  }
  function payShot(p,k){
    if(!(0,context.loadedShot)(p,k)){
      p.actions-=3;
      return
    }
    if(k==='focusShot')p.baFocusCount=0;
 else{
      delete p.baAim;
      (p.talTurn??={}).aimUsed=true
    }
  }
  function fireShot(p,t,k){
    const a=(0,context.shotChoice)(p),n=(0,context.rank)(p,k)||1;
    const base=a==='equipped'?(0,context.physicalBase)(p,false):(0,context.ammoDamage)(p,a,false);
    if(a!=='equipped')(0,context.wildConsume)(p,a);
    (0,context.hurt)(p,t,base+(0,context.shotBonus)(k,n)-(n-1),0,false,true);
    if(k==='focusShot')(0,context.recoverBattleFV)(p,3,'Disparo concentrado')
  }
  function chargeFocus(p,k){
    if((0,context.normalThrow)(k)&&(0,context.combatRank)(p,'baFocus')){
      p.baFocusCount=Math.min((0,context.focusLimit)(p),(p.baFocusCount||0)+1)
    }
  }
  function berserk(p){
    (p.baFinishers??={}).berserk=true;
    p.baFrenzy=true;
    const actions=(0,context.combatRank)(p,'baFrenzyTal')>=3?3:2;
    (0,context.grantPhysical)(p,actions);
    p.berserk59=actions;
    (0,context.earnIra)(p);
    (0,context.earnIra)(p);
    (0,context.log)(p.name+' activa Berserker · '+actions+' acciones físicas.')
  }
  function provoke(p,t){
    (p.baFinishers??={}).baProvoke=true;
    t.baChallenge={id:p.id,turns:(0,context.rank)(p,'baProvoke')||1};
    (0,context.log)(p.name+' provoca a '+t.name+' durante '+t.baChallenge.turns+' turno(s).')
  }
  function challenged(e){
    const q=e.baChallenge;
    if(!q)return null;
    const p=context.state.party.find(a=>a.id===q.id);
    if(!(0,context.alive)(p)){
      delete e.baChallenge;
      return null
    }
    return p
  }
  const reserveBounce = function(p){
    if((0,context.alive)(p)&&['focusShot','heavyShot'].some(k=>(0,context.loadedShot)(p,k)&&(0,context.canUseSkill)(p,k)&&context.state.enemies.some(t=>(0,context.alive)(t)&&(0,context.valid)(p,k,t.x,t.y))))return true;
    return (0,context.aimPending23)(p)||(!!p.baDirector&&(0,context.availableSkills)(p).some(k=>(0,context.freeShout)(p,k)&&(0,context.canUseSkill)(p,k)))
  };
  return {
  combatRank,
  recoverBattleFV,
  secondWind,
  battleReward,
  battleHit,
  shockWave,
  basicSteps,
  meleeEffects,
  beginCombatTalentTurn,
  isShot,
  focusLimit,
  loadedShot,
  shotCost,
  shotOptions,
  shotChoice,
  shotReach,
  shotName,
  shotBonus,
  payShot,
  fireShot,
  chargeFocus,
  berserk,
  provoke,
  challenged,
  reserveBounce
 };
}
