import assert from 'node:assert/strict';
import test from 'node:test';
import { SERPENT_DAGGER_ID, WEAPON_EFFECTS } from '../../js/data/weapons.mjs';
import { createCombatAlerts } from '../../js/realtime/combat-alerts.mjs';
import { validCombat } from '../../js/realtime/combat-save.mjs';
import { createEffects } from '../../js/realtime/effects-engine.mjs';
import { equipmentEffects } from '../../js/realtime/equipment-effects.mjs';
import { KITS } from '../../js/realtime/kits.mjs';
import { createSimulation } from '../../js/realtime/simulation.mjs';
import { createRealtimeStore, SAVE_KEY } from '../../js/realtime/store.mjs';
import { canAct, canMove, periodic, preferTarget, speedMultiplier, tickStatus } from '../../js/realtime/status.mjs';
import { COMBAT_COOLDOWN, turns } from '../../js/realtime/timing.mjs';

const map = (terrain = [], objects = []) => ({ size: { width: 30, depth: 30 }, terrain, objects,
  npcs: [], colliders: [], models: { block: { size: [0.2, 1, 1], solid: true } } });
const foe = (x, kind = 'thug') => ({ id: 'rival', kind, x, z: 0 });
const setup = (options = {}) => createSimulation({ map: map(), spawn: { x: 0, z: 0 }, ...options });
const advance = (game, frames) => {
  for (let i = 0; i < frames; i++) game.advance(1 / 60);
};

test('las recargas de efectos usan 12 segundos por turno y solo empiezan después de activarse', () => {
  assert.deepEqual([1, 2, 3, 4, 5].map(turns), [12, 24, 36, 48, 60]);
  assert.equal(COMBAT_COOLDOWN, 120);
  assert.equal(KITS.arcanista.skills.acSing.cooldown, 120);
  assert.equal(KITS.mistico.skills.imitate.cooldown, 120);
  const engine = createEffects();
  const axe = Number(Object.keys(WEAPON_EFFECTS).find(id => WEAPON_EFFECTS[id].kind === 'axe'));
  const rules = equipmentEffects({ weapon: axe, relics: [] });
  const powers = [];
  engine.dispatch('onHit', 10, rules, { wear: () => false });
  assert.deepEqual(engine.save(), {});
  const wear = power => powers.push(power);
  engine.dispatch('onHit', 11, rules, { wear });
  engine.dispatch('onHit', 12, [], { wear });
  engine.dispatch('onHit', 34, rules, { wear });
  createEffects(engine.save()).dispatch('onHit', 35, rules, { wear });
  assert.deepEqual(powers, [WEAPON_EFFECTS[axe].power, WEAPON_EFFECTS[axe].power]);
});

test('el martillo, robo, desgarro y avance crítico usan la potencia del catálogo', () => {
  for (const kind of ['hammer', 'drain', 'bleed', 'crit']) {
    const [id, { power }] = Object.entries(WEAPON_EFFECTS).find(([, entry]) => entry.kind === kind);
    const target = { hp: 10 };
    const calls = [];
    const record = amount => calls.push(amount);
    const engine = createEffects();
    engine.dispatch(kind === 'crit' ? 'onCritProgress' : 'onHit', 5, equipmentEffects({ weapon: Number(id), relics: [] }),
      { target, drain: record, bleed: record, advanceCrit: record });
    assert.equal(kind === 'hammer' ? target.dazed : calls[0], power);
    assert.deepEqual(Object.values(engine.save()), kind === 'bleed' ? [] : [29]);
  }
});

test('colmillo, mandíbula, corona y corazón tienen disparadores y recargas independientes', () => {
  const rules = equipmentEffects({ weapon: SERPENT_DAGGER_ID, relics: ['crocodileJaw', 'ratPrinceCrown', 'heart'] });
  const engine = createEffects();
  const summoned = [];
  const target = { hp: 4, maxHp: 10, fv: 3, maxFv: 9 };
  const summon = kind => summoned.push(kind);
  engine.dispatch('onSkillUse', 0, rules, { summon });
  engine.dispatch('onCombatStart', 2, rules, { summon });
  engine.dispatch('onCombatStart', 3, rules, { summon });
  engine.dispatch('onHit', 4, rules, { target, damage: 0, time: 4 });
  assert.equal(target.rooted, undefined);
  engine.dispatch('onHit', 5, rules, { target, damage: 1, time: 5 });
  engine.dispatch('onHealthThreshold', 8, rules, { target, previous: 5 });
  assert.equal(target.rooted, 17);
  assert.equal(target.fv, 5);
  assert.deepEqual(summoned, ['serpent', 'rat']);
  assert.deepEqual(engine.save(), { serpentDagger: 60, ratPrinceCrown: 122, crocodileJaw: 125, stagnant: 128 });
});

test('inmovilización deja atacar; aturdimiento, silencio y desarme bloquean acciones distintas', () => {
  for (const condition of ['rooted', 'stunned']) {
    const game = setup({ enemies: [foe(0.8)] });
    game.units[1][condition] = 3;
    advance(game, 32);
    assert.equal(game.units[1].x, 0.8);
    assert.equal(game.hero.hp < game.hero.maxHp, condition === 'rooted');
  }
  const target = { silenced: 3, disarmed: 2, slowed: 4, tauntUntil: 4, tauntedBy: 'hero' };
  const hero = { id: 'hero' };
  assert.equal(canMove(target, 1), true);
  assert.equal(canAct(target, 1, { weapon: true }), false);
  assert.equal(canAct(target, 2, { weapon: true }), true);
  assert.equal(canAct(target, 2, { magic: true }), false);
  assert.equal(canAct(target, 3, { magic: true }), true);
  assert.equal(speedMultiplier(target, 3), 0.5);
  assert.equal(speedMultiplier(target, 4), 1);
  assert.equal(preferTarget(target, [hero], 3), hero);
  assert.ok(!preferTarget(target, [hero], 4));
  for (const condition of ['burn', 'venom', 'bleed']) periodic(target, condition, hero, 2, 0, 1);
  target.hp = 8;
  tickStatus(target, 11, () => assert.fail('daño antes de tiempo'));
  tickStatus(target, 12, (owner, unit, damage) => { assert.equal(owner, hero.id); unit.hp -= damage; });
  assert.equal(target.hp, 2);
});

test('renovar quemadura, veneno y desgarro no aplaza el daño pendiente', () => {
  const owner = { id: 'hero' };
  for (const key of ['burn', 'venom', 'bleed']) {
    const target = { hp: 10 };
    periodic(target, key, owner, 2, 0, 2);
    periodic(target, key, owner, 1, 8, 2);
    periodic(target, key, owner, 3, 11, 2);
    const ticks = [];
    const damage = (_, unit, amount) => { ticks.push(amount); unit.hp -= amount; };
    tickStatus(target, 11, damage);
    assert.deepEqual(ticks, [], key);
    tickStatus(target, 12, damage);
    tickStatus(target, 24, damage);
    assert.deepEqual(ticks, [3, 3], key);
    assert.equal(target[key], undefined, key);
  }
});

test('recargar conserva los recursos, enfriamientos, efectos y salud del rival; rechaza inventarios inválidos', async () => {
  const options = { enemies: [foe(2, 'sewerCrocodile')], attributes: { pericia: 10 },
    skills: KITS.arcanista.skills, initialBars: KITS.arcanista.bars };
  const game = setup(options);
  game.setIntent({ aimX: 1, aimZ: 0, x: 1, sprint: true });
  assert.ok(game.cast('acDis'));
  advance(game, 8);
  game.hero.savedAt[0] = game.time + 4;
  game.hero.rooted = game.time + 2;
  const save = game.save();
  assert.ok(validCombat(JSON.parse(JSON.stringify(save.combat))));
  const restored = setup({ ...options, save });
  assert.equal(restored.time, game.time);
  assert.equal(restored.hero.stamina, game.hero.stamina);
  assert.equal(restored.hero.meter, game.hero.meter);
  assert.equal(restored.hero.rooted, game.hero.rooted);
  assert.deepEqual(restored.hero.savedAt, game.hero.savedAt);
  assert.equal(restored.classResource.value, 1);
  assert.equal(restored.units[1].hp, game.units[1].hp);
  assert.ok(restored.units[1].hp < restored.units[1].maxHp);
  assert.equal(restored.cast('acDis'), false);
  let raw;
  const storage = { getItem: key => key === SAVE_KEY ? raw ?? null : null, setItem: (_, value) => { raw = value; } };
  const store = createRealtimeStore(storage);
  await store.save(save);
  assert.ok(store.load().combat);
  for (const value of [-1, 0.2, '2', null]) {
    raw = JSON.stringify({ ...save, inventory: { potion: value } });
    assert.throws(() => store.load(), /no válida/);
  }
  raw = JSON.stringify({ ...save, combat: { ...save.combat, savedAt: [null] } });
  assert.throws(() => store.load(), /no válida/);
});

test('rayos y proyectiles se detienen ante una cresta pero pasan por debajo de un objeto elevado', () => {
  const ridge = { x: 1.5, z: 0, width: 0.05, depth: 2, elevation: 1, type: 'stone' };
  const bridge = { id: 'bridge', type: 'block', x: 1.5, z: 0, y: 1.5 };
  for (const [scene, expected] of [[map(), true], [map([ridge]), false], [map([], [bridge]), true],
    [map([], [{ ...bridge, y: 0 }]), false]]) {
    for (const skill of ['acDis', 'acVolley']) {
      const game = setup({ map: scene, enemies: [foe(3, 'sewerCrocodile')] });
      game.units[1].rooted = 5;
      game.setIntent({ aimX: 1, aimZ: 0 });
      assert.ok(game.cast(skill));
      advance(game, skill === 'acDis' ? 1 : 26);
      assert.equal(game.units[1].hp < game.units[1].maxHp, expected);
    }
  }
});

test('avisos y diálogo usan el perfil humano, género, variedad y límite del sistema existente', () => {
  let now = 0;
  const alert = createCombatAlerts({ cls: 'mistico', appearance: { body: 'humanoid_female' }, now: () => now, sample: () => 0 });
  const target = { id: 'hero', hp: 6, maxHp: 8 };
  const thug = { id: 'a', kind: 'thug', team: 'enemy', name: 'Malandro' };
  const hit = { kind: 'hit', target: target.id, damage: 1 };
  const first = alert(hit, thug, target, 1);
  assert.match(first, /mística estúpida/);
  assert.equal(alert(hit, thug, target, 1), undefined);
  now += 7000;
  const second = alert(hit, thug, target, 8);
  assert.match(second, /^Malandro:/);
  assert.notEqual(first, second);
  now += 7000;
  assert.equal(alert(hit, thug, target, 15), undefined);
  assert.equal(alert(hit, { ...thug, kind: 'rat' }, target, 15), undefined);
  assert.match(alert(hit, thug, { ...target, hp: 2 }, 15), /poca salud/);
  assert.match(alert({ kind: 'break', target: target.id }, null, target), /armadura/);
  assert.match(alert({ kind: 'death' }, thug, target), /derrotado/);
  assert.match(alert({ kind: 'lowWill' }, null, target), /voluntad/);
  assert.equal(alert({ kind: 'lowWill' }, null, target), undefined);
});
