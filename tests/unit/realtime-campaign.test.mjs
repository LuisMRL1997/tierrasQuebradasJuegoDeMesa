import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { applyEffects } from '../../js/exploration/conditions.mjs';
import { merchantStock } from '../../js/exploration/region-encounters.mjs';
import { knowsPosition } from '../../js/exploration/spatial-discovery.mjs';
import { choose, open } from '../../js/exploration/story.mjs';
import { loadMap } from '../../js/scenarios3d/registry.mjs';
import { createCampaign, crossPortal, nearbyAction, surveyCampaign } from '../../js/realtime/campaign.mjs';
import { awardVictory, effectiveAttributes, newProgress, rewardQuests, takeSecret } from '../../js/realtime/campaign-rewards.mjs';
import { cazalCombatants } from '../../js/realtime/cazal.mjs';
import { createCharacter } from '../../js/realtime/character.mjs';
import { loadoutChoices, loadoutProfile, ownsLoadout, SESSION_ATTRIBUTES } from '../../js/realtime/loadout.mjs';
import { KITS } from '../../js/realtime/kits.mjs';
import { realtimeLibrary } from '../../js/realtime/library.mjs';
import { merchantOffers, trade } from '../../js/realtime/merchant.mjs';
import { createSimulation } from '../../js/realtime/simulation.mjs';
import { RAT_PRINCE_SUMMON_COOLDOWN } from '../../js/realtime/timing.mjs';
import { CAMPAIGN_SAVE_KEY, createRealtimeStore } from '../../js/realtime/store.mjs';

const map = id => loadMap(id, async url => ({ ok: true, text: () => readFile(url, 'utf8') }));
const hero = () => createCharacter({ name: '  Alba ', cls: 'mistico',
  attributes: { ...SESSION_ATTRIBUTES, aguante: 4, suerte: 2 }, appearance: { body: 'humanoid_female', shirtColor: '#4321FE' } });
const memory = (records = new Map()) => ({
  getItem: key => records.get(key) ?? null,
  setItem: (key, value) => records.set(key, value),
  removeItem: key => records.delete(key),
  key: index => [...records.keys()][index] ?? null,
  get length() { return records.size; }
});
const campaignStore = storage => createRealtimeStore(storage, undefined, undefined, { campaign: true });
const snapshot = () => ({ character: hero(), coins: 0, defeated: [], campaign: createCampaign('Alba'), progress: newProgress() });

test('el equipo legado sigue disponible después de quitarlo, guardar y recargar', async () => {
  const initial = { weapon: 0, armor: 1, offhand: 'none' };
  const equipped = { weapon: 3, armor: 4, offhand: 'knife', gloves: 'crocodileGloves', boots: 'burrowBoots',
    relics: ['heart'], talent: '', learned: [] };
  const arena = { size: { width: 20, depth: 20 }, terrain: [], objects: [], npcs: [], colliders: [] };
  const play = save => createSimulation({ map: arena, spawn: { x: 0, z: 0 }, save, cls: save.character.cls,
    attributes: save.character.attributes, skills: KITS.mistico.skills, enableLoadout: true, initialEquipment: initial,
    ownsEquipment: next => ownsLoadout(next, initial, save.progress.loot) });
  for (const hasStarter of [false, true]) {
    const save = { ...snapshot(), loadout: equipped };
    if (hasStarter) save.character.equipment = initial;
    else delete save.progress;
    const storage = memory(new Map([[CAMPAIGN_SAVE_KEY, JSON.stringify(save)]]));
    const store = campaignStore(storage);
    assert.deepEqual(store.load(), save);
    const legacy = await store.loadForPlay();
    assert.deepEqual(campaignStore(storage).load(), legacy);
    const game = play(legacy);
    assert.equal(game.loadoutWarning, '');
    assert.equal(game.equip({ ...equipped, ...initial, armor: 0, gloves: '', boots: '', relics: [] }), '');
    await store.save({ ...legacy, ...game.save() });
    const reloaded = await campaignStore(storage).loadForPlay();
    const { loot } = reloaded.progress;
    assert.equal(loot.length, 6);
    assert.ok(ownsLoadout(equipped, initial, loot));
    assert.ok(loadoutChoices('mistico', ['heart'], loot, initial).offhands.some(item => item.id === 'knife'));
    assert.equal(play(reloaded).equip(equipped), '');
  }
});

test('una partida anterior abre con el equipo migrado en memoria aunque el almacenamiento esté lleno', async () => {
  const legacy = { ...snapshot(), loadout: { weapon: 0, armor: 1, offhand: 'knife',
    relics: ['heart'], talent: '', learned: [] } };
  const raw = JSON.stringify(legacy);
  const storage = memory(new Map([[CAMPAIGN_SAVE_KEY, raw]]));
  const write = storage.setItem;
  storage.setItem = () => { throw new DOMException('Almacenamiento lleno', 'QuotaExceededError'); };
  const library = realtimeLibrary(storage);
  const slot = library.last;
  const store = library.open(slot);
  let notices = 0;
  const opened = await store.loadForPlay(() => notices++);
  assert.equal(notices, 1);
  assert.equal(library.select(slot), false);
  assert.deepEqual(opened.loadout, legacy.loadout);
  assert.ok(ownsLoadout(opened.loadout, { weapon: 0, armor: 0, offhand: 'none' }, opened.progress.loot));
  assert.equal(storage.getItem(CAMPAIGN_SAVE_KEY), raw);
  storage.setItem = write;
  await store.save(opened);
  assert.deepEqual(campaignStore(storage).load(), opened);
});

test('la migración de equipo no inventa objetos y no reescribe un guardado inválido', async () => {
  const storage = memory();
  const store = campaignStore(storage);
  assert.deepEqual(await store.loadForPlay(), {});
  assert.equal(storage.length, 0);
  await store.save(snapshot());
  assert.deepEqual((await store.loadForPlay()).progress.loot, []);
  const invalid = JSON.stringify({ ...snapshot(), loadout: { armor: -1 } });
  storage.setItem(CAMPAIGN_SAVE_KEY, invalid);
  await assert.rejects(store.loadForPlay(), /no válida/);
  assert.equal(storage.getItem(CAMPAIGN_SAVE_KEY), invalid);
});

test('el creador guarda un solo héroe personalizado sin tocar el archivo por turnos', async () => {
  const old = '{ "legacy": true }';
  const campaign = '{ "party": [1, 2] }';
  const storage = memory(new Map([['tq-cazal-v5', old], ['tq:campaign:1', campaign]]));
  const store = campaignStore(storage);
  assert.deepEqual(store.load(), {});
  const save = snapshot();
  await store.save(save);
  assert.deepEqual(campaignStore(storage).load(), save);
  assert.equal(save.character.name, 'Alba');
  assert.equal(save.character.appearance.shirtColor, '#4321FE');
  assert.equal(save.character.attributes.aguante, 4);
  assert.equal(storage.getItem('tq-cazal-v5'), old);
  assert.equal(storage.getItem('tq:campaign:1'), campaign);
  assert.throws(() => createCharacter({ ...hero(), attributes: { ...SESSION_ATTRIBUTES, aguante: 9 } }), /reparte/);
  save.campaign.participants.push({ id: 'otro', x: 0, z: 0 });
  storage.setItem(CAMPAIGN_SAVE_KEY, JSON.stringify(save));
  assert.throws(() => campaignStore(storage).load(), /no válida/);
});

test('el archivo RT conserva la partida anterior y abre un segundo héroe en la oficina', async () => {
  const first = snapshot();
  first.campaign.scenario = 'cazal-streets';
  const legacy = JSON.stringify(first);
  const storage = memory(new Map([[CAMPAIGN_SAVE_KEY, legacy], ['tq:campaign:1', 'por-turnos']]));
  const library = realtimeLibrary(storage);
  const slot = '7ddc33bb-4021-4f09-846f-01a8247fe68b';
  const newHero = createCharacter({ ...hero(), name: 'Iria', cls: 'barbaro' });
  const second = { ...snapshot(), character: newHero, campaign: createCampaign(newHero.name) };
  await library.open(slot).save(second);
  library.select(slot);
  assert.equal(library.last, slot);
  assert.deepEqual(library.list().map(item => item.character.name), ['Alba', 'Iria']);
  assert.equal(library.open(slot).load().campaign.scenario, 'alveric-office');
  assert.equal(library.open('anterior').load().campaign.scenario, 'cazal-streets');
  assert.equal(storage.getItem(CAMPAIGN_SAVE_KEY), legacy);
  library.remove(slot);
  assert.equal(library.last, 'anterior');
  assert.equal(storage.getItem('tq:campaign:1'), 'por-turnos');
});

test('al borrar la última partida se continúa la anterior más reciente, o ninguna si no queda otra', async () => {
  const storage = memory();
  const library = realtimeLibrary(storage);
  const slots = [1, 2, 3].map(id => `7ddc33bb-4021-4f09-846f-01a8247fe68${id}`);
  for (const slot of slots) await library.open(slot).save(snapshot());
  for (const slot of [slots[2], slots[0], slots[1]]) library.select(slot);
  library.remove(slots[1]);
  const reopened = realtimeLibrary(storage);
  assert.equal(reopened.last, slots[0]);
  reopened.remove(slots[0]);
  assert.equal(reopened.last, slots[2]);
  reopened.remove(slots[2]);
  assert.equal(reopened.last, null);
});

test('puertas y atajos usan sus entradas canónicas y conservan la niebla explorada', async () => {
  const save = snapshot();
  let scene = await map('cazal-streets');
  let state = { ...save.campaign, scenario: scene.id };
  async function cross(id) {
    const portal = scene.transitions.find(item => item.id === id);
    const next = await crossPortal(state, scene, portal, map);
    if (!next.state) return next;
    state = next.state;
    scene = await map(state.scenario);
    assert.equal(next.spawn.id, portal.spawn);
    return next;
  }
  const plaza = scene.spawns.find(spawn => spawn.id === 'plaza');
  assert.equal(knowsPosition(state, scene, plaza), false);
  state = surveyCampaign(state, scene, plaza);
  assert.equal(knowsPosition(state, scene, plaza), true);
  assert.equal((await cross('puerta-fabrica')).state, undefined);
  await cross('puerta-oficina');
  await cross('puerta-calle');
  await cross('boca-alcantarilla');
  assert.equal((await cross('paso-mantenimiento')).state, undefined);
  state = applyEffects(state, ['set:registrado-registro-compuerta']);
  await cross('paso-mantenimiento');
  await cross('derrumbe-cuevas');
  assert.equal((await cross('grieta-retorno')).state, undefined);
  state = { ...state, encounters: ['principe-rata'] };
  await cross('grieta-retorno');
  const storage = memory();
  await campaignStore(storage).save({ ...save, campaign: state });
  const restored = campaignStore(storage).load().campaign;
  assert.equal(restored.scenario, 'cazal-streets');
  assert.equal(knowsPosition(restored, scene, plaza), true);
  assert.ok(restored.visited.includes('cazal-rat-caves'));
});

test('Alveric inicia la historia; misión, tienda y cofre otorgan recompensas una sola vez cuando corresponde', async () => {
  const office = await map('alveric-office');
  const street = await map('cazal-streets');
  const cave = await map('cazal-rat-caves');
  const progress = newProgress();
  const game = createSimulation({ map: office, spawn: office.spawns[0], save: { coins: 10 } });
  const alveric = office.interactions.find(item => item.id === 'hablar-alveric');
  const session = createCampaign('Alba');
  assert.equal(nearbyAction(session, office, alveric)?.item.id, alveric.id);
  const introduction = open(session, office, alveric);
  const accepted = choose(introduction.state, alveric, introduction.page.options[0]).state;
  assert.equal(accepted.quests['nino-desaparecido'], 'accepted');
  const stand = street.interactions.find(item => item.id === 'mercader-alimentos');
  const conversation = open(accepted, street, stand);
  const offer = conversation.page.options.find(option => option.effects?.includes('quest:comerciante-amenazado:accepted'));
  const requested = choose(conversation.state, stand, offer).state;
  const done = { ...requested, encounters: ['malandros-sur'] };
  const report = open(done, street, stand);
  const finish = report.page.options.find(option => option.effects?.includes('quest:comerciante-amenazado:done'));
  const completed = choose(report.state, stand, finish).state;
  assert.deepEqual(rewardQuests(progress, report.state, completed, game), ['8 monedas']);
  assert.deepEqual(rewardQuests(progress, completed, completed, game), []);
  const [bread] = merchantOffers({ sells: 'food', stock: ['bread'] });
  assert.match(trade(game, progress, bread, 'buy'), /comprado/);
  assert.equal(game.inventory.bread, 3);
  assert.equal(game.coins, 15);
  assert.match(trade(game, progress, { ...bread, price: 150 }, 'buy'), /suficientes/);
  const chest = cave.interactions.find(item => item.id === 'cofre-grieta');
  assert.equal(takeSecret(progress, completed, cave, chest, game, () => 0), null);
  const unlocked = { ...completed, encounters: [...completed.encounters, 'principe-rata'] };
  const found = takeSecret(progress, unlocked, cave, chest, game, () => 0);
  assert.match(found.text, /Manual de Intelecto/);
  assert.match(takeSecret(progress, found.state, cave, chest, game, () => 0).text, /nada/);
  assert.equal(effectiveAttributes(hero(), progress).intelecto, SESSION_ATTRIBUTES.intelecto + 1);
});

test('las bolsas y las acciones arrojadizas usan contadores independientes', () => {
  const stall = merchantStock('cazal-streets', 'mercader-arrojadizas');
  assert.equal(stall.sells, 'throwables');
  const offers = merchantOffers(stall);
  assert.ok(!offers.some(item => item.key === 'stone'));
  const game = { coins: 10, inventory: { thrown: 8 }, changeCoins: () => assert.fail('No debe cobrar') };
  assert.match(trade(game, newProgress(), { kind: 'throwables', price: 3, count: 5 }, 'buy'), /no está disponible/);
  assert.deepEqual(game.inventory, { thrown: 8 });
  const arena = { size: { width: 20, depth: 20 }, terrain: [], objects: [], npcs: [], colliders: [] };
  const session = createSimulation({ map: arena, spawn: { x: 0, z: 0 }, save: { coins: 20 } });
  const knives = offers.find(item => item.key === 'knife');
  assert.match(trade(session, newProgress(), knives, 'buy'), /comprado/);
  assert.equal(session.inventory.shuriken, 0);
  assert.equal(session.inventory.knife, knives.count);
  assert.ok(session.assign(0, 0, 'throwKnife'));
  assert.ok(session.use(0));
  assert.equal(session.inventory.knife, knives.count - 1);
  assert.equal(session.projectiles.length, 1);
  assert.equal(session.cast('throwDisc'), false);
  assert.ok(session.cast('throwStone'));
});

test('solo se equipa botín poseído; guantes y botas usan sus propiedades de catálogo', () => {
  const arena = { size: { width: 20, depth: 20 }, terrain: [], objects: [], npcs: [], colliders: [] };
  const initial = { weapon: 0, armor: 1, offhand: 'none' };
  const loot = [];
  const attrs = { ...SESSION_ATTRIBUTES, pericia: 8 };
  const game = createSimulation({ map: arena, spawn: { x: 0, z: 0 }, attributes: attrs, enableLoadout: true,
    skills: KITS.arcanista.skills, initialEquipment: initial, ownsEquipment: state => ownsLoadout(state, initial, loot) });
  const kit = { ...game.loadout, gloves: 'crocodileGloves', boots: 'crocodileBoots' };
  assert.match(game.equip(kit), /posees/);
  assert.match(game.equip({ ...game.loadout, relics: ['heart'] }), /posees/);
  const before = loadoutProfile(game.loadout, 'arcanista', attrs);
  for (const key of [kit.gloves, kit.boots]) loot.push({ category: 'gear', key: `accessory:${key}` });
  assert.equal(game.equip(kit), '');
  assert.equal(game.hero.accessoryArmor, 2);
  assert.equal(game.hero.savedAt.length, before.stats.saves + 1);
  assert.ok(game.hero.speed > before.stats.speed);
});

test('al volver con más nivel los enemigos intactos ganan PS completos y los heridos conservan sus PS', async () => {
  const sewer = await map('cazal-sewers');
  const low = cazalCombatants(sewer, 1);
  const high = cazalCombatants(sewer, 10);
  const scaled = low.filter(enemy => high.some(next => next.id === enemy.id && next.foe.hp > enemy.foe.hp));
  assert.ok(scaled.length >= 2);
  const options = { map: sewer, spawn: sewer.spawns[0] };
  const game = createSimulation({ ...options, enemies: low });
  const intact = game.units.find(unit => unit.id === scaled[0].id);
  const wounded = game.units.find(unit => unit.id === scaled[1].id);
  wounded.hp -= 1;
  const store = createRealtimeStore(memory());
  await store.save(game.save());
  const restored = createSimulation({ ...options, enemies: high, save: store.load() });
  const fullAgain = restored.units.find(unit => unit.id === intact.id);
  assert.ok(fullAgain.maxHp > intact.maxHp);
  assert.equal(fullAgain.hp, fullAgain.maxHp);
  assert.equal(restored.units.find(unit => unit.id === wounded.id).hp, wounded.hp);
});

test('recargar respeta el máximo anterior aunque el guardado incluya PS para un enemigo intacto', async () => {
  const sewer = await map('cazal-sewers');
  const low = cazalCombatants(sewer, 1);
  const high = cazalCombatants(sewer, 10);
  const [enemy] = low.filter(unit => high.some(next => next.id === unit.id && next.foe.hp > unit.foe.hp));
  const options = { map: sewer, spawn: sewer.spawns[0] };
  const game = createSimulation({ ...options, enemies: [enemy] });
  const save = game.save();
  const entry = save.combat.enemies[enemy.id];
  const { maxHp } = game.units[1];
  const storage = memory();
  const store = createRealtimeStore(storage);
  for (const [hp, oldMaxHp, full] of [[maxHp, maxHp, true], [maxHp + 1, maxHp, true],
    [maxHp - 1, maxHp, false], [maxHp - 1, undefined, false]]) {
    Object.assign(entry, { hp, maxHp: oldMaxHp, rooted: 12 });
    await store.save(save);
    const visitedOtherZone = createSimulation({ ...options, save: store.load() });
    await store.save(visitedOtherZone.save());
    const restored = createSimulation({ ...options, enemies: high.filter(unit => unit.id === enemy.id), save: store.load() });
    const unit = restored.units[1];
    assert.ok(unit.maxHp > maxHp);
    assert.equal(unit.hp, full ? unit.maxHp : hp);
    assert.equal(unit.rooted, 12);
    assert.equal(restored.save().combat.enemies[enemy.id].maxHp, unit.maxHp);
  }
  for (const invalid of [-1, 0, '10', null]) {
    entry.maxHp = invalid;
    await store.save(save);
    assert.throws(() => store.load(), /no válida/);
  }
});

test('el Príncipe Rata empieza con su manada e invoca sin premio cada 60 segundos', async () => {
  const cave = await map('cazal-rat-caves');
  const pack = cazalCombatants(cave, 10, 4).filter(unit => unit.encounter === 'principe-rata');
  assert.equal(pack.filter(unit => unit.kind === 'rat').length, 5);
  const prince = pack.find(unit => unit.kind === 'ratPrince');
  const arena = { size: { width: 20, depth: 20 }, terrain: [], objects: [], npcs: [], colliders: [] };
  const rewards = [];
  const game = createSimulation({ map: arena, spawn: { x: 0, z: 0 }, playerCount: 4,
    enemies: [{ ...prince, x: 0.9, z: 0 }], onEvent: event => { if (event.kind === 'reward') rewards.push(event); } });
  const boss = game.units[1];
  assert.deepEqual([boss.hp, boss.damage, boss.armor, boss.durability], [5, 3, 1, 3]);
  game.hero.hp = game.hero.maxHp = 10000;
  game.advance(1 / 60);
  assert.equal(boss.nextSummon - game.time, RAT_PRINCE_SUMMON_COOLDOWN);
  const summons = () => game.units.filter(unit => unit.summoned);
  while (game.time < 59.9) game.advance(1 / 60);
  assert.equal(summons().length, 0);
  while (game.time < 125) game.advance(1 / 60);
  assert.ok(summons().length >= 2);
  const [rat] = summons();
  assert.deepEqual([rat.hp, rat.damage, rat.due], [3, 1, undefined]);
  rat.hp = 1;
  rat.x = -0.7;
  rat.z = 0;
  game.setIntent({ aimX: -1, aimZ: 0 });
  assert.ok(game.cast('basic'));
  assert.equal(rat.hp, 0);
  assert.equal(rewards.length, 0);
  assert.equal(game.coins, 0);
});

test('las técnicas de jefes regionales se anuncian durante la anticipación', async () => {
  const arena = { size: { width: 20, depth: 20 }, terrain: [], objects: [], npcs: [], colliders: [] };
  for (const [kind, expected] of [['sewerCrocodile', ['Giro mortal', 'Mandíbula trituradora']],
    ['mobster', ['Disparo a quemarropa', 'Bastonazo', 'Matasanos a sueldo']]]) {
    const observed = [];
    const game = createSimulation({ map: arena, spawn: { x: 0, z: 0 },
      enemies: [{ id: kind, kind, x: 0.7, z: 0, foe: { hp: 24, dmg: 3 } }],
      onEvent: event => { if (event.technique) observed.push(event.technique); } });
    game.units[1].hp = 5;
    game.units[1].rooted = 10;
    game.hero.hp = game.hero.maxHp = 10000;
    for (let frame = 0; frame < 360; frame++) game.advance(1 / 60);
    for (const name of expected) assert.ok(observed.includes(name), name);
    assert.ok(Object.keys(game.save().combat.enemies[kind].cooldowns).length >= expected.length);
  }
});

test('las técnicas regionales no aplican efectos secundarios si la armadura absorbe todo el daño', () => {
  const arena = { size: { width: 20, depth: 20 }, terrain: [], objects: [], npcs: [], colliders: [] };
  for (const [kind, status, wear] of [['thug', 'rooted', 1], ['knifer', 'bleed', 1], ['bruiser', null, 2]]) {
    for (const armor of [0, 99]) {
      const events = [];
      const game = createSimulation({ map: arena, spawn: { x: 0, z: 0 },
        enemies: [{ id: kind, kind, x: 0.7, z: 0, foe: { hp: 10, dmg: 2 } }],
        onEvent: event => { if (event.kind === 'hit') events.push(event); } });
      Object.assign(game.hero, { armor: armor || 1, durability: 5, savedAt: [] });
      if (!armor) game.units[1].damage = 4;
      while (!events.length && game.time < 2) game.advance(1 / 60);
      assert.equal(events.length, 1, kind);
      assert.equal(events[0].damage === 0, Boolean(armor), kind);
      if (status) assert.equal(Boolean(game.hero[status]), !armor, kind);
      assert.equal(game.hero.durability, 5 - (armor ? 1 : wear), kind);
    }
  }
});

test('la derrota del Cocodrilo da botín y experiencia acumulativa sin premiar invocaciones', async () => {
  const sewer = await map('cazal-sewers');
  const [boss] = cazalCombatants(sewer).filter(foe => foe.kind === 'sewerCrocodile');
  assert.ok(boss);
  const progress = newProgress();
  let { state } = awardVictory(progress, createCampaign('Alba'), 'malandros-sur', { xp: 25 });
  const events = [];
  const arena = { size: { width: 20, depth: 20 }, terrain: [], objects: [], npcs: [], colliders: [] };
  const game = createSimulation({
    map: arena, spawn: { x: 0, z: 0 }, enemies: [
      { ...boss, x: 1, z: 0 },
      { id: 'invocada', kind: 'rat', x: -1, z: 0, summoned: true }
    ], onEvent: event => events.push(event)
  });
  game.units[1].hp = game.units[2].hp = 1;
  game.setIntent({ aimX: -1, aimZ: 0 });
  assert.ok(game.cast('basic'));
  assert.equal(events.filter(event => event.kind === 'reward').length, 0);
  for (let frame = 0; frame < 40; frame++) game.advance(1 / 60);
  game.units[1].durability = 0;
  game.setIntent({ aimX: 1, aimZ: 0 });
  assert.ok(game.cast('basic'));
  const [victory] = events.filter(event => event.kind === 'reward');
  assert.equal(victory.encounter, 'cocodrilo');
  assert.equal(victory.reward.loot, 'crocodileHide');
  ({ state } = awardVictory(progress, state, victory.encounter, victory.reward));
  assert.ok(state.encounters.includes('cocodrilo'));
  assert.equal(progress.level, 2);
  assert.equal(progress.experience.partial, 10);
  assert.ok(progress.upgrade > 0 && progress.tp > 0);
  assert.equal(awardVictory(progress, state, victory.encounter, victory.reward).experience, null);
  assert.equal(game.coins, 12);
});
