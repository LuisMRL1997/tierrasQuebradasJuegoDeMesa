import {frenzyDexterity,frenzyProtection,furyBoostDamage,frenzyShoutDamage,voiceRange,rushRange} from './barbarian-progression-effects.mjs';
// Reglas de combate extraídas sin alterar sus claves ni su orden histórico.
import {BARBARIAN_IRA_CAPACITY as IRA_CAPACITY} from '../data/classes/barbaro/rules.mjs';
import { ammoPriority } from './ammunition.mjs';
import { provokeInterceptedEnemy } from './enemy-turn-targets.mjs';
export function createBarbarianTechniques(context) {
  function iraRank(p){
    if(p?.cls!=='barbaro')return 0;
    return (0,context.hasTalent)(p,'baIra3')?3:(0,context.hasTalent)(p,'baIra2')?2:(0,context.hasTalent)(p,'baIra')?1:0
  }
  function refreshFury(p){
    return p?.baFuryBoost===true;
  }
  function generateIra(p,amount=1){
    if(p?.cls!=='barbaro'||!(0,context.alive)(p)||context.state?.phase!=='battle')return 0;
    const previous=Math.min(IRA_CAPACITY,Math.max(0,Number(p.baIraPoints)||0));
    p.baIraPoints=Math.min(IRA_CAPACITY,previous+Math.max(0,Math.floor(amount)));
    return p.baIraPoints-previous
  }
  function earnIra(p,min=1){
    if((0,context.iraRank)(p)<min||!(0,context.alive)(p)||context.state?.phase!=='battle')return;
    return (0,context.generateIra)(p)
  }
  function reactiveIra(p){
    if((0,context.iraRank)(p)<1||p.baIraReactiveUsed||!(0,context.alive)(p))return;
    p.baIraReactiveUsed=true;
    (0,context.generateIra)(p);
    if(p.baFrenzy&&((0,context.combatRank)(p,'baFrenzyTal')>=1)&&!p.baFrenzyIraBonusUsed){
      p.baFrenzyIraBonusUsed=true;
      (0,context.generateIra)(p)
    }
  }
  function consumeIra(p,amount){
    if(p?.cls!=='barbaro'||!Number.isInteger(amount)||amount<0||(p.baIraPoints||0)<amount)return false;
    p.baIraPoints-=amount;
    return true
  }
  function activateFrenzy(p,key){
    const points=p.baIraPoints||0;
    const amount=key==='baFrenzyWar'?5:points>=6?6:3;
    if(key==='baFrenzyWar'&&points<5||key!=='baFrenzyWar'&&points<3)return false;
    if(!(0,context.consumeIra)(p,amount))return false;
    const n=Math.max(1,(0,context.rank)(p,key)||1);
    p.baRageDamage=0;
    p.baFuryBoost=false;
    delete p.baFuryBoostRank;
    p.baFrenzyState={type:key,turns:2,consumed:amount,rank:n,
      dexterity:key==='baFrenzyCombat'?frenzyDexterity(n,amount):0,
      protection:key==='baFrenzyChallenge'?frenzyProtection(n,amount):0};
    if(key==='baFrenzyWar'){
      p.baFurySpent=false;
      p.baFuryBoost=true;
      p.baFuryBoostRank=n
    }
    (0,context.log)(p.name+' activa '+context.S[key][0]+' y consume '+amount+' de Ira.');
    return true
  }
  function furyRadius(p){
    return (0,context.getStats)(p).move+1+voiceRange((0,context.combatRank)(p,'baVoice'))+(p.baFuryBoost?2:0)
  }
  function castFury(p){
    const r=(0,context.furyRadius)(p),bonus=furyBoostDamage(p);
    (0,context.log)(p.name+' lanza Furia'+(bonus?' potenciada':'')+' en un radio de '+r+' casillas.');
    p.baFurySpent=true;
    p.baFuryBoost=false;
    delete p.baFuryBoostRank;
    for(const e of context.state.enemies.filter(e=>(0,context.alive)(e)&&(0,context.distance)(e,p)<=r))(0,context.hurt)(p,e,4+bonus);
    (0,context.refreshFury)(p)
  }
  function separationLanding(p,t){
    if(!(0,context.alive)(t)||(0,context.distance)(p,t)!==1||p.root||(0,context.evImmobile)(p)||(0,context.evAnchor)(p))return null;
    const n=(0,context.rank)(p,'separate')+1,x=p.x+(p.x-t.x)*n,y=p.y+(p.y-t.y)*n;
    return (0,context.free)(x,y)?{x,y}:null
  }
  function launchHead(p,t,a,extra=0){
    const base=(0,context.ammoDamage)(p,a,false)+2+extra,old=p.casting;
    (0,context.wildConsume)(p,a);
    p.casting='headhunter';
    (0,context.earnIra)(p,2);
    (0,context.log)(p.name+' utiliza Rebanacabezas con '+(0,context.wildAmmoName)(a)+'.');
    try{
      (0,context.hurt)(p,t,base,0,false,true)
    }finally{
      p.casting=old
    }
  }
  function separation(p,t){
    const q=(0,context.separationLanding)(p,t),a=(0,context.barbChoice)(p);
    (p.baFinishers??={}).separate=true;
    if(a){
      const extra=(0,context.combatRank)(p,'baAcrobat')>=3?5:(0,context.hasTalent)(p,'baAcrobat')?3:0;
      if((0,context.hasTalent)(p,'baAcrobat2')&&(0,context.rank)(p,'headhunter'))(0,context.launchHead)(p,t,a,extra);
  else{
        const n=(0,context.ammoDamage)(p,a,false)+(0,context.battlePresence)(p)+(0,context.skill58)(p)+extra+(0,context.takeCry)(p)+(0,context.ecoRecover)(p)+(0,context.rawFlesh)(p)-(0,context.distDamageCut)(p);
        (0,context.wildConsume)(p,a);
        const v=(0,context.battleHit)(p,t,Math.max(0,n),0,true);
        (0,context.log)(p.name+' lanza '+(0,context.wildAmmoName)(a)+' durante Separación e inflige '+v+' de daño.')
      }
    }
    Object.assign(p,q);
    (0,context.log)(p.name+' retrocede '+((0,context.rank)(p,'separate')+1)+' casillas con Separación.'+(a?'':' Sin munición.'))
  }
  function comboReady(p,t){
    return !!p?.baTarget&&p.baTarget===t?.id&&(0,context.alive)(t)&&(0,context.hasTalent)(p,'baCombo')
  }
  function comboFree(p,k){
    return k==='pummel'&&(0,context.hasTalent)(p,'baCombo2')&&!!p.baTarget&&context.state?.enemies?.some(e=>(0,context.comboReady)(p,e)&&(0,context.distance)(p,e)===1)
  }
  function barbAmmo(p){
    return ammoPriority(p).filter(k=>(0,context.wildAmmoCount)(p,k)>0)
  }
  function barbChoice(p){
    let list=(0,context.barbAmmo)(p);
    return list.includes(p.baAmmo)?p.baAmmo:list[0]
  }
  function rushCell(p,t,k){
    if((0,context.distance)(p,t)===1)return p;
    if(p.root||(0,context.evImmobile)(p))return null;
    return (0,context.reachable)(p,(0,context.getStats)(p).move+1+(k==='charge'?rushRange((0,context.combatRank)(p,'baRush')):0)).find(q=>(0,context.distance)(q,t)===1)
  }
  function interceptAttack(t,attacker){
    const g=t.baGuard;
    delete t.baGuard;
    if(g){
      const p=context.state.party.find(a=>a.id===g.id);
      if((0,context.alive)(p)&&!p.burrow){
        if((0,context.combatRank)(p,'baBodyguard')>=2)(0,context.recoverBattleFV)(p,1,'Guardaespaldas');
        (0,context.log)(p.name+' intercepta el ataque dirigido a '+t.name+'.');
        if(attacker && (0,context.hasTalent)(p,'baProtectInstinct') && provokeInterceptedEnemy(attacker,p))
          (0,context.log)(attacker.name+' queda provocado por '+p.name+' hasta terminar su turno.');
        return [p,g.armor]
      }
    }
    return [t,0]
  }
  function takeCry(p){
    let n=p.baCry||0;
    if(context.action24?.p===p&&context.action24.skill){
      n+=(0,context.weapon32)(p,'enFocus')+(0,context.steel45)(p)+((0,context.contactSkill)(context.action24.k)?(0,context.power45)(p):0);
    }
    delete p.baCry;
    return n+(0,context.musicDamage)(p)
  }
  function barbAct(p,k,t,st){
    const n=(0,context.rank)(p,k)||1;
    if(k==='knockdown'||k==='lowKick'){
      (p.baFinishers??={})[k]=true;
  // hurt añade Astucia y el incremento de rango común.
      const base=(0,context.physicalBase)(p,true)+(0,context.barbImpact)(k,n)-(n-1);
      (0,context.hurt)(p,t,base,0,false,true);
      if((0,context.alive)(t)&&!t.dodged){
        if(k==='knockdown'){
          if((0,context.earthControl)(t,'stun',1))(0,context.log)('Derribar · '+t.name+' queda aturdido un turno.')
        }else{
          t.baKicked=true;
          t.sealed=Math.max(t.sealed||0,1);
          (0,context.log)('Patada · '+t.name+' pierde una acción y no podrá usar habilidades en su próximo turno.')
        }
      }
      return
    }
    if(k==='charge'||k==='intervene'){
      const q=(0,context.rushCell)(p,t,k);
      (0,context.shockWave)(p,false);
      p.x=q.x;
      p.y=q.y;
      (0,context.shockWave)(p,true);
      if(k==='intervene'){
        t.baGuard={id:p.id,armor:2*(n-1)+((0,context.combatRank)(p,'baBodyguard')>=3?4:(0,context.combatRank)(p,'baBodyguard')?2:0)};
        (0,context.log)(p.name+' protege a '+t.name+' hasta el inicio de su próximo turno.');
        return
      }
      if((0,context.alive)(t))(0,context.hurt)(p,t,st.unarmed+2+((0,context.combatRank)(p,'baRush')>=3?2:0),0,false,true);
      if(k==='charge')(0,context.generateIra)(p);
      if((0,context.hasTalent)(p,'baCombo'))p.baTarget=(0,context.alive)(t)?t.id:null;
    }else if(k==='pummel'){
      (0,context.earnIra)(p,2);
      const combo=(0,context.comboReady)(p,t);
      if(combo)delete p.baTarget;
      (0,context.hurt)(p,t,(0,context.physicalBase)(p,true)+(combo?((0,context.combatRank)(p,'baCombo')>=3?4:2):0)-(n-1),0,false,true);
      if((0,context.alive)(t)&&!t.dodged){
        t.baWeak=Math.max(t.baWeak||0,n);
        (0,context.log)(t.name+' · Zurrar: −'+t.baWeak+' de daño durante su próximo turno.')
      }
    }else if(k==='cry'){
      const b=2+n+(0,context.effectiveAttr)(p,3);
      for(const a of context.state.party)if((0,context.alive)(a)&&!a.burrow&&(0,context.distance)(p,a)<=st.move+2+voiceRange((0,context.combatRank)(p,'baVoice')))a.baCry=Math.max(a.baCry||0,b);
      (0,context.log)(p.name+' · Grito de guerra: +'+b+' al siguiente ataque de cada aliado en alcance.')
    }else{
      (0,context.launchHead)(p,t,(0,context.barbChoice)(p))
    }
  }
  function barbImpact(k,n){
    return 2*n+(k==='lowKick'?2:0)
  }
  const describeBarbarian = function(p,k,n=(0,context.rank)(p,k)||1){
    switch(k){
      case 'baClamor':
        return '1 acción · 1 FV · Alcance '+((0,context.getStats)(p).move+3+voiceRange((0,context.combatRank)(p,'baVoice')))+' · Daño '+(n+1)+' + Astucia · Genera 1 Ira. Una vez por turno. Frenesí de guerra potencia el daño. '+context.S[k][4];
      case 'baRage':
        return '1 acción · 1 FV · +'+(n+1)+' al daño con armas hasta el final de tu turno · Genera 1 Ira. Una vez por turno; reemplazada por un Frenesí. '+context.S[k][4];
      case 'baFrenzyCombat':
        return '1 acción · 0 FV · Consume '+((p.baIraPoints||0)>=6?6:3)+' Ira · +'+frenzyDexterity(n,(p.baIraPoints||0)>=6?6:3)+' Pericia hasta el comienzo del turno posterior a tu siguiente turno propio. Reemplaza cualquier Frenesí y Rabia. '+context.S[k][4];
      case 'baFrenzyWar':
        return '1 acción · 0 FV · Consume 5 Ira · Recupera Furia y potencia su siguiente uso (+'+(n+2)+' daño, +2 radio); los demás gritos ofensivos reciben +'+Math.ceil(n/2)+' daño mientras dure. Reemplaza cualquier Frenesí y Rabia. '+context.S[k][4];
      case 'baFrenzyChallenge':
        return '1 acción · 0 FV · Consume '+((p.baIraPoints||0)>=6?6:3)+' Ira · +'+frenzyProtection(n,(p.baIraPoints||0)>=6?6:3)+' protección hasta el comienzo del turno posterior a tu siguiente turno propio. '+(n>=4?'Los dos primeros enemigos distintos golpeados directamente':'El primer enemigo golpeado directamente')+' cada turno quedan provocados hasta el final de su siguiente turno. '+(n>=2?'Reduce en 1 el primer daño efectivo de un enemigo provocado por turno propio. ':'')+'Reemplaza cualquier Frenesí y Rabia. '+context.S[k][4];
      case 'sniper':
      case 'bladeStorm':
      case 'stampede':
        return context.S[k][4]+(k==='stampede'?' Radio '+(0,context.stampRadius)(p)+'.':'')+' Una vez por combate.';
      case 'adrenaline':
        return '0 acciones · +'+(n===1?1:2)+' acciones y +'+(0,context.rush26)(n)+' casillas al moverte este turno. Una vez por combate.';
      case 'guardAura':
        return '+'+(0,context.guard26)(n)+' protección para ti y los aliados a '+(0,context.radius26)(p,n)+' casillas por '+(0,context.duration26)(n)+' turnos. Una vez por combate. Termina al caer o agotar el Aura.';
      case 'disarm':
        return 'Golpe cuerpo a cuerpo + '+(n-1)+'. '+context.S[k][4]+' Permite habilidades. Una vez por combate.';
      case 'baHymn':
        return 'Grito · Tú y tus aliados a '+(0,context.hymnRadius)(p)+' casillas o menos recuperáis 1 FV y ganáis +'+2*n+' al daño de la siguiente habilidad ofensiva. Una vez por combate.';
      case 'baExecute':
        return 'Golpe cuerpo a cuerpo + '+(2*n+2)+' + Astucia. Requiere menos del 50 % de PS. Una vez por turno.';
      case 'baProvoke':
        return 'Grito · Solo puede atacarte a ti durante '+n+' turno(s) enemigos. Una vez por combate.';
      case 'berserk':
        return context.S[k][4]+' +'+(n-1)+' al daño de los golpes básicos cuerpo a cuerpo realizados con esas acciones.';
      case 'focusShot':
      case 'heavyShot':
        return 'Daño del ataque a distancia + '+(0,context.shotBonus)(k,n)+' + Astucia. '+(k==='focusShot'?'Recupera 3 FV al terminar. ':'')+((0,context.loadedShot)(p,k)?'Sin coste de acciones.':'Cuesta 3 acciones.');
      case 'baShock':
        return 'Grito · '+(n+1)+' + Astucia de daño. Atonta durante un turno (−'+n+' movimiento y alcance). Una vez por turno.';
      case 'baFury':
        return 'Grito · '+(n+3+(furyBoostDamage(p)))+' + Astucia de daño a todos los enemigos en un radio de '+(0,context.furyRadius)(p)+' casillas. Una vez por combate; Frenesí de guerra recupera su uso.'+(p.baFuryBoost?' Potenciada por Frenesí de guerra.':p.baFurySpent?' Ya utilizada.':'');
      case 'separate':
        return 'Elige un enemigo adyacente. Salta '+(n+1)+' casillas en sentido contrario, incluso sobre obstáculos. El destino debe estar libre. Lanzas desde el origen si tienes munición. Una vez por combate.'+(context.state?.phase==='battle'&&p.baFinishers?.separate?' Ya utilizada.':'');
      case 'lowKick':
      case 'knockdown':
        return 'Golpe cuerpo a cuerpo + '+(0,context.barbImpact)(k,n)+' + Astucia. '+context.S[k][4]+(context.state?.phase==='battle'&&p.baFinishers?.[k]?' Ya utilizada.':'');
      case 'shout':
        return 'Apunta el cono a una casilla. '+(n+1)+' + Astucia de daño y −'+(n>=3?2:1)+' al movimiento y alcance en el próximo turno. Una vez por turno.';
      case 'maneuver':
        return 'Daño arrojadizo + Astucia. Elige un segundo enemigo a 2 casillas del primero para recibir el '+((n+1)*25)+' % del impacto, incluido el crítico. Una vez por turno.';
      case 'prepare':
        return 'Evita el próximo ataque hasta tu siguiente turno y contraataca con un golpe o una arrojadiza a distancia.'+(n>1?' +'+(2*(n-1))+' de daño.':'')+' Una vez por turno.';
      case 'charge':
        return 'Desde 2 casillas, corre hasta quedar adyacente. Golpe cuerpo a cuerpo + '+(n+1)+' + Astucia. Requiere ruta libre. Genera 1 Ira.';
      case 'intervene':
        return 'Recibes el próximo ataque al aliado con tus defensas y +'+(2*(n-1))+' de protección hasta tu siguiente turno. Puedes estar ya a su lado.';
      case 'pummel':
        return 'Golpe cuerpo a cuerpo + Astucia. El objetivo inflige '+n+' menos de daño en su próximo turno. No se acumula.'+((0,context.comboFree)(p,k)?' Paliza lista · sin acción contra el objetivo de Carga.':'');
      case 'cry':
        return 'Tú y los aliados a '+((0,context.getStats)(p).move+2+voiceRange((0,context.combatRank)(p,'baVoice')))+' casillas o menos ganan +'+(n+2)+' + Astucia al siguiente impacto. No se acumula.';
      case 'headhunter':
        return 'Consume una arrojadiza. Daño habitual + '+(n+1)+' + Astucia. Avanza dos posiciones hacia el crítico y conserva el sobrante.';
      default:
        return (0,context.baDescOld)(p,k,n)
    }
  };
  const defineBarbarian = function(p,k){
    if(!context.barbarianSkills.includes(k)){
      const d=(0,context.baDefOld)(p,k);
      if(d&&(0,context.geniusFree)(p,k))return [d[0],d[1],d[2],0,d[4]+' Ingenio · 0 FV en el primer uso.'];
      return d
    }
    let d=context.S[k].slice();
    d[4]=(0,context.skillDescription)(p,k);
    if((0,context.isShot)(k)){
      const a=(0,context.shotChoice)(p);
      d[2]=(0,context.shotReach)(p,a)+(k==="sniper"?4:0);
      d[3]=(0,context.shotCost)(p,k);
      d[4]+=' '+(0,context.shotName)(p,a)+(a&&a!=='equipped'?' · Consume una unidad.':'');
    }
    if(d[2]===1&&d[1]==='enemy'&&(0,context.contactSkill)(k))d[2]=(0,context.abilityRange)(p,k);
    if(k==='baShock'||k==='baClamor'||k==='baProvoke')d[2]=(0,context.getStats)(p).move+3+voiceRange((0,context.combatRank)(p,'baVoice'));
    if(k==='shout'||k==='charge'||k==='intervene')d[2]=(0,context.getStats)(p).move+2+(k==='charge'?rushRange((0,context.combatRank)(p,'baRush')):k==='shout'?voiceRange((0,context.combatRank)(p,'baVoice')):0);
    if(k==='headhunter'||k==='maneuver'){
      let a=(0,context.barbChoice)(p);
      d[2]=a?(0,context.ammoRange)(p,a):0;
      d[4]+=a?' '+(0,context.wildAmmoName)(a)+' ×'+(0,context.wildAmmoCount)(p,a):' Sin munición.'
    }
    return d
  };
  const allowBarbarian = function(p,k){
    if(k==='disarm'&&!(0,context.contactBasic)(p))return false;
    if(k==='bladeStorm'&&(p.actions<2||!(0,context.contactBasic)(p)))return false;
    if((0,context.isShot)(k)&&(!(0,context.shotChoice)(p)||(!(0,context.loadedShot)(p,k)&&p.actions<3)||(!p.empower&&p.fv<(0,context.shotCost)(p,k))))return false;
    if(k==='berserk'&&!(0,context.contactBasic)(p))return false;
    if((context.new26.includes(k)||k==='baHymn'||k==='baProvoke'||k==='berserk')&&p.baFinishers?.[k])return false;
    if(k==='baFury'&&p.baFurySpent)return false;
    if(k==='baRage'&&p.baFrenzyState)return false;
    if(['baFrenzyCombat','baFrenzyWar','baFrenzyChallenge'].includes(k)){
      if(k==='baFrenzyWar'?(p.baIraPoints||0)<5:(p.baIraPoints||0)<3)return false
    }
    if(k==='separate'&&(p.root||(0,context.evImmobile)(p)||(0,context.evAnchor)(p)))return false;
    if((k==='separate'||k==='knockdown'||k==='lowKick')&&p.baFinishers?.[k])return false;
    if(context.limitedBarb.includes(k)&&p.used?.[k])return false;
    if((k==='headhunter'||k==='maneuver')&&!(0,context.barbChoice)(p))return false;
    if(context.barbarianSkills.includes(k)&&p.cls==='mistico'&&!p.empower&&p.fv<1)return false;
    return (0,context.baUseOld)(p,k)
  };
  function coneEnemies(p,x,y){
    const dx=x-p.x,dy=y-p.y,r=(0,context.getStats)(p).move+2+voiceRange((0,context.combatRank)(p,'baVoice'));
    return context.state.enemies.filter(e=>{
      const a=e.x-p.x,b=e.y-p.y,dot=a*dx+b*dy;
      return (0,context.alive)(e)&&(0,context.distance)(p,e)<=r&&dot>0&&Math.abs(a*dy-b*dx)<=dot
    })
  }
  function bounceOptions(t){
    return context.state.enemies.filter(e=>(0,context.alive)(e)&&e!==t&&(0,context.distance)(t,e)<=2)
  }
  function choosingBounce(p){
    return context.bouncePick&&context.selected==='maneuver'&&context.bouncePick.p===p&&context.bouncePick.round===context.state.round&&context.bouncePick.ammo===(0,context.barbChoice)(p)&&(0,context.alive)(context.bouncePick.first)
  }
  const validateBounce = function(p,k,x,y){
    if(k==='maneuver'&&(0,context.choosingBounce)(p)){
      const f=context.bouncePick.first;
      return (0,context.aimValid)(p,k,f.x,f.y)&&(0,context.bounceOptions)(f).includes((0,context.at)(x,y))
    }
    return (0,context.aimValid)(p,k,x,y)
  };
  const resolveBounce = function(x,y){
    if(context.selected!=='maneuver'){
      context.bouncePick=null;
      return (0,context.aimAct)(x,y)
    }
    const p=(0,context.current)();
    if(!(0,context.valid)(p,context.selected,x,y))return;
    if((0,context.choosingBounce)(p)){
      const f=context.bouncePick.first;
      context.bounceTarget=(0,context.at)(x,y);
      context.bouncePick=null;
      try{
        return (0,context.aimAct)(f.x,f.y)
      }finally{
        context.bounceTarget=null
      }
    }
    const first=(0,context.at)(x,y);
    if(!(0,context.bounceOptions)(first).length)return (0,context.aimAct)(x,y);
    context.bouncePick={p,first,round:context.state.round,ammo:(0,context.barbChoice)(p)};
    (0,context.render)()
  };
  function barbTechnique(p,k,t,x,y){
    const n=(0,context.rank)(p,k)||1;
    (p.used??={})[k]=true;
    if(k==='baShock'){
      const bonus=frenzyShoutDamage(p);
      (0,context.hurt)(p,t,2+bonus);
      if((0,context.alive)(t)&&(0,context.earthControl)(t,'airDaze',n))(0,context.log)(t.name+' · Conmocionar: −'+n+' de movimiento y alcance en su siguiente turno.');
      return
    }
    if(k==='baClamor'){
      const bonus=frenzyShoutDamage(p);
      (0,context.hurt)(p,t,2+bonus);
      (0,context.generateIra)(p);
      return
    }
    if(k==='baRage'){
      p.baRageDamage=n+1;
      (0,context.generateIra)(p);
      (0,context.log)(p.name+' intensifica el Aura con Rabia · +'+(n+1)+' daño con armas hasta el final del turno.');
      return
    }
    if(['baFrenzyCombat','baFrenzyWar','baFrenzyChallenge'].includes(k)){
      (0,context.activateFrenzy)(p,k);
      return
    }
    if(k==='prepare'){
      p.baReady=n;
      (0,context.log)(p.name+' se prepara para esquivar y contraatacar.');
      return
    }
    if(k==='shout'){
      const bonus=frenzyShoutDamage(p);
      for(const e of (0,context.coneEnemies)(p,x,y)){
        (0,context.hurt)(p,e,2+bonus);
        if((0,context.alive)(e))(0,context.earthControl)(e,'airDaze',n>=3?2:1)
      }
      (0,context.log)(p.name+' lanza Fuerza implacable.');
      return
    }
    const a=(0,context.barbChoice)(p),base=(0,context.ammoDamage)(p,a,false,true)-(n-1);
    (0,context.wildConsume)(p,a);
    const second=context.bounceTarget;
    let original=0;
    (0,context.hurt)(p,t,base,0,false,true,v=>original=v);
    if((0,context.alive)(second)&&original>0&&!t.dodged){
      const v=(0,context.battleHit)(p,second,Math.floor(original*(n+1)/4));
      (0,context.log)('Maniobra rebota hacia '+second.name+' e inflige '+v+' de daño.')
    }
  }
  function preparedCounter(p,e){
    const extra=2*(p.baReady-1);
    delete p.baReady;
    (0,context.log)(p.name+' evita el ataque de '+e.name+' con Preparación.');
    (0,context.counterAttack)(p,e,extra)
  }
  function counterAttack(p,e,extra){
    const d=(0,context.distance)(p,e);
    if(d===1){
      const old=p.casting;
      p.casting='hit';
      try{
        (0,context.hurt)(p,e,(0,context.getStats)(p).directBase+extra,0,false,false)
      }finally{
        p.casting=old
      }
      return
    }
    const candidates=(0,context.barbAmmo)(p).filter(a=>(0,context.ammoRange)(p,a)>=d).sort((a,b)=>(0,context.ammoDamage)(p,a)-(0,context.ammoDamage)(p,b));
    const a=candidates.includes(p.baAmmo)?p.baAmmo:candidates[0];
    if(!a){
      (0,context.log)('Sin arrojadizas con alcance suficiente para responder.');
      return
    }
    const n=(0,context.ammoDamage)(p,a)+extra+(0,context.takeCry)(p)-(0,context.distDamageCut)(p);
    (0,context.wildConsume)(p,a);
    const v=(0,context.battleHit)(p,e,Math.max(0,n));
    (0,context.log)(p.name+' responde con '+(0,context.wildAmmoName)(a)+' e inflige '+v+' de daño.')
  }
  return {
  iraRank,
  IRA_CAPACITY,
  refreshFury,
  generateIra,
  earnIra,
  reactiveIra,
  consumeIra,
  activateFrenzy,
  furyRadius,
  castFury,
  separationLanding,
  launchHead,
  separation,
  comboReady,
  comboFree,
  barbAmmo,
  barbChoice,
  rushCell,
  interceptAttack,
  takeCry,
  barbAct,
  barbImpact,
  describeBarbarian,
  defineBarbarian,
  allowBarbarian,
  coneEnemies,
  bounceOptions,
  choosingBounce,
  validateBounce,
  resolveBounce,
  barbTechnique,
  preparedCounter,
  counterAttack
 };
}
