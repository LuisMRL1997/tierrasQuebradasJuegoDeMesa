import assert from 'node:assert/strict';
import test from 'node:test';
import { KITS } from '../../js/realtime/kits.mjs';
import { createSimulation } from '../../js/realtime/simulation.mjs';
import { createRealtimeStore, RealtimeSaveConflict, SAVE_KEY } from '../../js/realtime/store.mjs';
import { LEGACY_SAVE_KEY, SaveRepository } from '../../js/storage/saves.mjs';

const walls = [{ x: 2, z: 0, width: 0.1, depth: 4 }];
const map = (colliders = []) => ({ size: { width: 30, depth: 30 }, terrain: [], objects: [], npcs: [], colliders });
const spawn = { x: 0, z: 0 };
const enemy = (id, x, z = 0, kind = 'thug') => ({ id, x, z, kind });
const forward = { aimX: 1, aimZ: 0 };
const advance = (game, frames) => {
  for (let index = 0; index < frames; index++) game.advance(1 / 60);
};
const setup = (enemies = [], options = {}) => {
  const game = createSimulation({ map: map(), spawn, enemies, ...options });
  game.setIntent(forward);
  return game;
};

const kitOptions = cls => ({ skills: KITS[cls].skills, initialBars: KITS[cls].bars });

test('movimiento independiente de FPS, dirección de ataque y suspensión', () => {
  const a = setup();
  const b = setup();
  const input = { x: 0, z: -1, ...forward };
  a.setIntent(input);
  b.setIntent(input);
  advance(a, 60);
  for (let index = 0; index < 30; index++) b.advance(1 / 30);
  assert.equal(a.hero.z, b.hero.z);
  assert.equal(a.hero.x, 0);
  assert.deepEqual(a.hero.aim, { x: 1, z: 0 });
  a.suspend();
  a.advance(300);
  assert.ok(a.time < 1.2);
  assert.equal(a.cast('inexistente'), false);
});

test('proyectil alcanza a un enemigo entre pasos pero no atraviesa un muro', () => {
  const victim = enemy('rat', 1.8, 0, 'rat');
  const a = setup([victim], { weapon: 'ranged' });
  const b = setup([enemy('behind', 2.5)], { weapon: 'ranged', map: map(walls) });
  assert.ok(a.cast('basic'));
  assert.ok(b.cast('basic'));
  advance(a, 7);
  advance(b, 12);
  assert.equal(a.units[1].hp, 1);
  assert.equal(b.units[1].hp, 7);
});

test('Desintegrar impacta solo al primero; un arco puede alcanzar a dos enemigos', () => {
  const ray = setup([enemy('far', 3), enemy('near', 1)]);
  assert.ok(ray.cast('acDis'));
  assert.equal(ray.units[1].hp, 7);
  assert.equal(ray.units[2].hp, 2);
  const arc = setup([enemy('one', 1, 0.3), enemy('two', 1, -0.3), enemy('back', -1)]);
  assert.ok(arc.cast('basic'));
  assert.deepEqual(arc.units.slice(1).map(unit => unit.hp), [4, 4, 7]);
  assert.equal(arc.hero.stamina, arc.hero.maxStamina);
});

test('el teletransporte se detiene antes de la primera pared o enemigo', () => {
  const wall = setup([], { map: map(walls) });
  assert.ok(wall.cast('acTeleport'));
  assert.ok(wall.hero.x > 1.5 && wall.hero.x < 1.76);
  const body = setup([enemy('block', 1)]);
  assert.ok(body.cast('acTeleport'));
  assert.ok(body.hero.x > 0 && body.hero.x < 0.52);
});

test('Atracción y Repulsión desplazan solo objetivos del cono con paso libre', () => {
  const game = setup([enemy('front', 3), enemy('back', -2)]);
  assert.ok(game.cast('acPull'));
  assert.ok(game.units[1].x < 1);
  assert.equal(game.units[2].x, -2);
  assert.ok(game.cast('acPush'));
  assert.ok(game.units[1].x > 3);
  assert.equal(game.units[2].hp, 7);
});

test('resistencia y FV se regeneran y el enfriamiento persiste al cambiar de barra', () => {
  const game = setup();
  assert.ok(game.use(0));
  game.setBar(1);
  assert.equal(game.use(3), false);
  assert.equal(game.assign(1, 0, 'desconocida'), false);
  assert.ok(game.assign(1, 0, 'acDis'));
  const fv = game.hero.fv;
  game.setIntent({ x: 1, z: 0, sprint: true, ...forward });
  advance(game, 30);
  assert.ok(game.hero.stamina < game.hero.maxStamina);
  assert.ok(game.hero.fv > fv);
  game.setIntent(forward);
  advance(game, 135);
  assert.equal(game.hero.stamina, game.hero.maxStamina);
  assert.ok(game.use(0));
});

test('muerte y pago se registran solo una vez; reabrir no deja al mismo enemigo', () => {
  const enemies = [enemy('rat', 1, 0, 'rat')];
  const game = setup(enemies);
  assert.ok(game.cast('basic'));
  assert.equal(game.units[1].hp, 0);
  assert.equal(game.coins, 2);
  advance(game, 180);
  assert.deepEqual(game.save().defeated, ['rat']);
  const restored = setup(enemies, { save: game.save() });
  assert.equal(restored.units.length, 1);
  assert.equal(restored.coins, 2);
});

test('reparar requiere tiempo; cancelar no duplica ni gasta la reserva', () => {
  const game = setup();
  game.hero.durability = 0;
  assert.ok(game.recover('repair'));
  assert.equal(game.cast('acDis'), false);
  assert.equal(game.recover('repair'), false);
  game.cancelRecovery();
  assert.equal(game.inventory.repair, 2);
  assert.ok(game.recover('repair'));
  advance(game, 180);
  assert.equal(game.hero.durability, game.hero.maxDurability);
  assert.equal(game.inventory.repair, 1);
});

test('la Pericia activa dos salvamentos independientes sin detener al héroe', () => {
  const game = setup([enemy('rival', 0.7)], { attributes: { pericia: 20 } });
  game.setIntent({ z: 0, ...forward });
  advance(game, 160);
  assert.ok(game.hero.savedAt.every(at => at > game.time));
  assert.notEqual(game.hero.savedAt[0], game.hero.savedAt[1]);
  assert.equal(game.hero.hp, game.hero.maxHp);
  game.setIntent({ x: -1, ...forward });
  advance(game, 100);
  assert.ok(game.hero.x < -3);
});

test('el crítico acumulativo cuenta una vez para un arco con varios impactos', () => {
  const game = setup([enemy('one', 1, 0.3), enemy('two', 1, -0.3)], { attributes: { suerte: 10 } });
  game.hero.meter = 0.65;
  assert.ok(game.cast('basic'));
  assert.deepEqual(game.units.slice(1).map(unit => unit.hp), [1, 1]);
  assert.ok(Math.abs(game.hero.meter - 0.04) < 1e-7);
  assert.equal(game.cast('basic'), false);
});

test('la armadura absorbe hasta romperse, y el golpe siguiente ya no se reduce', () => {
  const game = setup([enemy('rival', 0.7)]);
  game.hero.durability = 1;
  advance(game, 27);
  assert.equal(game.hero.durability, 0);
  assert.ok(game.hero.hp > game.hero.maxHp - 1.1);
  advance(game, 90);
  assert.ok(game.hero.hp < game.hero.maxHp - 2.5);
});

test('Sanación elige al aliado más herido y Espiral solo cura tras un impacto', () => {
  const game = setup([enemy('rival', 3)], kitOptions('aruspice'));
  game.hero.hp = 8;
  game.units.push({ id: 'ally', team: 'hero', x: 0, y: 0, z: 1, hp: 1, maxHp: 10, aim: forward });
  assert.equal(game.cast('acDis'), false);
  assert.ok(game.cast('heal'));
  assert.equal(game.units.at(-1).hp, 7);
  assert.equal(game.hero.hp, 8);
  assert.ok(game.cast('spiral'));
  assert.equal(game.hero.hp, 8);
  advance(game, 12);
  assert.ok(game.hero.hp > 10.9);
  const empty = setup([], kitOptions('aruspice'));
  empty.hero.hp = 8;
  assert.ok(empty.cast('spiral'));
  advance(empty, 12);
  assert.ok(empty.hero.hp < 8.1);
});

test('el proyectil penetrante llega a dos objetivos y la barrera bloquea una línea', () => {
  const game = setup([enemy('near', 2), enemy('far', 3)], kitOptions('evocador'));
  assert.ok(game.cast('viridian'));
  advance(game, 10);
  assert.deepEqual(game.units.slice(1).map(unit => unit.hp), [3, 3]);
  const blocked = setup([enemy('behind', 3.5)], kitOptions('evocador'));
  assert.ok(blocked.cast('barrier'));
  assert.equal(blocked.barriers.length, 1);
  assert.ok(blocked.cast('viridian'));
  advance(blocked, 12);
  assert.equal(blocked.units[1].hp, 7);
});

test('guardar RT preserva byte por byte tanto una campaña por turnos como el guardado antiguo', async () => {
  const records = new Map();
  const storage = {
    getItem: key => records.get(key) ?? null,
    setItem: (key, value) => records.set(key, value),
    removeItem: key => records.delete(key)
  };
  const library = new SaveRepository(storage);
  const previous = { phase: 'battle', stage: 3, party: [{ name: 'Ada' }] };
  library.write('ada', previous, 'Cazal');
  library.writeLegacy(previous);
  const snapshot = [...records];
  const store = createRealtimeStore(storage);
  assert.deepEqual(store.load(), {});
  const realTime = setup().save();
  await store.save(realTime);
  assert.deepEqual(store.load(), realTime);
  assert.deepEqual(createRealtimeStore(storage, 'evocador').load(), {});
  store.reset();
  assert.deepEqual([...records], snapshot);
  records.set(SAVE_KEY, '{}');
  assert.throws(() => store.load(), /no válida/);
  assert.equal(records.get(SAVE_KEY), '{}');
  assert.deepEqual(library.read('ada'), previous);
  assert.equal(records.get(LEGACY_SAVE_KEY), snapshot[1][1]);
});

test('dos pestañas de la misma clase no pueden sobrescribir bajas ni monedas ajenas', async () => {
  const records = new Map();
  const storage = {
    getItem: key => records.get(key) ?? null,
    setItem: (key, value) => records.set(key, value)
  };
  let pending = Promise.resolve();
  const locks = {
    request(key, write) {
      assert.equal(key, SAVE_KEY);
      const result = pending.then(write);
      pending = result.catch(() => {});
      return result;
    }
  };
  const first = createRealtimeStore(storage, 'arcanista', locks);
  const second = createRealtimeStore(storage, 'arcanista', locks);
  assert.deepEqual(first.load(), {});
  assert.deepEqual(second.load(), {});
  const winningSave = { defeated: ['rat-a'], coins: 2 };
  const staleSave = { defeated: ['rat-b'], coins: 3 };
  await Promise.all([
    first.save(winningSave),
    assert.rejects(second.save(staleSave), RealtimeSaveConflict)
  ]);
  assert.deepEqual(second.load(), winningSave);
  const nextSave = { defeated: ['rat-a', 'rat-b'], coins: 4 };
  await second.save(nextSave);
  await assert.rejects(first.save(winningSave), RealtimeSaveConflict);
  assert.deepEqual(first.load(), nextSave);
});
