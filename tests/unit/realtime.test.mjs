import assert from 'node:assert/strict';
import test from 'node:test';
import { createSimulation } from '../../js/realtime/simulation.mjs';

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
