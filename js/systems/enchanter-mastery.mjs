// Reglas de combate extraídas sin alterar sus claves ni su orden histórico.
export function createEnchanterMastery(context) {
  function boost44(p){
    return Math.floor((0,context.effectiveAttr)(p,3)*[0,.5,.75,1][(0,context.echoRank)(p,'enOver')])
  }
  function free44(p,k){
    return !!(p&&Object.hasOwn(context.enchants32,k)&&(0,context.echoRank)(p,'enArt')>(p.art44||0))
  }
  function bonus47(p){
    return (p?.cls==='encantador'||(0,context.adapted)(p)==='encantador')?Math.max(0,Math.floor((0,context.effectiveAttr)(p,8)/3)):0
  }
  function coat44(p,t,k,n){
    const old=(0,context.getStats)(t),coat=(0,context.echoRank)(p,'enCoat'),extra=Math.max(0,(t.armorDur||0)-old.dur);
    (0,context.apply41)(t,()=>{
      t.armor32={k,n,owner:p.id,coat,master47:(0,context.bonus47)(p)}
    });
    const st=(0,context.getStats)(t),bonus=st.dur?t.armor32.master47:0;
    if(st.dur){
      t.armorDur=Math.min(st.dur+extra,(t.armorDur||0)+Math.max(0,bonus-(t.peak44||0)));
      t.peak44=Math.max(t.peak44||0,bonus);
      t.armorBroken=t.armorDur===0;
      t.armor=t.armorBroken?0:st.armor
    }
  }
  function guard44(t){
    if((t.armor32?.coat||0)<=(t.guard44||0))return false;
    t.guard44=Number(t.guard44||0)+1;
    (0,context.log)('Revestimiento evita el desgaste de '+t.name);
    return true
  }
  function ignite44(p){
    const n=(0,context.echoRank)(p,'enCombust');
    if(!n)return;
    for(const t of context.state.enemies.filter(e=>(0,context.alive)(e)&&(0,context.distance)(e,p)<=(n===3?2:1))){
      (t.burn44??={})[p.id]={n:n===1?1:2,left:n===3?3:2};
      (0,context.log)('Combustión · '+t.name+' arde.')
    }
  }
  function stun44(p,m,e){
    const r=(0,context.echoRank)(p,'enStunMine'),key=r===1?'first':m.k;
    if(!r||Number(p.mine44?.[key]||0)>=(r>=3?2:1))return;
    (p.mine44??={})[key]=(p.mine44[key]?Number(p.mine44[key])+1:true);
    e.stun=Math.max(1,e.stun||0);
    (0,context.log)(e.name+' queda aturdido por la mina.')
  }
  function heavy44(p,t){
    p.heavy44=true;
    t.heavy44={slow:(0,context.echoRank)(p,'enBallast')};
    (0,context.log)(t.name+' pierde una acción por turno hasta finalizar el combate.')
  }
  function flareInfo44(n){
    return {radius:[0,1,2,2,3,3][n],reach:[0,2,2,3,3,4][n]}
  }
  function light44(p,q,n){
    const f=p.flare44={x:q.x,y:q.y,...(0,context.flareInfo44)(n),left:2,used:{},cover:(0,context.echoRank)(p,'enCover')};
    (0,context.log)('Bengala de '+p.name+' · radio '+f.radius+' · alcance +'+f.reach);
    const power=2*(0,context.echoRank)(p,'enFireLight');
    if(power)for(const e of context.state.enemies.filter(e=>(0,context.alive)(e)&&(0,context.distance)(e,f)<=f.radius))(0,context.log)('Bengala incendiaria · '+(0,context.battleHit)(p,e,power)+' a '+e.name)
  }
  function lights44(t){
    if(!t||!context.state?.enemies?.includes(t))return [];
    return context.state.party.map(a=>a.flare44).filter(f=>f&&(0,context.distance)(f,t)<=f.radius).sort((a,b)=>b.reach-a.reach)
  }
  function cover44(p,t){
    if(!context.state?.party?.includes(p))return 1;
    const f=(0,context.lights44)(t).find(f=>f.cover>(f.used[t.id]||0));
    if(!f)return 1;
    f.used[t.id]=(f.used[t.id]||0)+1;
    (0,context.log)('Fuego de cobertura · avance doble para '+p.name);
    return 2
  }
  function explain44(k,n){
    if(k==='enHeavy')return context.S[k][4]+' Coste base '+(6-n)+' FV.';
    const f=(0,context.flareInfo44)(n);
    return 'Radio '+f.radius+' · +'+f.reach+' al alcance del equipo contra enemigos iluminados durante 2 turnos. Reemplaza tu Bengala anterior.'
  }
  const describeCoating = function(p,k,n){
    return k==='enHeavy'||k==='enFlare'?(0,context.explain44)(k,n||(0,context.rank)(p,k)||1):(0,context.desc44)(p,k,n)
  };
  const defineCoating = function(p,k){
    if(k==='enHeavy'||k==='enFlare'){
      const n=(0,context.rank)(p,k)||1;
      return [context.S[k][0],context.S[k][1],k==='enHeavy'?1:(0,context.getStats)(p).move+5+(0,context.tier40)((0,context.weapon32)(p,'enFocus')),(0,context.geniusFree)(p,k)?0:(k==='enHeavy'?6-n:1)+(0,context.normMax)(p,'normInterf'),(0,context.explain44)(k,n)]
    }
    const d=(0,context.def44)(p,k);
    if(!d)return d;
    if((0,context.free44)(p,k)){
      const row=d.slice();
      row[4]='Sin acción · Artífice. '+d[4];
      return row
    }
    if(context.aim44?.k===k&&context.aim44.p===p&&!context.aim44.ammo&&['enemy','area'].includes(d[1])&&d[2]>0){
      const row=d.slice();
      row[2]+=context.aim44.extra;
      return row
    }
    return d
  };
  const allowCoating = function(p,k){
    return !(k==='enHeavy'&&p.heavy44)&&(0,context.use44)(p,k)
  };
  const validateCoating = function(p,k,x,y){
    if(!p||!context.state?.party)return false;
    const t=(0,context.at)(x,y);
    if(k==='enHeavy'&&(!context.state.enemies.includes(t)||(0,context.distance)(p,t)!==1||t.heavy44||(0,context.enemyBudget33)(t)<2))return false;
    if(k==='enFlare'&&(x<0||y<0||x>=10||y>=10))return false;
    const f=(0,context.lights44)(t)[0];
    if(!f||!context.state.party.includes(p)||(0,context.contactSkill)(k)||context.AC_MELEE.includes(k)||context.EV_MELEE.includes(k)||['enHeavy','enFlare','hit','move','charge','intervene','enEject','jet','teleport'].includes(k)&&!(k==='hit'&&!(0,context.contactBasic)(p)))return (0,context.valid44)(p,k,x,y);
    const old=context.aim44;
    context.aim44={p,k,extra:f.reach,ammo:(0,context.normalThrow)(k)||context.WILD_BLADES.includes(k)};
    try{
      return (0,context.valid44)(p,k,x,y)
    }finally{
      context.aim44=old
    }
  };
  function cap45(p){
    const n=(0,context.rank)(p,'enImprove');
    return n?n+1:0
  }
  function power45(p){
    return (context.auraLoading||context.state)?.phase==='battle'?p?.forge45||0:0
  }
  function reset45(p){
    delete p.hot45;
    delete p.used45;
    delete p.forge45;
    if(p.cls==='encantador'&&(0,context.cap45)(p)&&(0,context.contactBasic)(p))p.forge45=Math.min((0,context.cap45)(p),(0,context.echoRank)(p,'enSmith'))
  }
  function steel45(p){
    const n=(0,context.echoRank)(p,'enSteel');
    const power=(0,context.power45)(p),cap=(0,context.cap45)(p);
    return n?Math.floor(power/(n===1?2:1))+Number(n>=3&&cap>0&&power>=cap)*2:0
  }
  function prime45(p){
    const n=(0,context.echoRank)(p,'enHot');
    if(n&&(0,context.contactBasic)(p)&&(0,context.power45)(p)<(0,context.cap45)(p)&&!p.hot45){
      p.hot45=n;
      (0,context.log)('Forja en caliente · la siguiente mejora no consume acción.')
    }
  }
  function improve45(p){
    const before=(0,context.getStats)(p);
    const hot=p.hot45;
    p.used45=true;
    delete p.hot45;
    p.forge45=(p.forge45||0)+1;
    const after=(0,context.getStats)(p);
    for(const k of ['hp','fv','actions','saves'])p[k]=(p[k]||0)+Math.max(0,after[k]-before[k]);
    if(hot>=3)p.fv=Math.min(after.fv,p.fv+1);
    (0,context.log)(p.name+' · Mejorar arma '+p.forge45+'/'+(0,context.cap45)(p)+(p.forge45===(0,context.cap45)(p)&&(0,context.echoRank)(p,'enPerfect')?' · Perfeccionamiento activo':''))
  }
  const allowForge = function(p,k){
    if(k==='enImprove'&&(p.cls!=='encantador'||!(0,context.contactBasic)(p)||p.used45||(0,context.power45)(p)>=(0,context.cap45)(p)))return false;
    return (0,context.use45)(p,k)
  };
  const describeForge = function(p,k,n){
    if(k!=='enImprove')return (0,context.desc45)(p,k,n);
    return context.S[k][4]+' Máximo +'+((n||(0,context.rank)(p,k)||1)+1)+'.'
  };
  const defineForge = function(p,k){
    if(k!=='enImprove')return (0,context.def45)(p,k);
    return ['Mejorar arma · '+(0,context.power45)(p)+'/'+(0,context.cap45)(p),'self',0,p.hot45>=2||(0,context.geniusFree)(p,k)?0:2+(0,context.normMax)(p,'normInterf'),(p.hot45?'Forja en caliente · sin acción. ':'')+(0,context.skillDescription)(p,k)]
  };
  function charge46(p,n){
    if(!(0,context.alive)(p)||context.state.phase!=='battle'||n<=0)return;
    (0,context.convert46)(p,n)
  }
  function convert46(p,n){
    const total=(p.drive46||0)+n,extra=Math.floor(total/3);
    p.drive46=total%3;
    (0,context.grantPhysical)(p,extra);
    if(n>0)(0,context.log)(p.name+' · Sobremarcha +'+n+' · '+p.drive46+'/3'+(extra?' · +'+extra+' acción(es) física(s)':''))
  }
  function beginOverdriveTurn(next, p){
 // Adaptación se comprueba antes de que expire el vínculo al iniciar el turno.
    const linked=p.cls==='mistico'&&p.fv>0&&(0,context.adapted)(p)==='encantador'&&(0,context.alive)((0,context.ecoSource)(p));
    (0,context.clearPhysical)(p);
    const result=next(p);
    if((p.cls==='encantador'||linked)&&(0,context.alive)(p))(0,context.charge46)(p,Math.floor((0,context.effectiveAttr)(p,8)/3));
    if(p.drive46>=3&&(0,context.alive)(p))(0,context.convert46)(p,0);
    return result
  }
  return {
  boost44,
  free44,
  bonus47,
  coat44,
  guard44,
  ignite44,
  stun44,
  heavy44,
  flareInfo44,
  light44,
  lights44,
  cover44,
  explain44,
  describeCoating,
  defineCoating,
  allowCoating,
  validateCoating,
  cap45,
  power45,
  reset45,
  steel45,
  prime45,
  improve45,
  allowForge,
  describeForge,
  defineForge,
  charge46,
  convert46,
  beginOverdriveTurn
 };
}
