// Migraciones históricas de habilidades, talentos y estados propios de clase.
// Furia nunca escaló con sus rangos. Sabiduría usada se calcula desde learned:
// reducirla a I devuelve automáticamente los puntos, sin un saldo adicional.
export function migrateRadianceFury(p) {
  if (p?.cls === 'aruspice' && Number.isInteger(p.learned?.fury) && p.learned.fury > 1 && p.learned.fury <= 5) {
    p.learned.fury = 1;
  }
}

// Golpe de Aura deja de aprenderse. Conservamos el rango mayor de las dos
// técnicas; el coste redundante se libera porque Sabiduría se calcula desde learned.
export function migrateBarbarianStrike(p) {
  if (p?.cls !== 'barbaro') return;
  const rank = p.learned?.strike;
  if (Number.isInteger(rank) && rank >= 1 && rank <= 5) {
    const old = p.learned.pummel;
    if (old === undefined || Number.isInteger(old) && old >= 1 && old <= 5) {
      p.learned.pummel = Math.max(old ?? 0, rank);
      delete p.learned.strike;
    }
  }
  const rename = list => Array.isArray(list) && new Set(list).size === list.length ? [...new Set(list.map(k => k === 'strike' ? 'pummel' : k))] : list;
  if (p.combatPrefs?.favorites) p.combatPrefs.favorites = rename(p.combatPrefs.favorites);
  if (p.discarded?.skills) p.discarded.skills = rename(p.discarded.skills);
  if (p.combatPrefs?.uses && Object.hasOwn(p.combatPrefs.uses,'strike') &&
      Number.isInteger(p.combatPrefs.uses.strike) && p.combatPrefs.uses.strike >= 0 &&
      (p.combatPrefs.uses.pummel === undefined || Number.isInteger(p.combatPrefs.uses.pummel) && p.combatPrefs.uses.pummel >= 0)) {
    p.combatPrefs.uses.pummel = Math.max(p.combatPrefs.uses.pummel || 0,p.combatPrefs.uses.strike);
    delete p.combatPrefs.uses.strike;
  }
}

// Las dos técnicas propias del Eco pasan a un único rango. La reserva de
// Sabiduría se calcula desde learned, por lo que no se duplica el reembolso.
export function migrateMysticRanks(p) {
  if(p?.cls!=='mistico')return;
  for(const key of ['link','imitate']){
    const n=p.learned?.[key];
    if(Number.isInteger(n)&&n>1&&n<=5)p.learned[key]=1;
  }
}

export function createClassMigrations(deps) {
  const {
    hasTalent, DIST_ALL, NORMAL_ALL, DIST_TAL, NORMAL_TAL, CJ_SPEC, specs, EV_SKILLS, EV_TAL,
    trimWisdom, evNumb, evDebt, ARC, AC_TAL, ECHO_PASSIVES, WEAP, getStats, wisdomFree,
  } = deps;

  function migrateLegacyAruspiceWildTalents(p){
    if(p.cls==='aruspice'&&Array.isArray(p.talents))p.talents=p.talents.map(k=>k==='wild'?'wildAruspice':k==='wild2'?'wildAruspice2':k)
  }

  function distMigrate(x){
    if(!x)return x;
    for(const p of x.party||[]){
      if(p.cls!=='conjurador'||!hasTalent(p,'normality')||!hasTalent(p,'distortion'))continue;
      let keep=p.talents.find(k=>k==='normality'||k==='distortion'),drop=keep==='normality'?'distortion':'normality',list=drop==='distortion'?DIST_ALL:NORMAL_ALL,tals=drop==='distortion'?DIST_TAL:NORMAL_TAL;
      let before=p.talents.length;
      p.talents=p.talents.filter(k=>k!==drop&&!Object.hasOwn(tals,k.replace(/2$/,'')));
      p.tp=(p.tp||0)+before-p.talents.length;
      for(const k of list)delete p.learned?.[k];
      for(const f of x.fam||[])if(f.owner===p.id&&f.element===drop)f.hp=0;
      x.log?.unshift(p.name+' · Especializaciones incompatibles: conserva '+CJ_SPEC[keep].name+'; puntos de talento y Sabiduría liberados.');
    }
    return x
  }

  function migrateFireStandard0103(x){
    if(!x||!Array.isArray(x.party)||x.fireStandard0103)return x;
    for(const p of x.party){
      if(p.cls!=='conjurador'||!hasTalent(p,'fire')||!p.learned||typeof p.learned!=='object')continue;
      const a=p.learned.immolate,b=p.learned.fireball;
      if(Number.isInteger(b)&&b>=1){
        if(!a)p.learned.immolate=1;
      }
      else if(b===undefined){
        if(Number.isInteger(a)&&a>=2)p.learned.fireball=a;
        delete p.learned.immolate;
      }
    }
    x.fireStandard0103=true;
    return x;
  }

  function migrateWildStandard0110(x){
    if(!x||!Array.isArray(x.party)||x.wildStandard0110)return x;
    for(const p of x.party){
      if(p.cls!=='conjurador'||!hasTalent(p,'wild')||!p.learned||typeof p.learned!=='object')continue;
      const old=p.learned.poisonblade,cur=p.learned.venomslash;
      if(Number.isInteger(cur)&&cur>=1){
        // Ya conoce Tajo venenoso; no duplicar puntos gratuitos.
      }else if(cur===undefined){
        if(Number.isInteger(old)&&old>=2)p.learned.venomslash=old;
        delete p.learned.poisonblade;
      }
    }
    if(x.party.some(p=>p.cls==='conjurador'&&hasTalent(p,'wild')))x.wildStandard0110=true;
    return x;
  }

  function stormMigrate(x){
    if(x)for(const p of x.party||[])if(p.cls==='conjurador'&&hasTalent(p,'tempestSpec')&&specs(p).length<3){
      p.talents=p.talents.filter(k=>k!=='tempestSpec');
      p.tp=(p.tp||0)+1;
    }
    return x;
  }

  function evMigrate(x){
    if(!x||x.evocation0106)return x;
    for(const p of x.party||[]){
      if(p.cls!=='evocador')continue;
      let map={viridian:'evcrystal',barrier:'evwall',liberate:'evanchor',ward:'evshield',dominate:'evmortify'};
      let l={};
      for(const [k,n] of Object.entries(p.learned||{})){
        let a=map[k]||k;
        if(Object.hasOwn(EV_SKILLS,a))l[a]=Math.max(l[a]||0,n);
      }
      p.learned=l;
      if(!Object.keys(l).length)p.learned.evshield=1;
      let old=p.talents||[];
      p.talents=old.filter(k=>Object.hasOwn(EV_TAL,k.replace(/[23]$/,'')));
      p.tp=(p.tp||0)+old.length-p.talents.length;
      trimWisdom(p);
    }
    x.evocation0106=true;
    return x;
  }

  function ev107Normalize(x){
    if(!x)return x;
    for(const p of x.party||[]){
      if(p.cls!=='evocador')continue;
      p.evNumbLoads=evNumb(p)%5;
      p.evActionDebt=evDebt(p);
      p.evFrozenTurn=p.evFrozenTurn===true&&x.phase==='battle'&&p.actions===0;
    }
    return x;
  }

  function migrateLegacyTachions(x){
    if(!x||!Array.isArray(x.party))return x;
    for(const p of x.party){
      if(!p||!p.tach)continue;
      if(p.cls==='arcanista'&&p.acTachions===undefined&&p.acOverload===undefined){
        const raw=Number.isSafeInteger(p.tach)?Math.max(0,p.tach):0;
        const converted=Math.min(5,Math.floor(raw/3));
        p.acTachions=converted;
        p.acOverload=converted>=5?0:raw%3;
      }
      delete p.tach;
    }
    return x;
  }

  // Recolectar solo servía para recoger piedras: al retirarla, sus puntos vuelven a estar libres.
  function retireStoneGathering(x){
    for(const p of x?.party||[]){
      if(!p?.learned?.acGather)continue;
      delete p.learned.acGather;
      if(!Object.keys(p.learned).length)p.learned.acDis=1;
    }
  }

  function acMigrate(x){
    retireStoneGathering(x);
    migrateLegacyTachions(x);
    if(!x||x.arcane0109)return x;
    for(let p of x.party||[]){
      if(p.cls!=='arcanista')continue;
      let m={laser:'acDis',teleport:'acTeleport',chrono:'acSlow',stars:'acSing',drain:'acDrain'},l={};
      for(let [k,n] of Object.entries(p.learned||{}))if(m[k]||ARC[k])l[m[k]||k]=n;
      p.learned=Object.keys(l).length?l:{acDis:1};
      let old=p.talents||[];
      p.talents=old.filter(k=>Object.hasOwn(AC_TAL,k.replace(/2$/,'')));
      p.tp=(p.tp||0)+old.length-p.talents.length;
      trimWisdom(p)
    }
    x.arcane0109=true;
    return x
  }

  function ecoMigrate(x){
    if(!Array.isArray(x?.party))return x;
    for(const p of x.party){
      if(p?.cls!=='mistico'){
        if(Array.isArray(p?.talents)){
          let removed=p.talents.filter(k=>ECHO_PASSIVES.includes(k)||k==='agile'||k==='signature');
          if(removed.length){
            p.talents=p.talents.filter(k=>!removed.includes(k));
            p.tp=(p.tp??0)+removed.length;
            if(Array.isArray(p.attrs)&&p.gear&&WEAP[p.weapon]){
              if(removed.includes('vigor')&&p.hp>0)p.hp=Math.min(p.hp,getStats(p).hp);
            }
          }
        }
        continue
      }
      let l=p.learned||{};
      if(['echo','echoGuard','mirror','echoWave'].some(k=>l[k])){
        p.learned=l.link||l.echoGuard?{link:1}:{imitate:1};
        if((l.echo||l.mirror||l.echoWave)&&wisdomFree(p)>0)p.learned.imitate=1;
      }
      if(Array.isArray(p.talents)&&p.talents.includes('agile')){
        p.talents=p.talents.filter(k=>k!=='agile');
        p.tp=(p.tp??0)+1;
      }
      if(Array.isArray(p.talents))p.talents=[...new Set(p.talents.map(k=>k==='signature'?'echoBond':k))];
    }
    return x
  }

  return {
    migrateLegacyAruspiceWildTalents, distMigrate, migrateFireStandard0103, migrateWildStandard0110,
    stormMigrate, evMigrate, ev107Normalize, acMigrate, ecoMigrate,
  };
}
