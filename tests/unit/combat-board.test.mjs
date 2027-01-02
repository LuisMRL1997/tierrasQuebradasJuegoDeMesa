import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {renderCombatTiles, bindCombatTiles} from '../../js/ui/combat-tiles.mjs';
import {markSeparation, markCone, markSanctuary, markFlares} from '../../js/ui/combat-overlays.mjs';
import {bindTargetConfirmation} from '../../js/ui/battle-targets.mjs';

function fixture() {
  const hero = {id:'p1',cls:'barbaro',name:'Ada <&>',hp:10,x:0,y:0};
  const enemy = {id:'e1',name:'Vigía',hp:4,x:2,y:1,fury:true,range:3};
  const pet = {id:'f1',name:'Herbal',hp:2,x:3,y:2,herbal:true};
  const units = [hero,enemy,pet];
  const api = {
    at:(x,y)=>units.find(t=>t.x===x&&t.y===y),
    valid:(p,k,x,y)=>k==='move'?x===1&&y===0:x===2&&y===1,
    wall:(x,y)=>x===9&&y===9,
    face29:t=>t, C:{barbaro:{color:'#123'}}, border50:()=>';border:0',
    portrait:()=>'<img>', icon50:()=> 'E',
    painCount:t=>t===enemy?2:0,
    clawCount:t=>t===enemy?3:0,
    greatClawCount:t=>t===enemy?1:0,
    herbalBreaksAt:()=>true,
    esc:t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;'),
    detail50:()=> ' · detalle', attack57:()=>5
  };
  return {hero,enemy,pet,units,api};
}

test('la proyección de las cien casillas coincide byte a byte con develop', () => {
  const {hero,units,api} = fixture();
  const before = structuredClone(units);
  const hashes = {
    move:'4f060bc3e8602470457e81aa5c79d51ff4a042a5395dbab31b011c8da179ce33',
    hit:'0b62aabcd7b346b64bd1579fd926317c2b32146fa77160787e5bc62909f80353',
    bird:'ac1d762c4122dc7ecadea917cc381db431af84fabef4dd609f6ff9384abd4f4a'
  };
  for (const [skill,hash] of Object.entries(hashes)) {
    const html = renderCombatTiles(hero,skill,api);
    assert.equal((html.match(/<button class="tile /g)||[]).length,100);
    assert.equal(createHash('sha256').update(html).digest('hex'),hash);
  }
  assert.deepEqual(units,before);
});

test('la vista solicita la validez de cada coordenada al motor', () => {
  const {hero,api} = fixture();
  const calls = [];
  api.valid = (...args) => {calls.push(args); return false;};
  renderCombatTiles(hero,'hit',api);
  assert.equal(calls.length,100);
  assert.deepEqual(calls[0],[hero,'hit',0,0]);
  assert.deepEqual(calls[99],[hero,'hit',9,9]);
});

function tile(x,y,marked=false) {
  return {dataset:{x:String(x),y:String(y)},style:{},title:'',
    matches:()=>marked};
}

test('los botones remiten coordenadas numéricas al motor', () => {
  const b = tile(2,7);
  const calls = [];
  let action = (...args)=>calls.push(args);
  bindCombatTiles({querySelectorAll:()=>[b]},(...args)=>action(...args));
  action = (...args)=>calls.push(['vigente',...args]);
  b.onclick();
  assert.deepEqual(calls,[['vigente',2,7]]);
});

test('el salto muestra el destino y el hover sin resolver el ataque', () => {
  const {hero,enemy,api} = fixture();
  const from = tile(2,1), to = tile(4,4);
  const document = {querySelector:s=>s.includes('2')?from:to};
  markSeparation({document,p:hero,selected:'separate',enemies:[enemy],valid:()=>true,separationLanding:()=>({x:4,y:4})});
  assert.match(from.title,/Aterrizaje \(5, 5\)/);
  assert.match(to.title,/Vigía/);
  from.onmouseenter();
  assert.equal(to.style.outline,'3px solid #ffc466');
  from.onmouseleave();
  assert.equal(to.style.outline,'');
});

test('el cono resalta solamente los enemigos que decide el motor', () => {
  const {hero,enemy,api} = fixture();
  const a=tile(2,1), b=tile(0,0);
  markCone({document:{querySelectorAll:()=>[a,b]},p:hero,valid:(p,k,x)=>x===2,coneEnemies:()=>[enemy],at:api.at});
  a.onmouseenter();
  assert.equal(a.style.outline,'3px solid #ffc466');
  assert.equal(b.style.outline,undefined);
  a.onmouseleave();
  assert.equal(a.style.outline,'');
});

test('las marcas de terreno respetan el resultado y los estados del motor', () => {
  const a=tile(0,0), b=tile(1,1);
  const document={querySelectorAll:()=>[a,b]};
  markSanctuary({document,at:x=>x===0?{growth31:{a:1}}:null,zone31:q=>q.x===0?2:0});
  assert.match(a.title,/Santuario \+2.*Cristalización forzada/);
  assert.equal(b.title,'');
  markFlares({document,flares:[{x:0,y:0,radius:0,reach:2}],distance:(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y))});
  assert.match(a.title,/Bengala · alcance \+2/);
  assert.equal(b.title,'');
});

test('confirmar ejecuta el evento original; cancelar solo refresca', () => {
  const {hero,enemy,api} = fixture();
  const yes=tile(2,1), no=tile(8,8), marked=tile(1,1,true);
  const calls=[];
  for(const b of [yes,no,marked]) b.onclick=function(ev){calls.push([this,ev]);};
  let confirmation;
  bindTargetConfirmation({board:{children:[yes,no,marked]},p:hero,skill:['Golpe','',0,1,'Texto'],
    currentSkill:'hit',valid:api.valid,at:api.at,
    showInlineConfirm:options=>{confirmation=options;},
    refresh:()=>calls.push('refresh'),cancel:()=>calls.push('cancel'),run:(name,fn)=>{calls.push(name);fn();}});
  yes.onclick('click');
  assert.deepEqual(calls,[]);
  assert.match(confirmation.copy,/Vigía · 4 PS/);
  confirmation.onCancel();
  assert.deepEqual(calls,['refresh']);
  yes.onclick('again');
  confirmation.onConfirm();
  assert.deepEqual(calls,['refresh','Golpe',[yes,'again']]);
  no.onclick('invalid');
  assert.equal(calls.at(-1),'cancel');
  marked.onclick('marked');
  assert.equal(confirmation.tile,marked);
  assert.match(confirmation.copy,/Casilla 2, 2/);
});

test('el ataque contextual ejecuta la acción original sin abrir una confirmación', () => {
  const { hero, api } = fixture();
  const enemy = tile(2, 1, true);
  enemy.dataset.attack = 'hit';
  const calls = [];
  enemy.onclick = () => calls.push('act');
  bindTargetConfirmation({
    board: { children: [enemy] }, p: hero, skill: ['Mover'], currentSkill: 'move',
    valid: api.valid, at: api.at, skillDef: () => ['Golpe'],
    showInlineConfirm: () => assert.fail('confirmación redundante'),
    run: (name, act, action) => { calls.push([name, action]); act(); }
  });
  enemy.onclick();
  assert.deepEqual(calls, [['Golpe', 'hit'], 'act']);
});

test('un toque contextual sigue la confirmación configurada sin afectar al ratón', () => {
  const { hero, api } = fixture();
  for (const confirm of [true, false]) {
    const enemy = tile(2, 1, true);
    enemy.dataset.attack = 'hit';
    let result = 0;
    let pending;
    enemy.onclick = () => result++;
    bindTargetConfirmation({
      board: { children: [enemy] }, p: hero, skill: ['Mover'], currentSkill: 'move',
      valid: api.valid, at: api.at, skillDef: () => ['Golpe'],
      showInlineConfirm: options => { if (confirm) pending = options; else options.onConfirm(); },
      run: (_name, act) => act()
    });
    enemy.onclick({ pointerType: 'touch' });
    assert.equal(result, confirm ? 0 : 1);
    pending?.onConfirm();
    enemy.onclick({ pointerType: 'mouse' });
    assert.equal(result, 2);
  }
});

test('una casilla inválida cancela un movimiento pendiente sin ejecutarlo', () => {
  const { hero, api } = fixture();
  const destination = tile(1, 0);
  const invalid = tile(8, 8);
  let pending;
  let cancelled = 0;
  const board = {
    children: [destination, invalid],
    querySelector: selector => selector === '.is-pending-target' ? pending?.tile : null
  };
  destination.onclick = () => assert.fail('se ejecutó un movimiento no confirmado');
  bindTargetConfirmation({
    board, p: hero, skill: ['Mover'], currentSkill: 'move', valid: api.valid, at: api.at,
    showInlineConfirm: options => { pending = options; },
    cancel: () => { cancelled++; pending = undefined; },
    run: () => assert.fail('se ejecutó un movimiento no confirmado')
  });
  invalid.onclick();
  assert.equal(cancelled, 0);
  destination.onclick();
  assert.equal(pending.tile, destination);
  invalid.onclick();
  assert.equal(cancelled, 1);
  assert.equal(pending, undefined);
});

test('los dispositivos conservan área, centro y cargas en sus marcas visuales', async () => {
  const {markDevices,markEnemyHazards} = await import('../../js/ui/combat-overlays.mjs');
  const a=tile(0,0),b=tile(1,1);
  a.html=[];b.html=[];
  for(const t of [a,b]) t.insertAdjacentHTML=(where,html)=>t.html.push(html);
  const state={party:[{id:'p',name:'Ada'}],grenades34:[{x:0,y:0,radius:1,power:4,owner:'p'}],mines32:[{x:1,y:1,k:'mine',power:3}]};
  const document={querySelectorAll:()=>[a,b],querySelector:()=>b};
  markDevices({document,state,t:null,distance:(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y)),center34:g=>g,S:{mine:['Mina']},cap35:()=>3});
  assert.match(a.title,/Granada de Ada · 4 de daño/);
  assert.match(a.html[0],/💣1/);
  assert.match(b.title,/Mina · 3 de daño/);
  assert.equal(b.html.length,1);
  markEnemyHazards({document,state,foes62:()=>[{name:'Vigía',ai62:{zone:{x:1,y:1,wind:true}}}],alive:()=>true});
  assert.equal(b.title,'Vórtice · Vigía');
  assert.match(b.html.at(-1),/Vórtice/);
});

test('quemaduras, vórtices y géiseres se marcan sin tocar el estado', async () => {
  const {markBurns,markAir,markGeysers} = await import('../../js/ui/combat-markers.mjs');
  const a=tile(0,0);
  const chips=[];
  a.querySelector=()=>({appendChild:chip=>chips.push(chip)});
  const document={querySelector:s=>s.includes('data-x="0"')&&s.includes('data-y="0"')?a:null,createElement:()=>({})};
  const state={enemies:[{x:0,y:0,airDaze:1}],airZones:[{x:0,y:0}],geysers:[{x:0,y:0}]};
  const before=structuredClone(state);
  markBurns({document,state,alive:()=>true,pendingBurn:()=>3});
  markAir({document,state,alive:()=>true});
  markGeysers({document,state});
  assert.equal(chips[0].textContent,'🔥3');
  assert.match(a.title,/Quemaduras: 3.*Vórtice \(centro\).*Atontamiento: −1.*Géiser pendiente/);
  assert.deepEqual(state,before);
});

test('los estados de las escuelas conservan etiquetas, cargas y colocación', async () => {
  const {markWild,markNormality,markDistortion,markEther,markArcane,markChallenge} = await import('../../js/ui/combat-markers.mjs');
  const cell=tile(2,1);
  const chips=[];
  cell.querySelector=()=>({append:chip=>chips.push(chip)});
  cell.append=chip=>chips.push(chip);
  const document={querySelector:()=>cell,createElement:()=>({style:{}})};
  const enemy={id:'e1',x:2,y:1,name:'Vigía',hp:4,armor:2,armorDur:3,wildParasite:true,maxFV:5,normMark:{p:1},distProgress:{p:1},evShield:{prot:2,dur:3},evMist:1,acSheep:true,disarmed26:true,baChallenge:{turns:2}};
  const state={party:[],fam:[],enemies:[enemy]};
  const p={id:'p1',name:'Ada'};
  const before=structuredClone(state);
  const alive=()=>true;
  markWild({document,state,alive,wildPoisonTotal:()=>2,wildNeuroTotal:()=>1});
  assert.equal(chips.at(-1).textContent,'V2 N1 P');
  markNormality({document,state,alive,normFV:()=>3,normMax:(e,k)=>k==='normNull'?1:0});
  assert.equal(chips.at(-1).textContent,'Sin magia · Inhibición');
  markDistortion({document,allUnits:()=>[enemy],distCount:()=>3});
  assert.equal(chips.at(-1).textContent,'☣ 3/5 +2↻');
  markEther({document,state,p,selected:'hit',at:()=>enemy,alive,evCorpse:()=>null,evImmobile:()=>false,vineBound:()=>false});
  assert.equal(chips.at(-1).textContent,'Escudo 2/3 · Niebla ×1');
  markArcane({document,state,p,alive,acNum:()=>2});
  assert.equal(chips.at(-1).textContent,'Proyectiles ×2 · Oveja');
  markChallenge({document,state,alive,challenged:()=>p});
  assert.match(cell.title,/Desarmado · Provocado por Ada \(2\)/);
  assert.deepEqual(state,before);
});

test('la resurrección muestra cadáveres elegibles sin convertirlos en unidades vivas', async () => {
  const {markEther} = await import('../../js/ui/combat-markers.mjs');
  const cell=tile(2,1), chips=[];
  cell.append=chip=>chips.push(chip);
  const dead={name:'Vigía',x:2,y:1,hp:0};
  const state={party:[],fam:[],enemies:[dead]};
  const document={querySelector:()=>cell,createElement:()=>({style:{}})};
  markEther({document,state,p:{},selected:'evrevive',at:()=>null,alive:()=>false,evCorpse:()=>dead,evImmobile:()=>false,vineBound:()=>false});
  assert.equal(chips[0].textContent,'☠');
  assert.match(cell.title,/Cadáver de Vigía/);
  assert.equal(dead.hp,0);
});

test('la tarjeta de confirmación marca el objetivo y limpia al cancelar o confirmar', async () => {
  const {createInlineConfirmation} = await import('../../js/ui/battle-targets.mjs');
  const cell=tile(1,1);
  const marks=new Set();
  cell.classList={add:k=>marks.add(k),remove:k=>marks.delete(k)};
  const board={querySelectorAll:()=>marks.has('is-pending-target')?[cell]:[]};
  const panels=new Map();
  let active;
  const root={querySelector:s=>s==='#battleConfirm'?active:null};
  const center={prepend:card=>{active=card;}};
  const document={createElement:()=>({
    setAttribute(){},
    querySelector:s=>{
      if(!panels.has(s))panels.set(s,{});
      return panels.get(s);
    },
    remove(){active=null;}
  })};
  const show=createInlineConfirmation({root,board,center,document});
  const calls=[];
  const opts={title:'Mover',copy:'Ada → Casilla 2, 2',tile:cell,onCancel:()=>calls.push('cancel'),onConfirm:()=>calls.push('confirm')};
  show(opts);
  assert.equal(marks.has('is-pending-target'),true);
  assert.equal(panels.get('.bp-confirm-card__copy').textContent,opts.copy);
  panels.get('[data-confirm-cancel]').onclick();
  assert.equal(marks.size,0);
  assert.equal(active,null);
  show(opts);
  panels.get('[data-confirm-ok]').onclick();
  assert.deepEqual(calls,['cancel','confirm']);
  assert.equal(marks.size,0);
});

test('la confirmación táctil usa la previsión del ataque contextual y no ejecuta hasta aceptar', () => {
  const { hero, api } = fixture();
  const target = tile(2, 1, true);
  target.dataset.attack = 'hit';
  const calls = [];
  let confirmation;
  target.onclick = () => calls.push('acción');
  bindTargetConfirmation({
    board: { children: [target] }, p: hero, skill: ['Mover'], currentSkill: 'move',
    valid: api.valid, at: api.at, skillDef: () => ['Golpe', 'enemy', 1, 0, 'Ataque básico'],
    previewTile: (key, x, y) => {
      calls.push([key, x, y]);
      return { baseDamage: 3 };
    },
    showInlineConfirm: options => { confirmation = options; },
    refresh: () => calls.push('cancelar'),
    run: (_name, execute) => execute()
  });
  target.onclick({ pointerType: 'touch' });
  assert.deepEqual(calls, [['hit', 2, 1]]);
  assert.match(confirmation.copy, /Daño base: 3 PS \(antes de modificadores\)/);
  confirmation.onCancel();
  assert.deepEqual(calls, [['hit', 2, 1], 'cancelar']);
  target.onclick({ pointerType: 'mouse' });
  assert.deepEqual(calls, [['hit', 2, 1], 'cancelar', 'acción']);
});

test('la confirmación muestra el camino, destino, área o curación solo cuando la consulta los conoce', () => {
  const { hero, api } = fixture();
  const target = tile(2, 1, true);
  const cases = [
    ['move', { path: [{x: 1, y: 0}, {x: 2, y: 1}] }, /2 pasos/],
    ['separate', { destination: {x: 0, y: 2} }, /Destino: 1, 3/],
    ['shout', { area: [{id: 'e1'}, {id: 'e2'}] }, /2 objetivos previstos/],
    ['heal', { healing: 0 }, /Curación estimada: 0 PS/],
    ['unknown', {}, null]
  ];
  for (const [key, result, expected] of cases) {
    let confirmation;
    target.onclick = () => assert.fail('la previsión no ejecuta la orden');
    bindTargetConfirmation({
      board: { children: [target] }, p: hero, skill: ['Técnica', 'area', 3, 1],
      currentSkill: key, valid: api.valid, at: api.at,
      previewTile: () => result, showInlineConfirm: options => { confirmation = options; },
      run: () => assert.fail('la previsión no ejecuta la orden')
    });
    target.onclick({ pointerType: 'touch' });
    if (expected) assert.match(confirmation.copy, expected);
    else assert.doesNotMatch(confirmation.copy, /Daño base|Curación estimada|Destino|pasos|objetivos previstos/);
  }
});
