import assert from 'node:assert/strict';
import test from 'node:test';
import { createClassCombat } from '../../js/realtime/class-combat.mjs';
import { KITS } from '../../js/realtime/kits.mjs';
import { SESSION_ATTRIBUTES } from '../../js/realtime/loadout.mjs';
import { createSimulation } from '../../js/realtime/simulation.mjs';
import { createRealtimeStore, SAVE_KEY } from '../../js/realtime/store.mjs';

const advance = (game, frames) => {
  for (let index = 0; index < frames; index++) game.advance(1 / 60);
};

test('Grito de guerra no cancela el Aura de protección y sus duraciones son independientes', () => {
  const combat = createClassCombat('barbaro');
  const { guardAura, cry } = KITS.barbaro.skills;
  assert.equal(combat.guard(0), 0);
  combat.cast(guardAura, 0);
  combat.cast(cry, 2);
  assert.equal(combat.guard(4.99), guardAura.guard);
  assert.equal(combat.guard(5), 0);
  assert.equal(combat.empowered(5), cry.empower);
  assert.equal(combat.empowered(5), 0);
});
function start(cls = 'arcanista', { x, attributes = SESSION_ATTRIBUTES, ...options } = {}) {
  const kit = KITS[cls];
  const game = createSimulation({
    cls, attributes, enableLoadout: true, skills: kit.skills, initialBars: kit.bars,
    map: { size: { width: 30, depth: 30 }, terrain: [], objects: [], npcs: [], colliders: [] },
    spawn: { x: 0, z: 0 }, enemies: x === undefined ? [] : [{ id: 'rival', kind: 'thug', x, z: 0 }], ...options
  });
  game.setIntent({ aimX: 1, aimZ: 0 });
  return game;
}

test('Granada mágica conserva el punto apuntado y explota allí después de recargar', () => {
  const game = start('encantador', { x: 3.5 });
  game.setIntent({ aimX: 1, aimZ: 0, aimDistance: 3.5 });
  assert.ok(game.cast('enGrenade'));
  const saved = game.save();
  assert.equal(saved.combat.grenades[0].x, 3.5);
  const reloaded = start('encantador', { x: 3.5, save: saved });
  const enemy = reloaded.units[1];
  Object.assign(enemy, { rooted: 20, ready: 20, durability: 0 });
  advance(reloaded, 719);
  assert.equal(enemy.hp, enemy.maxHp);
  advance(reloaded, 2);
  assert.ok(enemy.hp < enemy.maxHp);
  assert.equal(reloaded.save().combat.grenades.length, 0);
});

test('cada granada avanza el crítico una sola vez y todos sus impactos lo comparten', () => {
  const events = [];
  const game = start('encantador', { enemies: [3, 3.8].map(x => ({ id: String(x), kind: 'thug', x, z: 0 })),
    onEvent: event => events.push(event) });
  for (const enemy of game.units.slice(1)) Object.assign(enemy, { rooted: 20, ready: 20 });
  game.hero.crit = 0.25;
  game.hero.meter = 0.8;
  game.setIntent({ aimX: 1, aimZ: 0, aimDistance: 3.5 });
  assert.ok(game.cast('enGrenade'));
  advance(game, 721);
  assert.deepEqual(events.filter(event => event.kind === 'hit').map(event => event.critical), [true, true]);
  assert.ok(Math.abs(game.hero.meter - 0.05) < 1e-7);
  const empty = start('encantador');
  assert.ok(empty.cast('enGrenade'));
  advance(empty, 721);
  assert.equal(empty.hero.meter, 0);
});

test('el robot de reparación y Rejuvenecimiento pulsan después de recargar', () => {
  const game = start('encantador');
  game.hero.durability = 0;
  assert.ok(game.cast('enRepair'));
  assert.equal(game.hero.durability, 0);
  const repair = start('encantador', { save: game.save() });
  assert.equal(repair.cast('enRepair'), false);
  advance(repair, 721);
  assert.equal(repair.hero.durability, 1);

  const healer = start('aruspice');
  assert.equal(healer.cast('rejuvenate'), false);
  healer.hero.hp = 1;
  assert.ok(healer.cast('rejuvenate'));
  const rested = start('aruspice', { save: healer.save() });
  rested.hero.hpRegen = 0;
  rested.hero.mastery = 0;
  advance(rested, 359);
  assert.equal(rested.hero.hp, 1);
  advance(rested, 2);
  assert.ok(rested.hero.hp > 1);
});

test('Surf arrastra al rival de la trayectoria, sin mover a los que están al costado', () => {
  const game = start('conjurador', { enemies: [
    { id: 'frente', kind: 'thug', x: 1, z: 0 }, { id: 'lado', kind: 'thug', x: 1, z: 2 }
  ] });
  const [, enemy, side] = game.units;
  assert.ok(game.cast('surf'));
  assert.ok(game.hero.x > 3);
  assert.ok(enemy.x > 1);
  assert.equal(side.x, 1);
  assert.equal(game.cast('surf'), false);
});

test('Surf no alcanza al enemigo detrás de un familiar que frena el desplazamiento', () => {
  const game = start('conjurador', { x: 3 });
  const enemy = game.units[1];
  game.units.push({ id: 'familiar', team: 'hero', hp: 5, x: 1.5, y: 0, z: 0, radius: 0.24 });
  assert.ok(game.cast('surf'));
  assert.ok(game.hero.x > 0 && game.hero.x < 1.5);
  assert.equal(enemy.x, 3);
  assert.equal(enemy.hp, enemy.maxHp);
});

test('Frenesí de desafío provoca a los enemigos cercanos y Rebuscar repone cuchillos durante el combate', () => {
  const game = start('barbaro', { x: 0.7, ownsEquipment: () => true, save: { combat: { classCombat: { charges: 2 } } } });
  const loadout = game.loadout;
  assert.equal(game.equip({ ...loadout, talent: 'baScavenge', learned: [...loadout.learned.slice(0, -1), 'baFrenzyChallenge'] }), '');
  advance(game, 1);
  assert.ok(game.inCombat);
  assert.match(game.equip(loadout), /durante el combate/);
  assert.ok(game.cast('baFrenzyChallenge'));
  assert.equal(game.units[1].tauntedBy, game.hero.id);
  advance(game, 1);
  assert.equal(game.inventory.knife, 1);
  const resumed = start('barbaro', { x: 0.7, save: game.save(), ownsEquipment: () => true });
  advance(resumed, 1);
  assert.equal(resumed.inventory.knife, 1);
  assert.ok(resumed.assign(0, 0, 'throwKnife'));
});

test('el Aura y el Grito de guerra siguen activos juntos durante el combate', () => {
  const hits = [];
  const game = start('barbaro', {
    x: 0.7, attributes: { ...SESSION_ATTRIBUTES, pericia: 0 },
    onEvent: event => { if (event.kind === 'hit') hits.push(event); }
  });
  assert.equal(game.equip({ ...game.loadout, armor: 0 }), '');
  const rival = game.units[1];
  Object.assign(rival, { hp: 100, damage: 3 });
  assert.ok(game.cast('guardAura'));
  advance(game, 60);
  assert.ok(game.cast('cry'));
  assert.ok(game.cast('strike'));
  assert.equal(hits.find(hit => hit.target === rival.id).damage,
    KITS.barbaro.skills.strike.damage + KITS.barbaro.skills.cry.empower + game.hero.mastery);
  advance(game, 240);
  const guarded = hits.filter(hit => hit.target === 'hero');
  assert.ok(guarded.length >= 3);
  assert.ok(guarded.every(hit => hit.damage === 1));
  advance(game, 100);
  assert.equal(hits.at(-1).target, 'hero');
  assert.equal(hits.at(-1).damage, 3);
});

test('un Frenesí de desafío y un Aura de protección duran por separado', () => {
  const combat = createClassCombat('barbaro');
  const { baFrenzyChallenge, guardAura, cry } = KITS.barbaro.skills;
  combat.successfulHit('basic');
  combat.successfulHit('basic');
  combat.cast(baFrenzyChallenge, 0);
  combat.cast(guardAura, 2);
  combat.cast(cry, 3);
  assert.equal(combat.guard(4.99), baFrenzyChallenge.guard);
  assert.equal(combat.guard(5), guardAura.guard);
  assert.equal(combat.guard(7), 0);
  assert.equal(combat.empowered(7.99), cry.empower);
});

test('Grito de guerra y Frenesí de guerra potencian juntos solo el siguiente ataque', () => {
  const { baFrenzyWar, cry } = KITS.barbaro.skills;
  for (const [attackTime, expected] of [[3, baFrenzyWar.empower + cry.empower], [5, cry.empower]]) {
    const combat = createClassCombat('barbaro');
    combat.successfulHit('basic');
    combat.successfulHit('basic');
    combat.cast(baFrenzyWar, 0);
    combat.cast(cry, 2);
    assert.equal(combat.empowered(attackTime), expected);
    assert.equal(combat.empowered(attackTime + 1), 0);
  }
});

test('las siete clases tienen un solo héroe, una técnica inicial y una identidad de clase', () => {
  for (const [cls, id, resource] of [
    ['arcanista', 'acDis', 'Taquiones'], ['aruspice', 'spiral', 'Virtud'], ['conjurador', 'fireball', 'Bariones'],
    ['evocador', 'viridian', 'Éter'], ['barbaro', 'strike', 'Ira'], ['encantador', 'pulse', 'Sobremarcha'],
    ['mistico', 'imitate', 'Eco']
  ]) {
    const events = [];
    const game = start(cls, { x: 1.2, onEvent: event => events.push(event) });
    assert.deepEqual(game.units.filter(unit => unit.team === 'hero'), [game.hero], cls);
    assert.equal(game.classResource.name, resource);
    assert.ok(game.use(0), cls);
    assert.ok(events.some(event => event.kind === 'cast' && event.skill === id), cls);
    assert.ok(game.hero.fv < game.hero.maxFv);
  }
});

test('Imitar aprende un patrón y Eco lo reproduce gastando FV, sin pagar por intentos inválidos', () => {
  const empty = start('mistico');
  assert.equal(empty.cast('imitate'), false);
  assert.equal(empty.cast('link'), false);
  assert.equal(empty.hero.fv, empty.hero.maxFv);
  assert.deepEqual(empty.hero.cooldowns, {});
  const events = [];
  const game = start('mistico', { x: 1.2, onEvent: event => events.push(event) });
  assert.equal(game.cast('echo'), false);
  assert.equal(game.hero.cooldowns.echo, undefined);
  Object.assign(game.units[1], { hp: 40, maxHp: 40 });
  assert.ok(game.cast('imitate'));
  assert.equal(game.classResource.value, 3);
  const before = game.hero.fv;
  assert.ok(game.cast('echo'));
  assert.equal(game.hero.fv, before - KITS.mistico.skills.echo.fv);
  assert.equal(game.classResource.value, 3);
  assert.equal(events.find(event => event.skill === 'echo').type, game.units[1].pattern.type);
});

test('Imitar acierta al rival válido más cercano aunque el héroe apunte en otra dirección', () => {
  const game = start('mistico', { enemies: [
    { id: 'lejos', kind: 'thug', x: 3, z: 0 },
    { id: 'cerca', kind: 'thug', x: -1, z: 0 },
    { id: 'elevado', kind: 'thug', x: 0, z: 0.5 }
  ] });
  const [, far, near, high] = game.units;
  high.y = 10;
  assert.ok(game.cast('imitate'));
  assert.ok(near.hp < near.maxHp);
  assert.equal(far.hp, far.maxHp);
  assert.equal(high.hp, high.maxHp);
  assert.deepEqual(game.hero.aim, { x: 1, z: 0 });
});

test('Vínculo elige al aliado válido más cercano y sus ecos posteriores gastan FV', () => {
  const events = [];
  const game = start('mistico', { onEvent: event => events.push(event) });
  const ally = (id, x, type) => ({ id, x, y: 0, z: 0, hp: 5, team: 'hero', pattern: { type, range: 4 }, damage: 2 });
  game.units.push(ally('lejos', 2, 'arc'), ally('cerca', -1, 'projectile'));
  game.hero.fv = 0;
  assert.equal(game.cast('link'), false);
  assert.equal(game.hero.cooldowns.link, undefined);
  game.hero.fv = 1;
  assert.ok(game.cast('link'));
  assert.equal(game.hero.fv, 0);
  assert.equal(game.cast('echoBlow'), false);
  game.hero.fv = 2;
  assert.ok(game.cast('echo'));
  assert.equal(game.hero.fv, 1);
  assert.equal(events.find(event => event.skill === 'echo').type, 'projectile');
  assert.equal(game.cast('echoBlow'), false);
  assert.equal(game.cast('echoCast'), false);
  assert.equal(game.hero.fv, 1);
  assert.equal(game.hero.cooldowns.echoBlow, undefined);
  assert.equal(game.hero.cooldowns.echoCast, undefined);
});

test('Ataque y Magia imitados se habilitan al copiar un enemigo con Imitar', () => {
  const game = start('mistico', { x: 1.2 });
  assert.equal(game.cast('echoBlow'), false);
  assert.equal(game.cast('echoCast'), false);
  assert.ok(game.cast('imitate'));
  const resumed = start('mistico', { save: game.save() });
  assert.ok(resumed.cast('echoBlow'));
  assert.ok(resumed.cast('echoCast'));
});

test('solo Arcanista y los Frenesís del Bárbaro pueden gastar un recurso distinto de FV', () => {
  for (const [cls, kit] of Object.entries(KITS)) {
    for (const [id, skill] of Object.entries(kit.skills)) {
      const exception = cls === 'arcanista' && id === 'acTransfusion' || cls === 'barbaro' && id.startsWith('baFrenzy');
      assert.ok(exception ? skill.resource > 0 && skill.fv === 0 : skill.fv > 0, id);
      if (!exception && cls !== 'arcanista') assert.equal(skill.resource, undefined, id);
    }
  }
  const mage = start('arcanista', { x: 0.85 });
  mage.units[1].hp = 50;
  assert.equal(mage.equip({ ...mage.loadout, learned: ['acDis', 'acHaste', 'acTransfusion'] }), '');
  assert.ok(mage.cast('acDis'));
  const spent = mage.hero.fv;
  assert.ok(mage.cast('acHaste'));
  assert.equal(mage.hero.fv, spent - 2);
  assert.equal(mage.cast('acTransfusion'), false);
  advance(mage, 150);
  assert.ok(mage.cast('acDis'));
  Object.assign(mage.hero, { hp: 5, fv: 0 });
  assert.ok(mage.cast('acTransfusion'));
  assert.equal(mage.hero.hp, 8);
  assert.equal(mage.hero.fv, 2);
  assert.equal(mage.classResource.value, 0);

  const barbarian = start('barbaro', { x: 0.7, attributes: { ...SESSION_ATTRIBUTES, pericia: 0 } });
  barbarian.units[1].hp = 50;
  barbarian.hero.fv = 0;
  assert.equal(barbarian.cast('baFrenzyCombat'), false);
  assert.ok(barbarian.cast('basic'));
  advance(barbarian, 55);
  assert.ok(barbarian.cast('basic'));
  barbarian.hero.fv = 0;
  const anger = barbarian.classResource.value;
  assert.ok(barbarian.cast('baFrenzyCombat'));
  assert.equal(barbarian.classResource.value, anger - 2);
  assert.equal(barbarian.hero.fv, 0);
});

test('Maestría aumenta el daño tanto al imitar como al repetir el ataque', () => {
  const damage = maestria => {
    const game = start('mistico', { x: 0.85, attributes: { ...SESSION_ATTRIBUTES, maestria } });
    const rival = game.units[1];
    rival.hp = 50;
    assert.ok(game.cast('imitate'));
    const remaining = rival.hp;
    assert.ok(game.cast('echo'));
    return [50 - remaining, remaining - rival.hp];
  };
  const [imitate, echo] = damage(0);
  assert.deepEqual(damage(6), [imitate + 2, echo + 2]);
});

test('armas de catálogo cambian geometría, alcance, daño y crítico', () => {
  const sword = start('arcanista', { x: 4 });
  assert.ok(sword.cast('basic'));
  assert.equal(sword.projectiles.length, 0);
  assert.equal(sword.units[1].hp, sword.units[1].maxHp);
  const pistol = start('arcanista', { x: 4 });
  assert.equal(pistol.equip({ ...pistol.loadout, weapon: 3 }), '');
  assert.ok(pistol.cast('basic'));
  assert.equal(pistol.projectiles.length, 1);
  advance(pistol, 18);
  assert.ok(pistol.units[1].hp < pistol.units[1].maxHp);
  const dagger = start('arcanista', { x: 0.85 });
  assert.equal(dagger.equip({ ...dagger.loadout, weapon: 5 }), '');
  assert.ok(dagger.hero.crit > sword.hero.crit);
  dagger.hero.meter = 0.95;
  assert.ok(dagger.cast('basic'));
  assert.equal(dagger.units[1].hp, 0);
});

test('armadura equipada absorbe daño, se desgasta y se puede reparar', () => {
  const attributes = { ...SESSION_ATTRIBUTES, pericia: 0 };
  const bare = start('arcanista', { x: 0.7, attributes });
  assert.equal(bare.equip({ ...bare.loadout, armor: 0 }), '');
  const armored = start('arcanista', { x: 0.7, attributes });
  assert.equal(armored.equip({ ...armored.loadout, armor: 2 }), '');
  assert.ok(armored.hero.armor > bare.hero.armor);
  assert.ok(armored.hero.maxDurability > bare.hero.maxDurability);
  const before = armored.hero.durability;
  advance(bare, 29);
  advance(armored, 29);
  assert.ok(bare.hero.hp < armored.hero.hp);
  assert.equal(armored.hero.durability, before - 1);
  armored.units[1].hp = 0;
  assert.ok(armored.recover('repair'));
  advance(armored, 180);
  assert.equal(armored.hero.durability, armored.hero.maxDurability);
});

test('cada armadura conserva su propio desgaste incluso al recargar con ropa', async () => {
  const records = new Map();
  const storage = { getItem: key => records.get(key) ?? null, setItem: (key, value) => records.set(key, value) };
  const store = createRealtimeStore(storage);
  const game = start();
  const original = game.loadout;
  game.hero.durability = 2;
  assert.equal(game.equip({ ...original, armor: 2 }), '');
  game.hero.durability = 0;
  assert.equal(game.equip({ ...original, armor: 0 }), '');
  assert.equal(game.hero.durability, 0);
  await store.save(game.save());
  const restored = start('arcanista', { save: createRealtimeStore(storage).load() });
  assert.equal(restored.equip(original), '');
  assert.equal(restored.hero.durability, 2);
  assert.equal(restored.equip({ ...original, armor: 2 }), '');
  assert.equal(restored.hero.durability, 0);
});

test('volver al inicio de Cazal tras caer no repara ninguna armadura', async () => {
  for (const wear of [0, 2]) {
    const records = new Map();
    const storage = { getItem: key => records.get(key) ?? null, setItem: (key, value) => records.set(key, value) };
    const store = createRealtimeStore(storage);
    const game = start();
    const original = game.loadout;
    game.hero.durability = 1;
    assert.equal(game.equip({ ...original, armor: 2 }), '');
    Object.assign(game.hero, { hp: 0, fv: 0, x: 4, durability: wear });
    const snapshot = game.save();
    delete snapshot.hero;
    await store.save(snapshot);
    const restored = start('arcanista', { save: createRealtimeStore(storage).load() });
    assert.equal(restored.hero.hp, restored.hero.maxHp);
    assert.equal(restored.hero.fv, restored.hero.maxFv);
    assert.equal(restored.hero.x, 0);
    assert.equal(restored.loadout.armor, 2);
    assert.equal(restored.hero.durability, wear);
    assert.equal(restored.equip(original), '');
    assert.equal(restored.hero.durability, 1);
  }
});

test('reliquia, equipo auxiliar y talento alteran combate; Fuerza e Intelecto rechazan excesos', () => {
  const game = start('arcanista', { x: 0.85, attributes: { ...SESSION_ATTRIBUTES, fuerza: 1, intelecto: 1 } });
  const base = game.loadout;
  assert.match(game.equip({ ...base, weapon: 10 }), /Fuerza/);
  assert.match(game.equip({ ...base, learned: ['acDis', 'acPull', 'acPush'] }), /Intelecto/);
  assert.match(game.equip({ ...base, talent: 'baAgility' }), /no pertenece/);
  assert.match(game.equip({ ...base, relics: ['heart', 'heart'] }), /no válida/);
  assert.deepEqual(game.loadout, base);
  const fv = game.hero.maxFv;
  assert.equal(game.equip({ ...base, offhand: 'knife', talent: 'acSky', relics: ['whetstone', 'willAmulet'] }), '');
  assert.equal(game.hero.maxFv, fv + 2);
  game.units[1].hp = 30;
  assert.ok(game.cast('basic'));
  assert.equal(game.units[1].hp, 21);
  assert.equal(game.equip({ ...base, learned: [] }), '');
  assert.equal(game.use(0), false);
  assert.equal(game.assign(0, 0, 'acDis'), false);
  assert.equal(game.cast('acDis'), false);
});

test('el cuchillo auxiliar añade su daño una sola vez al ataque básico y a Corte de vacío', () => {
  for (const skill of ['basic', 'acVoid']) {
    const damage = offhand => {
      const game = start('arcanista', { x: 0.85 });
      assert.equal(game.equip({ ...game.loadout, talent: 'acVoidEdge', offhand }), '');
      game.units[1].hp = 50;
      assert.ok(game.cast(skill));
      return 50 - game.units[1].hp;
    };
    assert.equal(damage('knife') - damage('none'), 1, skill);
  }
});

test('el guardado RT antiguo se abre, el equipo se restaura y nunca escribe en el Archivo', async () => {
  const original = '{ "legacy":true }';
  const records = new Map([['tq:campaign:fixture', original], ['tq-cazal-v5', original],
    [SAVE_KEY, '{"defeated":[],"coins":3}']]);
  const storage = { getItem: key => records.get(key) ?? null, setItem: (key, value) => records.set(key, value) };
  const store = createRealtimeStore(storage);
  const game = start('arcanista', { save: store.load() });
  assert.equal(game.coins, 3);
  const loadout = { ...game.loadout, weapon: 3, armor: 2, offhand: 'shield', relics: ['heart'],
    talent: 'acSky', learned: ['acDrain'] };
  assert.equal(game.equip(loadout), '');
  await store.save(game.save());
  const reopened = start('arcanista', { save: createRealtimeStore(storage).load() });
  assert.deepEqual(reopened.loadout, loadout);
  assert.equal(reopened.bars[0][0], 'acDrain');
  assert.ok(reopened.use(0));
  assert.equal(records.get('tq:campaign:fixture'), original);
  assert.equal(records.get('tq-cazal-v5'), original);
  records.set(SAVE_KEY, JSON.stringify({ ...game.save(), loadout: { ...loadout, armor: -1 } }));
  assert.throws(() => createRealtimeStore(storage).load(), /no válida/);
});
