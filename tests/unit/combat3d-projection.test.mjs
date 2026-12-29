import test from 'node:test';
import assert from 'node:assert/strict';
import { mapUnit, projectUnits } from '../../js/combat3d/unit-mapper.mjs';
import { modelAsset } from '../../js/characters3d/model-variants.mjs';
import { components } from '../../js/characters3d/catalog.mjs';
import { boardBounds, delegateTile, pointerNdc, projectTiles, tileHighlight } from '../../js/combat3d/tile-highlights.mjs';
import { BattleView } from '../../js/ui/battle.mjs';
import { BattleRepresentation } from '../../js/ui/battle-representation.mjs';

test('proyecta el equipo real y conserva ambas variantes de un héroe', () => {
  const unit = Object.freeze({ id: 'p0', name: 'Ada', cls: 'barbaro', weapon: 3, offhand: 'shield',
    gear: Object.freeze({ armor: 7 }), x: 1, y: 3, hp: 8 });
  const refined = mapUnit(unit, 'ally');
  const original = mapUnit(unit, 'ally', 'original');
  assert.deepEqual(refined.config, original.config);
  assert.equal(refined.config.body, 'humanoid_male');
  assert.equal(refined.config.weapon, 'pistola');
  assert.equal(refined.config.offhand, 'escudo_antidisturbios');
  assert.equal(refined.config.armorChest, 'chest_intermedio');
  assert.equal(refined.grip, 'pistol');
  const asset = components.body[refined.config.body].asset;
  assert.notEqual(modelAsset(asset, original.variant), modelAsset(asset, refined.variant));
  assert.equal(mapUnit({ ...unit, weapon: 2 }, 'ally').config.offhand, 'none');
  assert.throws(() => mapUnit(unit, 'ally', 'inexistente'), /Variante/);
});

test('proyecta PS máximos efectivos de aliados heridos y familias de auxiliares Mk', () => {
  const hero = { id: 'p0', name: 'Ada', cls: 'arcanista', weapon: 3, offhand: 'shield20', hp: 3, x: 1, y: 1 };
  const other = { ...hero, id: 'p1', offhand: 'focus1', hp: 5, x: 2, y: 1 };
  const enemy = { id: 'e0', hp: 3, max: 8, x: 3, y: 1 };
  const units = [hero, other, enemy];
  const projected = projectUnits({
    state: { party: [hero, other], enemies: [enemy], fam: [] }, actor: hero,
    board: { children: units.map(({x, y}) => ({dataset: {x, y}})) },
    at: (x, y) => units.find(unit => unit.x === x && unit.y === y),
    getStats: unit => ({hp: unit === hero ? 12 : 15})
  }, 'refined');
  assert.deepEqual(projected.map(({hp, max}) => [hp, max]), [[3, 12], [5, 15], [3, 8]]);
  assert.equal(projected[0].config.offhand, 'escudo_antidisturbios');
  assert.equal(projected[1].config.offhand, 'foco_portatil');
  assert.equal(mapUnit({...hero, offhand: 'shield999'}, 'ally').config.offhand, 'none');
  assert.equal(mapUnit({...hero, weapon: 2}, 'ally').config.offhand, 'none');
});

test('proyecta familiares y formas compatibles, y distingue fichas provisionales', () => {
  assert.equal(mapUnit({ name: 'Dragón de Tempestad' }, 'familiar').anatomy, 'dragon');
  assert.equal(mapUnit({ name: 'Cabeza de Hidra' }, 'enemy').config.headCount, 1);
  assert.equal(mapUnit({ name: 'Halcón de Aire' }, 'familiar').anatomy, 'avian');
  assert.equal(mapUnit({ wolf: true, cls: 'evocador' }, 'ally').config.species, 'canine_wolf');
  assert.equal(mapUnit({ radDeerMove: true, cls: 'aruspice' }, 'ally').config.species, 'ungulate_deer');
  assert.equal(mapUnit({ sheep: 1, wolf: true, cls: 'evocador' }, 'ally').kind, 'provisional');
  assert.equal(mapUnit({ name: 'Vigía' }, 'enemy').kind, 'provisional');
  assert.deepEqual(projectUnits({
    state: { enemies: [], fam: [] }, actor: {}, board: { children: [] }, at: () => assert.fail()
  }, 'refined'), []);
});

test('aplica la apariencia guardada sin sustituir la miniatura de una transformación', () => {
  const appearance3d = Object.freeze({ version: 1, body: 'humanoid_female',
    beard: 'goatee', hairColor: '#112233', beardColor: '#445566',
    shirtColor: '#abc123', weapon: 'pistola', modelVariant: 'original' });
  const unit = Object.freeze({ id: 'p0', name: 'Ada', cls: 'evocador', portrait: 8, appearance3d });
  const mapped = mapUnit(unit, 'ally');
  assert.equal(mapped.variant, 'original');
  assert.equal(mapped.config.body, 'humanoid_female');
  assert.equal(mapped.config.shirtColor, '#ABC123');
  assert.equal(mapped.config.beardColor, '#445566');
  assert.equal(mapped.config.weapon, 'none');
  const equipped = mapUnit({ ...unit, weapon: 3, offhand: 'shield', gear: { armor: 2 } }, 'ally');
  assert.equal(equipped.config.weapon, 'pistola');
  assert.equal(equipped.config.armorChest, 'chest_pesado');
  assert.equal(equipped.config.shirtColor, mapped.config.shirtColor);
  assert.equal(mapUnit(unit, 'ally', 'refined').variant, 'refined');
  assert.equal(mapUnit({ ...unit, wolf: true }, 'ally').kind, 'creature');
  assert.equal(mapUnit({ ...unit, appearance3d: { version: 99 } }, 'ally').variant, 'refined');
  assert.equal(unit.portrait, 8);
});

test('proyecta bordes, marcas y clicks desde las casillas clásicas sin recalcular reglas', () => {
  let clicks = 0;
  const button = { dataset: { x: '4', y: '7' }, classList: new Set(['target']), style: {},
    isConnected: true, click: () => clicks++ };
  button.classList.contains = button.classList.has.bind(button.classList);
  const projected = projectTiles({ children: [button] });
  assert.deepEqual(boardBounds(projected), { minX: 3.5, maxX: 4.5, minY: 6.5, maxY: 7.5 });
  assert.equal(boardBounds([]), null);
  assert.deepEqual(pointerNdc(115, 50, { left: 15, top: 20, width: 200, height: 60 }), { x: 0, y: 0 });
  assert.equal(pointerNdc(0, 0, { width: 0, height: 0 }), null);
  assert.equal(tileHighlight(button), 'target');
  button.classList.add('is-pending-target');
  assert.equal(tileHighlight(button), 'pending');
  const tiles = new Map(projected.map(tile => [tile.key, tile]));
  assert.equal(delegateTile(tiles, '4,7'), true);
  assert.equal(delegateTile(tiles, '0,2'), false);
  button.isConnected = false;
  assert.equal(delegateTile(tiles, '4,7'), false);
  assert.equal(clicks, 1);
});

test('el último golpe conserva el resultado y rechaza acciones del tablero anterior', () => {
  const board = {classList: {remove() {}}};
  const victory = {};
  const root = {
    childNodes: [board],
    querySelector: selector => selector === '.board' && root.childNodes.includes(board) ? board : null,
    replaceChildren(...children) { this.childNodes = children; }
  };
  const recorder = {clear() {}, begin() {}, finish: () => [{side: 'Enemigo'}]};
  const battle = new BattleView({root}, recorder);
  battle.representation.scene = {};
  battle.layout = () => assert.fail('El tablero anterior no debe redibujarse');
  const state = {phase: 'battle'};
  let complete;
  let completions = 0;
  battle.play = (_batch, _state, done, options) => {
    assert.equal(options.terminal, true);
    complete = done;
  };
  battle.run(state, {}, 'Golpe', () => {
    state.phase = 'victory';
    root.replaceChildren(victory);
  }, () => completions++);
  assert.deepEqual(root.childNodes, [board]);
  assert.equal(battle.layout, null);
  battle.run(state, {}, 'Fin de turno', () => assert.fail('Acción obsoleta'), () => assert.fail());
  complete();
  assert.deepEqual(root.childNodes, [victory]);
  assert.equal(battle.terminalPlayback, false);
  assert.equal(completions, 1);
});

test('el modo clásico no importa 3D y un error de inicialización restaura el selector', async () => {
  let attempts = 0;
  const mode = {};
  const variant = {};
  const status = {};
  const controls = { querySelectorAll: () => [mode, variant], querySelector: () => status };
  const board = { classList: { remove() {}, toggle() {} } };
  const center = { isConnected: true, dataset: {}, querySelector: () => controls,
    ownerDocument: { createElement: () => { throw Error('Sin contexto gráfico'); } } };
  const view = new BattleRepresentation({}, () => attempts++);
  view.show({ center, board, visible: true });
  assert.equal(mode.value, 'classic');
  assert.equal(attempts, 0);
  await view.select('3d');
  assert.equal(mode.value, 'classic');
  assert.equal(variant.hidden, true);
  assert.match(status.textContent, /Se conserva el tablero clásico/);
});
