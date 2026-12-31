import test from 'node:test';
import assert from 'node:assert/strict';
import {renderManual} from '../../js/ui/manual.mjs';
import {renderUnitCard} from '../../js/ui/unit-card.mjs';
import {renderEnemyDetail,renderEnemyRoster,renderInitiative} from '../../js/ui/combat-info.mjs';
import {renderEnemyStatusPanel,renderEchoStatus,renderEarthStatus,renderDistortionStatus,renderArcaneStatus} from '../../js/ui/combat-panels.mjs';

const esc = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const alive = p => !!p && p.hp > 0;
const zero = () => 0;

test('el manual conserva todos los capítulos, su orden y la acción de volver', () => {
  const app = {}, button = {};
  let closed = 0;
  const heading = {
    insertAdjacentHTML(where, html) {
      assert.equal(where, 'afterend');
      app.innerHTML = app.innerHTML.replace('</h1>', '</h1>'+html);
    }
  };
  renderManual({
    $: selector => selector === '#app' ? app : button,
    document: {querySelector: () => heading},
    S: {link: [0,0,0,0,'Vínculo vigente'], imitate: [0,0,0,0,'Imitación vigente']},
    ATTR: ['Fuerza'], ADESC: ['Descripción vigente'],
    close: () => { closed++; }
  });
  const chapters = ['Teurgos enemigos','Acciones físicas','Atributos · 0.60.3',
    'Auras del bárbaro','Aura · Bárbaros','Senda espectral','Fuerza y alcance',
    'Místico · Eco','Afinidades','Arcano.','Tempestad.','Disformidad.','Refugio.',
    'Combate.','Voluntad.','Progresión.','Daño y defensa.','Guardado.'];
  let previous = -1;
  for (const chapter of chapters) {
    const index = app.innerHTML.indexOf(chapter, previous + 1);
    assert.ok(index > previous, chapter);
    previous = index;
  }
  assert.match(app.innerHTML, /Vínculo vigente Imitación vigente/);
  assert.match(app.innerHTML, /Descripción vigente/);
  button.onclick();
  assert.equal(closed, 1);
});

function cardFixture(cls) {
  const p = {id:'p', name:'<Luis>', cls, level:2, hp:5, fv:2, actions:1, saves:1};
  const getStats = () => ({hp:10,fv:4,move:3,hpRegen:1,saves:2,critEvery:5,dur:2});
  const api = {
    state:{phase:'battle',round:1,stage:0,party:[p],enemies:[]},
    C:{[cls]:{name:cls,color:'red'}}, ATTR:['Fuerza'], S:{},
    enchants32:{}, partyAuraKeys:[], getStats,alive,esc,portrait:()=> 'retrato',
    herbalMaintenanceBadge:()=>'',conjMaintenanceBadge:()=>'',effectBadges:()=>'<span>efectos</span>',
    evMastery:()=>2, evNumb:()=>3, evDebt:()=>1,
    acVisionRange:()=>2,acRawMove:()=>3,acStarCount:()=>3,acFade:()=>2,
    ...Object.fromEntries(['masteryHeal','burnText','chaosCount','chaosChance','rank','talRank','rawFlesh',
      'sacrificeBonus','sacrificeAbilityPower','symbiosis','swap29','echoRank','adapted','freePath','battlePresence','partyAura',
      'iraRank','radius26','protect26','acR','rate35','scale41','cap45','boost44','hook38','combatRank',
      'focusLimit','comboReady'].map(key=>[key,zero]))
  };
  return {p,api};
}

test('la ficha conserva barras, estado activo, escape y estados acumulados sin modificar la partida', () => {
  const {p,api} = cardFixture('evocador');
  p.evPath = {bonus:1};
  p.venom63 = {n:2,left:3};
  const before = structuredClone(api.state);
  const html = renderUnitCard(p,true,api);
  assert.match(html,/class="unit active /);
  assert.match(html,/&lt;Luis&gt;/);
  assert.match(html,/Salud 5\/10/);
  const indicators = ['efectos','Maestría: +2 Resonancia','Entumecimiento 3/5','Congelado','Espectral','Veneno · 2 PS × 3'];
  for (let i=1;i<indicators.length;i++) {
    assert.ok(html.indexOf(indicators[i]) > html.indexOf(indicators[i-1]), indicators[i]);
  }
  assert.deepEqual(api.state,before);
});

test('la ficha conserva alcance arcano, clase muerta y estados particulares', () => {
  const {p,api} = cardFixture('arcanista');
  p.hp = 0;
  p.acLockState = {count:2,target:'e'};
  const html = renderUnitCard(p,false,api);
  assert.match(html,/class="unit  dead"/);
  assert.match(html,/Alc\. 2/);
  assert.match(html,/Maestría: \+3 daño directo individual/);
  assert.match(html,/Desvanecimiento ×2/);
  for (const cls of ['barbaro','encantador','aruspice','conjurador','mistico']) {
    const f = cardFixture(cls);
    assert.match(renderUnitCard(f.p,false,f.api),/Salud 5\/10/);
  }
});

test('la ficha del Teurgo muestra el Poder del sacrificio consultado al motor',()=>{
  const {p,api}=cardFixture('aruspice');
  api.sacrificeAbilityPower=()=>3;
  assert.match(renderUnitCard(p,false,api),/Poder del sacrificio \+3/);
  const other=cardFixture('barbaro');
  assert.doesNotMatch(renderUnitCard(other.p,false,other.api),/Poder del sacrificio/);
});

test('iniciativa omite muertos y conserva orden, marcador actual y nombres escapados', () => {
  const p = {id:'p',name:'<aliado>',hp:3};
  const e = {id:'e',name:'enemigo',hp:2};
  const d = {id:'d',name:'muerto',hp:0};
  const state = {party:[p],enemies:[e,d],timeline51:[{id:'p',ag:9},{id:'d',ag:8},{id:'e',ag:7}]};
  const html = renderInitiative({state,current:()=>e,alive,esc});
  assert.match(html,/done51.*✓ &lt;aliado&gt;/);
  assert.match(html,/foe51 now51.*▶ enemigo/);
  assert.doesNotMatch(html,/muerto/);
  assert.equal(renderInitiative({state:{},current:()=>e,alive,esc}),'');
});

test('el listado de enemigos consulta estadísticas actuales y muestra invocaciones y repertorio', () => {
  const e = {name:'<centinela>',hp:3,max:5,x:1,y:2,agility:4,archetype:'guard',
    enemyClass:'barbaro',ai62:{skills:['hit'],spent:['hit'],rank:1,talent:'Talento'}};
  const minion = {name:'Torreta',hp:1,stationary62:true,device62:{ammo:2},x:0,y:0};
  const state = {enemies:[e,minion,{...e,hp:0,name:'muerto'}]};
  const api = {state,alive,esc,types50:{guard:['','Guardia']},colors50:{conjurador:'green',barbaro:'red'},
    icon50:()=>'*',attack57:()=>2,enemyRange:()=>3,enemyMove:()=>4,enemyBudget33:()=>2,
    aura57:zero,S:{hit:['Golpe']}};
  const before = structuredClone(state);
  const html = renderEnemyRoster(api);
  assert.match(html,/&lt;centinela&gt;/);
  assert.match(html,/Casilla 2, 3/);
  assert.match(html,/PS 3\/5/);
  assert.match(html,/Golpe \(usada\) · Talento 1/);
  assert.match(html,/Torreta.*Acciones 0.*Munición 2/);
  assert.doesNotMatch(html,/muerto/);
  assert.equal(renderEnemyDetail(e,api),' · Guardia · movimiento 4 · Agilidad 4');
  assert.deepEqual(state,before);
  e.hp=1;
  assert.match(renderEnemyRoster(api),/PS 1\/5/);
});

test('los paneles muestran estados visibles sin mutaciones ni HTML en el texto del vínculo', () => {
  const p = {name:'<aliado>',hp:5,flare44:{reach:2,left:1}};
  const e = {name:'<enemigo>',hp:2,critEvery44:3,progress44:1,heavy44:true,inhibit44:1};
  const state = {party:[p],enemies:[e]};
  const before = structuredClone(state);
  const side = {prepend:node=>{side.node=node}};
  const status = {append:node=>{status.node=node}};
  const document = {querySelector:s=>s==='.right'?side:status,createElement:()=>({style:{}})};
  renderEnemyStatusPanel({document,state,alive,esc,enemyBudget33:()=>2,enemyMove:()=>4});
  assert.match(side.node.innerHTML,/&lt;aliado&gt; · Bengala \+2/);
  assert.match(side.node.innerHTML,/&lt;enemigo&gt; · 2 acción\(es\) · 4 casillas · Crítico 1\/3 · Inhibición 1/);
  renderEchoStatus(p,{document,ecoSource:()=>e,C:{mistico:{color:'red'}},effectiveAttr:()=>6,
    wisdomFree:()=>2,ecoRanks:()=>({hit:1}),S:{hit:['Golpe']},hasTalent:()=>false});
  assert.match(status.node.textContent,/Vínculo con <enemigo>.*Golpe 1/);
  assert.equal(status.node.innerHTML,undefined);
  assert.deepEqual(state,before);
});

test('Tierra y Disformidad muestran los valores consultados sin cambiar criaturas', () => {
  const bear = {earthFort:2};
  const p = {earthFort:1,earthRetReady:true};
  const demon = {name:'<demonio>',hp:1,max:3,dmg:2,icon:'*',distBuff:true};
  const before = structuredClone({p,bear,demon});
  const right = {insertBefore(node){this.node=node}};
  const document = {createElement:()=>({})};
  renderEarthStatus(p,{$:()=>right,document,earthBear:()=>bear,earthGuard:()=>2,
    earthBearReduction:()=>3,earthRank:()=>1});
  assert.match(right.node.innerHTML,/Reducción de Tierra: 2.*Oso: reducción 3.*Represalia preparada/);
  renderDistortionStatus(p,{document,right,distExtra:()=>[demon],esc});
  assert.match(right.node.innerHTML,/&lt;demonio&gt; · 1\/3 PS · 2 daño.*Mutación temporal/);
  assert.deepEqual({p,bear,demon},before);
});

test('el panel arcano muestra la nueva Maestría y solo bloquea por ceguera', () => {
  const p = {acStars:2};
  const button = {};
  const actions = [{dataset:{skill:'rest'}},{dataset:{skill:'hit'}}];
  const right = {prepend(node){this.node=node}};
  const document = {createElement:()=>({}),querySelectorAll:()=>actions};
  let discarded=0;
  renderArcaneStatus(p,{$:()=>button,document,right,acStarCount:()=>2,
    acStarRange:()=>4,acFade:()=>1,acStarReady:()=>true,acBlind:()=>false,discard:()=>{discarded++}});
  assert.match(right.node.innerHTML,/Primer ataque de habilidad individual: \+2 daño directo/);
  assert.doesNotMatch(right.node.innerHTML,/Descartar estrellas restantes/);
  assert.ok(actions.every(a=>!a.disabled));
  assert.equal(p.acStars,2);
  assert.equal(discarded,0);
  actions.forEach(a=>{a.disabled=false});
  renderArcaneStatus(p,{$:()=>null,document,right,acStarCount:()=>0,
    acStarRange:()=>0,acFade:()=>5,acStarReady:()=>false,acBlind:()=>true,discard:()=>{}});
  assert.match(right.node.innerHTML,/Sin sentidos/);
  assert.equal(actions[0].disabled,false);
  assert.equal(actions[1].disabled,true);
});
