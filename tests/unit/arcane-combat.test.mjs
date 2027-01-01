import test from 'node:test';
import assert from 'node:assert/strict';
import * as arcane from '../../js/systems/arcane-combat.mjs';
import { acDrainForcePower } from '../../js/systems/arcane-rules.mjs';

const hero = (props={}) => ({
  id:'p0', name:'Arcanista', cls:'arcanista', level:5, hp:20, fv:4,
  actions:2, x:0, y:0, attacks:0, learned:{}, talents:[], inventory:{},
  talTurn:{}, ...props
});

function fixture(overrides={}) {
  const calls=[];
  const c={
    state:{phase:'battle', round:1, party:[], enemies:[], fam:[]},
    alive:p=>!!p&&p.hp>0,
    distance:(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y)),
    hasTalent:(p,k)=>p.talents.includes(k),
    rank:(p,k)=>p.learned[k]||0,
    effectiveAttr:()=>6,
    log:()=>{},
    getStats:()=>({move:3,fv:8,critEvery:4,crit:2}),
    normEnemy:t=>t?.id.startsWith('e'),
    evAnchor:t=>!!t.anchored,
    free:(x,y)=>x>=0&&y>=0&&x<10&&y<10,
    enemyTravel:(t,q)=>Object.assign(t,q),
    THROW_SKILLS:{throwKnife:'knife',throwDisc:'disc'},
    acRawVision:0, ARC:{},
    ...overrides
  };
  const rules=arcane.createArcaneRules(c);
  Object.assign(c,rules);
  const mastery=arcane.createArcaneMastery(c);
  Object.assign(c,mastery);
  const stars=arcane.createArcaneStars(c);
  Object.assign(c,stars);
  const projectiles=arcane.createArcaneProjectiles(c);
  Object.assign(c,projectiles);
  const control=arcane.createArcaneControl(c);
  Object.assign(c,control);
  const offense=arcane.createArcaneOffense(c);
  Object.assign(c,offense);
  const turns=arcane.createArcaneTurns(c);
  return {c,calls,rules,mastery,stars,projectiles,control,offense,turns};
}

test('Arcano limita los rangos de talentos a su clase y conserva el coste especial de acciones',()=>{
  const {rules}=fixture();
  const p=hero({talents:['acDestiny3'],acUsed:{acTeleport:1}});
  assert.equal(rules.acR(p,'acDestiny'),3);
  assert.equal(rules.acR({...p,cls:'barbaro'},'acDestiny'),0);
  assert.equal(rules.acActions(p,'acWish'),4);
  assert.equal(rules.acActions(p,'acVamp'),0);
  assert.equal(rules.acActions(p,'acTeleport'),1);
  assert.equal(rules.acActions({...p,acUsed:{}},'acTeleport'),0);
});

test('la selección de teletransporte consulta la partida vigente y cae al propio lanzador',()=>{
  const {c,rules}=fixture();
  const p=hero(), ally=hero({id:'p1'});
  c.state.party=[p,ally];
  c.acAlly='p1';
  assert.equal(rules.acTarget(p),ally);
  c.state={...c.state,party:[p,{...ally,hp:0}]};
  assert.equal(rules.acTarget(p),p);
});

test('Ráfaga conserva sus umbrales de número de proyectiles',()=>{
  const {projectiles}=fixture();
  const p=hero();
  for(const [rank,count] of [[1,3],[2,3],[3,4],[4,4],[5,5]]){
    p.learned.acVolley=rank;
    assert.equal(projectiles.acCount(p),count);
  }
});

test('la munición incrustada pertenece al lanzador y no incluye piedras ni impactos esquivados',()=>{
  const {projectiles}=fixture();
  const p=hero(), q=hero({id:'p1'}), t=hero({id:'e0'});
  projectiles.acStore(p,t,'throwStone');
  t.dodged=true;
  projectiles.acStore(p,t,'throwKnife');
  t.dodged=false;
  projectiles.acStore(p,t,'throwKnife');
  projectiles.acStore(p,t,'throwConj');
  projectiles.acStore(q,t,'throwDisc');
  assert.equal(projectiles.acNum(t,p),2);
  assert.equal(projectiles.acNum(t,q),1);
  projectiles.acRecover(p,t);
  assert.deepEqual(p.inventory,{knife:1});
  assert.deepEqual(p.conjured.conjknives,[2]);
  assert.deepEqual(t.acEmbedded,{p1:{disc:1}});
});

test('Ralentizar limita los objetivos por lanzador y conserva el efecto de otro lanzador',()=>{
  const {c,control}=fixture();
  const p=hero({talents:['acInertia2']});
  const enemies=[0,1,2].map(i=>hero({id:'e'+i}));
  c.state.enemies=enemies;
  enemies[0].acSlow={p1:1};
  for(const e of enemies)control.slow27(p,e);
  assert.deepEqual(enemies.map(e=>e.acSlow),[{p1:1},{p0:2},{p0:2}]);
  assert.equal(control.enemyMoveLayer(()=>4)(enemies[1]),2);
});

test('el empuje respeta anclaje y aplica colisión una sola vez cuando se bloquea',()=>{
  const {c,calls,control}=fixture();
  const p=hero({casting:'acCollision',talents:['acForce3']});
  const t=hero({id:'e0',x:1}), other=hero({id:'e1',x:3});
  c.free=(x,y)=>x!==3;
  c.at=()=>other;
  c.presenceHit=(p,t,n)=>calls.push([t.id,n]);
  t.anchored=true;
  assert.equal(control.acShift(p,t,1,0,3,4),0);
  t.anchored=false;
  assert.equal(control.acShift(p,t,1,0,3,4),1);
  assert.equal(t.x,2);
  assert.deepEqual(calls,[['e0',4],['e1',4]]);
  assert.equal(t.stun,1);
});

test('las zonas temporales encarecen las rutas enemigas y reducen el alcance una sola vez',()=>{
  const {c,control}=fixture();
  c.state.acZones=[{x:1,y:0,radius:0,rangeCut:1},{x:1,y:0,radius:0,rangeCut:1}];
  const e=hero({id:'e0'});
  const reach=control.reachableLayer(()=>{throw Error('delegado inesperado');});
  assert.equal(reach(e,1).some(q=>q.x===1&&q.y===0),false);
  assert.equal(reach(e,2).find(q=>q.x===1&&q.y===0).d,2);
  assert.equal(control.enemyRangeLayer(()=>4)(hero({id:'e1',x:1})),3);
});

test('los reflejos conservan dueño, duración y selección de espacios libres',()=>{
  const {c,control}=fixture();
  const p=hero();
  c.free=(x,y)=>x>=0&&y>=0&&x<10&&y<10&&!c.state.fam.some(f=>f.x===x&&f.y===y);
  c.evSpawn=(p,x,y,props)=>c.state.fam.push({owner:p.id,x,y,...props});
  control.acSpawnCopies(p,2,2,2,true);
  assert.equal(control.acCopies(p).length,2);
  assert.deepEqual(c.state.fam.map(f=>[f.owner,f.acUbi,f.expires,f.hp]),[['p0',true,3,1],['p0',true,3,1]]);
  assert.notDeepEqual([c.state.fam[0].x,c.state.fam[0].y],[c.state.fam[1].x,c.state.fam[1].y]);
});

test('Desvanecimiento se recupera con dos descansos o dos turnos sin nueva carga',()=>{
  const {mastery}=fixture();
  const p=hero();
  mastery.acFadeGain(p,3);
  mastery.acFadeRest(p);
  assert.equal(mastery.acFade(p),3);
  mastery.acFadeRest(p);
  assert.equal(mastery.acFade(p),2);
  mastery.acFadeFinish(p);
  assert.equal(mastery.acFade(p),2);
  p.acFadeThisTurn=false;
  mastery.acFadeFinish(p);
  mastery.acFadeFinish(p);
  assert.equal(mastery.acFade(p),1);
  assert.equal(mastery.acFade({...p,cls:'mistico'}),1);
  assert.equal(mastery.acFade({...p,cls:'barbaro'}),0);
});

test('el alcance pierde las cargas una sola vez incluso con consultas anidadas',()=>{
  const {c,mastery}=fixture();
  const p=hero({acFadeLoads:2});
  const wrapped=mastery.rangeLayer(()=>mastery.acVisionRange(p,5));
  assert.equal(wrapped(p,'acDis',1),3);
  assert.equal(c.acRawVision,0);
  assert.throws(()=>mastery.acUnfaded(()=>{throw Error('fallo');}),/fallo/);
  assert.equal(c.acRawVision,0);
});

test('la habilidad aprendida no bloquea otras acciones por una reserva antigua',()=>{
  const {c,stars}=fixture();
  const p=hero({acStars:2});
  c.canUseSkill=(p,k)=>!!p.learned?.[k];
  c.skillDef=()=>['Golpe','enemy',1];
  assert.equal(stars.acStarCount(p),2);
  assert.equal(stars.acStarReady(p),false);
  assert.equal(stars.canUseLayer(()=>true)(p,'move'),true);
  assert.equal(stars.canUseLayer(()=>false)(p,'acStar'),false);
  p.learned={acStar:1};
  assert.equal(stars.acStarReady(p),true);
  assert.equal(stars.canUseLayer(()=>true)(p,'hit'),true);
});

test('la estrella restituye el contexto previo incluso si el daño falla',()=>{
  const {c,stars}=fixture();
  const p=hero(), t=hero({id:'e0'}), previous=hero({id:'e1'});
  c.starTarget58=previous;
  c.battleHit=(source,target,n)=>{
    assert.equal(c.starTarget58,t);
    assert.deepEqual([source,target,n],[p,t,1]);
    throw Error('fallo');
  };
  assert.throws(()=>stars.star58(p,t),/fallo/);
  assert.equal(c.starTarget58,previous);
});

test('Destino y crítica garantizada conservan su fórmula sin avanzar el contador',()=>{
  const {c,offense}=fixture();
  const p=hero({casting:'acVoid',talents:['acDestiny3'],learned:{acVoid:1}});
  const t=hero({id:'e0'});
  Object.assign(c,{armContribution:()=>1,skill58:()=>2,battlePresence:()=>0,takeCry:()=>0,distDamageCut:()=>0,
    damage:(t,n)=>{t.hp-=n;return n;}});
  assert.equal(offense.destiny27(p),3);
  assert.equal(offense.acHit(p,t,4,{forced:true}),12);
  assert.equal(p.attacks,0);
  assert.equal(p.acLastCrit,true);
});

test('el turno caduca reflejos normales y zonas, aplica velocidad y conserva Ubiquidad vigente',()=>{
  const {c,turns}=fixture();
  const p=hero({talents:['acChance2'],acHaste:{actions:2,move:1},acVamp:{turns:1}});
  c.state.round=2;
  c.state.fam=[{owner:p.id,acClone:true,hp:1,expires:3},{owner:p.id,acClone:true,acUbi:true,hp:1,expires:3}];
  c.state.acZones=[{expires:2},{expires:3}];
  c.beginEvocationControlTurn=()=>{};
  turns.beginArcaneTurn(c.beginEvocationControlTurn,p);
  assert.deepEqual(c.state.fam.map(f=>f.hp),[0,1]);
  assert.deepEqual(c.state.acZones,[{expires:3}]);
  assert.equal(p.acVamp,undefined);
  assert.equal(p.actions,4);
  assert.equal(p.acHasteMove,1);
  assert.equal(p.acFirstCrit,true);
});

test('las definitivas y técnicas de un uso respetan nivel, reserva y contadores',()=>{
  const {c,rules}=fixture();
  Object.assign(c,{
    ARC:{acWish:[],acTeleport:[],acClone:[]},AC_ULT:['acWish'],
    AC_ONCE:['acWish'],AC_TURN:['acTeleport','acClone'],
    personalUsable:()=>true,normBlocked:()=>false
  });
  const p=hero({level:19,actions:4,learned:{acWish:1,acTeleport:1,acClone:1}});
  const allowed=rules.canUseLayer(()=>true);
  assert.equal(allowed(p,'acWish'),false);
  p.level=20;
  assert.equal(allowed(p,'acWish'),true);
  p.actions=3;
  assert.equal(allowed(p,'acWish'),false);
  p.actions=0;
  assert.equal(allowed(p,'acTeleport'),true);
  p.acUsed={acTeleport:1};
  assert.equal(allowed(p,'acTeleport'),false);
  p.actions=1;
  p.talents=['acDouble'];
  assert.equal(allowed(p,'acTeleport'),true);
  p.acCombat={acWish:1};p.actions=4;
  assert.equal(allowed(p,'acWish'),false);
});

test('la resolución de Ráfaga consume todos los proyectiles aunque el objetivo muera antes',()=>{
  const {c,projectiles}=fixture();
  const p=hero({learned:{acVolley:3},inventory:{knife:4}}), t=hero({id:'e0',hp:1});
  Object.assign(c,{
    ARC:{acVolley:[]},AC_ULT:[],acAmmo:'throwKnife',
    ammoDamage:()=>2,skill58:()=>0,destiny27:()=>0,battlePresence:()=>0,takeCry:()=>0,distDamageCut:()=>0,
    wildConsume:p=>p.inventory.knife--,
    damage:(e,n)=>{e.hp=Math.max(0,e.hp-n);return n;}
  });
  const resolve=arcane.createArcaneTechniques(c).advancedActionLayer(()=>{throw Error('delegado inesperado');});
  resolve(p,'acVolley',t,1,1,{});
  assert.equal(p.inventory.knife,0);
  assert.equal(t.hp,0);
  assert.equal(projectiles.acNum(t,p),0);
  assert.equal(p.acUsed.acVolley,1);
  assert.equal(p.acCombat.acVolley,1);
});

test('la sobrecarga genera taquiones una vez por ejecución y se detiene en cinco',()=>{
  const {c}=fixture();
  const p=hero({learned:{acDis:1},acOverload:2});
  const t=hero({id:'e0',hp:20});
  Object.assign(c,{
    ARC:{acDis:['Desintegrar']},AC_ULT:[],AC_AMMO:[],
    acN:()=>1,acR:()=>0,acUse:()=>0,acOnce:()=>0,
    skill58:()=>0,destiny27:()=>0,armContribution:()=>0,battlePresence:()=>0,
    takeCry:()=>0,distDamageCut:()=>0,cover44:()=>0,
    damage:(enemy,n)=>{enemy.hp-=n;return n;},restore:()=>{}
  });
  const resolve=arcane.createArcaneTechniques(c).advancedActionLayer(()=>{});
  resolve(p,'acDis',t,1,1,{});
  assert.equal(p.acTachions,1);
  assert.equal(p.acOverload,0);
  p.acTachions=5;
  p.acOverload=0;
  resolve(p,'acDis',t,1,1,{});
  assert.equal(p.acTachions,5);
  assert.equal(p.acOverload,0);
});

test('Filo del Vacío usa la contribución cuerpo a cuerpo solo si es adyacente y sin efectos cuerpo a cuerpo',()=>{
  const {c}=fixture();
  const calls=[];
  const p=hero({learned:{acVoid:1},talents:['acVoidEdge'],x:0,y:0});
  const adj=hero({id:'e0',x:1,y:0});
  const far=hero({id:'e1',x:3,y:0});
  Object.assign(c,{
    ARC:{acVoid:['Corte de vacío']},AC_ULT:[],
    acN:()=>1,acR:()=>0,acUse:()=>0,acOnce:()=>0,
    acHit:(...args)=>calls.push(args)
  });
  const exec=arcane.createArcaneTechniques(c).advancedActionLayer(()=>{});
  exec(p,'acVoid',adj,adj.x,adj.y,{});
  exec(p,'acVoid',far,far.x,far.y,{});
  assert.deepEqual(calls[0][3],{forced:true,melee:false,weaponMelee:true});
  assert.deepEqual(calls[1][3],{forced:true,melee:false,weaponMelee:false});
  assert.equal(p.acTachions,undefined);
  assert.equal(p.acOverload,undefined);
});

test('Hambre del Abismo II no bloquea la conversión posterior en el mismo turno ni acumula Convergencia',()=>{
  const {c}=fixture();
  const p=hero({learned:{acDrain:1},talents:['acAbyssHunger','acAbyssHunger2','acConvergence'],acTachions:0,acOverload:2});
  const t=hero({id:'e0',hp:50});
  Object.assign(c,{
    ARC:{acDrain:['Drenar vida']},AC_ULT:[],
    acN:()=>1,acR:()=>0,acUse:()=>0,acOnce:()=>0,
    acHit:(attacker)=>{attacker.acExecCrit=false;return 2;},
    restore:()=>{}
  });
  const exec=arcane.createArcaneTechniques(c).advancedActionLayer(()=>{});
  // Primer drenaje del turno: Hambre II da +1 taquión directo, conserva 2 cargas previas.
  exec(p,'acDrain',t,t.x,t.y,{});
  assert.deepEqual([p.acTachions,p.acOverload,p.acHungerUsed],[1,2,true]);
  // Segundo drenaje del turno: suma 1 carga -> 3 cargas se convierten en +1 taquión (no queda bloqueado en 3).
  exec(p,'acDrain',t,t.x,t.y,{});
  assert.deepEqual([p.acTachions,p.acOverload],[2,0]);
  // Con crítico + Convergencia + Hambre disponible solo gana 1 taquión (no acumula bonos).
  delete p.acHungerUsed;
  c.acHit=(attacker)=>{attacker.acExecCrit=true;return 2;};
  exec(p,'acDrain',t,t.x,t.y,{});
  assert.deepEqual([p.acTachions,p.acOverload],[3,0]);
  assert.equal(p.acHungerUsed,true,'el crítico consume también la oportunidad de Hambre del turno');
  c.acHit=(attacker)=>{attacker.acExecCrit=false;return 2;};
  exec(p,'acDrain',t,t.x,t.y,{});
  assert.deepEqual([p.acTachions,p.acOverload],[3,1],'el drenaje posterior solo genera una carga');
});

test('la sobrecarga no supera dos cargas y las consumidoras nunca generan taquiones',()=>{
  const {c}=fixture();
  const p=hero({learned:{acDis:1,acHole:1,acPhotonGeyser:1,acAbyssDevour:1},acTachions:5,acOverload:9});
  const t=hero({id:'e0',hp:50,x:1,y:0});
  c.state.enemies=[t];
  Object.assign(c,{
    ARC:{acDis:[],acHole:[],acPhotonGeyser:[],acAbyssDevour:[]},AC_ULT:['acHole'],
    acN:()=>1,acR:()=>0,acUse:()=>0,acOnce:()=>0,
    acHit:(attacker)=>{attacker.acExecCrit=true;return 5;},
    restore:()=>{}
  });
  const exec=arcane.createArcaneTechniques(c).advancedActionLayer(()=>{});
  exec(p,'acDis',t,t.x,t.y,{});
  assert.deepEqual([p.acTachions,p.acOverload],[5,0]);
  p.acTachions=2;p.acOverload=2;
  exec(p,'acHole',t,t.x,t.y,{});
  exec(p,'acPhotonGeyser',t,t.x,t.y,{});
  assert.deepEqual([p.acTachions,p.acOverload],[2,2],'ni Agujero negro ni Géiser fotónico generan taquiones');
  // Devoración abisal genera 1 taquión directo sin activar Convergencia ni Hambre.
  p.talents=['acConvergence','acAbyssHunger','acAbyssHunger2'];
  exec(p,'acAbyssDevour',t,t.x,t.y,{});
  assert.deepEqual([p.acTachions,p.acOverload],[3,2]);
});

test('la validación de habilidades consumidoras bloquea al Místico y exige taquiones y objetivos válidos',()=>{
  const {c,rules}=fixture();
  Object.assign(c,{
    ARC:{acTransfusion:['Transfusión','self',0,0,''],acPetrify:['Petrificación','enemy',2,2,''],acTimeRewind:['Retroceso','ally',2,2,''],acSheep:['Polimorfia','enemy',2,2,''],acClone:['Reflejo','empty',1,1,''],acHole:['Agujero negro','empty',3,3,'']},
    AC_ULT:['acHole'],AC_ONCE:['acSheep','acPetrify','acTimeRewind','acHole'],AC_TURN:['acClone'],
    personalUsable:()=>true,normBlocked:()=>false,abilityRange:()=>3,rankedFVCost:()=>1,normMax:()=>0,
    getStats:()=>({move:3,hp:20,fv:8}),distBoss:t=>!!t.boss,immune31:t=>!!t.immune,at:(x,y)=>c.state.party.concat(c.state.enemies).find(u=>u.x===x&&u.y===y)
  });
  const p=hero({cls:'arcanista',level:5,hp:20,fv:8,actions:2,acTachions:0,learned:{acTransfusion:1,acPetrify:1,acTimeRewind:1,acSheep:1,acClone:1,acHole:1}});
  const ally=hero({id:'p1',x:1,y:0,hp:10});
  const boss=hero({id:'e0',x:1,y:1,boss:true});
  const imm=hero({id:'e1',x:2,y:0,immune:true});
  c.state.party=[p,ally];c.state.enemies=[boss,imm];
  const canUse=rules.canUseLayer(()=>true);
  const canTarget=rules.targetLayer(()=>true);
  c.canUseSkill=canUse;
  c.skillDef=rules.definitionLayer(()=>null);
  c.AC_MELEE=[];
  assert.equal(canUse(p,'acSheep'),false,'Polimorfia requiere 1 taquión');
  assert.equal(canUse(p,'acClone'),false,'Reflejo exacto requiere 1 taquión');
  assert.equal(canUse(p,'acHole'),false,'Agujero negro requiere 2 taquiones');
  assert.equal(canUse(p,'acTransfusion'),false,'Transfusión requiere taquión y daño/FV faltante');
  p.acTachions=3;
  assert.equal(canUse(p,'acTransfusion'),false,'Transfusión bloqueada con PS y FV llenos');
  p.hp=10;
  assert.equal(canUse(p,'acTransfusion'),true);
  assert.equal(canTarget(p,'acPetrify',boss.x,boss.y),false,'Petrificación respeta jefes');
  assert.equal(canTarget(p,'acPetrify',imm.x,imm.y),false,'Petrificación respeta inmunidades');
  assert.equal(canTarget(p,'acTimeRewind',ally.x,ally.y),false,'Retroceso requiere estado previo');
  ally.acPrevState={x:10,y:0,hp:18,fv:4};
  assert.equal(canTarget(p,'acTimeRewind',ally.x,ally.y),false,'posición previa fuera del tablero');
  ally.acPrevState={x:1,y:0,hp:18,fv:4};
  assert.equal(canTarget(p,'acTimeRewind',ally.x,ally.y),true);
  // El Místico no puede usar habilidades consumidoras de taquiones.
  p.ecoBorrowing=true;
  assert.equal(canUse(p,'acSheep'),false);
  assert.equal(canUse(p,'acHole'),false);
});

test('Omnipresencia registra golpes por objetivo y consulta el daño vigente',()=>{
  const {c,calls}=fixture();
  const p=hero(), t=hero({id:'e0',x:3,y:3});
  c.acOmni={owner:p.id,left:5,hits:{}};
  const techniques=arcane.createArcaneTechniques(c);
  c.acHit=(p,t,n,options)=>calls.push([t.id,n,options]);
  techniques.acOmniHit(p,t);
  assert.equal(c.acOmni.left,4);
  assert.equal(c.acOmni.hits.e0,1);
  assert.equal(c.distance(p,t),1);
  assert.equal(p.acTravel,2);
  assert.deepEqual(calls,[['e0',8,{melee:true,rankBonus:false}]]);
});

function harness(props={}, enemyProps={}) {
  const {c,control,turns}=fixture();
  const p=hero({x:1,y:1,acCastRange:5,...props});
  const t=hero({id:'e0',hp:100,x:2,y:1,acEmbedded:{p0:{knife:1}},acPrevState:{x:2,y:1,hp:10,fv:2},...enemyProps});
  c.state.party=[p];
  c.state.enemies=[t];
  c.state.fam=[];
  c.state.acZones=[];
  c.free=(x,y)=>x>=0&&y>=0&&x<10&&y<10&&!c.state.fam.some(f=>f.x===x&&f.y===y)&&!c.state.enemies.some(e=>e.x===x&&e.y===y)&&!c.state.party.some(a=>a.x===x&&a.y===y);
  c.getStats=(owner)=>({move:3,hp:owner?.hp??20,fv:8,critEvery:4,crit:2});
  let critical=false;
  Object.assign(c,{
    AC_ULT:[],
    AC_ONCE:[],
    AC_TURN:[],
    acDirection:[1,0],
    evSpawn:(owner,x,y,props)=>c.state.fam.push({owner:owner.id,x,y,...props}),
    acAmmo:'throwKnife',
    AC_AMMO:['throwKnife'],
    ammoDamage:()=>2,
    wildConsume:()=>{},
    damage:(target,n)=>{target.hp-=n;return n;},
    skill58:()=>0,
    destiny27:()=>0,
    battlePresence:()=>0,
    takeCry:()=>0,
    distDamageCut:()=>0,
    cover44:()=>0,
    restore:()=>{},
    acFV:()=>{},
    presenceHit:()=>{},
    earthControl:()=>{},
    acRecover:()=>{},
    acNum:()=>1,
    at:(x,y)=>[...c.state.party,...c.state.enemies,...c.state.fam].find(u=>u.x===x&&u.y===y),
    acHit:(attacker)=>{if(critical)attacker.acExecCrit=true;return 2;}
  });
  const techniques=arcane.createArcaneTechniques(c);
  const exec=(key,target=t,options={})=>{
    c.ARC={[key]:['Prueba','enemy',3,1,'']};
    techniques.advancedActionLayer(()=>{throw Error('delegado inesperado');})(p,key,target,target.x,target.y,options);
  };
  return {c,p,t,control,turns,exec,setCritical:value=>{critical=value;}};
}

test('el gasto de técnicas descuenta taquiones propios y respeta acciones y alcance',()=>{
  const {c,rules}=fixture();
  const calls=[];
  Object.assign(c,{
    ARC:{acWish:['Deseo'],acVamp:['Vampirismo'],acSheep:['Polimorfia'],acTeleport:['Teletransporte']},
    AC_ULT:['acWish'],
    AC_ONCE:['acSheep'],
    AC_TURN:['acTeleport'],
    skillDef:()=>['Técnica','enemy',4],
  });
  const p=hero({actions:5,acTachions:4,learned:{acWish:1,acVamp:1,acSheep:1,acTeleport:1}});
  const spend=rules.spendLayer((owner,key)=>calls.push([owner.id,key]));
  spend(p,'acWish');
  assert.deepEqual([p.actions,p.acTachions,p.acCastRange],[2,4,4]);
  spend(p,'acVamp');
  assert.equal(p.actions,3);
  p.acTachions=2;
  spend(p,'acSheep');
  assert.equal(p.acTachions,1);
  p.acTachions=2;
  p.ecoBorrowing=true;
  spend(p,'acSheep');
  assert.equal(p.acTachions,2,'el Místico en préstamo no consume taquiones del Arcanista');
  p.ecoBorrowing=false;
  c.ecoCtx={p};
  spend(p,'acSheep');
  assert.equal(p.acTachions,2,'la técnica prestada no consume ni taquiones del lanzador');
  assert.equal(calls.length,5);
});

test('la clasificación de técnicas genera una carga solo en generadores y una vez por ejecución',()=>{
  const generators=['acDis','acSing','acDrain','acPush','acPull','acCollision','acGravity','acSwap','acCollapse','acHug','acTouch','acHyper','acDrainForce','acDrainWill'];
  const consumers=['acSheep','acClone','acHole','acPhotonGeyser','acTransfusion','acStrangle','acDrainSoul','acSingularCut','acGravityPull','acPetrify','acTimeRewind'];
  const neutrals=['acVoid','acVolley','acExtract','acEmbed','acTeleport','acSlow','acHaste','acZone','acVamp','acChrono','acWish','acOmni','acUbi','acSleep'];
  for(const key of generators){
    const {p,exec}=harness();
    p.learned[key]=1;
    p.acTachions=0;
    p.acOverload=0;
    exec(key);
    assert.deepEqual([p.acTachions,p.acOverload],[0,1],key+' debe generar una carga');
  }
  for(const key of consumers){
    const {p,t,exec,setCritical}=harness({talents:['acConvergence'],acTachions:2,acOverload:0});
    p.learned[key]=1;
    setCritical(true);
    exec(key,key==='acTimeRewind'?t:t);
    assert.deepEqual([p.acTachions,p.acOverload],[2,0],key+' no debe generar taquiones ni cargas');
  }
  for(const key of neutrals){
    const {p,exec,setCritical}=harness({talents:['acConvergence'],acTachions:0,acOverload:0});
    p.learned[key]=1;
    setCritical(true);
    exec(key);
    assert.deepEqual([p.acTachions,p.acOverload],[0,0],key+' es neutral y no genera taquiones');
  }
  const {p,exec,setCritical}=harness({learned:{acAbyssDevour:1},talents:['acConvergence','acAbyssHunger','acAbyssHunger2'],acTachions:0,acOverload:0});
  setCritical(true);
  exec('acAbyssDevour');
  assert.deepEqual([p.acTachions,p.acOverload,p.acHungerUsed],[1,0,undefined],'Devoración da un taquión directo sin activar bonos');
});

test('la Singularidad en área genera una sola carga y Convergencia convierte el crítico en taquión directo',()=>{
  const {c,p,t,exec,setCritical}=harness({learned:{acSing:1,acStrangle:1},talents:['acConvergence'],acTachions:0,acOverload:0});
  const t2=hero({id:'e1',hp:100,x:3,y:1});
  c.state.enemies.push(t2);
  let hits=0;
  c.acHit=(attacker)=>{hits++;return 2;};
  exec('acSing',t);
  assert.equal(hits,2,'Singularidad golpea a ambos enemigos');
  assert.deepEqual([p.acTachions,p.acOverload],[0,1],'el área solo genera una carga');
  setCritical(true);
  c.acHit=(attacker)=>{attacker.acExecCrit=true;return 2;};
  p.acTachions=0;
  p.acOverload=2;
  exec('acSing',t);
  assert.deepEqual([p.acTachions,p.acOverload],[1,2],'Convergencia da un taquión directo y conserva la sobrecarga');
  p.acTachions=3;
  p.acOverload=2;
  exec('acStrangle',t);
  assert.deepEqual([p.acTachions,p.acOverload],[3,2],'una consumidora crítica no convierte cargas');
});

test('Drenar vida cura según Voracious y Consume devuelve FV al rematar',()=>{
  const {c,p,t,exec}=harness({learned:{acDrain:1},talents:['acVoracious3'],hp:5,fv:2,acTachions:3,acOverload:0});
  const restored=[];
  c.restore=(owner,amount)=>restored.push(amount);
  c.acHit=(attacker)=>{attacker.acExecCrit=true;attacker.acLastCrit=true;return 10;};
  exec('acDrain',t);
  assert.deepEqual(restored,[8],'Voracious III duplica el límite de curación en crítico');
  const kill=harness({learned:{acDrain:1},talents:['acConsume'],hp:5,fv:2,acTachions:0,acOverload:0});
  kill.c.acFV=(owner,amount)=>{owner.fv+=amount;};
  kill.c.acHit=(attacker)=>{kill.t.hp=0;return 10;};
  kill.exec('acDrain',kill.t);
  assert.equal(kill.p.fv,3);
  assert.equal(kill.t.hp,0);
});

test('Drenar fuerza aplica su fórmula, mantiene un debuff por lanzador y Drenar voluntad genera carga sin FV',()=>{
  const base=hero({learned:{acDrainForce:2}});
  assert.equal(acDrainForcePower(base,2,()=>4),5);
  assert.equal(acDrainForcePower(base,1,()=>7),5);
  const {c,p,t,exec}=harness({learned:{acDrainForce:2},acTachions:0,acOverload:0});
  const t2=hero({id:'e1',hp:100,x:3,y:1});
  c.state.enemies.push(t2);
  exec('acDrainForce',t);
  assert.deepEqual(p.acForceBuff,{bonus:6,turns:2});
  assert.deepEqual(t.acForceDebuff,{penalty:6,turns:1,owner:'p0'});
  exec('acDrainForce',t2);
  assert.equal(t.acForceDebuff,undefined,'el debuff anterior del mismo lanzador se retira');
  assert.deepEqual(t2.acForceDebuff,{penalty:6,turns:1,owner:'p0'});
  assert.deepEqual(p.acForceBuff,{bonus:6,turns:2},'refrescar no acumula el bono');
  assert.deepEqual([p.acTachions,p.acOverload],[0,2]);
  const empty=harness({learned:{acDrainWill:1},acTachions:0,acOverload:0,fv:2}, {fv:0});
  empty.c.acFV=(owner,amount)=>{owner.fv+=amount;};
  empty.exec('acDrainWill',empty.t);
  assert.equal(empty.t.fv,0);
  assert.equal(empty.p.fv,2,'sin FV enemigo no se transfiere nada');
  assert.deepEqual([empty.p.acTachions,empty.p.acOverload],[0,1],'Drenar voluntad sí genera carga');
  const drain=harness({learned:{acDrainWill:1},acTachions:0,acOverload:0,fv:2}, {fv:2});
  drain.c.acFV=(owner,amount)=>{owner.fv+=amount;};
  drain.exec('acDrainWill',drain.t);
  assert.deepEqual([drain.t.fv,drain.p.fv,drain.p.acOverload],[1,3,1]);
});

test('Gravedad, Distorsión, Polimorfia y Reflejo respetan marcas, rangos y límites de talento',()=>{
  const gravity=harness({learned:{acGravity:1},talents:['acPressure']});
  gravity.p.level=5;
  gravity.exec('acGravity',gravity.t);
  assert.deepEqual(gravity.t.acGravity,{damage:1,still:5,x:2,y:1});
  gravity.t.x=4;
  gravity.control.prepare51(gravity.t);
  assert.deepEqual([gravity.t.acGravity.x,gravity.t.acGravity.y],[4,1]);
  const gravity2=harness({learned:{acGravity:1},talents:['acPressure2']});
  gravity2.p.level=5;
  gravity2.exec('acGravity',gravity2.t);
  assert.equal(gravity2.t.acGravity.still,10);
  const zones=harness({learned:{acZone:1}});
  zones.exec('acZone',zones.t);
  assert.deepEqual(zones.c.state.acZones.at(-1),{x:2,y:1,owner:'p0',radius:1,rangeCut:0,expires:3});
  zones.p.talents=['acExtreme'];
  zones.exec('acZone',zones.t);
  assert.deepEqual([zones.c.state.acZones.at(-1).radius,zones.c.state.acZones.at(-1).rangeCut],[2,0]);
  zones.p.talents=['acExtreme2'];
  zones.exec('acZone',zones.t);
  assert.deepEqual([zones.c.state.acZones.at(-1).radius,zones.c.state.acZones.at(-1).rangeCut],[2,1]);
  const sheep=harness({learned:{acSheep:1}});
  sheep.exec('acSheep',sheep.t);
  assert.equal(sheep.t.acSheep,2);
  sheep.control.prepare51(sheep.t);
  assert.deepEqual([sheep.t.acSheep,sheep.t.stun],[1,1]);
  sheep.control.prepare51(sheep.t);
  assert.deepEqual([sheep.t.acSheep,sheep.t.stun],[undefined,1]);
  const clone=harness({learned:{acClone:1},talents:['acMirage2'],acTachions:2});
  clone.exec('acClone',clone.t);
  assert.equal(clone.control.acCopies(clone.p).length,2);
  assert.equal(clone.c.state.fam.every(f=>f.expires===2&&!f.acUbi),true);
  const beforeCells=clone.c.state.fam.map(f=>f.x+','+f.y);
  assert.equal(new Set(beforeCells).size,2);
  clone.exec('acClone',clone.t);
  assert.equal(clone.control.acCopies(clone.p).length,2,'sin espacio para más copias retira la más antigua');
  assert.equal(clone.c.state.fam.filter(f=>f.hp===0).length,1);
  assert.equal(clone.p.acTachions,2,'la ejecución directa no gasta taquiones');
  const basicClone=harness({learned:{acClone:1},acTachions:1});
  basicClone.exec('acClone',basicClone.t);
  assert.equal(basicClone.control.acCopies(basicClone.p).length,1);
  basicClone.exec('acClone',basicClone.t);
  assert.equal(basicClone.control.acCopies(basicClone.p).length,1);
  const ubi=harness({learned:{acUbi:1}});
  ubi.exec('acUbi',ubi.t);
  const ubiCopies=ubi.c.state.fam.filter(f=>f.acUbi&&f.owner===ubi.p.id);
  assert.equal(ubiCopies.length,5);
  assert.equal(ubiCopies.every(f=>f.expires===3),true);
  assert.equal(new Set(ubiCopies.map(f=>f.x+','+f.y)).size,5);
});

test('Aceleración y Teletransporte aplican acciones, viaje y emboscada',()=>{
  const haste=harness({learned:{acHaste:1},talents:['acDilation2'],actions:2});
  haste.exec('acHaste',haste.p);
  assert.deepEqual([haste.p.actions,haste.p.acHasteMove,haste.p.acOverload],[4,2,undefined]);
  const allyHaste=harness({learned:{acHaste:1},talents:['acDilation2']});
  const ally=hero({id:'p1',cls:'barbaro',actions:1,acUsed:{viejo:1},acHungerUsed:true});
  allyHaste.c.state.party.push(ally);
  allyHaste.exec('acHaste',ally);
  assert.deepEqual(ally.acHaste,{actions:2,move:2});
  allyHaste.turns.beginArcaneTurn(()=>{},ally);
  assert.deepEqual([ally.actions,ally.acHasteMove,ally.acHaste,ally.acUsed,ally.acHungerUsed],[3,2,undefined,{},true],'el inicio de turno de un no Arcanista conserva su Hambre');
  const tp=harness({learned:{acTeleport:1},talents:['acAmbush'],x:1,y:1});
  tp.exec('acTeleport',{x:3,y:2});
  assert.deepEqual([tp.p.x,tp.p.y,tp.p.acTravel,tp.p.acAmbush,tp.p.talTurn.acAmbush],[3,2,2,true,true]);
  tp.exec('acTeleport',{x:4,y:2});
  assert.deepEqual([tp.p.x,tp.p.y,tp.p.acTravel],[4,2,3]);
});

test('el inicio de turno arcanista conserva estado previo, caduca Fuerza y el reinicio limpia todo lo ac*',()=>{
  const {c,p,control,turns}=harness({learned:{acTimeRewind:1},talents:['acPressure'],x:3,y:4,hp:12,fv:5,acUsed:{acDis:1},acHungerUsed:true,acForceBuff:{bonus:5,turns:2},acTravel:2,acAmbush:true});
  const ally=hero({id:'p1',cls:'barbaro',x:5,y:5,hp:9,fv:3,acHungerUsed:true});
  c.state.party.push(ally);
  turns.beginArcaneTurn(()=>{},p);
  assert.deepEqual(p.acPrevState,{x:3,y:4,hp:12,fv:5});
  assert.deepEqual([p.acUsed,p.acHungerUsed,p.acForceBuff.turns,p.acTravel,p.acAmbush],[{},undefined,1,0,false]);
  turns.beginArcaneTurn(()=>{},ally);
  assert.deepEqual(ally.acPrevState,{x:5,y:5,hp:9,fv:3},'los aliados registran su estado si un Arcanista conoce Retroceso');
  assert.equal(ally.acHungerUsed,true,'Hambre solo se limpia al propio Arcanista');
  turns.beginArcaneTurn(()=>{},p);
  assert.equal(p.acForceBuff,undefined,'Fuerza caduca al concluir su segundo turno');
  p.acTachions=3;
  p.acOverload=2;
  p.acCustom=1;
  c.state.acZones=[{x:1,y:1}];
  c.acOmni={owner:'p0',left:1,hits:{}};
  turns.resetArcaneEncounter();
  assert.deepEqual(c.state.acZones,[]);
  assert.equal(c.acOmni,null);
  assert.deepEqual(Object.keys(p).filter(k=>k.startsWith('ac')),[]);
  assert.equal(Object.keys(ally).some(k=>k.startsWith('ac')),false);
  assert.equal(typeof control.acShift,'function');
});

test('Empuje, atracción y colisión aplican desplazamiento, daño y aturdimiento con sus talentos',()=>{
  const push=harness({learned:{acPush:1}});
  let hitBase=null;
  push.c.acHit=(attacker,target,base)=>{hitBase=base;return 2;};
  push.exec('acPush',push.t);
  assert.equal(hitBase,2);
  assert.deepEqual([push.t.x,push.t.y],[4,1]);
  const pull=harness({learned:{acPull:1},talents:['acViolent']});
  const hits=[];
  pull.c.presenceHit=(attacker,target,n)=>hits.push([target.id,n]);
  pull.t.x=4;
  pull.exec('acPull',pull.t);
  assert.equal(pull.t.x,2,'Atracción se detiene antes de la casilla del Arcanista');
  assert.deepEqual(hits,[['e0',4]]); // 2 base + 2 de Maestría
  assert.equal(pull.p.talTurn.acMasteryUsed,true);
  const collision=harness({learned:{acCollision:1},talents:['acForce3']});
  let collisionHit=null;
  const pres=[];
  collision.c.free=(x,y)=>!(x===3&&y===1);
  collision.c.acHit=(attacker,target,base)=>{collisionHit=base;return 2;};
  collision.c.presenceHit=(attacker,target,n)=>pres.push([target.id,n]);
  collision.exec('acCollision',collision.t);
  assert.equal(collisionHit,5);
  assert.deepEqual([collision.t.x,collision.t.stun,collision.p.talTurn.acForce],[2,1,true]);
  assert.deepEqual(pres,[['e0',3]]);
});

test('Tallado III solo incrusta piedras de Ráfaga y extraerlas no fabrica munición', () => {
  const { projectiles } = fixture();
  const p = hero({ talents: ['acCarve','acCarve2','acCarve3'] });
  const t = hero({ id: 'e0' });
  projectiles.acStore(p,t,'throwStone');
  assert.equal(projectiles.acNum(t,p),0);
  projectiles.acStore(p,t,'throwStone',true);
  t.dodged=true;
  projectiles.acStore(p,t,'throwStone',true);
  t.dodged=false;
  projectiles.acStore(p,t,'throwKnife');
  assert.deepEqual(t.acEmbedded,{p0:{stone:1,knife:1}});
  projectiles.acRecover(p,t);
  assert.deepEqual(p.inventory,{knife:1});
  assert.equal(projectiles.acNum(t,p),0);
});

test('Vacío profundo, Impacto devastador y Drenaje voraz aplican los tres rangos', () => {
  for (const rank of [1,2,3]) {
    const key = name => name+(rank===1?'':rank);
    const deep=harness({level:9,learned:{acVoid:1},talents:[key('acDeep')]});
    let amount;
    deep.c.acHit=(_,__,base)=>{amount=base;return 1;};
    deep.exec('acVoid');
    assert.equal(amount,[6,10,15][rank-1]);
    const collapse=harness({level:9,learned:{acCollapse:1},talents:[key('acDevastate')]});
    let returned=0;
    collapse.c.acHit=(p,t,base)=>{p.acLastCrit=true;amount=base;return 1;};
    collapse.c.acFV=(_,fv)=>returned+=fv;
    collapse.exec('acCollapse');
    assert.equal(amount,[10,15,15][rank-1]);
    assert.equal(returned,rank===3?1:0);
    const drain=harness({learned:{acDrain:1},talents:[key('acVoracious'),key('acConsume')]});
    let heal=0, fv=0;
    drain.c.acHit=p=>{p.acLastCrit=true;drain.t.hp=0;return 20;};
    drain.c.restore=(_,n)=>heal=n;
    drain.c.acFV=(_,n)=>fv=n;
    drain.exec('acDrain');
    assert.equal(heal,[3,4,8][rank-1]);
    assert.equal(fv,rank);
  }
});

test('Perforación profunda conserva el bono de daño e ignora 0/50/100 % de armadura', () => {
  for (const rank of [1,2,3]) {
    const {c,p,t,exec}=harness({learned:{acEmbed:1},talents:['acPierce'+(rank===1?'':rank)]},{armor:5});
    p.attrs=Array(10).fill(0);
    c.effectiveAttr=()=>0;
    let hit;
    c.presenceHit=(_,target,amount,defense)=>hit=[amount,defense];
    exec('acEmbed');
    assert.deepEqual(hit,[4,[0,2,5][rank-1]]);
    assert.equal(t.acEmbedded.p0,undefined);
  }
});

test('Inercia temporal III mantiene tres objetivos y Fuerza de impacto II no aturde', () => {
  const {c,control}=fixture();
  const p=hero({talents:['acInertia3','acForce2']});
  const enemies=Array.from({length:4},(_,i)=>hero({id:'e'+i,x:1,y:1}));
  c.state.enemies=enemies;
  for (const enemy of enemies) control.slow27(p,enemy);
  assert.deepEqual(enemies.map(e=>e.acSlow?.p0),[undefined,2,2,2]);
  c.free=()=>false;
  c.at=()=>null;
  c.presenceHit=()=>{};
  control.acShift(p,enemies[0],1,0,3,1);
  assert.equal(enemies[0].stun,undefined);
});

test('Segar, Desintegración crítica y Emboscada escalan sin multiplicar las activaciones', () => {
  for (const rank of [1,2,3]) {
    const key = name => name+(rank===1?'':rank);
    const {c,offense}=fixture({effectiveAttr:()=>0});
    const p=hero({level:9,casting:'acDis',learned:{acDis:1},talents:[key('acCrit'),key('acReap'),key('acAmbush')]});
    const t=hero({id:'e0',hp:100,armor:5});
    let damage, restored=0;
    Object.assign(c,{armContribution:()=>0,skill58:()=>0,battlePresence:()=>0,takeCry:()=>0,distDamageCut:()=>0,spectralStrike:()=>0,
      restore:(_,amount)=>restored+=amount,damage:(target,amount,ignore)=>{damage=[amount,ignore];target.hp-=amount;return amount;}});
    offense.acHit(p,t,4,{forced:true});
    assert.deepEqual(damage,[6+(rank===1?4:9),rank===3?5:0]);
    p.casting='acCollapse';p.learned.acCollapse=1;p.acAmbush=true;
    offense.acHit(p,t,4,{forced:true,melee:true});
    assert.equal(damage[0],6+Math.min(2,rank)+[2,6,11][rank-1]);
    assert.equal(p.acAmbush,false);
    assert.equal(restored,rank===3?2:1);
    offense.acHit(p,t,4,{forced:true,melee:true});
    assert.equal(damage[0],6+Math.min(2,rank));
  }
});

test('Extracción masiva y Dilatación temporal amplían el radio y movimiento a cada rango', () => {
  for(const rank of [1,2,3]){
    const key = name => name+(rank===1?'':rank);
    const {c,p,t,exec}=harness({talents:[key('acMass'),key('acDilation')],learned:{acExtract:1,acHaste:1}});
    c.state.enemies=[t,...[1,2,3,4].map(i=>hero({id:'e'+i,x:t.x+i,y:t.y}))];
    const targets=[];
    c.presenceHit=(_,target)=>targets.push(target.id);
    exec('acExtract');
    assert.deepEqual(targets,Array.from({length:rank+1},(_,i)=>'e'+i));
    exec('acHaste',p);
    assert.equal(p.acHasteMove,rank);
  }
});
