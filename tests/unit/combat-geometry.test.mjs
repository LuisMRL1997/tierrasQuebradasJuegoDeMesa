import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createBoardQueries, findReachable, findZoneReach, findAttachedRoutes
} from '../../js/systems/combat-geometry.mjs';

function fixture() {
  const hero = {id:'p0',x:0,y:0,hp:10};
  const enemy = {id:'e0',x:1,y:0,hp:10};
  const buried = {id:'e1',x:2,y:2,hp:10,burrow:true};
  const corpse = {id:'e2',x:2,y:0,hp:0};
  let state = {party:[hero],enemies:[enemy,buried,corpse],fam:[],
    walls:[{x:0,y:1}],order:['p0'],active:0};
  const board = createBoardQueries(()=>state);
  const api = {...board,havens31:()=>[],zoneReach31:()=>[],zone31:()=>false};
  return {hero,enemy,buried,corpse,board,api,get state(){return state},
    replace:next=>{state=next}};
}

test('la ocupación y el actor consultan la campaña vigente y omiten muertos y enterrados', () => {
  const f=fixture();
  assert.equal(f.board.current(),f.hero);
  assert.deepEqual(f.board.allUnits(),[f.hero,f.enemy]);
  assert.equal(f.board.at(1,0),f.enemy);
  assert.equal(f.board.free(2,2),true);
  assert.equal(f.board.free(2,0),true);
  assert.equal(f.board.free(0,1),false);
  assert.equal(f.board.free(-1,1),false);
  const replacement={id:'p1',x:9,y:9,hp:2};
  f.replace({...f.state,party:[replacement],order:['p1'],enemies:[],walls:[]});
  assert.equal(f.board.current(),replacement);
  assert.equal(f.board.at(0,0),undefined);
  assert.equal(f.board.free(9,9),false);
});

test('la expansión de movimiento conserva orden diagonal, distancia y bloqueos', () => {
  const {hero,api}=fixture();
  assert.deepEqual(findReachable(api,hero,0),[]);
  assert.deepEqual(findReachable(api,hero,1),[{x:1,y:1,d:1}]);
  assert.deepEqual(findReachable(api,hero,2),[
    {x:1,y:1,d:1},{x:0,y:2,d:2},{x:1,y:2,d:2},
    {x:2,y:0,d:2},{x:2,y:1,d:2},{x:2,y:2,d:2}
  ]);
});

test('los enemigos delegan el movimiento con santuarios, los héroes no', () => {
  const {hero,enemy,api}=fixture();
  const calls=[];
  api.havens31=()=>[{}];
  api.zoneReach31=(...args)=>{calls.push(args);return ['zona']};
  assert.deepEqual(findReachable(api,enemy,2),['zona']);
  assert.deepEqual(calls,[[enemy,2]]);
  assert.notDeepEqual(findReachable(api,hero,2),['zona']);
});

test('la entrada a una zona consume alcance extra sin inflar la distancia física', () => {
  const {hero,api}=fixture();
  api.zone31=cell=>cell.x===1;
  assert.deepEqual(findZoneReach(api,hero,1),[]);
  assert.deepEqual(findZoneReach(api,hero,2),[{x:1,y:1,d:1}]);
  assert.ok(findZoneReach(api,hero,3).some(cell=>cell.x===2&&cell.y===2&&cell.d===2));
});

test('las rutas enlazadas registran cada paso y respetan cercanía si no arrastran', () => {
  const {hero,enemy,api}=fixture();
  const attached=findAttachedRoutes(api,hero,2,enemy,false);
  assert.ok(attached.every(cell=>api.distance(cell,enemy)===1));
  assert.ok(attached.some(cell=>cell.x===2&&cell.y===1&&cell.path.length===2));
  assert.ok(findAttachedRoutes(api,hero,2,enemy,true).some(cell=>cell.x===2&&cell.y===2));
});
