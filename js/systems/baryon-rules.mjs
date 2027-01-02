import { BARYON_SPECIALIZATION_LEVELS, TEMPEST_LEVEL } from '../data/player-progression.mjs';
import { isCrownRat } from './rat-summons.mjs';
// Reglas de Barión: especializaciones, creaciones y riesgo caótico.
export function createBaryonRules(context, random = () => Math.random()) {
  function chaosCount(p){
    return Number.isSafeInteger(p.chaosLoads)&&p.chaosLoads>=0?p.chaosLoads:0
  }
  function chaosChance(p,next=true){
    return Math.min(100,10*(chaosCount(p)+(next?1:0)))
  }
  function chaosRisk(p,deficit=1){
    let safe=1;
    for(let i=1;i<=deficit;i++)safe*=1-Math.min(100,10*(chaosCount(p)+i))/100;
    return Math.round((1-safe)*1000)/10;
  }
  function chaosChecks(p){
    const units=Number(p.chaosDue)||0;
    p.chaosDue=0;
    const risks=[];
    for(let i=1;i<=units;i++)risks.push(Math.min(100,10*(chaosCount(p)-units+i)));
    return risks;
  }
  function applyChaos(p){
    if(p.cls!=='conjurador'||!p.chaosDue)return;
    for(const chance of chaosChecks(p)){
      if(random()*100>=chance){
        (0,context.log)(p.name+' · Barión inestable: sin accidente ('+chance+' %).');
        continue;
      }
      const targets=context.state.party.filter(context.alive);
      if(!targets.length)continue;
      const t=targets[Math.min(targets.length-1,Math.floor(random()*targets.length))];
      const n=Math.max(1,p.level||1),v=(0,context.damage)(t,n);
      if(v>0){
        (0,context.log)(p.name+' · Reacción caótica: '+t.name+' recibe '+v+' daño.');
        if((0,context.alive)(t))(0,context.distAdd)(p,t);
      }else (0,context.log)(p.name+' · Reacción caótica: '+t.name+' evita el daño; no recibe marca.');
    }
  }
  function failedSummon(p,x,y){
    if(!p.chaosDue)return false;
    const checks=chaosChecks(p).map(chance=>random()*100<chance);
    if(!checks.some(Boolean))return false;
    let i=0;
    while(context.state.enemies.some(e=>e.id==='eDemon'+i))i++;
    let hp=2+Math.max(1,p.level||1);
    context.state.enemies.push({...(0,context.summon53)(),id:'eDemon'+i,name:'Demonio invocado',x,y,hp,max:hp,dmg:1+Math.max(1,p.level||1),armor:0,range:1,stun:0,root:0,corrupt:0,aberration:true,demon:true,maxFV:0,fv:0});
    (0,context.log)(p.name+' pierde el control de la invocación: aparece un demonio HOSTIL.');
    return true;
  }
  const specs = p=>Object.keys(context.CJ_SPEC).filter(k=>(0,context.hasTalent)(p,k));
  const freeElement = (p,k)=>specs(p).some(s=>context.CJ_SPEC[s].skill===k);
  const specLimit = p=>Math.max(1,BARYON_SPECIALIZATION_LEVELS.filter(level=>p.level>=level).length);
  const needsTempest = p=>p.cls==='conjurador'&&p.level>=TEMPEST_LEVEL&&!(0,context.hasTalent)(p,'tempestSpec');
  function validSpecs(p, legacy=false){
    const limit=legacy?(p.level>=7?3:p.level>=4?2:1):specLimit(p);
    return specs(p).length<=limit&&(!(0,context.hasTalent)(p,'tempestSpec')||p.level>=(legacy?10:TEMPEST_LEVEL))
  }
  const familiarOf = p=>(0,context.stormSelectedPet)(p);
  function familiarOnHit(f,t){
    if(f.element==='water'){
      const other=context.state.enemies.filter(e=>e!==t&&(0,context.alive)(e)&&(0,context.distance)(e,f)<=1).sort((a,b)=>a.hp-b.hp||a.id.localeCompare(b.id))[0];
      if(other){
        const d=(0,context.damage)(other,1);
        (0,context.log)(f.name+' · segunda cabeza: '+d+' daño a '+other.name+'.')
      }
    }
    if(f.element==='electric'){
      (0,context.chainLightning)(f,t,f.dmg,1,f.name);
    }
    if(!(0,context.alive)(t))return;
    if(f.element==='frost'){
      (0,context.frostChillApply)(t,1);
    }
    if(f.element==='fire'){
      t.phoenixBurn??={};
      t.phoenixBurn[f.id]=1;
      (0,context.log)(t.name+' recibe una quemadura del León de fuego.');
    }
    if(f.element==='normality')(0,context.conjPurge)(t);
    if(f.element==='distortion'){
      t.corrupt=Math.max(t.corrupt||0,1);
      t.cjCurse=true;
      (0,context.log)(t.name+' · Disformidad: −1 daño como mínimo en su próximo ataque.');
    }
  }
  function beginFamiliarTurn(next, p){
    next(p);
    if(!p)return;
    let f=familiarOf(p);
    if(f){
      f.moved=false;
      f.acted=false;
      if(f.element==='earth')f.taunt=1
    }
  }
  function useConjItem(k){
    let p=(0,context.current)();
    if(!(0,context.itemAllowed)(p,k,true))return;
    if(k==='conjknives'){
      context.selected='throwConj';
      (0,context.render)();
      return
    }
    let n=p.conjured[k].shift(),st=(0,context.getStats)(p);
    if(context.CJ_ITEMS[k].kind==='hp')(0,context.restore)(p,n);else p.fv=Math.min(st.fv,p.fv+(0,context.restValue)(p)+n+1);
    if(!['conjpotion','conjwill'].includes(k))p.actions--;
    (0,context.log)(p.name+' consume '+context.CJ_ITEMS[k].name+'.');
    (0,context.save)();
    (0,context.render)()
  }
  const prevTalentOptionsCJLayer = delegate => function(p){
    if(p.cls!=='conjurador')return delegate(p);
    if(p.level===1&&!p.id)return Object.keys(context.CJ_SPEC);
    if(needsTempest(p))return ['tempestSpec'];
    return Object.keys(context.CJ_SPEC)
  };
  const prevCanTalentCJLayer = delegate => function(p,k){
    if(p.cls!=='conjurador')return delegate(p,k);
    if(needsTempest(p))return k==='tempestSpec';
    if(k==='tempestSpec')return false;
    if(context.CJ_SPEC[k])return !(0,context.hasTalent)(p,k)&&specs(p).length<specLimit(p);
    return delegate(p,k)
  };
  const prevInitialCJLayer = delegate => function(p){
    return p.cls==='conjurador'?p.talents?.length===1&&specs(p).length===1:delegate(p)
  };
  const prevDescCJLayer = delegate => function(p,k,n=(0,context.rank)(p,k)||1){
    if(k==='immolate')return `2 daño inmediato (+Astucia y mejora), ${n+1} daño al final del turno enemigo. No acumula la quemadura de un mismo zahorí.`;
    if(k==='waterlash')return '3 daño base (+Astucia y mejora); empuja una casilla si está libre.';
    if(k==='vortex')return `1 daño base (+Astucia y mejora) a enemigos en ${(0,context.getStats)(p).move+2+n-1} casillas. No genera críticos.`;
    if(k==='stonehit')return '2 daño base (+Astucia y mejora) y provoca al objetivo hasta finalizar su próximo turno.';
    if(k==='purge')return 'Elimina efectos negativos temporales de aliados. En enemigos elimina mejoras mágicas y bloquea los efectos mágicos especiales de su próximo turno.';
    if(k==='curse')return `Reduce ${n+1} daño del próximo ataque del objetivo.`;
    if(context.CJ_ITEMS[k])return `Crea 1 ${context.CJ_ITEMS[k].name.toLowerCase()} de ${context.CJ_ITEMS[k].kind==='fv'?'recuperación igual al descanso base del destinatario +'+(context.CJ_ITEMS[k].value+n):'potencia '+(context.CJ_ITEMS[k].value+n-1)}. Una vez por combate; desaparece al comenzar otro encuentro. ${['conjpotion','conjwill'].includes(k)?'Usarlo no consume acción.':'Usarlo consume una acción.'}`;
    if(k==='summon')return `Invoca un familiar según una especialización aprendida. Nivel ${n}: +${n-1+(0,context.conjMastery)(p)} PS y daño respecto a base (incluye Maestría). Uno activo; movimiento y ataque propios. ${specs(p).map(e=>context.CJ_SPEC[e].familiar+': '+context.CJ_FAMILIAR_PASSIVE[e]).join(' ')}`;
    return delegate(p,k,n)
  };
  const prevCanUseCJLayer = delegate => function(p,k){
    if(k==='famMove'||k==='famHit'){
      let f=familiarOf(p);
      return !!f&&!f.acted&&(k==='famHit'||!f.moved)
    }
    if(k==='throwConj')return (context.state.conjured?.conjknives||[]).length>0&&!p.tiger&&!p.bear;
    if(context.CJ_ITEMS[k]&&p.conjuredUsed?.[k])return false;
    if(k.startsWith('familiar_')&&familiarOf(p))return false;
    return delegate(p,k)
  };
  const prevValidCJLayer = delegate => function(p,k,x,y){
    if(k==='famMove'||k==='famHit'){
      if(!p||!(0,context.alive)(p)||context.state.phase!=='battle'||!(0,context.canUseSkill)(p,k))return false;
      let f=familiarOf(p),t=(0,context.at)(x,y);
      return k==='famMove'?(f.element==='air'?(0,context.free)(x,y)&&(0,context.distance)(f,{x,y})<=f.move:(0,context.reachable)(f,f.move).some(c=>c.x===x&&c.y===y)):!!t&&t.id.startsWith('e')&&(0,context.distance)(f,t)<=f.range
    }
    return delegate(p,k,x,y)
  };
  const prevSkillDefCJLayer = delegate => function(p,k){
    let s=delegate(p,k);
    if(!s)return s;
    if(k==='famMove'||k==='famHit'){
      let f=familiarOf(p);
      return [s[0],s[1],f?(k==='famMove'?f.move:f.range):0,0,s[4]]
    }
    return p.cls==='conjurador'&&[...context.CJ_COMMON,...specs(p).map(k=>context.CJ_SPEC[k].skill)].includes(k)?[s[0],s[1],s[2],s[3],(0,context.skillDescription)(p,k)]:s
  };
  const prevAdvancedCJLayer = delegate => function(p,k,t,x,y,st){
    const n=(0,context.rank)(p,k)||1;
    if(k==='immolate'){
      let v=(0,context.hurt)(p,t,2);
      if(v>0&&(0,context.alive)(t)){
        t.immolation??={};
        t.immolation[p.id]=n+1;
        (0,context.log)(t.name+' queda inmolado.')
      }
      return
    }
    if(k==='waterlash'){
      let v=(0,context.hurt)(p,t,3);
      let xx=t.x+Math.sign(t.x-p.x),yy=t.y+Math.sign(t.y-p.y);
      if(v>0&&(0,context.alive)(t)&&(0,context.free)(xx,yy)){
        (0,context.enemyTravel)(t,{x:xx,y:yy});
        (0,context.log)(t.name+' es empujado por Latigazo acuático.')
      }
      return
    }
    if(k==='vortex'){
      for(const e of context.state.enemies.filter(e=>(0,context.alive)(e)&&(0,context.distance)(p,e)<=st.move+2+n-1)){
        let v=(0,context.presenceHit)(p,e,n+(0,context.weaponPower)(p,k)+(0,context.area58)(p)+(p.castBonus||0));
        (0,context.log)(p.name+' · Ciclón: '+v+' daño a '+e.name)
      }
      return
    }
    if(k==='stonehit'){
      let v=(0,context.hurt)(p,t,2);
      if(v>0&&(0,context.alive)(t))t.earthTaunt=p.id;
      return
    }
    if(k==='purge'){
      (0,context.conjPurge)(t);
      return
    }
    if(k==='curse'){
      t.corrupt=Math.max(t.corrupt||0,n+1);
      t.cjCurse=true;
      (0,context.log)(p.name+' maldice a '+t.name+' (−'+(n+1)+' daño).');
      return
    }
    if(context.CJ_ITEMS[k]){
      t.conjured??={};
      (t.conjured[k]??=[]).push(context.CJ_ITEMS[k].value+n-1);
      p.conjuredUsed??={};
      p.conjuredUsed[k]=true;
      (0,context.log)(p.name+' entrega '+context.CJ_ITEMS[k].name+' a '+t.name+'.');
      return
    }
    if(k.startsWith('familiar_')){
      const element=k.slice(9),v=context.CJ_SPEC[element];
      context.state.fam=context.state.fam.filter(f=>f.owner!==p.id||f.herbal||f.hydraHead||f.spider||f.distExtra||isCrownRat(f));
      context.state.fam.push({id:'f'+p.id,owner:p.id,name:v.familiar,element,icon:v.icon,x,y,hp:v.hp+n-1+(0,context.conjMastery)(p),max:v.hp+n-1+(0,context.conjMastery)(p),dmg:v.dmg+n-1+(0,context.conjMastery)(p),move:v.move,range:v.range,armor:element==='earth'?1:0,taunt:element==='earth'?1:0,manual:true,moved:false,acted:false});
      (0,context.log)(p.name+' invoca a '+v.familiar+'.');
      return
    }
    return delegate(p,k,t,x,y,st)
  };
  const prevActCJLayer = delegate => function(x,y){
    const p=(0,context.current)(),k=context.selected;
    if(!['famMove','famHit','throwConj'].includes(k))return delegate(x,y);
    if(!(0,context.valid)(p,k,x,y))return;
    let t=(0,context.at)(x,y);
    if(k==='throwConj'){
      const n=context.state.conjured.conjknives.shift();
      p.actions--;
      let v=(0,context.damage)(t,n);
      (0,context.log)(p.name+' arroja un cuchillo: '+v+' daño a '+t.name+'.')
    }else{
      const f=familiarOf(p);
      if(k==='famMove'){
        f.x=x;
        f.y=y;
        f.moved=true;
        (0,context.log)(f.name+' se mueve.')
      }else{
        const v=(0,context.damage)(t,f.dmg);
        f.acted=true;
        if(v>0)(0,context.familiarOnHit)(f,t);
        (0,context.log)(f.name+' ataca a '+t.name+' por '+v+'.')
      }
    }
    context.selected='move';
    (0,context.check)();
    (0,context.save)();
    (0,context.render)()
  };
  return {
    chaosCount,
    chaosChance,
    chaosRisk,
    chaosChecks,
    applyChaos,
    failedSummon,
    specs,
    freeElement,
    specLimit,
    needsTempest,
    validSpecs,
    prevTalentOptionsCJLayer,
    prevCanTalentCJLayer,
    prevInitialCJLayer,
    prevDescCJLayer,
    familiarOf,
    prevCanUseCJLayer,
    prevValidCJLayer,
    prevSkillDefCJLayer,
    familiarOnHit,
    prevAdvancedCJLayer,
    beginFamiliarTurn,
    prevActCJLayer,
    useConjItem
  };
}
