import test from 'node:test';
import assert from 'node:assert/strict';
import * as arcane from '../../js/systems/arcane-combat.mjs';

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
  assert.equal(rules.acActions(p,'acGather'),0);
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
  const p=hero({casting:'acCollision',talents:['acForce2']});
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

test('la lluvia de estrellas bloquea acciones normales solo mientras hay blancos válidos',()=>{
  const {c,stars}=fixture();
  const p=hero({acStars:2});
  c.state.enemies=[hero({id:'e0',x:4})];
  assert.equal(stars.acStarCount(p),2);
  assert.equal(stars.acStarReady(p),true);
  assert.equal(stars.canUseLayer(()=>true)(p,'move'),false);
  assert.equal(stars.canUseLayer(()=>false)(p,'acStar'),true);
  c.state.enemies[0].x=9;
  c.skillDef=()=>['Golpe','enemy',1];
  assert.equal(stars.acStarReady(p),false);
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
  const p=hero({level:4,actions:4,learned:{acWish:1,acTeleport:1,acClone:1}});
  const allowed=rules.canUseLayer(()=>true);
  assert.equal(allowed(p,'acWish'),false);
  p.level=5;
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
