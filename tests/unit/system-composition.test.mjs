import test from 'node:test';
import assert from 'node:assert/strict';
import {createClassSystems} from '../../js/systems/combat-class-composition.mjs';
import {createCombatPipelines} from '../../js/systems/combat-pipeline-composition.mjs';
import {createCombatSupportSystems} from '../../js/systems/combat-support-composition.mjs';
import {createSessionState, createSessionContexts} from '../../js/systems/session-state.mjs';
import {createCharacterPresentation} from '../../js/ui/character-view-composition.mjs';
import {createCampPresentation} from '../../js/ui/camp-view-composition.mjs';
import {createCampActions} from '../../js/systems/camp-actions.mjs';

test('las tuberías se componen sin leer el contexto incompleto y no comparten atribución de reliquias', () => {
  const create = () => {
    const context = new Proxy({}, {
      get() { throw new Error('lectura anticipada'); }
    });
    const noop = () => {};
    return createCombatPipelines(context, createClassSystems(context), {}, {
      canUseSkill:noop, valid:noop, spend:noop, advancedAct:noop, act:noop
    });
  };
  const first = create();
  const second = create();
  first.relicCombat.attacker = {id:'p0'};
  assert.equal(first.relicCombat.attacker.id, 'p0');
  assert.equal(second.relicCombat.attacker, null);
  for (const key of Object.keys(first)) assert.notEqual(first[key], second[key], key);
  for (const key of ['canUseSkill','valid','spend','advancedAct','act'])
    assert.equal(typeof first.actionPipeline[key], 'function', key);
  assert.notEqual(first.actionPipeline.previous, second.actionPipeline.previous);
});

test('la curación compuesta usa la campaña vigente y no comunica sesiones', () => {
  const create = () => {
    const session = createSessionState();
    const messages = [];
    const support = createCombatSupportSystems(createSessionContexts(session), {
      alive: p => p.hp > 0,
      getStats: () => ({hp:20}),
      normMax: () => 0,
      log: message => messages.push(message)
    });
    return {session, messages, heal: support.combatHealingSystem.healMost};
  };
  const first = create();
  const second = create();
  const hero = {id:'p0', name:'Ada', hp:10};
  const replaced = {id:'p0', name:'Ada', hp:8};
  const other = {id:'p0', name:'Ada', hp:5};
  first.session.state = {party:[hero]};
  second.session.state = {party:[other]};
  first.session.state = {party:[replaced]};
  assert.equal(first.heal(replaced, 4), 4);
  assert.equal(replaced.hp, 12);
  assert.equal(hero.hp, 10);
  assert.equal(other.hp, 5);
  assert.equal(first.messages.length, 1);
  assert.deepEqual(second.messages, []);
});

test('la presentación de personajes delega al borrador vigente y conserva la actualización', () => {
  const create = () => {
    let draft = [{id:'old'}];
    const calls = [];
    const button = {dataset:{wisdom:'0,fireball,1'}, focus:() => calls.push('focus')};
    const view = createCharacterPresentation({
      getPickerState: () => ({}),
      getDraft: () => draft,
      getDocument: () => ({querySelectorAll: () => [button], querySelector: () => button}),
      characterOperations: {
        changeSkill(p,...args) { calls.push([p.id,...args]); return true; }
      },
      setup: () => calls.push('setup'),
      save: () => calls.push('save')
    });
    return {view, button, calls, setDraft: value => {draft = value;}};
  };
  const first = create(), second = create();
  first.view.bindWisdom(true);
  second.view.bindWisdom(true);
  first.setDraft([{id:'new'}]);
  first.button.onclick();
  assert.deepEqual(first.calls, [['new','fireball','1',true],'setup','focus']);
  assert.deepEqual(second.calls, []);
  second.button.onclick();
  assert.deepEqual(second.calls, [['old','fireball','1',true],'setup','focus']);
});

test('las vistas compuestas de refugio compran sobre la campaña vigente y guardan antes de refrescar', () => {
  const calls = [];
  const nodes = new Map();
  const buy = {dataset:{buy:'item,bread'}};
  const $ = key => {
    if (!nodes.has(key)) nodes.set(key,{
      innerHTML:'',style:{}, querySelectorAll:()=>[], querySelector:()=>null
    });
    return nodes.get(key);
  };
  const doc = {querySelectorAll: key => key === '[data-buy]' ? [buy] : []};
  const campaign = () => ({
    phase:'camp', stage:0, gold:20,
    party:[{id:'p0',name:'Ada',inventory:{}}],
    stock:{armor:[],relic:[]}, relicInventory:[]
  });
  const original = campaign();
  let current = original;
  const items = {bread:{name:'Pan',price:3,desc:'Alimento'}};
  const campOperations = createCampActions({ITEMS:items});
  const presentation = createCampPresentation({
    $, getDocument:()=>doc, getState:()=>current,
    campOperations, ITEMS:items, THROW_ITEMS:{}, AMMO_BAGS:{},
    ARM:[], COSTS_55:[], REL:{}, STORE_RELIC_KEYS:[],
    esc:String, save:()=>calls.push('save'), camp:()=>calls.push('camp')
  });
  presentation.renderShop();
  current = campaign();
  buy.onclick();
  assert.equal(original.gold, 20);
  assert.equal(current.gold, 17);
  assert.equal(current.party[0].inventory.bread, 1);
  assert.deepEqual(calls, ['save','camp']);
});
