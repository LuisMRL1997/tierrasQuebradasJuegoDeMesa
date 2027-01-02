import assert from 'node:assert/strict';
import test from 'node:test';
import { unitStats } from '../../js/realtime/balance.mjs';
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

test('RT mantiene un único héroe y ajusta PS y daño del rival para 1, 2 o 4 jugadores', () => {
  for (const [playerCount, hp, damage] of [[undefined, 7, 2], [1, 7, 2], [2, 11, 3], [4, 18, 4], [0, 7, 2]]) {
    const game = setup([enemy('hero', 1), { ...enemy('enemy', 2), team: 'hero' }], {
      playerCount, save: { party: [{ id: 'other' }] }
    });
    assert.deepEqual(game.units.filter(unit => unit.team === 'hero'), [game.hero]);
    assert.equal(game.units[1].hp, hp);
    assert.equal(game.units[1].maxHp, hp);
    assert.equal(game.units[1].damage, damage);
  }
});

test('la anticipación fija el cono antes del ataque y permite esquivarlo', () => {
  const events = [];
  const game = setup([enemy('rival', 0.8)], { onEvent: event => events.push(event) });
  advance(game, 1);
  const warning = events[0];
  assert.equal(warning.kind, 'windup');
  assert.equal(warning.type, 'arc');
  assert.ok(warning.due > game.time);
  assert.equal(game.hero.hp, game.hero.maxHp);
  game.setIntent({ x: -1, z: 0, sprint: true });
  advance(game, 29);
  assert.ok(events.some(event => event.kind === 'cast' && event.actor === 'rival'));
  assert.equal(game.hero.hp, game.hero.maxHp);
});

test('un obstáculo que acorta el cono también limita el golpe en un flanco libre', () => {
  const wall = { x: 0.83, z: 0, width: 0.06, depth: 0.1 };
  for (const [colliders, x, reaches] of [[[wall], 0.86, false], [[wall], 0.71, true], [[], 0.86, true]]) {
    const events = [];
    const game = setup([enemy('rival', 0)], {
      map: map(colliders), spawn: { x: 0.6, z: 0 }, attributes: { pericia: 0 },
      onEvent: event => events.push(event)
    });
    advance(game, 1);
    const warning = events[0];
    assert.equal(warning.kind, 'windup');
    const flankRange = Math.hypot(x, 0.31);
    assert.ok(flankRange < game.units[1].pattern.range);
    assert.equal(flankRange <= warning.length, reaches);
    Object.assign(game.hero, { x, z: 0.31 });
    advance(game, 27);
    const strike = events.find(event => event.kind === 'cast' && event.actor === 'rival');
    assert.deepEqual(strike?.to, warning.to);
    const damage = events.filter(event => event.kind === 'hit' && event.target === 'hero')
      .reduce((sum, event) => sum + event.damage, 0);
    if (reaches) {
      assert.ok(damage > 0);
      assert.ok(game.hero.hp < game.hero.maxHp);
    } else {
      assert.equal(damage, 0);
      assert.equal(game.hero.hp, game.hero.maxHp);
    }
  }
});

test('el tirador retrocede, el navajero flanquea y el matón prepara un ataque pesado', () => {
  const shooter = setup([enemy('shooter', 1, 0, 'burglar')]);
  advance(shooter, 12);
  assert.ok(shooter.units[1].x > 1.2);
  const flank = setup([enemy('flank', 2, 0, 'knifer')]);
  advance(flank, 12);
  assert.ok(Math.abs(flank.units[1].z) > 0.15);
  const heavy = setup([enemy('heavy', 1, 0, 'bruiser')]);
  advance(heavy, 1);
  assert.ok(heavy.units[1].windup.due - heavy.time > 0.6);
});

test('el navajero se acerca por el camino directo si su flanco está bloqueado', () => {
  const wall = { x: 1, z: -0.29, width: 1, depth: 0.12 };
  const game = setup([enemy('rival', 1, 0, 'knifer')], { map: map([wall]) });
  const rival = game.units[1];
  advance(game, 1);
  assert.ok(rival.windup);
  advance(game, 30);
  assert.ok(rival.ready > game.time);
  assert.ok(rival.x < 0.95);
  assert.equal(rival.z, 0);
});

test('una pulsación próxima al fin del enfriamiento o recuperación se ejecuta una vez', () => {
  const events = [];
  const game = setup([], { onEvent: event => events.push(event) });
  assert.ok(game.cast('basic'));
  game.request(-1);
  advance(game, 27);
  assert.equal(events.length, 1);
  game.request(-1);
  advance(game, 10);
  assert.deepEqual(events.map(event => event.skill), ['basic', 'basic']);
  assert.ok(game.recover('bread'));
  advance(game, 115);
  game.request(0);
  advance(game, 12);
  assert.equal(events.filter(event => event.skill === 'acDis').length, 1);
});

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

test('la protección superior al daño evita toda pérdida de PS sin impedir el desgaste', () => {
  const game = setup([enemy('blindado', 0.9)]);
  const target = game.units[1];
  Object.assign(target, { armor: 10, durability: 2 });
  const hp = target.hp;
  assert.ok(game.cast('basic'));
  assert.equal(target.hp, hp);
  assert.equal(target.durability, 1);
});

test('Inmolación pertenece al Zahorí, también al reanudar un Teurgo con la técnica asignada', () => {
  assert.equal(Object.hasOwn(KITS.aruspice.skills, 'immolate'), false);
  const saved = { bars: [['immolate']] };
  assert.notEqual(setup([], { ...kitOptions('aruspice'), save: saved }).bars[0][0], 'immolate');
  const dowser = setup([enemy('target', 2)], kitOptions('conjurador'));
  assert.ok(dowser.cast('immolate'));
  assert.equal(dowser.units[1].burn.remaining, 1);
  assert.equal(dowser.units[1].burn.power, 2);
});

test('Sanación sin heridos y barrera contra un muro no gastan FV ni activan enfriamiento', () => {
  const healer = setup([], kitOptions('aruspice'));
  assert.equal(healer.cast('heal'), false);
  assert.equal(healer.hero.fv, healer.hero.maxFv);
  assert.equal(healer.hero.cooldowns.heal, undefined);
  healer.hero.hp -= 2;
  assert.ok(healer.cast('heal'));
  assert.equal(healer.hero.hp, healer.hero.maxHp);

  const mage = setup([], { ...kitOptions('evocador'), map: map(walls) });
  assert.equal(mage.cast('barrier'), false);
  assert.equal(mage.hero.fv, mage.hero.maxFv);
  assert.equal(mage.hero.cooldowns.barrier, undefined);
  assert.equal(mage.barriers.length, 0);
  mage.setIntent({ aimX: -1, aimZ: 0 });
  assert.ok(mage.cast('barrier'));
  assert.equal(mage.barriers.length, 1);
});

test('Barrera de Éter aplica el margen al destino, no junto al lanzador', () => {
  const blocked = game => {
    assert.equal(game.cast('barrier'), false);
    assert.equal(game.hero.fv, game.hero.maxFv);
    assert.equal(game.hero.cooldowns.barrier, undefined);
    assert.equal(game.barriers.length, 0);
  };
  const wall = { x: 0.35, z: 0, width: 0.1, depth: 2 };
  const scenario = { ...kitOptions('evocador'), map: map([wall]) };
  const mage = setup([], scenario);
  blocked(mage);
  mage.setIntent({ aimX: -1, aimZ: 0 });
  assert.ok(mage.cast('barrier'));
  assert.equal(mage.barriers[0].x, -2);

  const parallel = setup([], scenario);
  parallel.setIntent({ aimX: 0, aimZ: 1 });
  assert.ok(parallel.cast('barrier'));
  assert.equal(parallel.barriers[0].z, 2);

  blocked(setup([], { ...scenario, map: map([{ ...wall, x: 2.35 }]) }));
});

test('los atributos originales conservan sus presupuestos, recursos y efectos de combate', () => {
  const stats = unitStats({ fuerza: 8, intelecto: 5, astucia: 6, versatilidad: 4, maestria: 3 });
  assert.deepEqual([stats.equipmentBudget, stats.relicSlots, stats.learningBudget], [8, 4, 6]);
  assert.deepEqual([stats.maxHp, stats.maxFv, stats.general, stats.single, stats.area, stats.penetration, stats.mastery],
    [24, 11, 1, 3, 2, 1, 1]);
  const mage = setup([enemy('blindado', 1)], { attributes: { fuerza: 8, astucia: 4, maestria: 3 } });
  Object.assign(mage.units[1], { armor: 10, durability: 3 });
  const hp = mage.units[1].hp;
  assert.ok(mage.cast('basic'));
  assert.equal(mage.units[1].hp, hp);
  assert.ok(mage.cast('acDis'));
  assert.equal(mage.units[1].hp, hp - 2);

  const dowser = setup([], { ...kitOptions('conjurador'), cls: 'conjurador', attributes: { maestria: 6 } });
  assert.equal(dowser.hero.maxHp, 24);
  assert.ok(dowser.cast('fireFamiliar'));
  assert.deepEqual([dowser.units[1].hp, dowser.units[1].damage], [6, 3]);
});

test('ningún ataque alcanza otro nivel y una cresta bloquea los disparos al mismo nivel', () => {
  const scenario = {
    ...map(), terrain: [
      { x: 0.55, z: 0, width: 0.35, depth: 0.5, elevation: 10 },
      { x: 0.95, z: 0, width: 0.35, depth: 0.5, elevation: -10 }
    ]
  };
  for (const [skill, options] of [
    ['acDis', {}], ['basic', { weapon: 'ranged' }], ['basic', {}], ['baFury', kitOptions('barbaro')]
  ]) {
    const game = setup([enemy('above', 0.55), enemy('below', 0.95), enemy('level', 1.3)], { map: scenario, ...options });
    assert.deepEqual(game.units.map(unit => unit.y), [0, 10, -10, 0]);
    const hp = game.units[3].hp;
    assert.ok(game.cast(skill));
    if (options.weapon) advance(game, 4);
    assert.deepEqual(game.units.slice(1, 3).map(unit => unit.hp), [7, 7], skill);
    assert.equal(game.units[3].hp < hp, skill !== 'acDis' && !options.weapon, skill);
  }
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

test('recargar RT restaura posición y recursos, acepta guardados anteriores y rechaza un héroe inválido', async () => {
  const records = new Map();
  const storage = { getItem: key => records.get(key) ?? null, setItem: (key, value) => records.set(key, value) };
  const store = createRealtimeStore(storage);
  const scenario = { ...map(), terrain: [{ x: 3, z: 0, width: 2, depth: 2, elevation: 0.4 }] };
  const game = setup([], { map: scenario });
  Object.assign(game.hero, { x: 3, z: 0, hp: 4.5, fv: 1.25, durability: 0 });
  await store.save(game.save());
  const reloaded = setup([], { map: scenario, save: createRealtimeStore(storage).load() });
  assert.deepEqual(reloaded.save().hero, { x: 3, z: 0, hp: 4.5, fv: 1.25, durability: 0 });
  assert.equal(reloaded.hero.y, 0.4);
  reloaded.hero.hp = 0;
  await store.save(reloaded.save());
  assert.equal(setup([], { map: scenario, save: store.load() }).hero.hp, 0);

  records.set(SAVE_KEY, JSON.stringify({ defeated: [], coins: 1 }));
  const old = setup([], { map: scenario, save: store.load() });
  assert.equal(old.coins, 1);
  assert.equal(old.hero.hp, old.hero.maxHp);
  assert.deepEqual([old.hero.x, old.hero.z], [spawn.x, spawn.z]);
  records.set(SAVE_KEY, JSON.stringify({ defeated: [], coins: 1, hero: { hp: -1 } }));
  assert.throws(() => store.load(), /Partida experimental no válida/);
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
