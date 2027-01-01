import test from 'node:test';
import assert from 'node:assert/strict';
import {createCharacterLearning} from '../../js/systems/character-learning.mjs';
import {createCharacterTalents,createTalentFamily} from '../../js/systems/character-talents.mjs';
import {WEAP, WREQ, ARM, OFFHAND, WEAPON_FAMILY} from '../../js/data/catalogs.mjs';
import {createCharacterEquipment} from '../../js/systems/character-equipment.mjs';
import {createClassSystems} from '../../js/systems/combat-class-composition.mjs';

function learningFixture() {
  const context={
    C:{aruspice:{skills:['heal','tiger','scratch']},encantador:{skills:['pulse','enTime']}},
    ADV:{encantador:[]},ULT:['enTime'],BA25:[],EN37:['enTime'],
    CJ_COMMON:['summon','conjbread'],CJ_LEGACY:['bomb'],
    CJ_SPEC:{fire:{skill:'fireball'},water:{skill:'waterlash'}},
    FIRE_SKILLS:['immolate'],AIR_SKILLS:[],WATER_SKILLS:['surf'],EARTH_SKILLS:[],
    WILD_SKILLS:[],NORMAL_SKILLS:[],DIST_SKILLS:[],
    specs:p=>p.talents.filter(k=>['fire','water'].includes(k)),
    freeElement:(p,k)=>p.talents.some(t=>({fire:'fireball',water:'waterlash'}[t]===k)),
    wisdom:()=>3
  };
  return {context,rules:createCharacterLearning(context)};
}

test('aprendizaje de Barión incluye solo escuelas elegidas y conserva el rango gratuito',()=>{
  const {rules}=learningFixture();
  const p={cls:'conjurador',talents:['fire'],learned:{summon:2,bomb:1}};
  assert.deepEqual(rules.skillPool(p),['summon','conjbread','fireball','immolate','bomb']);
  assert.equal(rules.rank(p,'fireball'),1);
  assert.equal(rules.rank(p,'familiar_fire'),2);
  assert.equal(rules.rank(p,'familiar_water'),0);
  assert.equal(rules.rank(p,'surf'),0);
  p.learned.fireball=2;
  assert.equal(rules.wisdomUsed(p),6);
});

test('la reserva de habilidad cambia con sabiduría vigente y recorta rangos en orden histórico',()=>{
  const {context,rules}=learningFixture();
  const p={cls:'aruspice',talents:[],learned:{heal:2,scratch:1}};
  rules.trimWisdom(p);
  assert.deepEqual(p.learned,{heal:2});
  context.wisdom=()=>1;
  rules.trimWisdom(p);
  assert.deepEqual(p.learned,{heal:1});
  assert.equal(rules.wisdomFree(p),0);
});

test('las definitivas respetan el nivel, el requisito previo y una única selección',()=>{
  const {rules}=learningFixture();
  const p={cls:'encantador',level:19,talents:[],learned:{pulse:1}};
  assert.equal(rules.canRank(p,'enTime'),false);
  p.level=20;
  assert.equal(rules.canRank(p,'enTime'),true);
  p.learned.enTime=1;
  assert.equal(rules.canRank(p,'enTime'),false);
  delete p.learned.enTime;
  delete p.learned.pulse;
  assert.equal(rules.canRank(p,'enTime'),false);
});

test('las tablas de talento mantienen las variantes y la composición es diferida',()=>{
  assert.deepEqual(createTalentFamily({a:['Talento I','uno'],a2:['Talento II','dos']})(['a']),
    {a:['Talento','uno','dos',undefined]});
  const context=new Proxy({}, {get(){throw Error('lectura anticipada')}});
  const systems=createClassSystems(context);
  const a=createCharacterTalents(context,systems),b=createCharacterTalents(context,systems);
  for(const name of ['talentOptions','canTalent','initialTalent','validSpecs'])assert.notEqual(a[name],b[name]);
});

function equipmentFixture() {
  const context={
    WEAP:[['Espada',2,1,1],['Pistola',3,2,1],['Mandoble',4,1,2],['Herramienta',1,1,1]],
    WEAPON_FAMILY:[0,3,2,0],WREQ:[0,2,4,0],
    ARM:[{req:0},{req:0},{req:3}],OFFHAND:{none:{req:0},shield:{req:2,block:1}},
    LEGACY_WEAPON_REQUIREMENTS_55:{2:1},LEGACY_ARMOR_REQUIREMENTS_55:{2:1},
    LEGACY_OFFHAND_REQUIREMENTS_55:{shield:1},
    strengthTotal:()=>3,state:{stock:{armor:[0,1]}}
  };
  return {context,rules:createCharacterEquipment(context)};
}

test('reglas de equipo conservan clase, manos, fuerza y stock vigente',()=>{
  const {context,rules}=equipmentFixture();
  const p={cls:'barbaro',weapon:0,gear:{armor:1},offhand:'none'};
  assert.equal(rules.canWeapon(p,1),true);
  assert.equal(rules.canWeapon(p,2),false);
  assert.equal(rules.canArmor(p,2),true);
  assert.equal(rules.gearLegal(p,'armor',2,false),false);
  assert.equal(rules.gearLegal(p,'armor',2,true),true);
  context.state={stock:{armor:[2]}};
  assert.equal(rules.gearLegal(p,'armor',2,false),true);
  p.weapon=2;
  assert.equal(rules.canOffhand(p,'shield'),false);
});

test('normalizar respeta costes antiguos y descarta piezas incompatibles en orden histórico',()=>{
  const {rules}=equipmentFixture();
  const p={cls:'barbaro',weapon:2,gear:{armor:2},offhand:'shield',legacy55:{weapon:2,armor:2,offhand:'shield'}};
  assert.equal(rules.pieceCost55(p,'weapon',2),1);
  assert.equal(rules.pieceCost55(p,'weapon',1),2);
  rules.normalizeEquipment(p);
  assert.equal(p.weapon,2);
  assert.equal(p.offhand,'none');
  assert.equal(p.gear.armor,2);
  assert.equal(rules.strengthUsed(p),2);
  delete p.legacy55;
  rules.normalizeEquipment(p);
  assert.equal(p.weapon,0);
  assert.equal(p.offhand,'none');
});


test('el límite de coste del creador no se aplica al equipo de una campaña',()=>{
  const {context}=equipmentFixture();
  Object.assign(context,{WEAP,WREQ,ARM,OFFHAND,WEAPON_FAMILY,
    strengthTotal:()=>50,state:{stock:{armor:ARM.map((_,i)=>i)}}});
  const rules=createCharacterEquipment(context);
  const p={cls:'barbaro',weapon:0,gear:{armor:0},offhand:'none'};
  for(const cost of [5,7,50]){
    const weapons=WREQ.map((n,i)=>n===cost?i:null).filter(i=>i!==null);
    const armors=ARM.map((a,i)=>a.req===cost?i:null).filter(i=>i!==null);
    const offhands=Object.keys(OFFHAND).filter(k=>OFFHAND[k].req===cost);
    assert.ok(weapons.length&&armors.length&&offhands.length);
    for(const [slot,ids] of [['weapon',weapons],['armor',armors],['offhand',offhands]]){
      for(const id of ids){
        assert.equal(rules.gearLegal(p,slot,id,true),cost===5);
        assert.equal(rules.gearLegal(p,slot,id,false),true);
      }
    }
  }
  assert.equal(rules.gearLegal(p,'offhand','none',true),true);
});
