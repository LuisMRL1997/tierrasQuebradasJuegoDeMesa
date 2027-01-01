// Reglas de combate extraídas sin alterar sus claves ni su orden histórico.
import { ammoCount, ammoCountLabel, ammoEquipmentBonus, ammoPower, ammoPriority, consumeAmmo, stoneRound } from './ammunition.mjs';

export function createEnchanterProjectiles(context) {
  function isShot33(k){
    return ['pulse','enIntense','enCharged'].includes(k)
  }
  function base33(k,n){
    return k==='pulse'?2+n:k==='enIntense'?4+2*n:7+3*n
  }
  function desc33(k,n){
    return 'Consume una arrojadiza (piedra si no quedan otras). '+(0,context.base33)(k,n)+' + daño de munición + Astucia + 50 % del arma. Pistola: +1 daño y +1 alcance. '+(k==='enCharged'?'2 acciones. Ignora la protección. Resta una acción el próximo turno (mínimo 1). No cuenta para Disparo rápido.':context.S[k][4])
  }
  function enemyBudget33(e){
    return Math.max(1,(e.maxActions??e.actions??1)-(e.pulseDebt||0)-Number(!!e.heavy44))
  }
  function ammoReady33(p,k){
    if((0,context.free37)(p,k))return false;
    return (k==='pulse'||k==='enIntense')&&(0,context.echoRank)(p,'enAlt')>=(k==='pulse'?1:2)&&Number(p.altUsed33?.[k]||0)<((0,context.echoRank)(p,'enAlt')>=3?2:1)&&!p.auraSpent&&!(0,context.geniusFree)(p,k)&&!p.empower
  }
  function useAmmo33(p,k){
    return (0,context.ammoReady33)(p,k)
  }
  function shotAmmo(p){
    return ammoPriority(p).find(k=>ammoCount(p,k)>0)
  }
  function shotReach(p,k,ammo){
    // Rango base del lanzamiento + bonificación original del pulso (3/5).
    return (0,context.ammoRange)(p,ammo)+(k==='enCharged'?5:3)+(0,context.tier40)((0,context.weapon32)(p,'enFocus'))
  }
  function shotPower(p,ammo){
    // hurt ya añade una vez el daño con arma y el de habilidades.
    return ammoPower(p,ammo)+ammoEquipmentBonus(p,context.weaponFamily)+(0,context.weapon32)(p,'enDrive')
  }
  const describePulse = function(p,k,n){
    return (0,context.isShot33)(k)?(0,context.desc33)(k,n||(0,context.rank)(p,k)||1):(0,context.descOld33)(p,k,n)
  };
  const definePulse = function(p,k){
    if((0,context.explosive34)(k)){
      const d=(0,context.def33)(p,k).slice(),r=(0,context.echoRank)(p,'enPlasma');
      d[0]+=' · '+(0,context.left34)(p,k)+'/'+(0,context.limit34)(k,(0,context.rank)(p,k)||1);
      if(k==='enGrenade'){
        if(r)d[1]='enemy';
        d[4]+=(r?' Se adhiere a un enemigo.':' Elige una casilla.')+' Radio '+(r===3?2:1)+'.'+(r>=2?' Impacto inicial: '+2*(r-1)+'.':'')
      }
      return d
    }
    if(!(0,context.isShot33)(k))return (0,context.def33)(p,k);
    const ammo=shotAmmo(p);
    return [context.S[k][0],'enemy',shotReach(p,k,ammo),(0,context.free37)(p,k)||(0,context.geniusFree)(p,k)||(0,context.useAmmo33)(p,k)?0:context.S[k][3]+(0,context.normMax)(p,'normInterf'),(0,context.desc33)(k,(0,context.rank)(p,k)||1)+' · Munición: '+(0,context.wildAmmoName)(ammo)+' ('+ammoCountLabel(ammoCount(p,ammo))+')']
  };
  const allowPulse = function(p,k){
    return ((0,context.free37)(p,k)||!(0,context.isShot33)(k)||p.actions>=(k==='enCharged'?2:1))&&(0,context.use33)(p,k)
  };
  function shoot33(p,t,k){
    function fire(q,key,ammo){
      const n=(0,context.rank)(p,key)||1,power=shotPower(p,ammo);
      consumeAmmo(p,ammo);
      p.casting=key;
      (0,context.log)(p.name+' · '+context.S[key][0]+' · '+(0,context.wildAmmoName)(ammo));
      (0,context.hurt)(p,q,(0,context.base33)(key,n)-n+1+power,key==='pulse'?1:key==='enIntense'?Math.ceil((q.armor||0)/2):Infinity)
    }
    const bonus=p.castBonus;
    try{
      fire(t,k,shotAmmo(p));
      if(k==='enCharged'){
        if((0,context.alive)(t)){
          t.pulseDebt=(t.pulseDebt||0)+1;
          (0,context.log)(t.name+' · Próximo turno: '+(0,context.enemyBudget33)(t)+' acción(es).')
        }
        return
      }
      const r=(0,context.echoRank)(p,'enRapid');
      if(!r)return;
      p.rapid33=(p.rapid33||0)+1;
      if(p.rapid33<(r===1?4:3))return;
      p.rapid33=0;
      const key=r===3&&(0,context.rank)(p,'enIntense')?'enIntense':'pulse',ammo=shotAmmo(p),reach=shotReach(p,key,ammo);
      const canReach=e=>(0,context.alive)(e)&&(0,context.distance)(p,e)<=reach+((0,context.lights44)(e)[0]?.reach||0);
      const q=context.state.enemies.filter(e=>e!==t&&canReach(e)).sort((a,b)=>(0,context.distance)(p,a)-(0,context.distance)(p,b))[0]||(canReach(t)?t:null);
      if(!q)return;
      const f=(0,context.echoRank)(p,'enFeedback');
      p.forcePulse33=f>0&&p.pulseCrit33;
      p.extraBoost33=f>=3||f===2&&q===t;
      p.castBonus=0;
      (0,context.log)('Disparo rápido · '+context.S[key][0]+' contra '+q.name);
      fire(q,key,ammo)
    }finally{
      p.casting=k;
      p.castBonus=bonus;
      delete p.forcePulse33;
      delete p.extraBoost33;
      delete p.pulseCrit33
    }
  }
  function explosive34(k){
    return ['enGrenade','enContact','enProximity'].includes(k)
  }
  function limit34(k,n){
    return k==='enGrenade'?[0,3,4,6,7,9][n]:1+Math.floor((n-1)/2)
  }
  function left34(p,k){
    return (0,context.limit34)(k,(0,context.rank)(p,k)||1)-(p.spent34?.[k]||0)
  }
  function center34(g){
    if(g.target){
      const t=context.state.enemies.find(e=>e.id===g.target);
      if(t){
        g.x=t.x;
        g.y=t.y
      }
      if(!t||!(0,context.alive)(t))g.target=null
    }
    return g
  }
  function beginGrenadeTurn(next, p){
    if(p&&(0,context.alive)(p)&&context.state.grenades34?.length){
      const due=context.state.grenades34.filter(g=>g.owner===p.id);
      context.state.grenades34=context.state.grenades34.filter(g=>g.owner!==p.id);
      (0,context.detonate39)(p,due)
    }
    return next(p)
  }
  function robot35(k){
    return k==='enRepair'||k==='enShoulder'
  }
  function count35(p,k){
    return context.state.party.filter(a=>a[k]?.owner===p.id).length
  }
  function limit35(p,k){
    return 1+Number((0,context.hasTalent)(p,'enRobotics'))+(0,context.echoRank)(p,k==='enRepair'?'enMaintenance':'enArtillery')
  }
  function cap35(t){
    return 4+(t.n||1)
  }
  function reach35(n){
    return [0,3,3,4,4,5][n]
  }
  function bonus35(n){
    return [0,0,1,1,2,3][n]
  }
  function eligible35(t,k){
    return (0,context.alive)(t)&&context.state.party.includes(t)&&!t[k]&&(k!=='enRepair'||t.suit37||(0,context.getStats)(t).dur>0)
  }
  function ammo35(p){
    const keys=(0,context.barbAmmo)(p);
    return keys.includes(p.ammo35)?p.ammo35:keys[0]
  }
  function install35(p,k,t){
    const unit=t[k]={owner:p.id,n:(0,context.rank)(p,k)||1};
    if(k==='enShoulder'){
      unit.rounds32=[];
      (0,context.storeShot35)(p,unit,(0,context.ammo35)(p))
    }
    (0,context.log)(p.name+' instala '+context.S[k][0]+' en '+t.name)
  }
  function rate35(n){
    return 1+Math.floor((n-1)/2)
  }
  function maxDur35(p,base){
    return base+(base>0&&Number.isInteger(p.enRepair?.n)?Math.max(0,Math.min(5,p.enRepair.n)):0)
  }
  function repair35(p){
    if(!(0,context.alive)(p)||!p.enRepair)return;
    if(p.suit37){
      const s=p.suit37,d=Math.min(s.max-s.hp,(0,context.rate35)(p.enRepair.n));
      s.hp+=d;
      if(d)(0,context.log)('Robot de reparación · +'+d+' PS del exotraje');
      return
    }
    const st=(0,context.getStats)(p),old=p.armorDur||0;
    const ceiling=old<st.dur?st.dur:(0,context.maxDur35)(p,st.dur);
    if(old>=ceiling)return;
    const broken=p.armorBroken;
    p.armorDur=Math.min(ceiling,old+(0,context.rate35)(p.enRepair.n));
    p.armorBroken=false;
    p.armor=(0,context.getStats)(p).armor;
    if(broken&&context.ARM[p.gear?.armor||0].actions===1&&p.actions>0)p.actions++;
    (0,context.log)('Robot de '+p.name+' · +'+(p.armorDur-old)+' de durabilidad'+(old>=st.dur?' temporal':''))
  }
  function fire35(p){
    const unit=p?.enShoulder;
    if(!(0,context.alive)(p)||!unit)return false;
    const owner=context.state.party.find(a=>a.id===unit.owner);
    if(!owner)return false;
    const target=context.state.enemies.filter(e=>(0,context.alive)(e)&&(0,context.distance)(e,p)<=(0,context.reach35)(unit.n)).sort((a,b)=>(0,context.distance)(a,p)-(0,context.distance)(b,p)||a.hp-b.hp)[0];
    if(!target)return false;
    const shot=unit.rounds32.shift()??stoneRound(),v=(0,context.turret58)(owner,target,shot.power+(0,context.bonus35)(unit.n));
    (0,context.log)('Torreta de hombro de '+p.name+' · '+shot.name+' inflige '+v+' a '+target.name);
    return true
  }
  function reload35(p,t,k){
    const unit=t?.enShoulder;
    if(!(0,context.alive)(p)||!(0,context.alive)(t)||(0,context.current)()!==p||context.state.phase!=='battle'||unit?.owner!==p.id||!(0,context.barbAmmo)(p).includes(k)||unit.rounds32.length>=(0,context.cap35)(unit))return;
    (0,context.storeShot35)(p,unit,k)
  }
  return {
  isShot33,
  base33,
  desc33,
  enemyBudget33,
  ammoReady33,
  useAmmo33,
  describePulse,
  definePulse,
  allowPulse,
  shoot33,
  explosive34,
  limit34,
  left34,
  center34,
  beginGrenadeTurn,
  robot35,
  count35,
  limit35,
  cap35,
  reach35,
  bonus35,
  eligible35,
  ammo35,
  install35,
  rate35,
  maxDur35,
  repair35,
  fire35,
  reload35
 };
}
