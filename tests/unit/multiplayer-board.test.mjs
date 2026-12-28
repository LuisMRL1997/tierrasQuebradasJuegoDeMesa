import test from 'node:test';
import assert from 'node:assert/strict';
import {isMyTurn,availableTargets,createOnlineBoard} from '../../js/ui/multiplayer-board.mjs';

const fixture=()=>({
  memberId:'member-1',connection:'live',busy:false,pending:false,
  snapshot:{status:'active',seq:7,actorId:'p0',assignments:{p0:'member-1',p1:'member-2'},
    game:{phase:'battle',stage:0,party:[{id:'p0',cls:'barbaro',name:'<Ada>',x:1,y:2,hp:7}],
      enemies:[{id:'e0',name:'Acechador',x:3,y:4,hp:5}],fam:[],walls:[{x:0,y:0}]}}
});
test('solo los objetivos confirmados para la revisión y el héroe vigentes se habilitan',()=>{
  const v=fixture(),selection={seq:7,actorId:'p0',targets:[{x:3,y:4}]};
  assert.equal(isMyTurn(v),true);
  assert.deepEqual(availableTargets(v,selection),selection.targets);
  for(const changes of [{connection:'reconnecting'},{busy:true},{pending:true},{memberId:'member-2'}])
    assert.deepEqual(availableTargets({...v,...changes},selection),[]);
  assert.deepEqual(availableTargets({...v,snapshot:{...v.snapshot,seq:8}},selection),[]);
  assert.deepEqual(availableTargets({...v,snapshot:{...v.snapshot,actorId:'p1'}},selection),[]);
});
test('el tablero proyecta posiciones, paredes y destinos en coordenadas 0..9 sin recalcular reglas',()=>{
  const node=()=>({dataset:{},children:[],style:{},attributes:{},setAttribute(k,v){this.attributes[k]=v;},
    append(...items){this.children.push(...items);},replaceChildren(...items){this.children=items;}});
  const root=node(),clicks=[];
  const board=createOnlineBoard({createElement:node},root,cell=>clicks.push(cell));
  const {snapshot}=fixture();
  board.show(snapshot,[{x:3,y:4}],'hit',{x:3,y:4});
  assert.equal(root.children.length,100);
  assert.match(root.children[0].className,/wall/);
  const own=root.children[21],target=root.children[43];
  assert.match(own.attributes['aria-label'],/<Ada>/);
  assert.match(own.className,/current/);
  assert.equal(own.disabled,true);
  assert.match(target.className,/legal-target chosen/);
  assert.equal(target.disabled,false);
  assert.equal(root.children.filter(cell=>!cell.disabled).length,1);
  target.onclick();
  assert.deepEqual(clicks,[{x:3,y:4}]);
  board.show(snapshot,[],'hit',null);
  assert.equal(root.children.every(cell=>cell.disabled),true);
});
