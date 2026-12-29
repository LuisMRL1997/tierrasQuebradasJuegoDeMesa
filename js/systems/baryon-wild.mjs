// Reglas de Barión: Salvaje, toxinas y arañas.
export function createBaryonWild(context, random = () => Math.random()) {
  function wildRank(p,k){
    return p?.cls==='conjurador'&&(0,context.hasTalent)(p,'wild')?((0,context.hasTalent)(p,k+'2')?2:(0,context.hasTalent)(p,k)?1:0):0
  }
  function wildAmmoCount(p,k){
    return k==='throwConj'?(p.conjured?.conjknives?.length||0):(p.inventory?.[context.THROW_SKILLS[k]]||0)
  }
  function wildAmmoOptions(p){
    return context.WILD_AMMO.filter(k=>wildAmmoCount(p,k)>0)
  }
  function wildAmmoName(k){
    return k==='throwConj'?'Cuchillo conjurado':context.THROW_ITEMS[context.THROW_SKILLS[k]]?.name||''
  }
  function wildSelected(p){
    return context.WILD_AMMO.includes(context.wildChoice)&&wildAmmoCount(p,context.wildChoice)>0?context.wildChoice:null
  }
  const WILD_POISON_MAPS = ['wildPoison', 'wildBladePoison', 'wildDartPoison'];
  function poisonMapTotal(t, key) {
    return Object.values(t?.[key] || {}).reduce((sum, v) => sum + (v?.count || 0), 0);
  }
  function wildPoisonTotal(t) {
    return poisonMapTotal(t, 'wildPoison');
  }
  function wildBladePoisonTotal(t) {
    return poisonMapTotal(t, 'wildBladePoison');
  }
  function wildDartPoisonTotal(t) {
    return poisonMapTotal(t, 'wildDartPoison');
  }
  function wildAllPoisonTotal(t) {
    return WILD_POISON_MAPS.reduce((sum, key) => sum + poisonMapTotal(t, key), 0);
  }
  function wildNeuroTotal(t) {
    return Object.values(t?.wildNeuro || {}).reduce((sum, v) => sum + v, 0);
  }
  function wildPoisonTypeCount(t) {
    let types = 0;
    for (const key of WILD_POISON_MAPS) if (poisonMapTotal(t, key) > 0) types++;
    if (wildNeuroTotal(t) > 0) types++;
    return types;
  }
  function addPoisonEntry(p, t, mapKey, label, skillKey, count = 1) {
    if (!(0, context.alive)(t) || !p || !(0, context.hasTalent)(p, 'wild')) return;
    let cap = 3 + Number(wildRank(p, 'wildToxic') === 2);
    let all = t[mapKey] ??= {};
    let v = all[p.id] ??= { count: 0, ticks: 0 };
    v.count = Math.min(cap, v.count + count);
    v.power = Math.max(1, (0, context.rank)(p, skillKey) || 1) + Number(wildRank(p, 'wildToxic') > 0);
    (0, context.log)(t.name + ' · ' + label + ' ×' + v.count + ' (' + p.name + ').');
  }
  function wildPoisonAdd(p, t, count = 1) {
    addPoisonEntry(p, t, 'wildPoison', 'Veneno', 'venomslash', count);
  }
  function wildBladePoisonAdd(p, t, count = 1) {
    addPoisonEntry(p, t, 'wildBladePoison', 'Ponzoña', 'poisonblade', count);
  }
  function wildDartPoisonAdd(p, t, count = 1) {
    addPoisonEntry(p, t, 'wildDartPoison', 'Toxina de dardo', 'blowdart', count);
  }
  function wildSwarm(p,t){
    let r=wildRank(p,'wildSwarm');
    return r&&context.state.fam.some(f=>f.spider&&f.owner===p.id&&(0,context.alive)(f)&&(0,context.distance)(f,t)<=1)?(r===2?p.level:1):0
  }
  function wildWound(p,t){
    let r=wildRank(p,'wildWound');
    return r&&wildAllPoisonTotal(t)?(r===2?p.level+1:1):0
  }
  function wildBladeBase(p,k,a,t=null){
    return (0,context.ammoDamage)(p,a,false)+(k==='poisonblade'?1:k==='corrosive'?2:0)+(t?wildWound(p,t):0)+(k==='neurotoxin'&&t&&wildRank(p,'wildNeuro')?wildAllPoisonTotal(t):0)
  }
  function wildBladePreview(p,k,a){
    return wildBladeBase(p,k,a)+(0,context.skill58)(p)+Math.max(0,(0,context.rank)(p,k)-1)+(!context.echoMagic&&(0,context.hasTalent)(p,'power')?2*(0,context.echoRank)(p,'power'):0)+(p.empower||0)+(p.boost||0)
  }
  function wildConsume(p,a){
    if(a==='throwConj')p.conjured.conjknives.shift();else p.inventory[context.THROW_SKILLS[a]]--;
  }
  function wildArmorInit(t){
    if(t.id.startsWith('e')&&t.armorDur===undefined)t.armorDur=t.armor>0?2*t.armor+1:0;
  }
  function wildCorrode(p,t,n){
    wildArmorInit(t);
    let before=t.armorDur||0;
    if(!before||!t.armor)return 0;
    let cut=Math.min(before,n+2+(wildRank(p,'wildDecay')?2:0));
    t.armorDur-=cut;
    (0,context.log)(t.name+' pierde '+cut+' durabilidad por Filo corrosivo.');
    if(!t.armorDur){
      t.armor=0;
      (0,context.log)(t.name+' · armadura destruida.');
      return wildRank(p,'wildDecay')===2?p.level:0
    }
    return 0;
  }
  function wildSpiderCells(x,y){
    return Array.from({length:9},(_,i)=>({x:x+i%3-1,y:y+Math.floor(i/3)-1})).filter(c=>(0,context.free)(c.x,c.y)).sort((a,b)=>(0,context.distance)(a,{x,y})-(0,context.distance)(b,{x,y}));
  }
  function wildSpiderAttack(p,f){
    if(!(0,context.alive)(p)||!(0,context.alive)(f)||f.acted)return;
    let targets=context.state.enemies.filter(context.alive);
    if(!targets.length)return;
    let nearest=()=>context.state.enemies.filter(context.alive).sort((a,b)=>(0,context.distance)(f,a)-(0,context.distance)(f,b)||a.hp-b.hp||a.id.localeCompare(b.id))[0],t=nearest();
    if((0,context.distance)(f,t)>1){
      let c=(0,context.familiarDestination)(f,targets);
      if(c){
        f.x=c.x;
        f.y=c.y;
        f.moved=true;
      }
    }
    t=nearest();
    f.acted=true;
    if(!t||(0,context.distance)(f,t)>1)return;
    let prevPeriod=context.wildPeriodic,prevKiller=context.wildPoisonKiller;
    context.wildPeriodic=false;
    context.wildPoisonKiller=null;
    let v;
    try{
      v=(0,context.damage)(t,1)
    }finally{
      context.wildPeriodic=prevPeriod;
      context.wildPoisonKiller=prevKiller
    }
    (0,context.log)(f.name+' inflige '+v+' daño a '+t.name+'.');
    if(v>0&&wildRank(p,'wildBite'))wildPoisonAdd(p,t);
  }
  function wildSpawn(p,x,y,count=1,center=false){
    if(!(0,context.alive)(p))return 0;
    let made=0;
    for(let i=0;i<count;i++){
      let c=wildSpiderCells(x,y).find(c=>center||(0,context.distance)(c,{x,y})===1);
      if(!c)break;
      context.state.wildSpiderSerial=(context.state.wildSpiderSerial||0)+1;
      let f={id:'fs'+p.id+'_'+context.state.wildSpiderSerial,owner:p.id,name:'Araña de ácido',icon:'🕷️',spider:true,manual:true,x:c.x,y:c.y,hp:1,max:1,dmg:1,move:2,range:1,armor:0,acted:false,moved:false};
      context.state.fam.push(f);
      made++;
      (0,context.log)(p.name+' invoca una araña temporal.');
      if(context.wildEnemyPhase||(0,context.current)()!==p)wildSpiderAttack(p,f);
    }
    return made;
  }
  function wildDeath(t){
    if(!t.id.startsWith('e')||(0,context.alive)(t)||t.wildDeathDone)return;
    t.wildDeathDone=true;
    for(const [id,v] of Object.entries(t.wildPoison||{})){
      const p=context.state.party.find(a=>a.id===id);
      if(!(0,context.alive)(p))continue;
      let r=wildRank(p,'wildSpread');
      if(r)for(const e of context.state.enemies.filter(e=>(0,context.alive)(e)&&(0,context.distance)(e,t)<=1))wildPoisonAdd(p,e,r===2?v.count:1);
      if(context.wildPoisonKiller?.id===id&&context.wildPoisonKiller?.target===t&&wildRank(p,'wildHatch')&&random()<(wildRank(p,'wildHatch')===2?1:.5))wildSpawn(p,t.x,t.y,1,true);
    }
    if(t.wildParasite){
      let p=context.state.party.find(a=>a.id===t.wildParasite.owner);
      if((0,context.alive)(p))wildSpawn(p,t.x,t.y,1,true);
      delete t.wildParasite;
    }
  }
  function wildSpinesAttack(e,f,v){
    if(v<=0||f.element!=='wild'||!(0,context.alive)(e))return;
    let p=context.state.party.find(a=>a.id===f.owner),r=wildRank(p,'wildSpines');
    let d=(0,context.damage)(e,1+Number(r>0));
    (0,context.log)(e.name+' recibe '+d+' daño de las espinas del escarabajo.');
    if(r===2)wildPoisonAdd(p,e);
  }
  function beginWildTurn(next, p){
    context.wildEnemyPhase=false;
    if(p)for(const f of context.state.fam)if(f.spider&&f.owner===p.id&&(0,context.alive)(f)){
      f.hp=0;
      (0,context.log)(f.name+' de '+p.name+' desaparece al comenzar su turno.');
    }
    context.wildChoice=null;
    context.wildSupplyChoice=null;
    return next(p)
  }
  function endWildTurn(next){
    if(context.state?.phase==='battle'&&!(0,context.current)()?.windPending){
      let p=(0,context.current)();
      if((0,context.alive)(p))for(const f of context.state.fam.filter(f=>f.spider&&f.owner===p.id&&(0,context.alive)(f)))wildSpiderAttack(p,f);
    }
    return next()
  }
  function enemyWildRound(next){
    context.wildEnemyPhase=true;
    try{
      return next()
    }finally{
      context.wildEnemyPhase=false
    }
  }
  const wildOptsLayer = delegate => function(p){
    let a=delegate(p);
    return p.cls==='conjurador'&&(0,context.hasTalent)(p,'wild')&&!(p.level===1&&!p.id)&&!(0,context.needsTempest)(p)?a.concat(Object.keys(context.WILD_TAL).flatMap(k=>context.WILD_TAL[k][2]?[k,k+'2']:[k])):a
  };
  const wildTalCheckLayer = delegate => function(p,k){
    let base=k.replace(/2$/,'');
    if(Object.hasOwn(context.WILD_TAL,base))return p.cls==='conjurador'&&(0,context.hasTalent)(p,'wild')&&!(0,context.needsTempest)(p)&&(0,context.talentOptions)(p).includes(k)&&!(0,context.hasTalent)(p,k)&&(!k.endsWith('2')||(0,context.hasTalent)(p,base));
    return delegate(p,k)
  };
  const wildHurtLayer = delegate => function(p,t,base,ignore=0,magic=true,ability=magic,recordHit=null){
    return delegate(p,t,base+wildSwarm(p,t),ignore,magic,ability,recordHit)
  };
  const wildAreaDamageLayer = delegate => function(p,t,n,label){
    let direct=['Ciclón','Explosión de aire','Maremoto','Terremoto','Géiser','Corte de viento','Corte de viento · copia'].includes(label);
    return delegate(p,t,n+(direct?wildSwarm(p,t):0),label)
  };
  const wildBearReductionLayer = delegate => function(f){
    return delegate(f)+(f?.element==='wild'&&wildRank(context.state?.party?.find(p=>p.id===f.owner),'wildShell')===2?1:0)
  };
  function cleanupWild(){
    if(context.state?.phase==='battle'){
      for(const t of context.state.enemies)if(!(0,context.alive)(t))wildDeath(t);
      for(const f of context.state.fam)if(f.spider&&!(0,context.alive)(context.state.party.find(p=>p.id===f.owner)))f.hp=0;
    }
  }
  const wildDescriptionLayer = delegate => function(p,k,n=(0,context.rank)(p,k)||1){
    const toxic=Number(wildRank(p,'wildToxic')>0);
    switch(k){
      case'venomslash':
        return `Cuerpo a cuerpo (alcance 1). 100 % del daño con arma + ${n+1} (+ Astucia y mejora). Aplica Veneno (${n+toxic} daño/carga). Sin munición; repetible.`;
      case'poisonblade':
        return `A distancia. Consume munición con filo (nunca piedras). Daño habitual +${n} + Astucia; aplica Ponzoña (${n+toxic} daño/carga). Una vez por turno.`;
      case'blowdart':
        return `A distancia (alcance ${(0,context.abilityRange)(p,'blowdart',n)}). 0 acciones, sin daño directo ni munición. Aplica Toxina de dardo (${n+toxic} daño/carga). Una vez por turno.`;
      case'intoxicate':
        return `Cuerpo a cuerpo (alcance 1). 100 % del daño con arma + ${n} adicional por cada tipo distinto de veneno activo (no los consume). Una vez por turno.`;
      case'arachbomb':
        return `${n+1} daño base + arma y Astucia; invoca ${1+wildRank(p,'wildProlif')} araña(s) temporal(es). Una vez por turno.`;
      case'corrosive':
        return `Elige un proyectil con filo. Daño habitual +${n+1} + Astucia; destruye ${n+2+(wildRank(p,'wildDecay')?2:0)} durabilidad antes del golpe. Una vez por turno.`;
      case'neurotoxin':
        return `Elige un proyectil con filo. Daño habitual +${n-1} + Astucia; 3 cargas de Neurotoxina aturden. Una vez por turno.`;
      case'parasite':
        return `${n+1} daño base + arma al final del siguiente turno enemigo. Si muere con Parásito, nace una araña. Una vez por turno; uno por objetivo.`;
      case'conjknives':
        if(wildRank(p,'wildSupply'))return `Entrega 4 cuchillos temporales de daño arma +${n+1}${wildRank(p,'wildSupply')===2?' o 2 shurikens de daño arma +4':''} al aliado elegido. Una vez por combate.`;
    }
    return delegate(p,k,n)
  };
  const wildDefLayer = delegate => function(p,k){
    let d=delegate(p,k);
    if(context.WILD_BLADES.includes(k)){
      let a=context.selected===k?wildSelected(p):null,opts=wildAmmoOptions(p);
      return [d[0],d[1],a?(0,context.ammoRange)(p,a):Math.max(0,...opts.map(x=>(0,context.ammoRange)(p,x))),d[3],(0,context.skillDescription)(p,k)+(a?' · '+wildAmmoName(a)+' · '+wildBladePreview(p,k,a)+' daño antes de protección':'')];
    }
    if(k==='venomslash'||context.WILD_SKILLS.includes(k))return [d[0],d[1],d[2],d[3],(0,context.skillDescription)(p,k)];
    if(k==='familiar_wild'&&wildRank(p,'wildShell')){
      let b=Math.max(0,(0,context.rank)(p,k)-1)+(0,context.conjMastery)(p);
      return [d[0],d[1],d[2],d[3],context.CJ_FAMILIAR_PASSIVE.wild+' · '+(3+b)+' PS · '+(1+b)+' daño. Requiere 1 FV disponible para mantenerlo.'];
    }
    return d
  };
  const wildCanLayer = delegate => function(p,k){
    if(k==='venomslash'||context.WILD_BLADES.includes(k)||context.WILD_SKILLS.includes(k)){
      const needsAction=k!=='blowdart';
      if(!(0,context.personalUsable)(p)||(needsAction&&p.actions<1)||p.cls!=='conjurador'||!(0,context.hasTalent)(p,'wild')||!(0,context.rank)(p,k))return false;
      if(k!=='venomslash'&&p.used?.[k])return false;
      if(context.WILD_BLADES.includes(k)&&!wildAmmoOptions(p).length)return false;
      return true;
    }
    return delegate(p,k)
  };
  const wildValidLayer = delegate => function(p,k,x,y){
    if(context.WILD_BLADES.includes(k)){
      let a=wildSelected(p),t=(0,context.at)(x,y);
      return !!a&&(0,context.canUseSkill)(p,k)&&(0,context.alive)(t)&&t.id.startsWith('e')&&(0,context.distance)(p,t)<=(0,context.ammoRange)(p,a);
    }
    if(k==='blowdart'){
      let t=(0,context.at)(x,y);
      return (0,context.canUseSkill)(p,k)&&(0,context.alive)(t)&&t.id.startsWith('e')&&(0,context.distance)(p,t)<=(0,context.abilityRange)(p,k);
    }
    if(k==='parasite'&&(0,context.at)(x,y)?.wildParasite)return false;
    if(k==='conjknives'&&wildRank(p,'wildSupply')===2&&!['knife','shuriken'].includes(context.wildSupplyChoice))return false;
    return delegate(p,k,x,y)
  };
  const wildAdvancedLayer = delegate => function(p,k,t,x,y,st){
    if(k==='venomslash'){
      let crit=(p.attacks+1)%st.critEvery===0;
      let v=(0,context.hurt)(p,t,2+wildWound(p,t));
      if(v>0&&(0,context.alive)(t)&&!t.dodged)wildPoisonAdd(p,t,crit?1+wildRank(p,'wildIntox'):1);
      return;
    }
    if(k==='blowdart'){
      p.used[k]=true;
      if((0,context.alive)(t))wildDartPoisonAdd(p,t,1);
      return;
    }
    if(k==='intoxicate'){
      p.used[k]=true;
      const n=Math.max(1,(0,context.rank)(p,k)||1);
      const types=wildPoisonTypeCount(t);
      const bonus=types*n;
      const v=(0,context.hurt)(p,t,1+bonus);
      if(types>0)(0,context.log)(p.name+' · Intoxicación potencia '+types+' tipo(s) de veneno (+'+bonus+' daño).');
      return v;
    }
    if(context.WILD_BLADES.includes(k)){
      let a=wildSelected(p);
      if(!a)return;
      let b=wildBladeBase(p,k,a,t);
      wildConsume(p,a);
      p.used[k]=true;
      if(k==='corrosive')b+=wildCorrode(p,t,(0,context.rank)(p,k));
      let crit=(p.attacks+1)%st.critEvery===0;
      let v=(0,context.hurt)(p,t,b);
      if(v>0&&(0,context.alive)(t)){
        if(k==='poisonblade')wildBladePoisonAdd(p,t,crit?1+wildRank(p,'wildIntox'):1);
        if(k==='neurotoxin'){
          let all=t.wildNeuro??={};
          all[p.id]=(all[p.id]||0)+(crit&&wildRank(p,'wildNeuro')===2?2:1);
          if(all[p.id]>=3){
            all[p.id]-=3;
            (0,context.earthControl)(t,'stun',1);
            (0,context.log)(t.name+' · Neurotoxina: aturdido.');
          }else (0,context.log)(t.name+' · Neurotoxina ×'+all[p.id]);
        }
      }
      return;
    }
    if(k==='arachbomb'){
      p.used[k]=true;
      (0,context.hurt)(p,t,2);
      wildSpawn(p,x,y,1+wildRank(p,'wildProlif'));
      return;
    }
    if(k==='parasite'){
      p.used[k]=true;
      t.wildParasite={owner:p.id,damage:(0,context.rank)(p,k)+1+(0,context.weaponPower)(p)+(p.castBonus||0)};
      (0,context.log)(t.name+' recibe Parásito.');
      return;
    }
    if(k==='conjknives'&&wildRank(p,'wildSupply')){
      p.conjuredUsed??={};
      p.conjuredUsed[k]=true;
      if(wildRank(p,'wildSupply')===2&&context.wildSupplyChoice==='shuriken'){
        t.inventory??={};
        t.inventory.shuriken=(t.inventory.shuriken||0)+2;
        (0,context.log)(p.name+' entrega 2 shurikens a '+t.name+'.');
      }else{
        t.conjured??={};
        (t.conjured.conjknives??=[]).push(...Array(4).fill(context.CJ_ITEMS.conjknives.value+(0,context.rank)(p,k)-1));
        (0,context.log)(p.name+' entrega 4 cuchillos conjurados a '+t.name+'.');
      }
      return;
    }
    delegate(p,k,t,x,y,st);
    if(k==='familiar_wild'&&wildRank(p,'wildShell')){
      let f=(0,context.familiarOf)(p);
      if(f){
        f.hp+=2;
        f.max+=2;
      }
    }
  };
  const wildActLayer = delegate => function(x,y){
    let p=(0,context.current)(),k=context.selected;
    if(context.WILD_AMMO.includes(k)&&(0,context.valid)(p,k,x,y)){
      let t=(0,context.at)(x,y),n=Math.max(0,(0,context.ammoDamage)(p,k)+(0,context.takeCry)(p)+wildWound(p,t)+wildSwarm(p,t)-(0,context.distDamageCut)(p));
      wildConsume(p,k);
      (0,context.evPay)(p,k);
      (0,context.powerProgress)(p,k);
      let v=(0,context.strike38)(p,t,n+(0,context.rawFlesh)(p));
      (0,context.log)(p.name+' · '+wildAmmoName(k)+': '+v+' daño a '+t.name+'.');
      let r=wildRank(p,'wildSecrete');
      p.talTurn??={};
      p.talTurn.wildThrows=(p.talTurn.wildThrows||0)+1;
      if(v>0&&p.talTurn.wildThrows<=r)wildPoisonAdd(p,t);
      context.selected='move';
      (0,context.check)();
      (0,context.save)();
      (0,context.render)();
      return;
    }
    return delegate(x,y)
  };
  function resetWildEncounter(){
    context.state.wildSpiderSerial=0;
    context.wildChoice=null;
    context.wildSupplyChoice=null;
  }
  return {
    wildRank,
    wildOptsLayer,
    wildTalCheckLayer,
    wildAmmoCount,
    wildAmmoOptions,
    wildAmmoName,
    wildSelected,
    wildPoisonTotal,
    wildBladePoisonTotal,
    wildDartPoisonTotal,
    wildAllPoisonTotal,
    wildPoisonTypeCount,
    wildNeuroTotal,
    wildPoisonAdd,
    wildBladePoisonAdd,
    wildDartPoisonAdd,
    wildSwarm,
    wildWound,
    wildBladeBase,
    wildBladePreview,
    wildConsume,
    wildArmorInit,
    wildCorrode,
    wildSpiderCells,
    wildSpiderAttack,
    wildSpawn,
    wildDeath,
    wildHurtLayer,
    wildAreaDamageLayer,
    wildBearReductionLayer,
    wildSpinesAttack,
    cleanupWild,
    wildDescriptionLayer,
    wildDefLayer,
    wildCanLayer,
    wildValidLayer,
    wildAdvancedLayer,
    wildActLayer,
    beginWildTurn,
    endWildTurn,
    enemyWildRound,
    resetWildEncounter
  };
}
