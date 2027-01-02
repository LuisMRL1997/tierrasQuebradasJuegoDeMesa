import { isRegionBoss } from '../data/region-foes.mjs';
import { isCrownRat } from './rat-summons.mjs';
// Reglas extraídas del motor histórico. Las dependencias se reciben de la sesión vigente.

export function resolveBase(context, x, y){
  const {
    current, valid, hook38, towPath38, at, getStats, comboReady, comboFree, spend, alive,
    failedSummon, boilingBlood, applyRadiantBurn, applyChaos, check, endTurn, save, render
  } = context;
  let p=current(),k=context.selected;
  if(!valid(p,k,x,y))return;
  let dragging38=k==='move'&&p.rollers32&&hook38(p)?towPath38(p,x,y):null;
  let t=at(x,y),st=getStats(p);
  if(k==="pummel")p.baFreeCast=comboReady(p,t)&&comboFree(p,k);
  spend(p,k);
  if(alive(p)&&!(p.cls==='conjurador'&&k.startsWith('familiar_')&&failedSummon(p,x,y))){
    dispatchAction(context,p,k,t,x,y,st,dragging38);
  }
  if(alive(p))boilingBlood(p);
  applyRadiantBurn(p);
  applyChaos(p);
  p.castBonus=0;
  p.casting=null;
  context.selected='move';
  if(k==='evFinal'||(k==='evSleep'&&p===t)){
    if(!check())endTurn();else{
      save();
      render()
    }
    return
  }
  if((k==='bird'||k==='dig')&&!check()){
    endTurn();
    return
  }
  if(k!=='bird')check();
  save();
  render()
}

export function executeAdvancedBase(context, p, k, t, x, y, stats) {
  const {state,alive,distance,restore,presenceHit,weaponPower,skill58,star58,hurt,
    damage,rank,cast32,echoSource,log} = context;
  switch (k) {
    case 'lily': {
      const healing=4+skill58(p,k);
      state.party.filter(ally => alive(ally) && distance(ally,t) <= 1).forEach(ally => restore(ally,healing));
      log(p.name + ' hace florecer Hervital.');
      break;
    }
    case 'blood':
      presenceHit(p,t,stats.unarmed + weaponPower(p) + 2 + skill58(p),{direct:Infinity});
      p.hp = Math.max(0,p.hp - 2);
      log(p.name + ' sacrifica sangre para herir a ' + t.name + '.');
      break;
    case 'stars':
      state.enemies.filter(enemy => alive(enemy) && distance(enemy,{x,y}) <= 1).forEach(enemy => star58(p,enemy));
      break;
    case 'tempest':
    case 'overload':
      state.enemies.filter(enemy => alive(enemy) && distance(enemy,{x,y}) <= 1)
        .forEach(enemy => hurt(p,enemy,Math.ceil(stats.unarmed * .65) + 2 + weaponPower(p),0));
      break;
    case 'deform':
      hurt(p,t,Math.ceil(stats.unarmed / 2) + weaponPower(p));
      t.corrupt = 3;
      log(t.name + ' sufre una deformidad.');
      break;
    case 'ward':
      t.root = 0;
      t.slow = 0;
      t.shield = 7;
      log(p.name + ' protege a ' + t.name + '.');
      break;
    case 'dominate': {
      const enemy = state.enemies.filter(candidate => candidate !== t && alive(candidate) &&
        distance(t,candidate) <= 3).sort((left,right) => distance(left,t) - distance(right,t))[0];
      if (enemy) {
        damage(enemy,t.dmg + (p.castBonus || 0));
        log(t.name + ' ataca a ' + enemy.name + ' bajo dominación.');
      } else {
        log(t.name + ' pierde su próximo turno.');
      }
      t.stun = 1;
      break;
    }
    case 'drain': {
      const amount = Math.min(4 + skill58(p) + weaponPower(p) + (p.castBonus || 0),t.hp);
      const previousHp = t.hp;
      presenceHit(p,t,amount,{direct:Infinity});
      restore(p,previousHp - t.hp);
      p.fv = Math.min(stats.fv,p.fv + 1);
      log(p.name + ' absorbe energía de ' + t.name + '.');
      break;
    }
    case 'roar':
      p.taunt = rank(p,k);
      log(p.name + ' desafía a los enemigos.');
      break;
    case 'rage':
      hurt(p,t,stats.unarmed + 3,0,false,true);
      break;
    case 'turret':
      cast32(p,k,t,x,y);
      break;
    case 'mirror':
      if (t !== p && t.cls !== 'mistico') {
        p.echo = echoSource(t);
        p.boost = 3;
        log(p.name + ' imita a ' + t.name + '.');
      }
      break;
    case 'echoWave':
      hurt(p,t,stats.unarmed + 2);
      break;
    case 'gel':
      if (state.items.gel > 0) {
        state.items.gel--;
        presenceHit(p,t,3,{direct:3});
        t.root = 2;
        log(p.name + ' arroja gel congelante.');
      }
      break;
  }
}

export function resolveRelicAction(context, delegate, x, y, ...args){
  const {
    current, valid, contactBasic, contactSkill
  } = context;
  const p=current(),key=context.selected,previous=context.relicAttackContext;
  if(p&&key&&valid(p,key,x,y)&&!['move','teleport','jet','rest','repair','relicDrain'].includes(key)){
    context.relicAttackContext={p,attackKey:key,melee:key==='hit'?contactBasic(p):contactSkill(key)}
  }
  try{
    return delegate(x,y,...args)
  }finally{
    context.relicAttackContext=previous
  }
}

// Las reglas específicas permanecen en sus callbacks; el selector solo las encamina.
function dispatchAction(context,p,k,t,x,y,st,dragging38){
  const {
    missile39, improve45, light44, rank, heavy44, gearAct38, cast37, ultimateAct, radiantAct,
    reachable, skillDef, distance, spectralMove, tow38, bleed61, damage, mine62, log,
    powerProgress, ecoRecover, hurt, shoot33, fireShot, stampede25, spin25, cast26, cast32, hymn,
    executeEnemy, provoke, berserk, castFury, barbTechnique, separation, barbAct, hasTalent,
    effectiveAttr, alive, weaponPower, echoSource, advancedAct
  } = context;
  switch(k){
    case 'enMissile':
      missile39(p,t);
      break;
    case 'enImprove':
      improve45(p);
      break;
    case 'enFlare':
      light44(p,{x,y},rank(p,k));
      break;
    case 'enHeavy':
      heavy44(p,t);
      break;
    case 'enHarpoon':
    case 'enDismantle':
      gearAct38(p,t,k);
      break;
    case 'enTime':
    case 'enSuit':
    case 'enMaster':
    case 'enEject':
      cast37(p,k,t,x,y);
      break;
    case 'corona':
    case 'bloodcorrupt':
    case 'wolf':
      ultimateAct(p,k);
      break;
    case 'bindVines':
    case 'tearFlesh':
    case 'radTransfusion':
    case 'radPrayer':
    case 'radConsecration':
    case 'radGrass':
    case 'radDrainingSeeds':
    case 'radTempt':
    case 'bloodPrice':
    case 'vine':
    case 'thorns':
    case 'seed':
    case 'flower':
    case 'bird':
    case 'tiger':
    case 'bear':
    case 'agony':
    case 'fury':
    case 'scratch':
    case 'spiral':
    case 'heal':
    case 'boost':
    case 'calm':
    case 'herbal':
    case 'lash':
    case 'wounds':
    case 'rejuvenate':
    case 'expiation':
    case 'penance':
      radiantAct(p,k,t,x,y);
      break;
    case 'move':
    case 'teleport':
    case 'jet':
      {
        const moveRange=k==='move'&&p.bleed61?skillDef(p,k)[2]+(p.radDeerSpent?(p.talents?.includes('deer3')?4:p.talents?.includes('deer2')?2:0):0):0;
        delete p.radDeerSpent;
        const steps=k==='move'&&p.bleed61?(reachable(p,moveRange).find(a=>a.x===x&&a.y===y)?.d||distance(p,{x,y})):0;
        if(k==='move')spectralMove(p,x,y);
        if(dragging38)tow38(p,dragging38);
        p.x=x;
        p.y=y;
        bleed61(p,steps);
        if(p.gravity62)damage(p,steps);
        mine62(p);
      }
      if(k==='move')p.airMoveBonus=0;
      log(p.name+' se desplaza.');
      break;
    case 'hit':
      powerProgress(p,k);
      let mirrorBonus=(p.baExtra26||0)+(p.ecoNext||0)+ecoRecover(p);
      p.ecoNext=0;
      hurt(p,t,st.directBase+mirrorBonus+(p.wolf?4:p.tiger?1+rank(p,'tiger'):0),0,false);
      break;
    case 'gold':
    case 'viridian':
      hurt(p,t,st.unarmed+1);
      break;
    case 'pulse':
    case 'enIntense':
    case 'enCharged':
      shoot33(p,t,k);
      break;
    case 'laser':
      hurt(p,t,st.unarmed+2,1);
      break;
    case 'strike':
      hurt(p,t,st.unarmed+2,0,false,true);
      break;
    case 'sniper':
      fireShot(p,t,k);
      break;
    case 'stampede':
      stampede25(p);
      break;
    case 'bladeStorm':
      p.spin25=3;
      spin25(p);
      break;
    case 'adrenaline':
    case 'guardAura':
    case 'disarm':
      cast26(p,k,t);
      break;
    case 'enEdge':
    case 'enCrit':
    case 'enFocus':
    case 'enBlunt':
    case 'enDrive':
    case 'enChannel':
    case 'enLife':
    case 'enWill':
    case 'enInsight':
    case 'enAdapt':
    case 'enSkill':
    case 'enLight':
    case 'enSuper':
    case 'enRepair':
    case 'enShoulder':
    case 'enSkate':
    case 'enGrenade':
    case 'enContact':
    case 'enProximity':
      cast32(p,k,t,x,y);
      break;
    case 'baHymn':
      hymn(p);
      break;
    case 'baExecute':
      executeEnemy(p,t);
      break;
    case 'baProvoke':
      provoke(p,t);
      break;
    case 'berserk':
      berserk(p);
      break;
    case 'focusShot':
    case 'heavyShot':
      fireShot(p,t,k);
      break;
    case 'baFury':
      castFury(p);
      break;
    case 'baShock':
    case 'baClamor':
    case 'baRage':
    case 'baFrenzyCombat':
    case 'baFrenzyWar':
    case 'baFrenzyChallenge':
    case 'maneuver':
    case 'prepare':
    case 'shout':
      barbTechnique(p,k,t,x,y);
      break;
    case 'separate':
      separation(p,t);
      break;
    case 'knockdown':
    case 'lowKick':
    case 'charge':
    case 'intervene':
    case 'headhunter':
    case 'pummel':
    case 'cry':
      barbAct(p,k,t,st);
      break;
    case 'bomb':
      hurt(p,t,st.unarmed,1);
      t.armor=Math.max(0,t.armor-1);
      break;
    case 'beetle':
      context.state.fam=context.state.fam.filter(f=>f.owner!==p.id||f.turret32||isCrownRat(f));
      context.state.fam.push({id:'f'+p.id,owner:p.id,name:'Escarabajo',x,y,hp:6+(hasTalent(p,'signature')?3:0),max:6+(hasTalent(p,'signature')?3:0),dmg:3+Math.floor(effectiveAttr(p,8)/3)+(hasTalent(p,'signature')?2:0),armor:0,taunt:1});
      log(p.name+' despliega su familiar.');
      break;
    case 'normal':
      if(t.id.startsWith('e')&&t.aberration&&!isRegionBoss(t)&&t.hp<=6){
        t.hp=0;
        log(p.name+' destierra a '+t.name+'.')
      }else{
        t.root=0;
        t.stun=0;
        t.slow=0;
        t.shield=0;
        t.boost=0;
        t.empower=0;
        t.renew=[];
        t.rejuv=[];
        t.seed=null;
        t.thorns={};
        t.subtle=false;
        t.calm={};
        t.tiger=false;
        t.bear=false;
        t.wolf=false;
        t.wolfTurns=0;
        t.fury=false;
        context.state.party.forEach(a=>{
          if(a.pain)delete a.pain[t.id]
        });
        t.physBoost=0;
        t.corrupt=0;
        t.distortionMarks=0;
        log(p.name+' disipa los efectos de '+t.name+'.')
      }
      break;
    case 'barrier':
      context.state.walls.push({x,y,ttl:2});
      log(p.name+' levanta una barrera de Éter.');
      break;
    case 'liberate':
      t.root=0;
      t.slow=0;
      t.shield=4+(hasTalent(p,'signature')?3:0);
      log(p.name+' libera y protege a '+t.name+'.');
      break;
    case 'chrono':
      context.state.enemies.filter(e=>alive(e)&&distance(e,{x,y})<=(hasTalent(p,'signature')?2:1)).forEach(e=>e.stun=1);
      log(p.name+' detiene el tiempo en una cronosfera.');
      break;
    case 'echo':
      hurt(p,t,Math.ceil((st.unarmed)*(hasTalent(p,'signature')?1:.75))+weaponPower(p),0);
      break;
    case 'link':
      p.echo=echoSource(t);
      log(p.name+' reproduce la técnica de '+t.name+'.');
      break;
    case 'echoGuard':
      p.shield=3;
      log(p.name+' activa una protección imitada.');
      break;
    default:
      advancedAct(p,k,t,x,y,st);
      break;
  }
}
