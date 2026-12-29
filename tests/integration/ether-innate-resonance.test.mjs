import test from 'node:test';
import assert from 'node:assert/strict';
import {createCombatSession} from '../helpers/combat-session.mjs';

function world(){
  const session=createCombatSession();
  session.render=()=>{};session.save=()=>true;
  const hero=(id,cls,x)=>({id,cls,name:id,level:5,attrs:session.zeroAttrs(),weapon:0,
    gear:{armor:1,relics:[]},hp:100,fv:10,actions:3,attacks:0,armor:1,armorDur:3,
    talents:[],learned:{},inventory:{},conjured:{},used:{},talTurn:{},pain:{},
    x,y:1,saves:0});
  const p=hero('p0','evocador',1), a=hero('p1','barbaro',3);
  p.attrs[8]=6;
  const enemy=(id,x)=>({id,name:id,x,y:1,level:1,max:100,hp:100,dmg:1,
    range:3,armor:0,armorDur:0,agility:0,fv:0,maxFV:0,root:0,stun:0});
  const e=enemy('e0',2), f=enemy('e1',5);
  session.state={party:[p,a],order:['p0','p1'],active:0,phase:'battle',practice:true,
    enemies:[e,f],fam:[],walls:[],airZones:[],geysers:[],acZones:[],log:[],stage:0,round:1};
  return {session,p,a,e,f};
}

test('Maestría modifica la armadura pero no la reducción ni el reflejo instantáneo',()=>{
  const {session:s,p,e,f}=world();
  const stats=s.getStats(p);
  assert.equal(stats.armor,3);
  assert.equal(stats.dur,5);
  assert.equal(stats.reduction,0);
  p.armor=stats.armor;p.armorDur=stats.dur;
  const damage=s.normEnemyDamage(e,p,1,false);
  assert.equal(damage,0);
  assert.equal(p.evInnate,1);
  assert.equal(e.hp,100);
  p.saves=1;
  s.normEnemyDamage(f,p,5,true);
  assert.equal(p.evInnate,1);
  s.normEnemyDamage(f,p,5,true);
  assert.equal(p.evInnate,2);
  s.damage(p,1);
  assert.equal(p.evInnate,2,'daño sin impacto enemigo no carga');
  s.endTurn();
  assert.equal(p.evInnate,undefined);
  assert.equal(e.hp,96);
  assert.equal(f.hp,100);
});

test('el escudo de un aliado detona al acabar su turno o al romperse, usando la Maestría del creador',()=>{
  const {session:s,p,a,e,f}=world();
  s.evShieldSet(p,a,3,2);
  s.normEnemyDamage(e,a,1,false);
  assert.equal(a.evShield.resonance,1);
  assert.equal(p.evInnate,undefined);
  s.endTurn();
  assert.equal(a.evShield.resonance,1);
  assert.equal(e.hp,100);
  s.normEnemyDamage(e,a,1,false);
  assert.equal(a.evShield,undefined);
  assert.equal(e.hp,96);
  assert.equal(f.hp,100);
  s.evShieldSet(p,a,3,3);
  s.normEnemyDamage(e,a,1,true);
  e.stun=1;f.stun=1;
  s.endTurn();
  assert.equal(a.evShield.resonance,undefined);
  assert.equal(e.hp,93);
});

test('refuerzo cristalino prolonga armadura y detona una vez al agotarla',()=>{
  const {session:s,p,a,e}=world();
  a.armorDur=1;
  assert.equal(s.evArmorSet(p,a,2,1),true);
  assert.equal(s.normEnemyDamage(e,a,2,false),0);
  assert.equal(a.armorDur,1);
  assert.equal(a.evArmor.dur,0);
  assert.equal(a.evArmor.resonance,1);
  s.normEnemyDamage(e,a,2,true);
  assert.equal(a.armorDur,0);
  assert.equal(a.evArmor,undefined);
  assert.equal(e.hp,96);
});

test('cada segmento del muro lleva su contador y detona al romperse',()=>{
  const {session:s,p,e}=world();
  const wall={id:'f0',owner:p.id,name:'Muro',evWall:true,hp:2,max:2,x:2,y:2,armor:0};
  s.state.fam.push(wall);
  s.normEnemyDamage(e,wall,1,false);
  assert.equal(wall.evWallResonance,1);
  s.normEnemyDamage(e,wall,1,false);
  assert.equal(wall.hp,0);
  assert.equal(wall.evWallResonance,undefined);
  assert.equal(e.hp,96);
});

test('la Resonancia y el refuerzo sobreviven a la carga; los guardados sin campos siguen siendo válidos',()=>{
  const s=createCombatSession();s.render=()=>{};s.save=()=>true;
  s.draft=[{name:'Ena',cls:'evocador',attrs:[0,0,1,0,1,0,0,0,3,0],level:1,
    portrait:1,weapon:0,gear:{armor:1},offhand:'none',learned:{evshield:1},talents:['evRepair']}];
  s.start();s.newEncounter();
  const p=s.state.party[0], e=s.state.enemies.find(t=>t.hp>0);
  assert.ok(p.armorDur>0);
  p.saves=0;
  s.evShieldSet(p,p,1,4);
  assert.equal(s.evArmorSet(p,p,1,2),true);
  s.normEnemyDamage(e,p,1,false);
  const old=structuredClone(s.state);
  delete old.party[0].evInnate;delete old.party[0].evShield.resonance;delete old.party[0].evArmor;
  assert.equal(s.validImport(old),true);
  const saved=structuredClone(s.state),before=structuredClone(saved.party[0]);
  assert.ok(before.evInnate>0&&before.evShield.resonance>0&&before.evArmor.resonance>0);
  assert.equal(s.validImport(saved),true);
  const loaded=s.initState(saved).party[0];
  assert.equal(loaded.evInnate,before.evInnate);
  assert.deepEqual(loaded.evShield,before.evShield);
  assert.deepEqual(loaded.evArmor,before.evArmor);
  const invalid=structuredClone(s.state);invalid.party[0].evInnate=-1;
  assert.equal(s.validImport(invalid),false);
  p.attrs[1]=100; // Garantiza que no llegue un nuevo golpe antes de comprobar el reinicio.
  s.newEncounter();
  assert.equal(p.evInnate,undefined);
  assert.equal(p.evArmor,undefined);
});

test('tres golpes amplían el radio; el propio escudo conserva su fuente separada',()=>{
  const {session:s,p,e,f}=world();
  f.x=3; // A dos casillas del Hechicero, fuera del radio inicial.
  s.evShieldSet(p,p,10,5);
  for(let i=0;i<3;i++)s.normEnemyDamage(e,p,1,false);
  assert.equal(p.evInnate,3);
  assert.equal(p.evShield.resonance,3);
  s.endTurn();
  assert.equal(p.evInnate,undefined);
  assert.equal(p.evShield.resonance,undefined);
  assert.equal(e.hp,90);
  assert.equal(f.hp,90);
});

test('Ataduras pertenece al repertorio del Hechicero',()=>{
  const {session:s,p}=world();
  assert.ok(s.C.evocador.skills.includes('evbind'));
  assert.ok(s.S.evbind);
  assert.ok(s.skillPool(p).includes('evbind'));
});

test('Ataduras detona sin herir al portador y consume sus cargas',()=>{
  const {session:s,p,e,f}=world();
  f.x=3;
  e.evBind={[p.id]:{turns:2,resonance:2}};

  s.clawEnd(e);

  assert.equal(e.hp,100);
  assert.equal(f.hp,96);
  assert.equal(e.evBind[p.id].turns,1);
  assert.equal(e.evBind[p.id].resonance,undefined);

  s.clawEnd(e);

  assert.equal(f.hp,96);
  assert.equal(e.evBind[p.id],undefined);
});

test('Aprisionar conserva su dano periodico y excluye al portador de la explosion',()=>{
  const {session:s,p,e,f}=world();
  f.x=3;
  e.evPrison={[p.id]:{turns:2,damage:3,resonance:2}};

  s.clawEnd(e);

  assert.equal(e.hp,97);
  assert.equal(f.hp,96);
  assert.equal(e.evPrison[p.id].turns,1);
  assert.equal(e.evPrison[p.id].resonance,undefined);

  s.clawEnd(e);

  assert.equal(e.hp,94);
  assert.equal(f.hp,96);
  assert.equal(e.evPrison[p.id],undefined);
});

test('Cadenas eternas II duplica las cargas de Aprisionar pero no las de Ataduras',async()=>{
  const {chargeEnemyStructures}=await import('../../js/systems/ether-innate-resonance.mjs');
  const {p,e}=world();
  p.talents=['evChains','evChains2'];

  e.evPrison={[p.id]:{turns:2,damage:3}};
  e.evBind={[p.id]:{turns:2}};

  const owner=id=>id===p.id?p:undefined;
  const rank=(hero,key)=>hero?.talents.includes(key+'2')?2:hero?.talents.includes(key)?1:0;

  chargeEnemyStructures(e,owner,rank);

  assert.equal(e.evPrison[p.id].resonance,2);
  assert.equal(e.evBind[p.id].resonance,1);

  chargeEnemyStructures(e,owner,rank);

  assert.equal(e.evPrison[p.id].resonance,4);
  assert.equal(e.evBind[p.id].resonance,2);
});

test('Cadenas eternas I conserva la acumulacion normal',async()=>{
  const {chargeEnemyStructures}=await import('../../js/systems/ether-innate-resonance.mjs');
  const {p,e}=world();
  p.talents=['evChains'];
  e.evPrison={[p.id]:{turns:2,damage:3}};

  chargeEnemyStructures(e,()=>p,()=>1);

  assert.equal(e.evPrison[p.id].resonance,1);
});

test('Los impactos reales cargan las estructuras pero el dano periodico no',()=>{
  const {session:s,p,e}=world();
  p.talents=['evChains','evChains2'];

  e.evPrison={[p.id]:{turns:2,damage:3}};
  e.evBind={[p.id]:{turns:2}};

  s.damage(e,3);

  assert.equal(e.evPrison[p.id].resonance,2);
  assert.equal(e.evBind[p.id].resonance,1);

  s.evTick(e,3,'Dano periodico de prueba');

  assert.equal(e.evPrison[p.id].resonance,2);
  assert.equal(e.evBind[p.id].resonance,1);

  s.damage(e,0);

  assert.equal(e.evPrison[p.id].resonance,2);
  assert.equal(e.evBind[p.id].resonance,1);
});

test('Ataduras tiene dos casillas de alcance',()=>{
  const {session:s,p}=world();

  for(const rank of [1,2,3]){
    p.learned.evbind=rank;
    assert.equal(s.abilityRange(p,'evbind'),2);
  }
});

test('Aprisionar y Ataduras sobreviven al guardado y la carga',()=>{
  const s=createCombatSession();
  s.render=()=>{};
  s.save=()=>true;

  s.draft=[{
    name:'Ena',cls:'evocador',
    attrs:[0,0,1,0,1,0,0,0,3,0],
    level:1,portrait:1,weapon:0,
    gear:{armor:1},offhand:'none',
    learned:{evshield:1},talents:['evRepair']
  }];

  s.start();
  s.newEncounter();

  const p=s.state.party[0];
  const e=s.state.enemies.find(t=>t.hp>0);

  e.evPrison={[p.id]:{turns:2,damage:3,resonance:4}};
  e.evBind={[p.id]:{turns:1,resonance:2}};

  const saved=structuredClone(s.state);

  assert.equal(s.validImport(saved),true);

  const loaded=s.initState(structuredClone(saved))
    .enemies.find(t=>t.id===e.id);

  assert.deepEqual(loaded.evPrison,e.evPrison);
  assert.deepEqual(loaded.evBind,e.evBind);

  const invalid=structuredClone(saved);
  invalid.enemies.find(t=>t.id===e.id)
    .evBind[p.id].resonance=-1;

  assert.equal(s.validImport(invalid),false);

  const legacy=structuredClone(saved);
  const oldEnemy=legacy.enemies.find(t=>t.id===e.id);

  delete oldEnemy.evBind;
  delete oldEnemy.evPrison[p.id].resonance;

  assert.equal(s.validImport(legacy),true);
});

test('Las quemaduras no generan Resonancia en estructuras',()=>{
  const {session:s,p,e,f}=world();

  f.x=3;
  e.evPrison={[p.id]:{turns:2,damage:2}};
  e.evBind={[p.id]:{turns:2}};
  e.immolation={[p.id]:{damage:3,turns:2}};

  s.clawEnd(e);

  assert.ok(e.hp<100);
  assert.equal(f.hp,100);
  assert.equal(e.evPrison[p.id].resonance,undefined);
  assert.equal(e.evBind[p.id].resonance,undefined);

  s.damage(e,3);

  assert.equal(e.evPrison[p.id].resonance,1);
  assert.equal(e.evBind[p.id].resonance,1);
});

test('Ataduras limita movimiento, dura dos turnos y conserva cargas al renovar',()=>{
  const {session:s,p,e}=world();
  p.learned.evbind=1;
  e.mobility50=4;
  const move=s.enemyMove(e);
  s.selected='evbind';
  assert.ok(s.valid(p,'evbind',e.x,e.y));
  s.act(e.x,e.y);
  assert.equal(p.actions,2);
  assert.equal(p.fv,9);
  assert.equal(s.canUseSkill(p,'evbind'),false);
  assert.equal(s.enemyMove(e),Math.max(1,move-2));
  s.clawEnd(e);
  assert.equal(e.evBind[p.id].turns,1);
  p.used={};
  s.damage(e,1);
  s.selected='evbind';
  s.act(e.x,e.y);
  assert.equal(e.evBind[p.id].turns,2);
  assert.equal(e.evBind[p.id].resonance,1);
  s.clawEnd(e);s.clawEnd(e);
  assert.equal(e.evBind[p.id],undefined);
  assert.equal(s.enemyMove(e),move);
});

test('Aprisionar solo se ejecuta una vez por combate',()=>{
  const {session:s,p,e}=world();
  p.learned.evprison=1;
  s.selected='evprison';
  assert.ok(s.valid(p,'evprison',e.x,e.y));
  s.act(e.x,e.y);
  assert.equal(p.actions,2);
  assert.equal(p.fv,8);
  assert.equal(s.evImmobile(e),true);
  s.clawEnd(e);s.clawEnd(e);
  p.used={};
  assert.equal(s.canUseSkill(p,'evprison'),false);
});

test('Cristales detonan una vez sobre portador y Fragmentacion alcanza vecinos',()=>{
  for(const [talents,extra] of [[[],0],[['evFragment'],1],[['evFragment','evFragment2'],2]]){
    const {session:s,p,e,f}=world();
    p.talents=talents;f.x=3;
    e.evCrystal={owner:p.id,count:2,cap:3};
    s.clawEnd(e);
    assert.equal(e.hp,94);
    assert.equal(f.hp,100-extra);
    assert.equal(e.evCrystal,undefined);
    s.clawEnd(e);
    assert.equal(e.hp,94);
    assert.equal(f.hp,100-extra);
  }
});


test('Onda y Descarga comparten coste y daño; solo Onda añade carga extra',()=>{
  const results=[];
  for(const k of ['evShockWave','evEnergyDischarge']){
    const {session:s,p,e,f}=world();
    p.learned[k]=1;p.evInnate=2;f.x=3;
    e.evBind={[p.id]:{turns:2,resonance:0}};
    e.evPrison={[p.id]:{turns:2,damage:2,resonance:0}};
    s.selected=k;
    assert.ok(s.valid(p,k,e.x,e.y));
    s.act(e.x,e.y);
    assert.equal(p.actions,2);assert.equal(p.fv,9);
    assert.equal(s.canUseSkill(p,k),true);
    results.push(e.hp);
    assert.equal(e.evBind[p.id].resonance,k==='evShockWave'?2:1);
    assert.equal(e.evPrison[p.id].resonance,k==='evShockWave'?2:1);
    assert.equal(p.evInnate,k==='evShockWave'?2:undefined);
    assert.equal(f.hp,k==='evShockWave'?100:96);
  }
  assert.equal(results[0],results[1]);
});


test('Marchitamiento resonante I y II conservan fuentes y excluyen al portador',()=>{
  for(const rank of [0,1,2]){
    const {session:s,p,e,f}=world();
    if(rank)p.talents.push('evWitherRes');
    if(rank===2)p.talents.push('evWitherRes2');
    f.x=3;
    e.wither31={[p.id]:{turns:2,loads:1}};
    s.damage(e,1,0);
    assert.equal(e.wither31[p.id].resonance,rank?1:undefined);
    s.evTick(e,1,'periodico');
    assert.equal(e.wither31[p.id].resonance,rank?1:undefined);
    const hp=e.hp;
    s.clawEnd(e);
    assert.equal(e.hp,hp);
    assert.equal(f.hp,rank?97:100);
    assert.equal(e.wither31[p.id].resonance,undefined);
    s.clawEnd(e);
    assert.equal(f.hp,rank?97:100);
  }
});

test('Marchitamiento II carga por accion ofensiva y I no',()=>{
  for(const rank of [1,2]){
    const {session:s,p,e,f}=world();
    p.talents=['evWitherRes',...(rank===2?['evWitherRes2']:[])];
    e.wither31={[p.id]:{turns:2,loads:1}};
    f.x=3;
    s.evOffense(e,p);
    s.evOffense(e,p);
    assert.equal(e.wither31[p.id].resonance,rank===2?2:undefined);
    const hp=e.hp;
    s.clawEnd(e);
    assert.equal(e.hp,hp);
    assert.equal(f.hp,rank===2?96:100);
  }
});
