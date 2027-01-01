import { ULTIMATE_LEVEL } from '../data/player-progression.mjs';
// Radiancia: reglas históricas, con dependencias de la campaña vigente.
import { radiantHealPower } from './combat-healing.mjs';
import {createRadianceExpansion, consumeTemptation} from './radiance-expansion.mjs';
export function createRadianceTechniques(context) {
  const expansion=createRadianceExpansion(context);
  function skillDescription(p,k,n=(0,context.rank)(p,k)||1){
    const extra=expansion.describe(p,k,n);
    if(extra)return extra;
    if(k==='bloodPrice')return context.S[k][4]+' +'+(1+n)+' de daño. Requiere al menos 4 PS.';
    if(p.cls!=='aruspice')return context.S[k][4];
    switch(k){
      case'tiger':
        return `+3 movimiento, +${n+1} daño básico cuerpo a cuerpo. Hasta final del turno; solo movimiento, ataques básicos y Arañazo doliente. No gasta acción.`;
      case'bear':
        return `Reduce ${n+1} el daño recibido (mín. 1), atrae enemigos hasta iniciar tu próximo turno. Solo movimiento y ataque básico; no gasta acción.`;
      case'spiral':
        return `${n+1} daño sagrado base (+ Astucia) y ${n+((0,context.talRank)(p,'blazing')>=2?1:0)} PS al aliado más herido.${(0,context.talRank)(p,'blazing')?' Primera Espiral del turno: +'+(p.level+2*Number((0,context.talRank)(p,'blazing')>=3))+' daño.':''} Purificación puede activar Expiación y Calma; Luz abrasadora, Redención y Convicción modifican esta habilidad.`;
      case'heal':
        return `Restaura ${n+2+((0,context.hasTalent)(p,'signature')?1:0)} PS.`;
      case'boost':
        return `Siguiente habilidad gratis y +${n+1} daño si es ofensiva. No se acumula.`;
      case'calm':
        return `−${n} daño infligido hasta el inicio de tu siguiente turno. Una vez por turno.`;
      case'herbal':
        return `Planta con ${n+2} PS: cura ${n} PS a un aliado al final de tu turno. Una activa. Vínculo: ${(0,context.herbalLimit)(p,n)} casillas (Nv. ${n+1}: ${(0,context.herbalLimit)(p,n+1)}); muere si te alejas más. Movimiento base + 2 + nivel adicional. Requiere 1 FV disponible al inicio de tu turno, después de Espíritu y Fotosíntesis; no la consume.`;
      case'lash':
        return `1 daño real + cargas de sufrimiento actuales (no letal) + ${n-1} por nivel. Añade 1 carga después del golpe. Cuerpo a cuerpo.`;
      case'wounds':
        return `Objetivo herido: 1 sufrimiento por cada 2 PS perdidos (mínimo 1), más sus cargas de sufrimiento y ${n-1} por nivel. Todo no letal; no consume cargas.`;
      case'agony':
        return `Añade ${n+2} cargas de sufrimiento al objetivo sin hacer daño. Una vez por turno.`;
      case'fury':
        return 'El próximo ataque del enemigo se dirige a un aliado suyo. Una vez por combate, sin azar. Requiere otro enemigo vivo.';
      case'scratch':
        return `Solo en forma de tigre (requiere aprenderla): ataque básico de tigre + ${n-1} daño; aplica el sufrimiento previo sin matar y añade 2 cargas.`;
      default:
        return context.S[k][4]
    }
  }
  function radiantAct(p,k,t,x,y){
    if(expansion.act(p,k,t,x,y))return;
    let n=(0,context.rank)(p,k)||1,b=p.castBonus||0;
    p.used??={};
    p.pain??={};
    switch(k){
      case'bloodPrice':
        p.used.bloodPrice=true;
        p.hp-=3;
        p.bloodPower=1+n;
        (0,context.log)(p.name+' · Sacrificio: −3 PS y +'+p.bloodPower+' de daño cuerpo a cuerpo.');
        break;
      case'bindVines':
        (0,context.hurt)(p,t,1+n);
        if((0,context.alive)(t)&&!t.dodged){
          (t.bindingVines??={})[p.id]=2;
          (0,context.log)(t.name+' queda atrapado entre parras.')
        }
        break;
      case'tearFlesh':
        (0,context.hurt)(p,t,1+n);
        if((0,context.alive)(t)&&!t.dodged){
          t.bleedTurns=2;
          (0,context.log)(t.name+' sufre Hemorragia.')
        }
        break;
      case'vine':
        p.used.vine=true;
        (0,context.pullVines)(p,t);
        if((0,context.alive)(t))(0,context.hurt)(p,t,1+n);
        break;
      case'thorns':
        t.thorns??={};
        t.thorns[p.id]=n;
        (0,context.log)(p.name+' recubre a '+t.name+' de espinas.');
        break;
      case'seed':
        t.seed={heal:n+2+(0,context.skill58)(p,k),owner:p.id};
        (0,context.log)(p.name+' implanta Semilla vital en '+t.name+'.');
        break;
      case'flower':
        {
          t.hp=0;
          const healing=n+4+(0,context.skill58)(p,k);
          for(const a of context.state.party.filter(a=>(0,context.alive)(a)&&(0,context.distance)(a,t)<=2)){
            let h=(0,context.restore)(a,healing);
            (0,context.log)(p.name+' · Floración: +'+h+' PS a '+a.name+'.')
          }
          (0,context.log)('Herbal se marchita tras florecer.');
          (0,context.lastFlower)(t);
          break
        }
      case'bird':
        p.birdUsed=true;
        p.x=x;
        p.y=y;
        p.actions=0;
        (0,context.log)(p.name+' vuela en forma de cuervo y aterriza.');
        break;
      case'bear':
        p.used.bear=true;
        p.bear=true;
        (0,context.log)(p.name+' adopta la forma de oso y atrae a los enemigos.');
        break;
      case'agony':
        p.used.agony=true;
        (0,context.painfulBonus)(p,t);
        p.pain[t.id]=(p.pain[t.id]||0)+n+2;
        (0,context.log)(p.name+' añade '+(n+2)+' cargas de sufrimiento a '+t.name+'.');
        break;
      case'fury':
        p.furyUsed=true;
        t.fury=true;
        (0,context.log)(p.name+' provoca Furia en '+t.name+'.');
        break;
      case'scratch':
        {
          let prev=p.pain[t.id]||0;
          (0,context.hurt)(p,t,(0,context.getStats)(p).weaponBase58+(p.wolf?4:(0,context.rank)(p,'tiger'))+n,0,false,true);
          let v=(0,context.alive)(t)?(0,context.nonlethal)(t,prev):0;
          p.pain[t.id]=(p.pain[t.id]||0)+2;
          (0,context.log)(p.name+' añade 2 cargas de sufrimiento y causa '+v+' de sufrimiento a '+t.name+'.');
          break
        }
      case'tiger':
        p.used.tiger=true;
        p.tiger=true;
        p.subtle=!!(0,context.talRank)(p,'subtlety');
        (0,context.log)(p.name+' adopta la forma de tigre.');
        break;
      case'spiral':
        {
          const light=(0,context.talRank)(p,'blazing'),extra=light&&!p.talTurn?.blazing?p.level+2*Number(light>=3):0;
          p.talTurn??={};
          p.talTurn.blazing=true;
          if(extra)(0,context.log)(p.name+' · Luz abrasadora: +'+extra+' daño.');
          const v=(0,context.hurt)(p,t,n+1+extra,0,true,true);
          if(v>0)(0,context.holyJudgment)(p,t);
          const red=v>0&&!(0,context.alive)(t)?(0,context.talRank)(p,'redemption'):0;
          (0,context.healMost)(p,n+(light>=2?1:0)+(red>=3?2:0)+(0,context.skill58)(p,k),a=>{
            if(red){
              (0,context.addRenew)(p,a);
              if(red>=2)(0,context.addRejuv)(p,a)
            }
          });
          const conviction=(0,context.talRank)(p,'conviction');
          if(conviction){
            const h=(0,context.restore)(p,conviction);
            (0,context.log)(p.name+' · Convicción: +'+h+' PS.')
          }
          break
        }
      case'heal':
        (0,context.directHeal)(p,t,radiantHealPower(p,n,context.hasTalent,context.skill58),k);
        break;
      case'rejuvenate':
        (0,context.directHeal)(p,t,n+1+(0,context.skill58)(p,k),k);
        (0,context.addRejuv)(p,t,1);
        break;
      case'expiation':
        p.used.expiation=true;
        t.expiated=true;
        (0,context.hurt)(p,t,n+4+consumeTemptation(t),0,true,true);
        break;
      case'penance':
        p.used.penance=true;
        if(t.id.startsWith('p')){
          (0,context.directHeal)(p,t,n+3+(0,context.skill58)(p,k),k);
          (0,context.contrition)(p,t,true,n)
        }else{
          (0,context.hurt)(p,t,n+3,0,true,true);
          (0,context.contrition)(p,t,false,n)
        }
        break;
      case'boost':
        t.empower=n+1;
        if((0,context.talRank)(p,'renew')>=2)(0,context.addRenew)(p,t);
        (0,context.log)(p.name+' potencia a '+t.name+'.');
        break;
      case'calm':
        p.used.calm=true;
        t.calm??={};
        t.calm[p.id]=n;
        (0,context.log)(p.name+' calma a '+t.name+' (−'+n+' daño).');
        break;
      case'herbal':
        context.state.fam=context.state.fam.filter(f=>!(f.herbal&&f.owner===p.id));
        context.state.fam.push({id:'fherb'+p.id,owner:p.id,name:'Herbal',x,y,hp:n+2,max:n+2,dmg:0,armor:0,herbal:true,stationary:true,heal:n});
        (0,context.log)(p.name+' planta una Herbal · vínculo de '+(0,context.herbalLimit)(p)+' casillas.');
        break;
      case'lash':
        {
          let bonus=(0,context.painfulBonus)(p,t),prev=p.pain[t.id]||0;
          p.pain[t.id]=prev+1;
          let real=(0,context.presenceHit)(p,t,1+(0,context.skill58)(p,"lash")+bonus+(0,context.spectralStrike)(p,t,'lash')+(0,context.skillPower)(p,'lash')+(0,context.sacrificeBonus)(p)+(0,context.rawFlesh)(p),{direct:Infinity}),pain=(0,context.alive)(t)?(0,context.nonlethal)(t,prev+n-1+b):0;
          (0,context.log)(p.name+' inflige '+real+' daño real y '+pain+' de sufrimiento a '+t.name+'.');
          (0,context.igniteVines)(p,t);
          break
        }
      case'wounds':
        {
          let bonus=(0,context.painfulBonus)(p,t),v=(0,context.nonlethal)(t,Math.max(1,Math.floor((t.max-t.hp)/2))+(p.pain[t.id]||0)+n-1+b+bonus+(0,context.skill58)(p)+(0,context.weaponPower)(p,'wounds')+(0,context.rawFlesh)(p));
          (0,context.log)(p.name+' provoca '+v+' de sufrimiento a '+t.name+'.');
          break
        }
    }
  }
  function ultimateAct(p,k){
    p.ultUsed=true;
    const lv=p.level||1;
    if(k==='wolf'){
      p.wolf=true;
      p.wolfTurns=2;
      p.tiger=true;
      p.bear=true;
      p.subtle=false;
      (0,context.log)(p.name+' adopta Licantropía durante dos turnos.');
      return
    }
    if(k==='corona'){
      const healing=lv+4+(0,context.skill58)(p,k);
      const r=(0,context.getStats)(p).move+3;
      for(const e of context.state.enemies.filter(e=>(0,context.alive)(e)&&(0,context.distance)(p,e)<=r)){
        const d=(0,context.presenceHit)(p,e,(0,context.area58)(p)+lv+4+(0,context.rawFlesh)(p)+(0,context.weaponPower)(p)+(p.castBonus||0));
        (0,context.log)(p.name+' · Explosión coronaria: '+d+' daño sagrado a '+e.name+'.')
      }
      for(const a of context.state.party.filter(a=>(0,context.alive)(a)&&(0,context.distance)(p,a)<=r)){
        const h=(0,context.restore)(a,healing);
        (0,context.log)(p.name+' · Explosión coronaria: +'+h+' PS a '+a.name+'.')
      }
      return
    }
    if(k==='bloodcorrupt'){
      for(const e of context.state.enemies.filter(context.alive)){
        const d=(0,context.presenceHit)(p,e,(0,context.area58)(p)+lv+(0,context.rawFlesh)(p)+(0,context.weaponPower)(p)+(p.castBonus||0));
        (0,context.log)(p.name+' · Corromper sangre: '+d+' daño a '+e.name+'.');
        if((0,context.alive)(e))(0,context.addPain)(p,e,3)
      }
    }
  }
  function adaptationFree(p,k){
    const n=(0,context.talRank)(p,'adaptation'),used=p.adapted||[];
    return !!n&&['tiger','bear','bird'].includes(k)&&(n===1?used.length===0:used.filter(key=>key===k).length<(n>=3?2:1))
  }
  function nonlethal(t,n){
    if((0,context.immune31)(t))return 0;
    let v=Math.min(Math.max(0,t.hp-1),Math.max(0,n));
    if(v>0)t.hp-=v;
    return v
  }
  const validateRadiance = function(p,k,x,y){
    if(!(0,context.priorValidRadiant)(p,k,x,y))return false;
    let t=(0,context.at)(x,y);
    if(k==='seed')return !t.seed;
    if(k==='expiation')return !t.expiated;
    if(k==='wounds')return t.hp<t.max;
    if(k==='boost')return !t.empower;
    if(k==='fury')return !t.fury&&context.state.enemies.some(e=>e!==t&&(0,context.alive)(e));
    if(k==='radDrainingSeeds')return !t?.radSeedOwners?.includes(p.id);
    return true
  };
  const describeRadiance = function(p,k,n=(0,context.rank)(p,k)||1){
    const extra=expansion.describe(p,k,n);
    if(extra)return extra;
    if(k==='corona')return `Definitiva · nivel ${ULTIMATE_LEVEL} · 3 S · una vez por combate. Sana ${p.level+4} PS a todos los aliados (incluido tú) e inflige ${p.level+4} daño sagrado base a todos los enemigos a ${(0,context.getStats)(p).move+3} casillas (movimiento +3).`;
    if(k==='bloodcorrupt')return `Definitiva · nivel ${ULTIMATE_LEVEL} · 3 S · una vez por combate. Inflige ${p.level} daño base a todos los enemigos del tablero y aplica 3 cargas de sufrimiento a los supervivientes.`;
    if(k==='wolf')return `Definitiva · nivel ${ULTIMATE_LEVEL} · 3 S · una vez por combate. +4 movimiento, +4 daño básico cuerpo a cuerpo, reduce 4 daño recibido y atrae enemigos. Dura este turno y el siguiente, incluyendo sus rondas enemigas. No gasta acción. Solo movimiento, ataque básico y Arañazo doliente si está aprendido.`;
    if(k==='thorns')return `Devuelve ${n} daño a cada atacante enemigo cuerpo a cuerpo que hiera al aliado hasta tu próximo turno. No se acumula por lanzador.`;
    if(k==='seed')return `La próxima vez que el aliado reciba daño y sobreviva, recupera ${n+2} PS. Una semilla por aliado.`;
    if(k==='flower')return `Sacrifica tu Herbal para sanar ${n+4} PS a todos los aliados a 2 casillas de ella. Elige la planta.`;
    if(k==='bird')return 'Vuela a una casilla libre ignorando obstáculos intermedios. Alcance movimiento +3 y una casilla por nivel adicional. Una vez por combate; termina el turno. No puede usarse inmovilizado.';
    if(k==='rejuvenate')return `Cura ${n+1} PS y añade 1 Rejuvenecimiento (+1 a sanación recibida hasta tu siguiente turno).`;
    if(k==='expiation')return `${n+4} daño base (+ Astucia). Daño sagrado. Una vez por enemigo en todo el combate (compartido por el grupo) y una vez por turno.`;
    if(k==='penance')return `${n+3} daño sagrado base (+ Astucia) a un enemigo o ${n+3} PS a un aliado. Una vez por turno.`;
    return (0,context.desc07)(p,k,n)
  };
  return {
    expansion,
    skillDescription,
    radiantAct,
    ultimateAct,
    adaptationFree,
    nonlethal,
    validateRadiance,
    describeRadiance
  };
}
