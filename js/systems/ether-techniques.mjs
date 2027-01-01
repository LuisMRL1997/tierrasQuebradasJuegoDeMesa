import { ULTIMATE_LEVEL } from '../data/player-progression.mjs';
// Éter: habilidades, validación y ciclo de combate.
import { resonanceBurst } from "./ether-innate-resonance.mjs";
export function createEtherTechniques(context) {
  function evRank(p,k){
    return p?.cls==='evocador'?((0,context.hasTalent)(p,k+'3')?3:(0,context.hasTalent)(p,k+'2')?2:(0,context.hasTalent)(p,k)?1:0):0
  }
  function evOwner(id){
    return context.state.party.find(p=>p.id===id)
  }
  function evN(p,k){
    return (0,context.rank)(p,k)||1
  }
  function evCrit(p){
    return (p.attacks+1)%(0,context.getStats)(p).critEvery===0
  }
  function evCanFree(p,k){
    return k==='evpath'&&evRank(p,'evTransit')>=2&&!p.evCombatUsed?.[k]||k==='evguard'&&(p.evCombatUsed?.[k]||0)<evRank(p,'evFreeGuard');
  }
  function evArea(p,t,n,label){
    return (0,context.airDamage)(p,t,n+(0,context.weaponPower)(p)+(0,context.area58)(p)+(p.castBonus||0),label)
  }
  function beginEvocationTurn(next, p){
    if(!(0,context.alive)(p))return;
    for(const t of [...context.state.party,...context.state.enemies,...context.state.fam]){
      if(t.evRes)delete t.evRes[p.id];
      for(const k of ['evAnchor'])if(t[k]?.owner===p.id)delete t[k];
      if(t.evShield?.owner===p.id&&evRank(p,'evRepair'))t.evShield.dur=Math.min(t.evShield.max,t.evShield.dur+evRank(p,'evRepair'));
    }
    next(p);
    if(p.cls==='evocador'){
      let units=(0,context.evSkeletons)(p);
      for(const f of units.slice(Math.max(0,p.fv))){
        f.hp=0;
        (0,context.log)(f.name+' desaparece por falta de Voluntad.');
      }
      for(const f of units){
        f.acted=false;
        f.moved=false;
      }
    }
  }
  function evTwinAmmo(p,t){
    return context.EV_TWIN_AMMO.find(k=>(0,context.wildAmmoCount)(p,k)>0&&(!t||(0,context.distance)(p,t)<=(0,context.ammoRange)(p,k)));
  }
  function evTwinShot(p,t){
    if(!evRank(p,'evTwin')||!(0,context.alive)(t)||!(0,context.normEnemy)(t))return;
    const k=evTwinAmmo(p,t);
    if(!k)return;
    const n=Math.max(0,(0,context.ammoDamage)(p,k,false)-(0,context.distDamageCut)(p));
    (0,context.wildConsume)(p,k);
   // El proyectil físico no es magia ni una habilidad adicional. Conserva la mitigación normal.
    const ctx=context.normContext;
    context.normContext=null;
    try{
      const d=(0,context.presenceHit)(p,t,n);
      (0,context.log)(p.name+' · Proyectil gemelo ('+(0,context.wildAmmoName)(k)+'): '+d+' daño a '+t.name+'.');
    }
   finally{
      context.normContext=ctx;
    }
  }
  const evTalOptionsLayer = delegate => function(p){
    return p.cls==='evocador'?[...new Set(Object.entries(context.EV_TAL).flatMap(([k,v])=>v.slice(1).flatMap((text,i)=>text?[i?k+(i+1):k]:[])))]:delegate(p)
  };
  const evCanLayer = delegate => function(p,k){
    if(!Object.hasOwn(context.EV_SKILLS,k))return delegate(p,k);
    if(p.cls!=='evocador'||!(0,context.personalUsable)(p)||!(0,context.rank)(p,k)||(p.actions<1&&!(0,context.freePath)(p,k)&&!(0,context.ossFree31)(p,k))||(0,context.normBlocked)(p,k))return false;
    if(context.EV_ULT.includes(k)&&(p.level<ULTIMATE_LEVEL||p.ultUsed))return false;
    if(context.EV_ONCE.includes(k)&&p.evCombatUsed?.[k])return false;
    if(context.EV_TURN.includes(k)&&p.used?.[k])return false;
    if((0,context.isBone31)(k)&&!context.state.fam.some(t=>(0,context.skeleton31)(t)&&(0,context.distance)(p,t)<=(0,context.abilityRange)(p,k)))return false;
    if(k==='evraise'&&(0,context.evSkeletons)(p).length>=1+evRank(p,'evArmy'))return false;
    return true;
  };
  const evValidLayer = delegate => function(p,k,x,y){
    if(!Object.hasOwn(context.EV_SKILLS,k))return delegate(p,k,x,y);
    if(!(0,context.canUseSkill)(p,k)||(0,context.distance)(p,{x,y})>(0,context.skillDef)(p,k)[2])return false;
    let t=(0,context.at)(x,y),d=context.EV_SKILLS[k];
    if(k==='evHaven')return x>=0&&x<10&&y>=0&&y<10&&!(0,context.wall)(x,y);
    if(k==='evBurst')return (0,context.skeleton31)(t);
    if(k==='evBone')return (0,context.chosen31)(p)&&(0,context.alive)(t)&&context.state.party.includes(t)&&!t.bone31;
    if(k==='evFinal')return (0,context.alive)(t)&&t!==p&&context.state.party.includes(t)&&!t.final31;
    if(k==='evSleep')return (0,context.alive)(t)&&context.state.party.includes(t)&&!t.sleep31;
    if(k==='evwall')return (0,context.evWallCells)(x,y).every(c=>(0,context.free)(c.x,c.y)&&(0,context.distance)(p,c)<=(0,context.skillDef)(p,k)[2]);
    if(k==='evraise'||k==='evrevive')return (0,context.free)(x,y)&&!!(0,context.evCorpse)(k,x,y);
    if(d[1]==='ally')return (0,context.alive)(t)&&t.id.startsWith('p')&&(k!=='evpreserve'||!t.evPreserve);
    if(d[1]==='self')return t===p;
    if(!(0,context.alive)(t)||!(0,context.normEnemy)(t))return false;
    if(k==='evpossess')return !(0,context.distBoss)(t)&&!t.evPossess&&context.state.enemies.some(e=>e!==t&&(0,context.alive)(e));
    if(k==='evprison')return !t.evPrison?.[p.id];
    return true;
  };
  const evDescLayer = delegate => function(p,k,n=evN(p,k)){
    if(!Object.hasOwn(context.EV_SKILLS,k))return delegate(p,k,n);
    if(k==='evShockWave'||k==='evEnergyDischarge')return `${n+2} daño base + arma y Astucia. `+(k==='evShockWave'?'Añade una carga adicional a cada estructura del objetivo al impactar.':'Libera toda la Resonancia corporal alrededor del objetivo, sin incluirlo.');
    let d={...(0,context.descriptions31)(p,n),evshield:`${n} protección, ${n+2} durabilidad; se desgasta por golpe; acumula Resonancia que detona al romperse o al terminar el turno del portador. No se acumula.`,evwall:`3 segmentos de ${2*n+1+(evRank(p,'evWallTal')>=3?4:evRank(p,'evWallTal')?2:0)} PS; un muro activo. Cada segmento acumula Resonancia por impacto y detona al romperse o al terminar el turno de su creador.`,evpreserve:'Evita una muerte, dejando 1 PS (o más con Fortaleza espiritual).',evanchor:'Libera de inmovilización e impide nuevos anclajes hasta tu turno.',evcrystal:`${n} daño inicial + arma y Astucia; 1 cristal. Al final del turno explotan por N² + Maestría de Éter (máx. 3 cristales, 4 con talento).`,evlance:`${2*n+4} daño inicial + arma y Astucia; 2 cristales e inmovilización un turno.`,evpath:context.EV_SKILLS.evpath[4]+' Una vez por turno.',evchill:`${n+1} daño + arma y Astucia; −1 movimiento y −${n} daño del próximo ataque.`,evmist:`${n+1} daño + arma y Astucia; 1 carga de Entumecimiento (${5-evRank(p,'evDeepMist')} para aturdir).`,evprison:`Inmoviliza 2 turnos; ${n+1+(evRank(p,'evChains')?p.level+2*Number(evRank(p,'evChains')>=3):0)} daño al final de cada turno. Acumula Resonancia por impacto y la libera alrededor del portador.`,evbind:`Reduce 2 casillas de movimiento (mínimo 1) durante 2 turnos. Acumula Resonancia por impacto y la libera alrededor del portador.`,evraise:`Esqueleto: ${n+1+(evRank(p,'evBones')?p.level:0)} PS, ${n} daño, 2 movimiento; 1 FV disponible para mantener.`,evmortify:`Durante 2 turnos, primera acción ofensiva: ${n+1+(evRank(p,'evTorment')?p.level+2*Number(evRank(p,'evTorment')>=3):0)} daño.`,evshock:`${n+2} daño + arma y Astucia; Resonancia: ${n+1+(evRank(p,'evProtect')>=2?p.level+2*Number(evRank(p,'evProtect')>=3):0)} daño de represalia.`,evimpact:`${2*n} daño + arma y Astucia; activa una Resonancia propia.`,evguard:`${n+1} daño + arma y Astucia; escudo 1/${n+1} o restaura ${n+1} durabilidad.`,evwave:`${n+1} daño + arma y Astucia a enemigos en radio ${1+Number(evRank(p,'evExpand')>0)}; Resonancia.`,evrupture:`${n+2} daño + arma y Astucia; ${1+Number(evRank(p,'evFracture')>0)} carga(s) de Entumecimiento.`,evtear:`${2*n+3} daño inicial + arma y Astucia; ${n+1} daño por ataque durante 2 turnos.`,evrain:`Enemigos en radio movimiento +3: ${p.level} daño base + arma y Astucia, 3 cristales.`,evrevive:`Reanima un aliado con hasta ${p.level+3} PS, 0 FV.`,evpossess:'Controla un turno enemigo; elige su objetivo y tipo de ataque. No funciona en jefes.'}[k];
    return d+(context.EV_ONCE.includes(k)?' · Una vez por combate.':context.EV_TURN.includes(k)?' · Una vez por turno.':'')+(evCanFree(p,k)?' · Próximo uso sin FV.':'');
  };
  const evDefLayer = delegate => function(p,k){
    if(!Object.hasOwn(context.EV_SKILLS,k)){
      let d=delegate(p,k);
      return k==='move'&&p.evPath&&d?[d[0],d[1],d[2]+(p.evPath.bonus||0),d[3],d[4]]:d;
    }
    let d=context.EV_SKILLS[k],cost=evCanFree(p,k)?0:(0,context.rankedFVCost)(p,k);
    return [d[0],d[1],(0,context.abilityRange)(p,k),cost+(0,context.normMax)(p,'normInterf'),(0,context.skillDescription)(p,k)];
  };
  const evAdvancedLayer = delegate => function(p,k,t,x,y,st){
    if(!Object.hasOwn(context.EV_SKILLS,k))return delegate(p,k,t,x,y,st);
    let n=evN(p,k),crit=evCrit(p),hit=(b)=>{
      let v=(0,context.hurt)(p,t,b);
      return (0,context.alive)(t)&&!t.dodged;
    };
    p.used[k]=true;
    p.evCombatUsed??={};
    p.evCombatUsed[k]=(p.evCombatUsed[k]||0)+1;
    if(context.EV_ULT.includes(k))p.ultUsed=true;
    switch(k){
      case'evAegis':
      case'evHaven':
      case'evBurst':
      case'evWither':
      case'evBone':
      case'evGrowth':
      case'evSleep':
      case'evDivine':
      case'evFinal':
        (0,context.cast31)(p,k,t,x,y,n);
        break;
      case'evshield':
        (0,context.evShieldSet)(p,t,n,n+2);
        break;
      case'evwall':
        {
          let cells=(0,context.evWallCells)(x,y);
          for(const f of context.state.fam)if(f.evWall&&f.owner===p.id)f.hp=0;
          let hp=2*n+1+(evRank(p,'evWallTal')>=3?4:evRank(p,'evWallTal')?2:0);
          for(const c of cells)(0,context.evSpawn)(p,c.x,c.y,{name:'Muro de cristal',icon:'▥',evWall:true,hp,max:hp,dmg:0,move:0,armor:Number(evRank(p,'evWallTal')>=2)});
          break;
        }
      case'evpreserve':
        t.evPreserve={owner:p.id};
        break;
      case'evanchor':
        t.evAnchor={owner:p.id};
        t.root=0;
        delete t.evLance;
        delete t.evPrison;
        delete t.evBind;
        break;
      case'evpath':
        (0,context.grantPath)(p,t);
        break;
      case'evcrystal':
        {
          let r=evRank(p,'evCrystalRes'),c=t.evCrystal?.count||0;
          if(hit(1+(c&&r?(r>=2?c+Number(r>=3):1):0)))(0,context.evCrystals)(p,t,1+Number(crit&&evRank(p,'evCritCrystal')>0));
          evTwinShot(p,t);
          break;
        }
      case'evlance':
        if(hit(n+5)){
          t.evLance=1;
          (0,context.evCrystals)(p,t,2+Number(crit&&evRank(p,'evCritCrystal')===2));
        }
        break;
      case'evchill':
        if(hit(2))t.evChill={move:1,damage:n};
        break;
      case'evmist':
        if(hit(2))(0,context.evMist)(p,t,1);
        break;
      case'evprison':
        (0,context.evMap)(t,'evPrison')[p.id]={turns:2,damage:n+1+(evRank(p,'evChains')?p.level+2*Number(evRank(p,'evChains')>=3):0),resonance:0};
        break;
      case'evbind':
        {
          const map=(0,context.evMap)(t,'evBind');
          map[p.id]={turns:2,resonance:map[p.id]?.resonance||0};
        }
        break;
      case'evraise':
        {
          let dead=(0,context.evCorpse)(k,x,y);
          if(!dead)break;
          dead.evCorpseUsed=true;
          let hp=n+1+(evRank(p,'evBones')?p.level:0);
          (0,context.evSpawn)(p,x,y,{name:'Esqueleto',icon:'💀',evSkeleton:true,hp,max:hp,dmg:n,armor:Math.max(0,evRank(p,'evBones')-1)});
          break;
        }
      case'evmortify':
        (0,context.evMap)(t,'evMortify')[p.id]={turns:2,damage:n+1+(evRank(p,'evTorment')?p.level+2*Number(evRank(p,'evTorment')>=3):0),hits:0};
        break;
      case'evShockWave':
      case'evEnergyDischarge': {
        let raw=0;
        (0,context.hurt)(p,t,3,0,true,true,value=>{raw=value});
        if(raw<=0||t.dodged)break;
        if(k==='evShockWave'){
          for(const key of ['evPrison','evBind'])for(const effect of Object.values(t[key]||{})){
            effect.resonance=Math.min(Number.MAX_SAFE_INTEGER,(effect.resonance||0)+1);
          }
        }else{
          const charges=p.evInnate||0;
          delete p.evInnate;
          resonanceBurst(context,context.evMastery,t,p,charges,'Descarga de energía',0,1,t);
        }
        break;
      }
      case'evshock':
        if(hit(3))(0,context.evRes)(p,t,n,crit?evRank(p,'evCritRes'):0);
        if(!p.talTurn.evDefShock&&evRank(p,'evDefShock')){
          p.talTurn.evDefShock=true;
          if(p.evShield)p.evShield.dur=Math.min(p.evShield.max,p.evShield.dur+evRank(p,'evDefShock'));
        }
        break;
      case'evimpact':
        if(hit(n+1)&&(0,context.evDetonate)(t,p.id)&&evRank(p,'evRepercussion'))for(const e of context.state.enemies.filter(e=>e!==t&&(0,context.alive)(e)&&(0,context.distance)(e,t)<=1))(0,context.evTick)(e,evRank(p,'evRepercussion')>=2?p.level+2*Number(evRank(p,'evRepercussion')>=3):1,'Repercusión');
        break;
      case'evguard':
        hit(2);
        (0,context.evShieldSet)(p,p,1,n+1,true);
        break;
      case'evwave':
        for(const e of context.state.enemies.filter(e=>(0,context.alive)(e)&&(0,context.distance)(e,p)<=1+Number(evRank(p,'evExpand')>0))){
          evArea(p,e,n+1,'Onda etérea');
          if(!e.dodged)(0,context.evRes)(p,e,evN(p,'evshock'),0,evRank(p,'evExpand')===2);
        }
        break;
      case'evrupture':
        if(hit(3)&&(0,context.evMist)(p,t,1+Number(evRank(p,'evFracture')>0))&&evRank(p,'evFracture')>=2)(0,context.evTick)(t,p.level+2*Number(evRank(p,'evFracture')>=3),'Fractura espiritual');
        break;
      case'evtear':
        if(hit(n+4)){
          (0,context.evMap)(t,'evTear')[p.id]={turns:2,damage:n+1};
          if(evRank(p,'evDetach'))(0,context.evMist)(p,t,2);
        }
        break;
      case'evrain':
        for(const e of context.state.enemies.filter(e=>(0,context.alive)(e)&&(0,context.distance)(p,e)<=st.move+3)){
          evArea(p,e,p.level,'Lluvia de cristales');
          if(!e.dodged)(0,context.evCrystals)(p,e,3);
        }
        break;
      case'evrevive':
        {
          let a=(0,context.evCorpse)(k,x,y);
          if(a){
            a.hp=Math.min((0,context.getStats)(a).hp,p.level+3);
            a.fv=0;
            a.actions=context.state.order.indexOf(a.id)>context.state.active?(0,context.getStats)(a).actions:0;
            a.root=0;
            a.slow=0;
            a.stun=0;
            (0,context.log)(a.name+' vuelve a la vida.');
          }
          break;
        }
      case'evpossess':
        t.evPossess={owner:p.id,target:null,magic:false,destination:'auto',ready:false};
        (0,context.log)(t.name+' queda poseído durante su siguiente turno.');
        break;
    }
  };
  function cleanupEther(){
    if(context.state?.phase==='battle'){
      for(const f of context.state.fam)if((f.evWall||f.evSkeleton)&&!(0,context.alive)(evOwner(f.owner)))f.hp=0;
    }
  }
  function resetEtherEncounter(){
    for(const p of context.state.party)for(const k of context.EV_FIELDS)delete p[k];
  }
  const evPendingLayer = delegate => function(p){
    return delegate(p)||context.state.enemies.some(e=>(0,context.alive)(e)&&e.evPossess?.owner===p?.id&&!e.evPossess.ready);
  };
  const ev108DescLayer = delegate => function(p,k,n=evN(p,k)){
    const desc=delegate(p,k,n);
    if(k!=='evcrystal'||!evRank(p,'evTwin'))return desc;
    return desc+' · Proyectil gemelo: +1 arrojadiza física si hay munición y alcance; no gasta otra acción ni FV.';
  };
  return {
    evRank,
    evTalOptionsLayer,
    evOwner,
    evN,
    evCrit,
    evCanFree,
    evCanLayer,
    evValidLayer,
    evDescLayer,
    evDefLayer,
    evArea,
    evAdvancedLayer,
    beginEvocationTurn,
    cleanupEther,
    resetEtherEncounter,
    evPendingLayer,
    evTwinAmmo,
    evTwinShot,
    ev108DescLayer
  };
}
