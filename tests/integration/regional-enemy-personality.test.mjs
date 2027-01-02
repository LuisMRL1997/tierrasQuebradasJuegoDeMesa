import test from 'node:test';
import assert from 'node:assert/strict';
import { createCombatSession } from '../helpers/combat-session.mjs';
import { scaleFoe } from '../../js/systems/encounter-scaling.mjs';
import { breakArmor } from '../../js/systems/armor-break.mjs';

const hero = name => ({
  name, cls: 'barbaro', attrs: [5, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  level: 1, portrait: 1, weapon: 0, gear: { armor: 1 }, offhand: 'none',
  learned: { charge: 1 }, talents: ['baIra']
});

function deploy(kind) {
  const session = createCombatSession();
  session.draft = [hero('Ada'), hero('Juan')];
  session.start();
  session.newEncounter({
    roster: [scaleFoe(kind, 'fixed', { partySize: 2, level: 1 })],
    walls: [],
    party: [{ column: 0, row: 0 }, { column: 0, row: 1 }],
    enemies: [{ column: 9, row: 9 }]
  });
  const [ada, juan] = session.state.party;
  const [enemy] = session.state.enemies;
  Object.assign(ada, { x: 2, y: 1 });
  Object.assign(enemy, { x: 1, y: 1 });
  return { session, ada, juan, enemy };
}

test('encuentro regional real: la serpiente envenena al héroe con armadura rota', () => {
  const { session, ada, juan, enemy } = deploy('serpent');
  Object.assign(juan, { x: 2, y: 2 });
  breakArmor(juan);
  const before = [ada.hp, juan.hp];
  session.enemies51([enemy]);
  assert.equal(ada.hp, before[0]);
  assert.ok(juan.hp < before[1]);
  assert.equal(juan.snakeVenom, true);
});

test('encuentro regional real: el ladrón abre distancia y aun así resuelve su disparo', () => {
  const { session, ada, juan, enemy } = deploy('burglar');
  Object.assign(juan, { x: 9, y: 9 });
  breakArmor(ada);
  const before = ada.hp;
  session.enemies51([enemy]);
  const range = session.distance(enemy, ada);
  assert.ok(range >= 2 && range <= session.enemyRange(enemy));
  assert.ok(ada.hp < before);
  assert.ok(session.state.log.some(line => line.includes('Ladrón golpea a Ada')));
});
