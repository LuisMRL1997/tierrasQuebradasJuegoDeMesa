import { breakArmor, clampBrokenArmorResources } from './armor-break.mjs';
// Mantenimiento y efectos al comenzar el turno enemigo.
export function createEnemyTurnEffects(context) {
  function stars57(e){
   const hits=new Map();
   for(let i=0;i<e.level;i++){
    const candidates=context.state.party.filter(p=>(0,context.alive)(p)&&!p.burrow&&!(0,context.immune31)(p)&&!(0,context.hidden29)(e,p));
    if(!candidates.length)break;
    const p=(0,context.pick52)(candidates);
    if(!hits.has(p)&&p.armorDur>0&&!(0,context.guard44)(p)){
     if(--p.armorDur===0){breakArmor(p);(0,context.log)(p.name+' · armadura rota.')}
    }
    hits.set(p,(hits.get(p)||0)+1);
    p.hp--;clampBrokenArmorResources(p,context.getStats);(0,context.reactiveIra)(p);
    (0,context.secondWind)(p);(0,context.evPreserve)(p);(0,context.earthLastStand)(p);
    if(!(0,context.alive)(p))(0,context.enforceHerbalLinks)()
   }
   for(const [p,n] of hits)(0,context.log)(e.name+' · Lluvia de estrellas: '+n+' misil(es) de 1 PS contra '+p.name+'.')
  }

  function enchant57(e){
   const tier=Math.floor((e.level-1)/3),power=2+tier,armor=1+Math.floor(tier/2),dur=1+Math.ceil(tier/2);
   const allies=context.state.enemies.filter(t=>(0,context.alive)(t)&&t.stats52);
   const slots=allies.flatMap(t=>[...(!t.weapon57?[[t,'weapon']]:[]),...(!t.coat57?[[t,'armor']]:[])]);
   if(slots.length){
    const [t,slot]=(0,context.pick52)(slots);
    if(slot==='weapon'){
     t.weapon57=power;(0,context.log)(e.name+' encanta el arma de '+t.name+' (+'+power+' daño).')
    }else{
     t.coat57=armor;t.armor+=armor;t.armorDur+=dur;
     t.armorCap57=t.armor;t.durCap57=(t.durCap57||0)+dur;t.armorBroken=false;
     (0,context.log)(e.name+' encanta la armadura de '+t.name+' (+'+armor+' protección, +'+dur+' durabilidad).')
    }
   }else{
    const t=allies.filter(a=>a.armorDur<a.durCap57).sort((a,b)=>a.armorDur-b.armorDur)[0];
    if(!t)return;
    const amount=Math.min(dur,t.durCap57-t.armorDur);
    t.armorDur+=amount;t.armor=t.armorCap57;t.armorBroken=false;
    (0,context.log)(e.name+' repara '+amount+' de durabilidad a '+t.name+'.')
   }
  }

  function start57(e){start61(e);start62(e);
   if(!e.master57||(0,context.spent57)(e))return;
   if(e.enemyClass==='arcanista')stars57(e);
   if(e.enemyClass==='encantador')enchant57(e);
   if(e.enemyClass==='aruspice'){
    const t=context.state.enemies.filter(a=>(0,context.alive)(a)&&a.hp<a.max).sort((a,b)=>a.hp/a.max-b.hp/b.max)[0];
    if(t){const healed=(0,context.restore)(t,e.level);(0,context.log)(e.name+' · Regeneración: '+t.name+' recupera '+healed+' PS.')}
   }
  }

  function start61(e){
   if(e.renew61){(0,context.recover61)(e,1);e.renew61--}
   const r=e.rad61;if(!r)return;
   r.used=[];delete r.guard;delete r.form;delete r.price;
   for(const a of context.state.enemies)if(a.spines61===e.id)delete a.spines61;
   for(const a of context.state.enemies)if(a.plant61===e.id&&(0,context.alive)(a))(0,context.recover61)((0,context.wounded61)(a,2),1)
  }

  function hazard62(e,h){
   const center=context.state.party.find(a=>a.id===h.follow&&(0,context.alive)(a))||h;
   for(const p of (0,context.party62)(e))if((0,context.near62)(center,p,h.radius))(0,context.hit62)(e,p,h.power,true)
  }

  function device62(a){
   const d=a.device62;if(!d||!(0,context.alive)(a))return;
   const target=(0,context.party62)(a).filter(p=>(0,context.near62)(p,a,4)).sort((x,y)=>(0,context.distance)(x,a)-(0,context.distance)(y,a))[0];
   if(target&&d.ammo>0){d.ammo--;(0,context.log)('Torreta · '+(0,context.damage)(target,d.power)+' de daño.')}
   if(!d.ammo){delete a.device62;if(a.stationary62)a.hp=0}
  }

  function start62(e){start63(e);
   if(e.repair62&&e.armorDur<e.repair62.cap){e.armorDur++;e.armor=Math.max(e.armor,e.repair62.armor)}
   if(e.light62)e.speed62=1;
   const r=e.ai62;if(!r)return;
   r.turn++;r.used=[];r.shard=r.edge=r.blunt=false;
   for(const k of ['safe62','protect62','ready62','haven62','aura62','ghost62'])if(k!=='ghost62'||r.turn>1)delete e[k];
   if(e.vamp62)e.vamp62--;
   if((0,context.trait62)(e,'Ira')>=3)r.rage++;
   for(const p of context.state.party){
    if(p.growth62?.id===e.id&&p.growth62.left>0){p.growth62.left--;(0,context.crystal62)(p)}
   }
   if(r.grenade){hazard62(e,r.grenade);delete r.grenade}
   if(e.station62)device62(context.state.enemies.find(a=>a.id===e.station62)||{});
  }

  function mine62(p){
   for(const e of (0,context.foes62)()){
    const m=e.ai62?.mine;
    if(m&&(0,context.alive)(p)&&(0,context.near62)(m,p,m.trigger)){delete e.ai62.mine;hazard62(e,m)}
   }
  }

  function step62(a,b,away,n){
   if(a.root||(0,context.evAnchor)(a)||a.lock62||a.burrow)return;
   for(let i=0;i<n;i++){
    const q=(0,context.reachable)(a,1).filter(c=>away?(0,context.distance)(c,b)>(0,context.distance)(a,b):(0,context.distance)(c,b)<(0,context.distance)(a,b))[0];
    if(!q)break;
    a.x=q.x;a.y=q.y;(0,context.bleed61)(a,1);mine62(a);if(!(0,context.alive)(a))break
   }
  }

  function start63(e){
   if(e.mutate63&&!--e.mutate63){e.max-=2;e.hp=Math.min(e.max,e.hp);e.dmg-=2}
   if(e.enemyClass==='conjurador'&&e.archetype==='auxiliar'){const ds=(0,context.child63)(e,'demon');while(ds.length>e.fv&&ds.length){ds.pop().hp=0;(0,context.log)('Un demonio se desvanece por falta de FV.')}}
   if(e.rock63&&!--e.rock63)delete e.rock63;
   if(e.ai62?.spring){const c=e.ai62.spring;delete e.ai62.spring;for(const p of (0,context.party62)(e))if((0,context.near62)(c,p,1))(0,context.hit62)(e,p,4,true)}
  }

  return {
    stars57, enchant57, start57, start61,
    hazard62, device62, start62, mine62,
    step62, start63
  };
}
