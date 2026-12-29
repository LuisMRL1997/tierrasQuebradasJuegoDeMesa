import test from 'node:test';
import assert from 'node:assert/strict';
import {createCombatSession} from '../helpers/combat-session.mjs';
import {WEAP,WEAPON_FAMILY} from '../../js/data/weapons.mjs';

function world(school, learned={}, extra={}) {
  const s=createCombatSession();
  s.render=()=>{};s.save=()=>true;
  const p={id:'p0',name:'Zoe',cls:'conjurador',attrs:Array(10).fill(0),level:10,
    hp:100,fv:20,actions:12,attacks:0,weapon:0,armor:0,armorDur:0,
    gear:{armor:1,relics:[]},offhand:'none',talents:[school],learned,
    inventory:{stone:5,knife:5},conjured:{},used:{},talTurn:{},pain:{},
    saves:0,x:1,y:1,relicBattle:{},relicTurn:{},...extra};
  const enemies=[[2,1],[4,1],[6,1],[9,9]].map(([x,y],i)=>({
    id:'e'+i,name:'E'+i,hp:100,max:100,range:1,x,y,armor:0,armorDur:0,move:3
  }));
  s.state={party:[p],order:[p.id],active:0,phase:'battle',practice:true,enemies,
    fam:[],walls:[],airZones:[],geysers:[],log:[],stage:0,round:1,relicInventory:[],traits:[],items:{}};
  const act=(k,t,ammo=null)=>{
    s.selected=k;s.wildChoice=ammo;
    assert.equal(s.canUseSkill(p,k),true,k+' disponible');
    assert.equal(s.valid(p,k,t.x,t.y),true,k+' objetivo válido');
    s.act(t.x,t.y);
  };
  return {s,p,enemies,act};
}

test('Frío consume munición, controla el movimiento y gasta el Enfriamiento con Proyectil glacial',()=>{
  const {s,p,enemies:[e],act}=world('frost',{glacialbolt:1});
  assert.equal(s.canUseSkill(p,'glacialbolt'),false);
  const movement=s.enemyMove(e),before=p.inventory.stone;
  act('frostshot',e,'throwStone');
  assert.equal(p.inventory.stone,before-1);
  assert.ok(e.hp<100);
  assert.ok(e.frostChill>0);
  assert.equal(s.enemyMove(e),Math.max(0,movement-1));
  const hp=e.hp;
  act('glacialbolt',e,'throwStone');
  assert.ok(e.hp<hp);
  assert.equal(e.frostChill,undefined);
  assert.equal(p.inventory.stone,before-2);
  assert.equal(s.canUseSkill(p,'glacialbolt'),false);
});

test('la Pistola es accesible y no acumula su bonificación de arrojadizas con Arco de hielo',()=>{
  const {s,p}=world('frost',{icebow:1});
  for(const cls of ['barbaro','arcanista','conjurador','aruspice','evocador','mistico','encantador']){
    assert.equal(s.weaponClassOK({...p,cls},3),true,cls);
  }
  assert.equal(WEAP[3][0],'Pistola');
  assert.equal(WEAP[3][1],1);
  assert.equal(WEAPON_FAMILY[3],3);
  const ranged={...p,weapon:3};
  const damage=s.ammoDamage(ranged,'throwStone'),range=s.ammoRange(ranged,'throwStone');
  assert.equal(s.ammoDamage({...ranged,frostBow:true},'throwStone'),damage);
  assert.equal(s.ammoRange({...ranged,frostBow:true},'throwStone'),range);
  assert.equal(s.ammoDamage({...p,frostBow:true},'throwStone'),s.ammoDamage(p,'throwStone')+1);
  assert.equal(s.ammoRange({...p,frostBow:true},'throwStone'),s.ammoRange(p,'throwStone')+1);
});

test('Electricidad encadena enemigos distintos, no alcanza enemigos lejanos y mejora con el rango',()=>{
  for(const level of [1,2]){
    const {enemies,act}=world('electric',{shockstrike:level});
    act('shockstrike',enemies[0]);
    assert.ok(enemies[0].hp<100);
    assert.ok(enemies[1].hp<100);
    assert.equal(enemies[2].hp<100,level===2);
    assert.equal(enemies[3].hp,100);
  }
});

test('Salvaje tiene ataque estándar cuerpo a cuerpo y dardo sin daño ni acción',()=>{
  const {s,p,enemies:[e,e2],act}=world('wild',{blowdart:1,poisonblade:1,intoxicate:1});
  assert.equal(s.valid(p,'venomslash',e2.x,e2.y),false);
  act('venomslash',e);
  assert.ok(e.hp<100);
  assert.ok(e.wildPoison?.p0?.count);
  const actions=p.actions,hp=e.hp;
  act('blowdart',e);
  assert.equal(p.actions,actions);
  assert.equal(e.hp,hp);
  assert.ok(e.wildDartPoison?.p0?.count);
  assert.equal(s.canUseSkill(p,'blowdart'),false);
});
