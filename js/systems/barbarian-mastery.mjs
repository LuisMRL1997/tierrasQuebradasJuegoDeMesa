import {voiceRange,frenzyShoutDamage,grantRewardAction} from './barbarian-progression-effects.mjs';
// Reglas de combate extraídas sin alterar sus claves ni su orden histórico.
export function createBarbarianMastery(context) {
  function isShout24(k){
    return ['stampede','baHymn','baProvoke','baShock','baClamor','shout','baFury','roar','cry'].includes(k)
  }
  function freeShout(p,k){
    return p?.baDirector&&k!=='baHymn'&&(0,context.isShout24)(k)
  }
  const defineHymn = function(p,k){
    const d=(0,context.priorDefinition24)(p,k);
    if(k==='move'&&p.stamp25)return ['Estampida · Mover',d[1],d[2]+5,0,'Movimiento gratuito de hasta '+(d[2]+5)+' casillas.'];
    if(!d||!(0,context.freeShout)(p,k))return d;
    const copy=d.slice();
    if(p.baDirector>=2&&k!=='stampede')copy[3]=0;
    copy[4]+=' Director de orquesta · sin acción.';
    return copy
  };
  function hymnRadius(p){
    return (0,context.getStats)(p).move+2+voiceRange((0,context.combatRank)(p,'baVoice'))
  }
  function hymn(p){
    (p.baFinishers??={}).baHymn=true;
    const radius=(0,context.hymnRadius)(p),group=context.state.party.filter(a=>(0,context.alive)(a)&&(0,context.distance)(p,a)<=radius);
    const orchestra=(0,context.combatRank)(p,'baOrchestra'),bonus=2*(0,context.rank)(p,'baHymn');
    for(const a of group){
      (0,context.recoverBattleFV)(a,1,'Himno');
      a.hymnBonus=Math.max(a.hymnBonus||0,bonus);
      if(orchestra>=2||orchestra&&a===p)a.baOrch=(a.baOrch||0)+group.length-1+Number(orchestra>=3)
    }
    p.baDirector=(0,context.combatRank)(p,'baConductor');
    (0,context.log)('Himno · '+group.map(a=>a.name).join(', ')+' · +'+bonus+' al daño de la siguiente habilidad.')
  }
  const resolveHymn = function(x,y){
    const old=context.action24;
    context.action24={p:(0,context.current)(),k:context.selected,bonus:0};
    try{
      return (0,context.priorAction24)(x,y)
    }finally{
      context.action24=old
    }
  };
  function musicDamage(p){
    const a=context.action24;
    if(a?.p!==p||!a.skill)return 0;
    if(p.hymnBonus){
      a.bonus=p.hymnBonus;
      delete p.hymnBonus
    }
    return a.bonus+((0,context.isShout24)(a.k)?Math.max(0,(p.baSongs||0)-1)*(0,context.combatRank)(p,'baSymphony'):0)
  }
  function executeEnemy(p,t){
    (p.used??={}).baExecute=true;
    const n=(0,context.rank)(p,'baExecute'),r=(0,context.combatRank)(p,'baExecutioner'),m=(0,context.combatRank)(p,'baMassacre');
    const armor=t.armor||0;
    (0,context.hurt)(p,t,(0,context.physicalBase)(p,true)+2*n+2-(n-1),r>=2?armor:r?Math.ceil(armor/2):0,false,true);
    if(!(0,context.alive)(t)&&m){
      if(context.action24.cost)(0,context.recoverBattleFV)(p,context.action24.cost,'Masacre');
      if(m>=2){
        delete p.used.baExecute;
        (0,context.log)('Masacre · Ejecutar vuelve a estar disponible.')
      }
      if(m>=3&&!p.baMassacreUsed){
        p.baMassacreUsed=true;
        grantRewardAction(p,(0,context.current)());
        (0,context.log)('Masacre · recuperas una acción.')
      }
    }
  }
  function stampRadius(p){
    return (0,context.getStats)(p).move+4+voiceRange((0,context.combatRank)(p,'baVoice'))
  }
  function stampede25(p){
    const r=(0,context.stampRadius)(p),bonus=frenzyShoutDamage(p);
    for(const a of context.state.party)if((0,context.alive)(a)&&(0,context.distance)(p,a)<=r)a.stamp25=true;
    for(const e of context.state.enemies)if((0,context.alive)(e)&&(0,context.distance)(p,e)<=r)(0,context.hurt)(p,e,3+bonus);
    (0,context.log)('Estampida · movimiento adicional con 5 casillas extra.')
  }
  function spin25(p){
    p.spin25--;
    for(const e of context.state.enemies.filter(e=>(0,context.alive)(e)&&(0,context.distance)(e,p)===1)){
      if(!(0,context.alive)(p))break;
      const hit=(0,context.hurt)(p,e,(0,context.physicalBase)(p,true,true),0,false,true);
      if(hit>0&&e.armor>0)e.armor--;
    }
    if(p.spin25&&(0,context.alive)(p)&&context.state.enemies.some(context.alive)){
      p.spinBonus25=context.action24?.bonus||0;
      p.spinCast25=p.castBonus||0;
      (0,context.log)('Filotormenta · elige una casilla contigua o pulsa sobre ti para seguir girando.')
    }else{
      delete p.spin25;
      delete p.spinBonus25;
      delete p.spinCast25
    }
  }
  const reserveSpin = function(p){
    return !!p?.spin25||!!((0,context.alive)(p)&&(0,context.rank)(p,'adrenaline')&&(0,context.valid)(p,'adrenaline',p.x,p.y))||(0,context.oldPending25)(p)
  };
  function endSpinTurn(next){
    if(!(0,context.current)()?.spin25)return next()
  }
  const validateSpin = function(p,k,x,y){
    if(!p?.spin25)return (0,context.oldValid25)(p,k,x,y);
    return context.state.phase==='battle'&&(0,context.alive)(p)&&((x===p.x&&y===p.y)||(!p.root&&!(0,context.evAnchor)(p)&&!(0,context.evImmobile)(p)&&(0,context.reachable)(p,1).some(c=>c.x===x&&c.y===y)))
  };
  const resolveSpin = function(x,y){
    const p=(0,context.current)();
    if(!p?.spin25)return (0,context.oldAct25)(x,y);
    if(!(0,context.valid)(p,'move',x,y))return;
    p.x=x;
    p.y=y;
    p.casting='bladeStorm';
    p.castBonus=p.spinCast25;
    context.action24={p,k:p.casting,skill:true,bonus:p.spinBonus25};
    try{
      (0,context.spin25)(p)
    }finally{
      context.action24=null;
      p.casting=null;
      p.castBonus=0
    }
    context.selected='move';
    (0,context.check)();
    (0,context.save)();
    (0,context.render)()
  };
  function rush26(n){
    return n<3?0:n
  }
  function guard26(n){
    return n===1?1:n>=4?3:2
  }
  function duration26(n){
    return n===5?4:n>=3?3:2
  }
  function radius26(p,n){
    return (0,context.getStats)(p).move+(n>=3?2:0)
  }
  function protect26(t){
    if(context.state?.phase!=='battle'||!context.state.party.includes(t))return 0;
    let best=0;
    for(const p of context.state.party){
      const g=p.guard26;
      if(g&&(0,context.alive)(p)&&!p.auraSpent&&(0,context.distance)(p,t)<=(0,context.radius26)(p,g.n))best=Math.max(best,(0,context.guard26)(g.n))
    }
    return best
  }
  function cast26(p,k,t){
    const n=(0,context.rank)(p,k)||1;
    (p.baFinishers??={})[k]=true;
    if(k==='adrenaline'){
      p.actions+=n===1?1:2;
      p.rush26=(0,context.rush26)(n);
    }else if(k==='guardAura'){
      if(p.auraSpent)return;
      p.guard26={n,left:(0,context.duration26)(n)};
    }else{
      (0,context.hurt)(p,t,(0,context.physicalBase)(p,true)+(0,context.skill58)(p,k)+n-1,0,false,false);
      if((0,context.alive)(t)&&!t.dodged)t.disarmed26=true
    }
    (0,context.log)(p.name+' · '+context.S[k][0]+' · nivel '+n)
  }
  return {
  isShout24,
  freeShout,
  defineHymn,
  hymnRadius,
  hymn,
  resolveHymn,
  musicDamage,
  executeEnemy,
  stampRadius,
  stampede25,
  spin25,
  reserveSpin,
  endSpinTurn,
  validateSpin,
  resolveSpin,
  rush26,
  guard26,
  duration26,
  radius26,
  protect26,
  cast26
 };
}
