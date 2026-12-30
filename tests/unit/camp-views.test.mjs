import test from 'node:test';
import assert from 'node:assert/strict';
import { createCampView } from '../../js/ui/camp.mjs';
import { createCampShopView } from '../../js/ui/camp-shop.mjs';
import { createCampInventoryView } from '../../js/ui/camp-inventory.mjs';
import { createCampActions } from '../../js/systems/camp-actions.mjs';

function fixture() {
  const calls = [];
  const nodes = new Map();
  const controls = new Map();
  const $ = selector => {
    if (!nodes.has(selector)) nodes.set(selector, {
      innerHTML:'',style:{},append:el=>calls.push(['append',el.textContent]),
      insertAdjacentHTML:()=>{},querySelector:()=>null,
      querySelectorAll:selector=>controls.get(selector)||[]
    });
    return nodes.get(selector);
  };
  const button = (attribute,value) => {
    const control = {dataset:{[attribute.replace(/-([a-z])/g,(_,letter)=>letter.toUpperCase())]:value}};
    controls.set('[data-'+attribute+']',[control]);
    return control;
  };
  const first = {id:'p1',name:'Ada',inventory:{},gear:{relics:[]},tp:0,level:1};
  const game = {phase:'camp',stage:0,gold:20,party:[first],stock:{armor:[0],relic:[]},relicInventory:[],books:{strength:1}};
  let state = game;
  let tab = 'party';
  let message = '';
  const api = {
    $,getDocument:()=>({querySelectorAll:selector=>controls.get(selector)||[],querySelector:$,createElement:()=>({style:{}})}),
    getState:()=>state, refresh:()=>calls.push('refresh'),save:()=>calls.push('save'),esc:String,
    setTab:value=>{tab=value},getTab:()=>tab,getRelicMessage:()=>message,setRelicMessage:value=>{message=value},
    setMode:value=>calls.push(value),relabel:()=>calls.push('relabel'),campContext:()=>calls.push('context'),
    setup:()=>calls.push('setup'),newEncounter:()=>calls.push('encounter'),exportSave:()=>calls.push('export'),
    renderParty:()=>calls.push('party'),renderShop:()=>calls.push('shop'),renderProgression:key=>calls.push(key),
    MAPS:[{title:'A',intro:'Intro'},{title:'B',intro:'Intro'}],
    ITEMS:{bread:{name:'Pan',price:3,desc:'Alimento'}}, THROW_ITEMS:{}, AMMO_BAGS:{}, ARM:[{}],COSTS_55:[0],
    REL:{a:{icon:'x',name:'Amuleto',desc:'Ejemplo',price:4,store:true}},STORE_RELIC_KEYS:['a'],
    equipmentText:()=>'',startingAmmo:()=>0,log:message=>calls.push(message),
    talentOptions:()=>[],canTalent:()=>false,addRelic:(game,key)=>game.relicInventory.push({id:'relic-1',key}),
    BOOKS:{strength:{name:'Manual',icon:'x',desc:'Ejemplo'}},
    relicCap:()=>2,relicDefinition:()=>null,equippedRelicKeys:()=>[],
    relicRecord:id=>state.relicInventory.find(item=>item.id===id),
    equipRelic:(p,id)=>{p.gear.relics.push(id);return true},
    unequipRelic:(p,id)=>{p.gear.relics=p.gear.relics.filter(v=>v!==id);return true},
    bookResult:()=>'+1',addBook:p=>{state.books.strength--;p.read=true;return true},
    progressionClamp:()=>calls.push('clamp'),confirm:()=>true
  };
  api.actions = createCampActions(api);
  return {api,game,first,calls,button,replaceState:value=>{state=value}};
}

test('el refugio coordina las vistas, informacion y avance sin guardar por su cuenta',()=>{
  const f=fixture();
  const render=createCampView(f.api);
  render();
  assert.deepEqual(f.calls,['camp','party','relabel','context']);
  f.calls.length=0;
  f.api.$('#go').onclick();
  assert.deepEqual(f.calls,['encounter']);
  f.api.setTab('relics');
  f.calls.length=0;
  render();
  assert.deepEqual(f.calls,['camp','relics','relabel','context']);
});

test('la tienda consulta la partida vigente y guarda antes de refrescar',()=>{
  const f=fixture();
  const buy=f.button('buy','item,bread');
  const render=createCampShopView(f.api);
  render();
  const replacement=structuredClone(f.game);
  f.replaceState(replacement);
  buy.onclick();
  assert.deepEqual(f.game.party[0].inventory,{});
  assert.deepEqual(replacement.party[0].inventory,{bread:1});
  assert.equal(replacement.gold,17);
  assert.deepEqual(f.calls,['save','refresh']);
});

test('comprar reliquia y equiparla conserva la unidad en el inventario compartido',()=>{
  const f=fixture();
  const buy=f.button('progression-buy','a');
  createCampShopView(f.api)();
  buy.onclick();
  assert.equal(f.game.gold,16);
  assert.deepEqual(f.game.relicInventory,[{id:'relic-1',key:'a'}]);
  const equip=f.button('relic-add','relic-1');
  createCampInventoryView(f.api)('relics');
  equip.onclick();
  assert.deepEqual(f.first.gear.relics,['relic-1']);
  assert.deepEqual(f.game.relicInventory,[{id:'relic-1',key:'a'}]);
  assert.deepEqual(f.calls,['save','refresh','save','refresh']);
});

test('los libros respetan la confirmacion y actualizan antes de guardar',()=>{
  const f=fixture();
  const read=f.button('book-use','strength');
  const render=createCampInventoryView(f.api);
  f.api.confirm=()=>false;
  render('books');
  read.onclick();
  assert.equal(f.game.books.strength,1);
  assert.deepEqual(f.calls,[]);
  f.api.confirm=()=>true;
  read.onclick();
  assert.equal(f.game.books.strength,0);
  assert.equal(f.first.read,true);
  assert.deepEqual(f.calls,['clamp','save','refresh']);
});

test('retirar una reliquia conserva su unidad y guarda una sola vez',()=>{
  const f=fixture();
  const item={id:'relic-1',key:'a'};
  f.game.relicInventory.push(item);
  f.first.gear.relics.push(item.id);
  const remove=f.button('relic-remove',item.id);
  createCampInventoryView(f.api)('relics');
  remove.onclick();
  assert.deepEqual(f.first.gear.relics,[]);
  assert.deepEqual(f.game.relicInventory,[item]);
  assert.deepEqual(f.calls,['save','refresh']);
});

test('la eleccion de rasgo delega al sistema de progresion y guarda solo si se aplica',()=>{
  const f=fixture();
  f.game.traitChoicesGranted=0;
  f.game.traitChoices=[{level:3,options:['bonus']}];
  f.api.ATTR=['Fuerza'];
  f.api.TRAITS={bonus:{name:'Rasgo',attrs:{0:1}}};
  f.api.PLAYER_PROGRESSION_RULES={traitChoiceInterval:3};
  f.api.traitCounts=()=>({});
  f.api.traitSystem={
    traitTotalBonuses:()=>[0],
    chooseTraitOption:(game,index,key)=>{
      if (!game.traitChoices[index]?.options.includes(key)) return false;
      game.traitChoices.splice(index,1);
      return true;
    }
  };
  const button=f.button('trait-choice','0,bonus');
  createCampInventoryView(f.api)('traits');
  button.onclick();
  button.onclick();
  assert.deepEqual(f.game.traitChoices,[]);
  assert.deepEqual(f.calls,['save','refresh']);
});

test('en cooperativo «Comprar para» solo ofrece el héroe propio', () => {
  const f=fixture();
  f.game.party=[{...f.game.party[0],id:'p0',name:'Ada'},{...f.game.party[0],id:'p1',name:'Bruno'}];
  f.game.buyFor='p1';
  const options=()=>f.api.$('#campbody').innerHTML.match(/<select id="buyFor">.*?<\/select>/s)[0];
  createCampShopView(f.api)();
  assert.match(options(),/Ada[\s\S]*Bruno/);
  f.game.buyOnly='p1';
  createCampShopView(f.api)();
  assert.match(options(),/Bruno/);
  assert.doesNotMatch(options(),/Ada/);
});

test('la tienda no ofrece la bolsa de piedras aunque siga en el catálogo',()=>{
  const f=fixture();
  f.api.AMMO_BAGS={knife:{prices:[5],counts:[5,10],name:'Bolsa de cuchillos'},stone:{prices:[5],counts:[0,7],name:'Bolsa de piedras'}};
  createCampShopView(f.api)();
  const shop=f.api.$('#campbody').innerHTML;
  assert.match(shop,/data-bag="knife"/);
  assert.doesNotMatch(shop,/Bolsa de piedras|data-bag="stone"/);
});
