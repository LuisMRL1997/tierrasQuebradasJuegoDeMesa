import {criticalEquipmentStep} from './equipment-combat.mjs';
import { ULTIMATE_LEVEL } from '../data/player-progression.mjs';
// Reglas de combate extraídas sin alterar sus claves ni su orden histórico.
export function createEnchanterGear(context) {
  function free37(p,k){
    return k==='pulse'&&p?.bullets37>0
  }
  const allowMastery = function(p,k){
    if(k==='enEject')return !!p.suit37&&p.actions>0&&!p.sleep31&&!p.root&&!(0,context.evImmobile)(p)&&!(0,context.evAnchor)(p);
    if(context.EN37.includes(k)&&(p.cls!=='encantador'||p.level<ULTIMATE_LEVEL||p.ultUsed||p.actions<3||!(0,context.rank)(p,k)))return false;
    if(k==='enTime'&&!(0,context.rank)(p,'pulse'))return false;
    return (0,context.use37)(p,k)
  };
  const defineMastery = function(p,k){
    if(k==='enEject')return context.S[k].slice();
    const d=(0,context.def37)(p,k);
    if((0,context.free37)(p,k))return ['Disparo de pulsos · '+p.bullets37+' gratis',d[1],d[2],0,d[4]];
    return d
  };
  function cast37(p,k,t,x,y){
    if(k==='enTime'){
      p.bullets37=6;
      (0,context.log)(p.name+' · Tiempo bala · 6 disparos gratis');
      return
    }
    if(k==='enMaster'){
      (0,context.apply41)(t,()=>{
        t.master37=(t.master37||0)+5
      });
      (0,context.log)(t.name+' · Obra maestra · +5 Agilidad, Versatilidad y Aguante');
      return
    }
    if(k==='enSuit'){
      const max=15+p.level;
      p.suit37={hp:max,max};
      (0,context.log)(p.name+' activa Exotraje · '+max+' PS');
      return
    }
    const origin={x:p.x,y:p.y};
    delete p.suit37;
    p.x=x;
    p.y=y;
    (0,context.log)(p.name+' abandona el exotraje.');
    for(const e of context.state.enemies.filter(e=>(0,context.alive)(e)&&(0,context.distance)(e,origin)===1)){
      const amount=(0,context.strike38)(p,e,p.level);
      (0,context.log)('Eyección · '+amount+' de daño a '+e.name)
    }
  }
  function gear38(k){
    return k==='enHarpoon'||k==='enDismantle'
  }
  function length38(n){
    return 1+Math.floor((n-1)/2)
  }
  function hook38(p){
    return p?.line38&&(0,context.alive)(p)&&context.state?.phase==='battle'?context.state.enemies.find(t=>t.id===p.line38.id&&(0,context.alive)(t)):null
  }
  function bound38(t){
    return t?.id?.startsWith('e')?context.state.party.filter(a=>(0,context.hook38)(a)===t):[]
  }
  function strip38(t){
    const b=t.strip38;
    if(!b)return;
    if(!(0,context.alive)(t)||!t.armor||!t.armorDur){
      delete t.strip38;
      return
    }
    const cut=Math.min(t.armorDur,b.n);
    t.armorDur-=cut;
    (0,context.log)('Robot desmantelador · '+t.name+' pierde '+cut+' de durabilidad. Queda '+t.armorDur+'.');
    if(t.armorDur)return;
    t.armor=0;
    delete t.strip38;
    if(b.sab){
      (t.marks38??={})[b.owner]=b.sab;
      (0,context.log)('Sabotaje · '+b.sab+' crítico(s) contra '+t.name)
    }
  }
  function remove38(t,budget){
    const b=t.strip38;
    if(!b||b.lock===2||t.armorDur<3||budget<1+b.lock)return budget;
    delete t.strip38;
    (0,context.log)(t.name+' gasta '+(1+b.lock)+' acción(es) en arrancarse el robot.');
    return budget-1-b.lock
  }
  function gearAct38(p,t,k){
    const n=(0,context.rank)(p,k);
    if(k==='enHarpoon'){
      (0,context.hurt)(p,t,1);
      if((0,context.alive)(t)){
        p.line38={id:t.id,left:(0,context.length38)(n)+Number(!!(0,context.echoRank)(p,'enCable'))};
        (0,context.log)(p.name+' arponea a '+t.name)
      }
    }else{
      (0,context.wildArmorInit)(t);
      t.strip38={owner:p.id,n,lock:(0,context.echoRank)(p,'enStrip'),sab:(0,context.echoRank)(p,'enSabotage')};
      (0,context.strip38)(t)
    }
  }
  function begin38(p){
    if(!(0,context.alive)(p))return;
    if(p.line38&&(!(0,context.hook38)(p)||--p.line38.left<=0)){
      delete p.line38;
      (0,context.log)('Se suelta el arpón de '+p.name)
    }
    for(const e of context.state.enemies)if(e.strip38?.owner===p.id)(0,context.strip38)(e)
  }
  function claim38(p,t){
    if(!t?.marks38?.[p?.id]||p.disarmed26||!(0,context.alive)(t))return false;
    t.marks38[p.id]--;
    (0,context.log)('Sabotaje · crítico de '+p.name+' contra '+t.name);
    return true
  }
  function strike38(p,t,n){
    let crit=(0,context.claim38)(p,t);
    if(!crit&&context.action24?.p===p&&(0,context.normalThrow)(context.action24.k) ){
      const step=criticalEquipmentStep(p,context.state?.round,(0,context.cover44)(p,t));
      p.attacks=(p.attacks||0)+step;
      crit=p.attacks%(0,context.getStats)(p).critEvery<step
    }
    return (0,context.battleHit)(p,t,n+(crit?(0,context.getStats)(p).crit:0))
  }
  function explode38(t){
    if(t.blown38)return;
    const owner=context.state.party.find(a=>a.id===t.owner);
    if(!owner)return;
    t.hp=0;
    t.blown38=true;
    const power=4+(t.n||1)+(0,context.area58)(owner)+(0,context.steel45)(owner)+((0,context.echoRank)(owner,'enDestruct')>=3?2:0);
    (0,context.log)('Autodestrucción · la torreta de '+owner.name+' explota.');
    for(const e of context.state.enemies.filter(a=>(0,context.alive)(a)&&(0,context.distance)(t,a)<=2)){
      const v=(0,context.battleHit)(owner,e,power);
      (0,context.log)('Autodestrucción · '+v+' de daño a '+e.name)
    }
  }
  const applyHarpoonDamage = function(e,t,n,magic){
    const cut=Math.max(0,...(0,context.bound38)(e).filter(a=>a!==t).map(a=>{const r=(0,context.echoRank)(a,'enCable');return r>=2?r:0}));
    return (0,context.enemy38)(e,t,Math.max(0,n-cut),magic)
  };
  const describeGear = function(p,k,n){
    if(!(0,context.gear38)(k))return (0,context.desc38)(p,k,n);
    n=n||(0,context.rank)(p,k)||1;
    return context.S[k][4]+(k==='enHarpoon'?' Daño base '+n+' + arma + Fuerza + Astucia. Duración base '+(0,context.length38)(n)+' turno(s).':' −'+n+' de durabilidad por activación. Retirarlo cuesta una acción de base.')
  };
  const defineGear = function(p,k){
    const d=(0,context.def38)(p,k);
    if(!(0,context.gear38)(k))return d;
    const r=d.slice();
    r[4]=(0,context.skillDescription)(p,k);
    if(k==='enHarpoon')r[2]=1;
    if(r[3]>0)r[3]=1+(0,context.normMax)(p,'normInterf');
    return r
  };
  const validateGear = function(p,k,x,y){
    if(!(0,context.valid38)(p,k,x,y))return false;
    const t=(0,context.at)(x,y);
    if(k==='enDismantle')return !!(t?.armor>0&&t.armorDur!==0&&!t.strip38);
    if(k==='enHarpoon')return !(0,context.hook38)(p)&&!(0,context.bound38)(t).length&&(0,context.distance)(p,t)===1;
    if((0,context.hook38)(p)&&['enEject','jet','teleport'].includes(k))return (0,context.distance)({x,y},(0,context.hook38)(p))===1;
    return true
  };
  function anchored38(u){
    return u?.root||u?.stationary||(0,context.evAnchor)(u)||(0,context.evImmobile)(u)
  }
  const reachableWithHarpoon = function(p,max){
    const t=(0,context.hook38)(p)||(0,context.bound38)(p)[0];
    if(!t)return (0,context.reach38)(p,max);
    const drag=p.rollers32&&!(0,context.anchored38)(t);
    const allowed=new Set((0,context.reach38)(p,max).map(a=>a.x+','+a.y));
    return (0,context.routes38)(p,max,t,drag).filter(a=>allowed.has(a.x+','+a.y))
  };
  function towPath38(p,x,y){
    if(!p.rollers32)return null;
    const t=(0,context.hook38)(p);
    if(!t||(0,context.anchored38)(t))return null;
    const q=(0,context.reachable)(p,(0,context.skillDef)(p,'move')[2]).find(a=>a.x===x&&a.y===y);
    return q?(0,context.route32)(p,q,q.d):null
  }
  function tow38(p,path){
    const t=(0,context.hook38)(p);
    if(!t)return;
    const bonus=(0,context.echoRank)(p,'enDrag');
    let steps=0;
    for(const cell of path){
      const prev={x:p.x,y:p.y,d:1};
      p.x=cell.x;
      p.y=cell.y;
      (0,context.enemyTravel)(t,prev,1);
      steps++;
      if(!(0,context.alive)(t))break
    }
    if(bonus&&(0,context.alive)(t)&&steps){
      const v=(0,context.battleHit)(p,t,steps*Math.min(2,bonus)+(bonus>=3?Math.min(3,steps):0));
      (0,context.log)('Arrastre · '+steps+' casillas · '+v+' de daño')
    }
    if(!(0,context.alive)(t))delete p.line38
  }
  return {
  free37,
  allowMastery,
  defineMastery,
  cast37,
  gear38,
  length38,
  hook38,
  bound38,
  strip38,
  remove38,
  gearAct38,
  begin38,
  claim38,
  strike38,
  explode38,
  applyHarpoonDamage,
  describeGear,
  defineGear,
  validateGear,
  anchored38,
  reachableWithHarpoon,
  towPath38,
  tow38
 };
}
