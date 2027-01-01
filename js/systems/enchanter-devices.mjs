// Reglas de combate extraídas sin alterar sus claves ni su orden histórico.
import { stoneRound } from './ammunition.mjs';

export function createEnchanterDevices(context) {
  function weapon32(p,k){
    return p?.weapon32?.k===k?p.weapon32.n:0
  }
  function enchantDesc32(k,n){
    const row=context.enchants32[k];
    if(row?.[1]==='arma')return (0,context.description40)(k,n);
    if(row)return 'Encanta la armadura · +'+(0,context.scale41)(n)+' '+row[2]+'. Hasta fin del combate. Sustituye el encantamiento de esa pieza.';
    const base=context.S[k][4];
    if(k==='enRepair')return base+' +'+(0,context.rate35)(n)+' de durabilidad, incluso si está rota. Si ya está completa, acumula hasta +'+n+' de durabilidad temporal.';
    if(k==='enShoulder')return base+' Cargador de '+(4+n)+'. Alcance '+(0,context.reach35)(n)+' · daño del proyectil + '+(0,context.bonus35)(n)+'. Una por personaje.';
    if(k==='enSuper')return base+' '+([0,250,260,275,290,300][n])+' % del golpe antes de la protección. Sobrecapacidad añade parte de tu Astucia. Requiere arma cuerpo a cuerpo.';
    if(k==='enSkate')return base+' +'+(n+4)+' casillas en ese movimiento.';
    if(k==='turret')return base+' Cargador de '+(4+n)+'. Radio '+(2+n)+' · '+(8+2*(n-1))+' PS. Daño de munición + '+(n+1)+'. Una por encantador.';
    return base+' '+(0,context.limit34)(k,n)+' carga(s) por combate. '+(2*n+(k==='enContact'?4:2))+' + Astucia de daño.'
  }
  const describeDevices = function(p,k,n=(0,context.rank)(p,k)||1){
    return context.tech32[k]||k==='turret'?(0,context.enchantDesc32)(k,n):(0,context.oldDesc32)(p,k,n)
  };
  const defineDevices = function(p,k){
    const d=(0,context.def32)(p,k);
    if(!d)return d;
    const r=d.slice();
    if(context.tech32[k]||k==='turret')r[4]=(0,context.enchantDesc32)(k,(0,context.rank)(p,k)||1);
    if((0,context.robot35)(k)&&r[3]>0)r[3]=2+(0,context.normMax)(p,'normInterf');
    if((0,context.robot35)(k)&&context.state?.phase==='battle')r[4]+=' Instalados '+(0,context.count35)(p,k)+'/'+(0,context.limit35)(p,k)+'.';
    if((k==='enSuper'||k==='enSkate')&&r[3]>0)r[3]=1+(0,context.normMax)(p,'normInterf');
    if(k==='move'&&p.rollers32){
      r[2]+=p.rollers32;
      r[4]='Patines · movimiento gratuito hasta '+r[2]+' casillas.'
    }
    if((0,context.tier40)((0,context.weapon32)(p,'enFocus'))&&r[2]>0&&r[1]!=='self'&&!(0,context.contactSkill)(k)&&!context.AC_MELEE.includes(k)&&(0,context.skillPool)(p).includes(k))r[2]+=(0,context.tier40)((0,context.weapon32)(p,'enFocus'));
    return r
  };
  function launcher32(p){
    return context.state.fam.find(t=>t.turret32&&t.owner===p.id&&(0,context.alive)(t))
  }
  function ammo32(p){
    return (0,context.barbAmmo)(p).includes(p.ammo32)?p.ammo32:(0,context.barbAmmo)(p)[0]
  }
  function load32(p,t,k){
    if(!(0,context.alive)(t)||!(0,context.alive)(p)||t.owner!==p.id||!(0,context.wildAmmoCount)(p,k)||t.rounds32.length>=(0,context.cap35)(t))return;
    return (0,context.storeShot35)(p,t,k)
  }
  function storeShot35(p,t,k){
    const shot={name:(0,context.wildAmmoName)(k,p),power:(0,context.round58)(p,k)};
    (0,context.wildConsume)(p,k);
    t.rounds32.push(shot);
    (0,context.log)('Torreta · carga '+shot.name)
  }
  function fireTurrets32(){
    for(const t of context.state.fam.filter(t=>(0,context.alive)(t)&&t.turret32)){
      const owner=context.state.party.find(p=>p.id===t.owner);
      if(!(0,context.alive)(owner))continue;
      const e=context.state.enemies.filter(e=>(0,context.alive)(e)&&(0,context.distance)(e,t)<=t.range).sort((a,b)=>(0,context.distance)(t,a)-(0,context.distance)(t,b)||a.hp-b.hp)[0];
      if(!e)continue;
      const loaded=t.rounds32.length,shot=t.rounds32.shift()??stoneRound(),v=(0,context.turret58)(owner,e,shot.power+t.dmg);
      (0,context.log)('Torreta · '+shot.name+' inflige '+v+' a '+e.name);
      if(loaded&&!t.rounds32.length&&(0,context.echoRank)(owner,'enDestruct'))(0,context.explode38)(t)
    }
  }
  function route32(t,q,steps){
    if(steps<=1||!q.d)return [q];
    const direct=[];
    let a0=t.x,b0=t.y;
    for(let i=0;i<steps;i++){
      a0+=Math.sign(q.x-a0);
      b0+=Math.sign(q.y-b0);
      if(!(0,context.free)(a0,b0))break;
      direct.push({x:a0,y:b0});
      if(a0===q.x&&b0===q.y)return direct
    }
    const queue=[{x:t.x,y:t.y,path:[]}],seen=new Set();
    for(const a of queue){
      if(a.path.length>=steps)continue;
      for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){
        const x=a.x+dx,y=a.y+dy,id=x+','+y;
        if(seen.has(id)||!(0,context.free)(x,y))continue;
        seen.add(id);
        const path=[...a.path,{x,y}];
        if(q.x===x&&q.y===y)return path;
        queue.push({x,y,path})
      }
    }
    return [q]
  }
  function trigger32(e){
    for(const mine of [...(context.state.mines32||[])]){
      if(!(0,context.alive)(e)||(0,context.distance)(e,mine)>mine.radius)continue;
      context.state.mines32=context.state.mines32.filter(m=>m!==mine);
      const p=context.state.party.find(a=>a.id===mine.owner);
      (0,context.stun44)(p,mine,e);
      for(const t of context.state.enemies.filter(t=>(0,context.alive)(t)&&(0,context.distance)(mine,t)<=mine.radius)){
        const v=(0,context.strike38)(p,t,mine.power);
        (0,context.log)(context.S[mine.k][0]+' · '+v+' a '+t.name)
      }
    }
  }
  function cast32(p,k,t,x,y){
    if((0,context.robot35)(k))return (0,context.install35)(p,k,t);
    const n=(0,context.rank)(p,k)||1;
    if(context.enchants32[k]){
      const armor=context.enchants32[k][1]==='armadura';
      if(armor)(0,context.coat44)(p,t,k,n);
  else{
        t.weapon32={k,n,owner:p.id,master47:(0,context.bonus47)(p),imbue:(0,context.echoRank)(p,'enImbue')};
        t.fv=Math.min(t.fv,(0,context.getStats)(t).fv)
      }
      (0,context.log)(t.name+' · '+context.S[k][0]+' '+n);
      return
    }
    const power=2*n+(k==='enContact'?4:2)+(0,context.skill58)(p,k)+(p.castBonus||0);
    if(k==='enSuper')p.super32=[0,250,260,275,290,300][n];
    if(k==='enSkate'){
      (0,context.ignite44)(p);
      p.rollers32=4+n;
      p.speed32=true
    }
    if((0,context.explosive34)(k)){
      p.spent34??={};
      p.spent34[k]=(p.spent34[k]||0)+1
    }
    if(k==='enGrenade'){
      const r=(0,context.echoRank)(p,'enPlasma');
      (context.state.grenades34??=[]).push({x,y,owner:p.id,target:r?t.id:null,power:power+(0,context.battlePresence)(p)+(0,context.takeCry)(p),radius:r===3?2:1});
      if(r>=2)(0,context.log)('Plasma · '+(0,context.strike38)(p,t,2*(r-1))+' de daño al adherirse a '+t.name)
    }
    if(k==='enContact'||k==='enProximity'){
      (context.state.mines32??=[]).push({x,y,k,owner:p.id,radius:Number(k==='enProximity'),power:power+(0,context.weapon32)(p,'enFocus')+(0,context.steel45)(p)+(0,context.battlePresence)(p)});
      if(k==='enProximity')for(const e of context.state.enemies)(0,context.trigger32)(e)
    }
    if(k==='turret'){
      const hp=6+2*n;
      const f={id:'fturret'+p.id,name:'Torreta automática',icon:'⚙',x,y,owner:p.id,turret32:true,n,rounds32:[],stationary:true,range:n+2,dmg:n+1,hp,max:hp,armor:1};
      context.state.fam=context.state.fam.filter(a=>a.id!==f.id);
      context.state.fam.push(f);
      (0,context.load32)(p,f,(0,context.ammo32)(p))
    }
    (0,context.log)(p.name+' · '+context.S[k][0])
  }
  const allowDevices = function(p,k){
    if((0,context.robot35)(k)&&((0,context.count35)(p,k)>=(0,context.limit35)(p,k)||k==='enShoulder'&&!(0,context.ammo35)(p)))return false;
    if((0,context.explosive34)(k)&&(0,context.left34)(p,k)<=0)return false;
    if(k==='enSuper'&&(!(0,context.contactBasic)(p)||p.super32))return false;
    if(k==='enSkate'&&(p.speed32||p.root||(0,context.evImmobile)(p)||(0,context.evAnchor)(p)))return false;
    if(k==='turret'&&(!(0,context.ammo32)(p)||(0,context.launcher32)(p)))return false;
    return (0,context.use32)(p,k)
  };
  const validateDevices = function(p,k,x,y){
    if((0,context.robot35)(k)&&!(0,context.eligible35)((0,context.at)(x,y),k))return false;
    if(['enContact','enProximity','turret'].includes(k)&&context.state.mines32?.some(q=>q.x===x&&q.y===y))return false;
    if(context.enchants32[k]&&!context.state.party.includes((0,context.at)(x,y)))return false;
    if(k==='enGrenade'&&(0,context.echoRank)(p,'enPlasma')&&!context.state.enemies.some(e=>(0,context.alive)(e)&&e.x===x&&e.y===y))return false;
    return (0,context.valid32)(p,k,x,y)
  };
  const reserveDevices = function(p){
    if(p?.cls==='encantador'&&(0,context.alive)(p)){
      if(p.hot45&&(0,context.valid)(p,'enImprove',p.x,p.y))return true;
      if(Object.keys(context.enchants32).some(k=>(0,context.rank)(p,k)&&(0,context.free44)(p,k)&&context.state.party.some(a=>(0,context.alive)(a)&&(0,context.valid)(p,k,a.x,a.y))))return true;
      if((0,context.rank)(p,'enMissile')&&context.state.enemies.some(t=>(0,context.alive)(t)&&(0,context.valid)(p,'enMissile',t.x,t.y)))return true;
      if(p.bullets37&&context.state.enemies.some(t=>(0,context.alive)(t)&&(0,context.valid)(p,'pulse',t.x,t.y)))return true;
      if((p.rollers32||(0,context.rank)(p,'enSkate')&&(0,context.canUseSkill)(p,'enSkate'))&&(0,context.reachable)(p,1).length)return true
    }
    return (0,context.pending32)(p)
  };
  return {
  weapon32,
  enchantDesc32,
  describeDevices,
  defineDevices,
  launcher32,
  ammo32,
  load32,
  storeShot35,
  fireTurrets32,
  route32,
  trigger32,
  cast32,
  allowDevices,
  validateDevices,
  reserveDevices
 };
}
