import test from 'node:test';
import assert from 'node:assert/strict';
import { mapUnit, projectUnits } from '../../js/combat3d/unit-mapper.mjs';
import { getAnchor } from '../../js/animations3d/anchors.mjs';
import { resolveIntent } from '../../js/animations3d/catalog.mjs';
import { boardBounds, delegateTile, pointerNdc, projectTiles, tileHighlight } from '../../js/combat3d/tile-highlights.mjs';
import { BattleView } from '../../js/ui/battle.mjs';
import { BattleRepresentation } from '../../js/ui/battle-representation.mjs';

test('proyecta el equipo real del héroe', () => {
  const unit = Object.freeze({ id: 'p0', name: 'Ada', cls: 'barbaro', weapon: 3, offhand: 'shield',
    gear: Object.freeze({ armor: 7 }), x: 1, y: 3, hp: 8 });
  const refined = mapUnit(unit, 'ally');
  assert.equal(refined.config.body, 'humanoid_male');
  assert.equal(refined.config.weapon, 'pistola');
  assert.equal(refined.config.offhand, 'escudo_antidisturbios');
  assert.equal(refined.config.armorChest, 'chest_chaqueta_pesada');
  assert.equal(refined.config.armorHead, 'none');
  assert.equal(refined.grip, 'pistol');
  assert.equal(mapUnit({ ...unit, weapon: 2 }, 'ally').config.offhand, 'none');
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
  });
  assert.deepEqual(projected.map(({hp, max}) => [hp, max]), [[3, 12], [5, 15], [3, 8]]);
  assert.equal(projected[0].config.offhand, 'escudo_antidisturbios');
  assert.equal(projected[1].config.offhand, 'foco_portatil');
  assert.equal(mapUnit({...hero, offhand: 'shield999'}, 'ally').config.offhand, 'none');
  assert.equal(mapUnit({...hero, weapon: 2}, 'ally').config.offhand, 'none');
});

test('las armas nuevas usan la pose de empuñadura correcta sin cambiar el ataque básico', () => {
  const hero = { id: 'p0', cls: 'arcanista', offhand: 'auxPistol1' };
  for (const [weapon, id, grip] of [
    [277, 'espadon', 'two_hand'], [298, 'hacha_mano', 'one_hand'], [320, 'hacha_guerra', 'two_hand'],
    [341, 'martillo_mano', 'one_hand'], [363, 'martillo_guerra', 'two_hand'], [384, 'hoz', 'one_hand'],
    [406, 'guadana', 'two_hand'], [427, 'cuchillo_carnicero', 'one_hand'], [449, 'cuchilla_verdugo', 'two_hand'],
    [470, 'daga', 'one_hand'], [492, 'katana', 'two_hand'], [513, 'lanza', 'two_hand'],
    [534, 'varita_magica', 'focus'], [30, 'cuchilla_demolicion', 'one_hand'], [556, 'daga_serpiente', 'one_hand']
  ]) {
    const data = mapUnit({ ...hero, weapon }, 'ally');
    assert.equal(data.config.weapon, id);
    assert.equal(data.grip, grip);
    assert.equal(data.ranged, false);
    const [intent, clip] = grip === 'focus' ? ['cast', 'cast_focus']
      : ['attack_melee', grip === 'one_hand' ? 'melee_1h_slash_h' : 'melee_2h_slash_h'];
    assert.equal(resolveIntent(data.anatomy, intent, data), clip);
    assert.equal(data.offhandGrip, grip === 'two_hand' ? undefined : 'pistol');
  }
  assert.deepEqual(getAnchor('weapon_tip', { weapon: 'lanza', grip: 'two_hand' }).offset, [0, 0, 1.068]);
});

test('proyecta familiares y formas compatibles, y distingue fichas provisionales', () => {
  assert.equal(mapUnit({ name: 'Dragón de Tempestad' }, 'familiar').anatomy, 'dragon');
  assert.equal(mapUnit({ name: 'Cabeza de Hidra' }, 'enemy').config.headCount, 1);
  assert.equal(mapUnit({ name: 'Halcón de Aire' }, 'familiar').anatomy, 'avian');
  assert.equal(mapUnit({ wolf: true, cls: 'evocador' }, 'ally').config.species, 'canine_wolf');
  assert.equal(mapUnit({ radDeerMove: true, cls: 'aruspice' }, 'ally').config.species, 'ungulate_deer');
  assert.equal(mapUnit({ sheep: 1, wolf: true, cls: 'evocador' }, 'ally').kind, 'provisional');
  assert.equal(mapUnit({ name: 'Criatura sin catálogo' }, 'enemy').kind, 'provisional');
  assert.deepEqual(projectUnits({
    state: { enemies: [], fam: [] }, actor: {}, board: { children: [] }, at: () => assert.fail()
  }), []);
});

test('aplica la apariencia guardada sin sustituir la miniatura de una transformación', () => {
  const appearance3d = Object.freeze({ version: 1, body: 'humanoid_female',
    beard: 'goatee', hairColor: '#112233', beardColor: '#445566',
    shirtColor: '#abc123', weapon: 'pistola', modelVariant: 'original' });
  const unit = Object.freeze({ id: 'p0', name: 'Ada', cls: 'evocador', portrait: 8, appearance3d });
  const mapped = mapUnit(unit, 'ally');
  assert.equal(Object.hasOwn(mapped, 'variant'), false);
  assert.equal(mapped.config.body, 'humanoid_female');
  assert.equal(mapped.config.shirtColor, '#ABC123');
  assert.equal(mapped.config.beardColor, '#445566');
  assert.equal(mapped.config.weapon, 'none');
  const equipped = mapUnit({ ...unit, weapon: 3, offhand: 'shield', gear: { armor: 2 } }, 'ally');
  assert.equal(equipped.config.weapon, 'pistola');
  assert.equal(equipped.config.armorChest, 'chest_chaqueta_pesada');
  assert.equal(equipped.config.shirtColor, mapped.config.shirtColor);
  assert.equal(mapUnit({ ...unit, wolf: true }, 'ally').kind, 'creature');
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

function fakeBattleView(createElement) {
  const status = {}, effects = {}, retry = {};
  const controls = { querySelector: selector => selector === 'select' ? effects
    : selector === '.combat3d-retry' ? retry : status };
  const added = [];
  const board = { classList: { add: name => added.push(name) } };
  const center = { isConnected: true, dataset: {}, querySelector: () => controls,
    ownerDocument: { createElement } };
  return { view: { center, board, visible: true }, status, retry, added };
}

test('el combate arranca siempre en 3D y un fallo ofrece reintentar sin mostrar el tablero', async () => {
  let attempts = 0;
  const { view, status, retry, added } = fakeBattleView(() => { throw Error('Sin contexto gráfico'); });
  const representation = new BattleRepresentation({}, () => attempts++);
  representation.show(view);
  await new Promise(setImmediate);
  assert.deepEqual(added, ['board--3d-proxy']);
  assert.equal(view.center.dataset.representation, 'error');
  assert.equal(retry.hidden, false);
  assert.match(status.textContent, /No se pudo mostrar el combate en 3D/);
  assert.doesNotMatch(status.textContent, /clásico/);
  assert.equal(representation.select, undefined);
  representation.show(view);
  assert.equal(attempts, 0, 'redibujar no reintenta solo');
  representation.reset();
  assert.equal(representation.error, '');
});

test('si el 3D no se descarga, reintentar recarga la página en vez de repetir el import', async () => {
  const { view, status, retry } = fakeBattleView(() => ({}));
  view.center.append = () => {};
  view.center.ownerDocument.createElement = () => ({ remove() {} });
  let loads = 0;
  let reloads = 0;
  const load = async () => {
    loads++;
    throw TypeError('Failed to fetch dynamically imported module');
  };
  const representation = new BattleRepresentation({}, load, () => reloads++);
  const observer = globalThis.MutationObserver;
  globalThis.MutationObserver = class { observe() {} disconnect() {} };
  try {
    representation.show(view);
    await new Promise(setImmediate);
    assert.match(status.textContent, /«Reintentar» recarga la página/);
    retry.onclick();
    assert.equal(reloads, 1);
    assert.equal(loads, 1);
  } finally {
    globalThis.MutationObserver = observer;
  }
});

test('el botón Omitir conserva su identidad mientras avanza la reproducción', () => {
  let skipCalls = 0;
  let doneCalls = 0;
  const barkBeats = [];
  let controls;
  const bar = {
    classList: { toggle() {} }, setAttribute() {}, remove() {},
    set innerHTML(_markup) {
      controls = new Map(['strong', '.bp-live-card__copy', '.battle-playback-bar__step', '[data-pb-pause]',
        '[data-pb-next]', '[data-pb-skip]'].map(selector => [selector, {}]));
    },
    querySelector: selector => controls.get(selector)
  };
  const board = { isConnected: true, querySelectorAll: () => [], querySelector: () => null };
  const center = { prepend() {} };
  const root = { querySelector: selector => ({ '.board': board, '.center': center }[selector] ?? null) };
  const view = {
    shell: { root },
    notices: { mount() {} },
    representation: { speed: 1, play() {}, sync() {}, skip() { skipCalls++; } }
  };
  const originalDocument = Object.getOwnPropertyDescriptor(globalThis, 'document');
  const originalMatchMedia = Object.getOwnPropertyDescriptor(globalThis, 'matchMedia');
  try {
    globalThis.document = { createElement: () => bar };
    globalThis.matchMedia = () => ({ matches: true });
    BattleView.prototype.play.call(view, [
      { action: 'Primer golpe', side: 'Aliado', source: 'Ada' },
      { action: 'Segundo golpe', side: 'Aliado', source: 'Ada' },
      { action: 'Tercer golpe omitido', side: 'Aliado', source: 'Ada' }
    ], { enemies: [] }, () => { doneCalls++; }, { onBarkBeat: beat => barkBeats.push(beat[0].action) });
    const skip = bar.querySelector('[data-pb-skip]');
    const pause = bar.querySelector('[data-pb-pause]');
    bar.querySelector('[data-pb-next]').onclick();
    assert.equal(bar.querySelector('[data-pb-skip]'), skip, 'no se debe retirar un botón mientras se intenta pulsar');
    assert.equal(bar.querySelector('[data-pb-pause]'), pause);
    assert.equal(bar.querySelector('.battle-playback-bar__step').textContent, '2/3');
    assert.equal(bar.querySelector('.bp-live-card__copy').textContent, 'Segundo golpe');
    pause.onclick();
    pause.onclick();
    skip.onclick();
    assert.deepEqual(barkBeats, ['Primer golpe', 'Segundo golpe'], 'ni pausa ni omisión recuperan diálogos');
    assert.equal(skipCalls, 1);
    assert.equal(doneCalls, 1);
  } finally {
    if (originalDocument) Object.defineProperty(globalThis, 'document', originalDocument);
    else delete globalThis.document;
    if (originalMatchMedia) Object.defineProperty(globalThis, 'matchMedia', originalMatchMedia);
    else delete globalThis.matchMedia;
  }
});
