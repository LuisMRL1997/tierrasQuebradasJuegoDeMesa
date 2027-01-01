import test from 'node:test';
import assert from 'node:assert/strict';
import { createCombatSession } from '../helpers/combat-session.mjs';
import { grantTurnKnife } from '../../js/systems/turn-knife.mjs';
import { ammoPriority } from '../../js/systems/ammunition.mjs';

function world(cls = 'barbaro', extra = {}) {
  const session = createCombatSession();
  session.render = () => {};
  session.save = () => true;
  // Agilidad suficiente para que las piedras lleguen más allá del cuerpo a cuerpo.
  const attrs = session.zeroAttrs();
  attrs[1] = 8;
  const hero = {
    id: 'p0', name: 'Ada', cls, attrs, level: 10, weapon: 0, hp: 100, fv: 20, actions: 9,
    attacks: 0, armor: 0, armorDur: 0, gear: { armor: 1, relics: [] }, talents: [], learned: {},
    inventory: { stone: 0, knife: 0, shuriken: 0, disc: 0, tomahawk: 0 }, conjured: {}, used: {}, talTurn: {},
    pain: {}, saves: 0, x: 1, y: 1, ...extra
  };
  const enemy = { id: 'e0', name: 'E0', hp: 10000, max: 10000, x: 2, y: 1, range: 1, armor: 0, armorDur: 0, stun: 0, root: 0 };
  session.state = {
    party: [hero], order: ['p0'], active: 0, phase: 'battle', enemies: [enemy], fam: [], walls: [], log: [],
    stage: 0, round: 1, airZones: [], geysers: [], acZones: []
  };
  session.acOmni = null;
  session.selected = 'move';
  return { session, hero, enemy };
}

const attack = (session, hero, enemy) => session.basicAttack.attackSkill(hero, enemy.x, enemy.y);

test('la interfaz recibe el ataque contextual de la sesión', () => {
  const { session } = world();
  assert.equal(typeof session.basicAttack?.attackSkill, 'function');
});

test('golpea cuerpo a cuerpo sin gastar munición y sigue en movimiento', () => {
  const { session, hero, enemy } = world('barbaro', { inventory: { knife: 2 } });
  assert.equal(attack(session, hero, enemy), 'hit');
  session.act(enemy.x, enemy.y);
  assert.ok(enemy.hp < enemy.max);
  assert.ok(hero.actions < 9);
  assert.equal(hero.inventory.knife, 2);
  assert.deepEqual([hero.x, hero.y, session.selected], [1, 1, 'move']);
});

test('a distancia agota la mejor munición y termina en piedras sin crear objetos', () => {
  const { session, hero, enemy } = world('barbaro', { inventory: { stone: 0, knife: 1 } });
  enemy.x = 3;
  assert.equal(attack(session, hero, enemy), 'throwKnife');
  session.act(enemy.x, enemy.y);
  assert.equal(hero.inventory.knife, 0);
  for (let shot = 0; shot < 2; shot++) {
    assert.equal(attack(session, hero, enemy), 'throwStone');
    session.act(enemy.x, enemy.y);
  }
  assert.equal(hero.inventory.stone, 0);
  assert.ok(enemy.hp < enemy.max);
});

test('fuera de alcance no ataca ni gasta', () => {
  const { session, hero, enemy } = world('barbaro', { inventory: { knife: 1 } });
  enemy.x = 9;
  enemy.y = 9;
  assert.equal(attack(session, hero, enemy), null);
  session.act(enemy.x, enemy.y);
  assert.deepEqual([hero.actions, hero.inventory.knife, enemy.hp], [9, 1, enemy.max]);
});

test('la prioridad elegida manda hasta agotarse', () => {
  const { session, hero, enemy } = world('barbaro', { inventory: { knife: 3, tomahawk: 3 } });
  enemy.x = 3;
  const strongest = ammoPriority(hero)[0];
  const weaker = strongest === 'throwKnife' ? 'throwTomahawk' : 'throwKnife';
  assert.equal(attack(session, hero, enemy), strongest);
  hero.combatPrefs = { ammo: [weaker] };
  assert.equal(attack(session, hero, enemy), weaker);
  hero.inventory[weaker === 'throwKnife' ? 'knife' : 'tomahawk'] = 0;
  assert.equal(attack(session, hero, enemy), strongest);
});

test('el cuchillo de turno no se duplica al repetir el inicio ni al recargar', () => {
  const { session, hero } = world('encantador', { talents: ['enCollector'] });
  grantTurnKnife(session, hero);
  grantTurnKnife(session, hero);
  assert.equal(hero.inventory.knife, 1);
  session.state = JSON.parse(JSON.stringify(session.state));
  const restored = session.state.party[0];
  grantTurnKnife(session, restored);
  assert.equal(restored.inventory.knife, 1);
  session.state.round++;
  grantTurnKnife(session, restored);
  assert.equal(restored.inventory.knife, 2);
});

test('una torreta sin carga dispara una piedra sin tocar el inventario', () => {
  const { session, hero, enemy } = world('encantador');
  session.state.fam.push({ id: 'f0', name: 'Torreta', owner: hero.id, turret32: true, hp: 10, range: 4, dmg: 2, n: 1, x: 1, y: 2, rounds32: [] });
  hero.actions = 0;
  session.endTurn();
  assert.ok(enemy.hp < enemy.max);
  assert.match(session.state.log.join('\n'), /Torreta · Piedra/);
  assert.equal(hero.inventory.stone, 0);
});

test('solo se cuenta el uso de habilidades que llegan a ejecutarse', () => {
  const { session, hero, enemy } = world('barbaro', { learned: { disarm: 1 } });
  session.selected = 'disarm';
  session.act(9, 9);
  assert.equal(hero.combatPrefs?.uses?.disarm, undefined);
  session.selected = 'disarm';
  session.act(enemy.x, enemy.y);
  assert.equal(hero.combatPrefs.uses.disarm, 1);
});

test('la Ráfaga sin la munición elegida tiene el alcance de las piedras', () => {
  const { session, hero, enemy } = world('arcanista', { learned: { acVolley: 1 }, inventory: { disc: 1 } });
  session.acAmmo = 'throwDisc';
  const range = () => session.skillDef(hero, 'acVolley')[2];
  const discs = range();
  hero.inventory.disc = 0;
  const stones = range();
  assert.equal(stones, session.ammoRange(hero, 'throwStone'));
  assert.ok(discs > stones);
  enemy.x = hero.x + discs;
  assert.equal(session.valid(hero, 'acVolley', enemy.x, enemy.y), false);
  enemy.x = hero.x + stones;
  assert.equal(session.valid(hero, 'acVolley', enemy.x, enemy.y), true);
  hero.inventory.disc = 1;
  enemy.x = hero.x + discs;
  assert.equal(session.valid(hero, 'acVolley', enemy.x, enemy.y), true);
});

test('Ráfaga cuesta 3/3/4/4/5 FV y Tallado mejora solamente sus piedras', () => {
  for (const [rank, fv] of [[1,3],[2,3],[3,4],[4,4],[5,5]]) {
    const { session, hero } = world('arcanista', { learned: { acVolley: rank } });
    assert.equal(session.skillDef(hero, 'acVolley')[3], fv);
  }
  for (const rank of [0,1,2,3]) {
    const talents = Array.from({ length: rank }, (_, i) => 'acCarve' + (i ? i + 1 : ''));
    const { session, hero, enemy } = world('arcanista', { learned: { acVolley: 1, acExtract: 1 }, talents });
    session.acAmmo = 'throwStone';
    const before = enemy.hp;
    session.selected = 'acVolley';
    session.act(enemy.x, enemy.y);
    assert.equal(hero.fv, 17);
    assert.equal(hero.actions, 8);
    assert.equal(before - enemy.hp, 3 * (session.ammoDamage(hero, 'throwStone', false) + 2 + rank));
    assert.equal(enemy.acEmbedded?.p0?.stone ?? 0, rank === 3 ? 3 : 0);
    assert.equal(hero.inventory.stone, 0);
    grantTurnKnife(session, hero);
    assert.equal(hero.inventory.knife, 0);
    if (rank === 3) {
      session.selected = 'acExtract';
      session.act(enemy.x, enemy.y);
      assert.equal(enemy.acEmbedded?.p0, undefined);
      assert.equal(hero.inventory.stone, 0);
    }
  }
});

test('Firmamento y Salto espacial actualizan alcance, FV máxima y teletransportes gratuitos', () => {
  const {session,hero} = world('arcanista', {learned:{acDis:1,acTeleport:1}});
  const baseFV=session.getStats(hero).fv;
  const baseRange=session.skillDef(hero,'acDis')[2];
  const teleportCost=session.skillDef(hero,'acTeleport')[3];
  for (const rank of [1,2,3]) {
    hero.talents=['acSky'+(rank===1?'':rank),'acJump'+(rank===1?'':rank)];
    assert.equal(session.getStats(hero).fv,baseFV+Math.min(2,rank));
    assert.equal(session.skillDef(hero,'acDis')[2],baseRange+(rank===3?2:1));
    for(let uses=0;uses<=rank;uses++){
      hero.acCombat={acTeleport:uses};
      assert.equal(session.skillDef(hero,'acTeleport')[3],uses<rank?0:teleportCost);
    }
  }
});

test('munición mixta de Ráfaga III conserva las armas y solo mejora las piedras', () => {
  const {session,hero,enemy}=world('arcanista',{learned:{acVolley:1,acEmbed:1},inventory:{knife:1,stone:0},talents:['acCarve3']});
  session.acAmmo='throwKnife';
  const expected=session.ammoDamage(hero,'throwKnife',false)+2+2*(session.ammoDamage(hero,'throwStone',false)+5);
  session.selected='acVolley';
  session.act(enemy.x,enemy.y);
  assert.equal(enemy.max-enemy.hp,expected);
  assert.deepEqual(enemy.acEmbedded.p0,{knife:1,stone:2});
  assert.equal(hero.inventory.knife,0);
  // Simula la recarga del combate: los proyectiles siguen perteneciendo al lanzador.
  session.state=JSON.parse(JSON.stringify(session.state));
  const restored=session.state.enemies[0], owner=session.state.party[0];
  session.selected='acEmbed';
  session.act(restored.x,restored.y);
  assert.equal(restored.acEmbedded.p0,undefined);
  assert.equal(owner.inventory.knife,0);
  assert.equal(owner.inventory.stone,0);
});
