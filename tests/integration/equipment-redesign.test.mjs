import test from 'node:test';
import assert from 'node:assert/strict';
import {createCombatSession} from '../helpers/combat-session.mjs';
import {C} from '../../js/data/class-catalog.mjs';
import {WEAP,WREQ,WEAPON_ATTRS,WEAPON_EFFECTS,WEAPON_VISUALS,WEAPON_FAMILY,visibleWeapon,LEGACY_WEAPON_COUNT} from '../../js/data/weapons.mjs';
import {OFFHAND,visibleOffhand} from '../../js/data/offhands.mjs';
import {beginEquipmentTurn,criticalEquipmentStep,equipmentShield,focusImpact} from '../../js/systems/equipment-combat.mjs';

const weapon = name=>WEAP.findIndex(w=>w[0]===name);
function world(name='Espada',offhand='none',cls='barbaro'){
  const s=createCombatSession();
  s.render=()=>{};s.save=()=>true;
  const p={id:'p0',name:'Héroe',cls,attrs:s.zeroAttrs(),level:10,weapon:weapon(name),offhand,hp:10,fv:20,actions:9,
    attacks:0,armor:0,armorDur:0,gear:{armor:1,relics:[]},talents:[],learned:{},inventory:{knife:2},
    conjured:{},used:{},talTurn:{},pain:{},saves:0,x:1,y:1};
  const e={id:'e0',name:'Enemigo',hp:1000,max:1000,x:2,y:1,range:1,armor:0,armorDur:0,stun:0,root:0};
  s.state={party:[p],enemies:[e],order:['p0'],active:0,phase:'battle',round:1,stage:0,log:[],fam:[],walls:[],airZones:[],geysers:[],acZones:[]};
  s.selected='move';
  return {s,p,e,hit:()=>s.act(e.x,e.y)};
}
test('armas nuevas visibles, antiguas conservadas y equipo de dos manos sin coste cero',()=>{
  for(const [name,power] of [['Espada',2],['Espadón',4],['Hacha',1],['Hacha de guerra',3],['Martillo',1],['Guadaña',3],['Katana',3],['Lanza',3],['Arco moderno',3],['Pistola',1]]){
    const i=weapon(name);assert.ok(visibleWeapon(i),name);assert.equal(WEAP[i][1],power);
    if(WEAP[i][3]===2)assert.ok(WREQ[i]>0);
  }
  assert.equal(visibleWeapon(weapon('Hacha de demolición')),false);
  assert.ok(weapon('Hacha de demolición')<LEGACY_WEAPON_COUNT);
  assert.equal(visibleOffhand('shield'),false);
  for(const k of ['incenseGear','healingMedal','wardShield','concentration','auxPistol'])assert.ok(visibleOffhand(k));
});
test('Encantador tiene tres acciones de base frente a dos de las otras clases',()=>{
  const {s,p}=world('Espada','none','encantador');
  assert.equal(s.getStats(p).actions,3);
  assert.match(C.encantador.innate,/3 acciones base/);
  p.cls='arcanista';assert.equal(s.getStats(p).actions,2);
});
test('hacha desgasta un punto extra en primer impacto y recarga tras dos rondas',()=>{
  const {s,p,e,hit}=world('Hacha');e.armor=9;e.armorDur=10;
  hit();assert.equal(e.armorDur,8);
  hit();assert.equal(e.armorDur,7);
  s.state.round=2;hit();assert.equal(e.armorDur,6);
  s.state.round=3;hit();assert.equal(e.armorDur,4);
  assert.equal(p.equipmentWeaponRound,3);
});
test('martillo deja atontamiento y la guadaña recupera vida real',()=>{
  const {e,hit}=world('Martillo');hit();assert.equal(e.equipmentDaze,1);
  const scythe=world('Guadaña');scythe.p.hp=2;scythe.hit();assert.equal(scythe.p.hp,3);
  scythe.hit();assert.equal(scythe.p.hp,3);
});
test('desgarro se refresca sin acumular y pierde un turno por fin de turno enemigo',()=>{
  const {s,e,hit}=world('Cuchillo de carnicero');hit();hit();
  assert.deepEqual(e.equipmentBleed,{power:1,turns:2});
  const hp=e.hp;s.clawEnd(e);assert.equal(e.hp,hp-1);s.clawEnd(e);
  assert.equal(e.hp,hp-2);assert.equal(e.equipmentBleed,undefined);
});
test('daga suma progreso crítico una vez cada dos rondas',()=>{
  const {p,hit}=world('Daga');hit();assert.equal(p.attacks,2);hit();assert.equal(p.attacks,3);
  assert.equal(criticalEquipmentStep(p,3,1),2);
});
test('lanza permite el ataque básico a dos casillas y no amplía áreas',()=>{
  const {s,p,e}=world('Lanza');e.x=3;
  assert.equal(s.skillDef(p,'hit')[2],2);
  assert.equal(s.basicAttack.attackSkill(p,e.x,e.y),'hit');
});
test('incienso no acumula; medallón no revive; pistola auxiliar solo paga arrojadizas',()=>{
  const {s,p,e}=world('Espada','incenseGear');
  const ally={...p,id:'p1',attrs:s.zeroAttrs(),offhand:'incenseGear'};
  s.state.party.push(ally);assert.equal(s.effectiveAttr(p,5),1);assert.equal(s.effectiveAttr(ally,5),1);
  p.offhand='healingMedal';p.hp=2;beginEquipmentTurn(p,1,s.getStats(p),()=>{});assert.equal(p.hp,3);
  p.offhand='auxPistol';p.actions=0;e.x=3;
  beginEquipmentTurn(p,3,s.getStats(p),()=>{});assert.equal(p.auxAmmoActions,1);
  assert.equal(s.evBonus(p,'move'),0);assert.equal(s.evBonus(p,'hit'),0);
  assert.ok(s.evBonus(p,'throwKnife'));
  s.state.round=3;s.act(e.x,e.y);assert.equal(p.auxAmmoActions,0);assert.equal(p.actions,0);
});
test('escudo y foco comparten recarga persistente y el foco no potencia curación',()=>{
  const {p}=world('Espada','wardShield');
  assert.deepEqual(equipmentShield(p,1,5,true),{damage:3,protectArmor:true});
  assert.deepEqual(equipmentShield(p,2,5,true),{damage:4,protectArmor:false});
  assert.deepEqual(equipmentShield(p,3,5,true),{damage:3,protectArmor:true});
  p.offhand='concentration';
  assert.equal(focusImpact(p,1,5,0,false).total,5);
  const first=focusImpact(p,1,5,0,true);assert.equal(first.total,7);assert.equal(first.profile.direct,1);
  p.equipmentFocusRound=1;assert.equal(focusImpact(p,2,5,0,true).total,6);
});
test('arco y pistola aportan uno de daño arrojadizo y uno de alcance de base',()=>{
  const {s,p}=world('Espada');const base=s.ammoRange(p,'throwKnife');
  const dmg=s.ammoDamage(p,'throwKnife');
  p.weapon=weapon('Arco moderno');assert.equal(s.ammoRange(p,'throwKnife'),base+1);assert.equal(s.ammoDamage(p,'throwKnife'),dmg+1);
  p.weapon=weapon('Pistola');assert.equal(s.ammoRange(p,'throwKnife'),base+1);
  assert.equal(OFFHAND.wardShield.req,1);
});
test('el foco aplica daño directo en el primer impacto de una habilidad real y recarga',()=>{
  const plain=world('Espada','none','arcanista'), focused=world('Espada','concentration','arcanista');
  const cast=({s,p,e})=>{p.learned.acDis=1;p.attacks=0;s.selected='acDis';const hp=e.hp;s.act(e.x,e.y);return hp-e.hp;};
  assert.equal(cast(focused)-cast(plain),2);
  assert.equal(cast(focused)-cast(plain),1);
  focused.s.state.round=3;plain.s.state.round=3;
  assert.equal(cast(focused)-cast(plain),2);
});
test('el escudo protege de desgaste con un golpe enemigo real cada dos rondas',()=>{
  const {s,p,e}=world('Espada','wardShield');
  p.armorDur=10;p.armor=1;p.hp=20;
  s.normEnemyDamage(e,p,5,false);
  assert.equal(p.armorDur,10);assert.equal(p.hp,18);
  s.normEnemyDamage(e,p,5,false);
  assert.equal(p.armorDur,9);assert.equal(p.hp,15);
  s.state.round=3;s.normEnemyDamage(e,p,5,false);
  assert.equal(p.armorDur,9);assert.equal(p.hp,13);
});
test('el martillo reduce exactamente el siguiente ataque del enemigo',()=>{
  const {s,p,e,hit}=world('Martillo');hit();
  p.hp=20;s.normEnemyDamage(e,p,5,false);assert.equal(p.hp,16);
  assert.equal(e.equipmentDaze,undefined);
  s.normEnemyDamage(e,p,5,false);assert.equal(p.hp,11);
});

test('las armaduras tienen seis perfiles visibles y conservan todos sus identificadores',async()=>{
  const {ARM,ENEMY_ARM,visibleArmor}=await import('../../js/data/armor.mjs');
  assert.equal(ARM.length,ENEMY_ARM.length);
  for(const [i,a] of ARM.entries()){
    assert.equal(a.name,ENEMY_ARM[i].name);
    assert.equal(a.req,ENEMY_ARM[i].req);
  }
  const base=ARM.filter((a,i)=>visibleArmor(i)&&a.req===0);
  assert.deepEqual(base.map(a=>[a.name,a.armor,a.dur,a.actions||0,a.attrs||{}]),[
    ['Ropa de aprendiz',0,0,0,{}],
    ['Chaleco estándar',3,3,0,{}],
    ['Traje de placas industriales',5,6,-1,{}],
    ['Abrigo ultraligero',0,2,1,{}],
    ['Gabardina de canalización',1,3,0,{3:2}],
    ['Abrigo de exploración',1,3,0,{6:2}],
    ['Chaqueta de puntería',1,3,0,{9:2}]
  ]);
  assert.equal(ENEMY_ARM[1].armor,1);
  assert.equal(ARM[7].actions,-1);
  assert.deepEqual(ARM[6].attrs,{9:3});
  assert.equal(ARM[216].attrs[9],23);
  assert.equal(visibleArmor(4),false);
  for(const item of ARM.filter(a=>a.name.startsWith('Abrigo ultraligero')))assert.equal(item.armor,0);
});

test('las armaduras especializadas aportan el atributo y las pesadas reducen una acción',()=>{
  const {s,p}=world();
  for(const [i,attr] of [[5,3],[8,6],[10,9]]){
    p.gear.armor=i;
    assert.equal(s.effectiveAttr(p,attr),2);
    assert.equal(s.getStats(p).armor,1);
    assert.equal(s.getStats(p).dur,3);
  }
  p.gear.armor=2;
  assert.equal(s.getStats(p).armor,5);
  assert.equal(s.getStats(p).dur,6);
  assert.equal(s.getStats(p).actions,1);
  p.cls='encantador';assert.equal(s.getStats(p).actions,2);
});

test('la ultraligera pierde la acción extra aunque se rompa antes del turno del dueño',()=>{
  const {s,p,e}=world();
  p.gear.armor=3;p.armorDur=2;p.armor=0;
  p.actions=s.getStats(p).actions;
  s.state.order=[e.id,p.id];s.state.active=0;
  assert.equal(p.actions,3);
  s.damage(p,1);assert.equal(p.armorDur,1);assert.equal(p.actions,3);
  s.damage(p,1);assert.equal(p.armorDur,0);assert.equal(p.armorBroken,true);
  assert.equal(p.actions,2);assert.equal(s.getStats(p).actions,2);
  s.damage(p,1);assert.equal(p.actions,2);
  s.state.active=1;s.repairAction();
  assert.equal(p.armorDur,2);assert.equal(p.armorBroken,false);
  assert.equal(p.actions,2,'la reparación gasta una acción y recupera la adicional');
  p.cls='encantador';assert.equal(s.getStats(p).actions,4);
});

test('cada perfil tiene una versión más fuerte en todos los escalones de Fuerza',async()=>{
  const {ARM,visibleArmor}=await import('../../js/data/armor.mjs');
  const {COSTS_55}=await import('../../js/data/equipment-progression.mjs');
  for(const [grade,cost] of COSTS_55.entries()){
    const items=ARM.filter((a,i)=>visibleArmor(i)&&a.req===cost&&a.dur>0);
    assert.equal(items.length,6,'Fuerza '+cost);
    const protection=base=>base+Math.min(grade,2)+Math.floor(Math.max(0,grade-2)/2);
    assert.deepEqual(items.map(a=>[a.armor,a.dur,a.actions||0]),[
      [protection(3),3+2*grade,0],[protection(5),6+2*grade,-1],[0,2+2*grade,1],
      [protection(1),3+2*grade,0],[protection(1),3+2*grade,0],[protection(1),3+2*grade,0]
    ]);
    assert.deepEqual(items.slice(3).map(a=>Object.values(a.attrs)[0]),Array(3).fill(2+grade));
  }
});

test('la rotura elimina solo los atributos otorgados por la armadura y la reparación los recupera',()=>{
  for(const [i,attr] of [[5,3],[8,6],[10,9]]){
    const {s,p}=world();
    p.gear.armor=i;p.attrs[attr]=3;p.armor=1;p.armorDur=1;
    p.hp=s.getStats(p).hp;p.fv=s.getStats(p).fv;
    assert.equal(s.effectiveAttr(p,attr),5);
    s.damage(p,1);
    assert.equal(p.armorBroken,true);
    assert.equal(s.effectiveAttr(p,attr),3);
    const hp=p.hp,fv=p.fv;
    s.state.phase='victory';
    assert.equal(s.effectiveAttr(p,attr),3,'la exploración conserva la rotura');
    s.state.phase='battle';
    s.repairAction();
    assert.equal(p.armorBroken,false);
    assert.equal(s.effectiveAttr(p,attr),5);
    assert.equal(p.hp,hp,'reparar no recupera salud');
    assert.equal(p.fv,fv,'reparar no recupera voluntad');
  }
});

test('la Versatilidad de un grado superior reduce los máximos al romperse sin regalar recursos al repararse',async()=>{
  const {ARM}=await import('../../js/data/armor.mjs');
  const {s,p}=world();
  p.gear.armor=ARM.findIndex(a=>a.req===3&&a.name.startsWith('Abrigo de exploración'));
  p.armor=3;p.armorDur=1;
  p.hp=s.getStats(p).hp;p.fv=s.getStats(p).fv;
  const before={hp:p.hp,fv:p.fv};
  assert.equal(s.effectiveAttr(p,6),4);
  s.damage(p,1);
  assert.equal(s.effectiveAttr(p,6),0);
  assert.equal(p.hp,before.hp-2);
  assert.equal(p.fv,before.fv-1);
  s.repairAction();
  assert.equal(s.getStats(p).hp,before.hp);
  assert.equal(s.getStats(p).fv,before.fv);
  assert.equal(p.hp,before.hp-2);
  assert.equal(p.fv,before.fv-1);
});

test('guardar y recuperar una armadura especializada rota no reactiva su atributo',()=>{
  const s=createCombatSession();
  s.render=()=>{};s.save=()=>true;
  s.draft=[{name:'Ada',cls:'barbaro',attrs:[5,0,0,0,0,0,0,0,0,0],level:1,portrait:1,weapon:0,
    gear:{armor:5},offhand:'none',learned:{charge:1},talents:['baIra']}];
  s.start();s.newEncounter();
  const p=s.state.party[0];p.hp=s.getStats(p).hp;p.armor=1;p.armorDur=1;p.saves=0;
  s.damage(p,1);
  assert.equal(s.effectiveAttr(p,3),0);
  const loaded=s.initState(JSON.parse(JSON.stringify(s.state)));
  s.state=loaded;
  assert.equal(loaded.party[0].armorBroken,true);
  assert.equal(s.effectiveAttr(loaded.party[0],3),0);
});

test('varita de una mano con Maestría pasiva desde la creación hasta 50 F',()=>{
  const grades=WEAP.map((w,i)=>[w,i]).filter(([w])=>w[0].startsWith('Varita mágica'));
  assert.equal(grades.length,22);
  for(const [[name,damage,range,hands],i] of grades){
    const req=WREQ[i], power=req>=50?5:req>=37?4:req>=22?3:req>=10?2:1;
    assert.ok(visibleWeapon(i),name);
    assert.equal(hands,1);assert.equal(range,1);
    assert.equal(damage,i-grades[0][1]+1);
    assert.deepEqual(WEAPON_ATTRS[i],{8:power});
    assert.equal(WEAPON_EFFECTS[i],undefined);
    assert.equal(WEAPON_VISUALS[WEAPON_FAMILY[i]],4);
  }
  const {s,p}=world('Varita mágica','none','conjurador');
  p.attrs[8]=2;
  assert.equal(s.effectiveAttr(p,8),3);
  assert.equal(s.conjMastery(p),1);
  p.weapon=weapon('Varita mágica Mk XXI');
  assert.equal(s.effectiveAttr(p,8),7);
  assert.equal(s.conjMastery(p),2);
  p.weapon=weapon('Espada');
  assert.equal(s.effectiveAttr(p,8),2);
  assert.equal(s.conjMastery(p),0);
});
