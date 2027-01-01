// Reglas de combate extraídas sin alterar sus claves ni su orden histórico.
export function createEnchanterEnchantments(context) {
  function detonate39(p,due){
    for(const g of due){
      (0,context.center34)(g);
      const hits=context.state.enemies.filter(e=>(0,context.alive)(e)&&(0,context.distance)(e,g)<=g.radius);
      if(!hits.length)(0,context.log)('La granada de '+p.name+' explota sin alcanzar enemigos.');
      for(const e of hits)(0,context.log)('Granada de '+p.name+' · '+(0,context.strike38)(p,e,g.power)+' de daño a '+e.name)
    }
  }
  function rounds39(n){
    return Math.ceil(n/2)
  }
  function left39(p){
    return (0,context.rounds39)((0,context.rank)(p,'enMissile'))+Number(!!(0,context.rank)(p,'enMissile')&&(0,context.echoRank)(p,'enReserve')>=3)+(p.reserve39||0)-(p.shots39||0)
  }
  function radius39(p){
    return (0,context.echoRank)(p,'enCluster')?2:1
  }
  function info39(p,n){
    return context.S.enMissile[4]+' Base '+(2+2*n)+' + Astucia · Radio '+(0,context.radius39)(p)+' · Munición inicial '+((0,context.rounds39)(n)+Number((0,context.echoRank)(p,'enReserve')>=3))+( (0,context.echoRank)(p,'enCluster')>=3?' · +2 de daño por enemigo.':'.')
  }
  const describeMissile = function(p,k,n){
    return k==='enMissile'?(0,context.info39)(p,n||(0,context.rank)(p,k)||1):(0,context.desc39)(p,k,n)
  };
  const defineMissile = function(p,k){
    if(k!=='enMissile')return (0,context.def39)(p,k);
    return [context.S[k][0]+' · '+(0,context.left39)(p)+' disponibles','enemy',(0,context.getStats)(p).move+3+((0,context.echoRank)(p,'enCluster')>=2?2:0)+(0,context.tier40)((0,context.weapon32)(p,'enFocus')),(0,context.geniusFree)(p,k)?0:2+(0,context.normMax)(p,'normInterf'),(0,context.info39)(p,(0,context.rank)(p,k)||1)]
  };
  const allowMissile = function(p,k){
    return (k!=='enMissile'||(0,context.left39)(p)>0)&&(0,context.use39)(p,k)
  };
  function missile39(p,t){
    p.shots39=(p.shots39||0)+1;
    const origin={x:t.x,y:t.y},r=(0,context.radius39)(p);
    const base=2+2*(0,context.rank)(p,'enMissile')+(0,context.area58)(p)+(p.castBonus||0)+(0,context.battlePresence)(p)+(0,context.takeCry)(p);
    const due=(0,context.hasTalent)(p,'enBombard')?(context.state.grenades34||[]).filter(g=>g.owner===p.id&&(0,context.distance)((0,context.center34)(g),origin)<=r):[];
    const hits=context.state.enemies.filter(e=>(0,context.alive)(e)&&(0,context.distance)(e,origin)<=r).map(e=>{
      const max=Math.max(e.hp,e.max||e.hp);
      return [e,base+Math.floor(base*(max-e.hp)/max)+((0,context.echoRank)(p,'enCluster')>=3?2:0)]
    });
    for(const [e,n] of hits)if((0,context.alive)(e))(0,context.log)('Misil rápido · '+(0,context.strike38)(p,e,n)+' de daño a '+e.name);
    if(due.length){
      context.state.grenades34=context.state.grenades34.filter(g=>!due.includes(g));
      (0,context.log)('Bombardeo · '+due.length+' granada(s)');
      (0,context.detonate39)(p,due)
    }
    const lights=(0,context.echoRank)(p,'enLightShot');
    if(lights&&(0,context.rank)(p,'enFlare'))(0,context.light44)(p,origin,lights===1?1:(0,context.rank)(p,'enFlare'))
  }
  function tier40(n){
    return n>=5?2:n>=3?1:0
  }
  function description40(k,n){
    const b=(0,context.tier40)(n),v=[0,1,2,2,3,4][n];
    return ({
 enEdge:'El primer golpe básico cuerpo a cuerpo de cada turno aplica Desgarro · '+v+' de daño durante '+(n>=3?3:2)+' turnos. Reaplicar renueva la duración.',
 enBlunt:'Primer golpe básico cuerpo a cuerpo del turno · destruye '+v+' de durabilidad adicional y provoca durante '+(1+b)+' turno(s).',
 enFocus:'+'+n+' de daño de habilidades.'+(b?' +'+b+' de alcance a habilidades a distancia.':''),
 enCrit:'+'+n+' de daño crítico.'+(b===2?' Los dos primeros golpes básicos de cada turno avanzan doble.':b?' El primer golpe básico de cada turno avanza doble.':''),
 enDrive:'+'+n+' al daño de arrojadizas.'+(b?' +'+b+' a su alcance.':''),
 enChannel:'+'+(n+2)+' Espíritu y −'+(n+2)+' al daño infligido. No reduce curaciones ni escudos.'
 })[k]+' Reemplaza el encantamiento del arma hasta finalizar el combate.'
  }
  function weaponHit40(p,t){
    const edge=(0,context.weapon32)(p,'enEdge'),blunt=(0,context.weapon32)(p,'enBlunt'),power=[0,1,2,2,3,4];
    if(edge&&!p.edge40){
      p.edge40=true;
      t.edgeBleed40={owner:p.id,n:power[edge],turns:edge>=3?3:2};
      (0,context.log)(t.name+' · Desgarro de Filo encantado')
    }
    if(blunt&&!p.blunt40){
      p.blunt40=true;
      (0,context.wildArmorInit)(t);
      const cut=t.armor?Math.min(power[blunt],t.armorDur||0):0;
      if(cut){
        t.armorDur-=cut;
        if(!t.armorDur){
          t.armor=0;
          delete t.strip38
        }
      }
      t.baChallenge={id:p.id,turns:1+(0,context.tier40)(blunt)};
      (0,context.log)(t.name+' · provocado por '+p.name+' · −'+cut+' de durabilidad adicional')
    }
  }
  function ownedDamage40(p,t,n,ignore=0){
    const prev=context.source40;
    context.source40=p;
    try{
      return (0,context.damage)(t,n,ignore)
    }finally{
      context.source40=prev
    }
  }
  function apply41(t,change){
    const before=(0,context.getStats)(t),base=(0,context.getStats)({...t,armor32:null,master37:0});
    change();
    const next=(0,context.getStats)(t),peak=t.peak32??={};
 // Only newly reached bonuses grant resources. Lost capacity never refills on recast.
    for(const k of ['hp','fv','saves','actions']){
      const old=Math.max(0,before[k]-base[k],peak[k]||0);
      const added=Math.max(0,next[k]-base[k]-old);
      peak[k]=Math.max(old,next[k]-base[k]);
      if(k==='actions'){
        const eligible=context.state.order.indexOf(t.id)>=context.state.active;
        t.actions=Math.max(0,(t.actions||0)+(eligible?added:0)-Math.max(0,before.actions-next.actions));
      }else t[k]=Math.min(next[k],(t[k]||0)+added)
    }
  }
  return {
  detonate39,
  rounds39,
  left39,
  radius39,
  info39,
  describeMissile,
  defineMissile,
  allowMissile,
  missile39,
  tier40,
  description40,
  weaponHit40,
  ownedDamage40,
  apply41
 };
}
