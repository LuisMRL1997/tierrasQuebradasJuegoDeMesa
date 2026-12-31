import test from 'node:test';
import assert from 'node:assert/strict';
import {baseStats} from '../../js/systems/player-stats.mjs';
import {scaleWeaponDamage, resolveProtectedDamage} from '../../js/systems/damage-balance.mjs';

test('aporte de arma acumulado antes de redondear: contacto, distancia y área', () => {
  for (let n = 0; n <= 32; n++) {
    assert.equal(scaleWeaponDamage(n, true), n);
    assert.equal(scaleWeaponDamage(n, false), Math.floor(n / 2));
    assert.equal(scaleWeaponDamage(n, true, true), Math.floor(n / 4));
    assert.equal(scaleWeaponDamage(n, false, true), Math.floor(n / 4));
  }
});

test('protección, daño directo y penetración como mínimo no aditivo', () => {
  assert.equal(resolveProtectedDamage(7, 3), 4);
  assert.equal(resolveProtectedDamage(7, 10), 0);
  assert.equal(resolveProtectedDamage(7, 10, 0, 7), 7);
  assert.equal(resolveProtectedDamage(7, 3, 0, 3), 4);
  assert.equal(resolveProtectedDamage(5, 3, 2), 2);
  assert.equal(resolveProtectedDamage(5, 4, 2), 2);
  assert.equal(resolveProtectedDamage(5, 10, 2), 2);
  assert.equal(resolveProtectedDamage(5, 10, 20), 5);
  assert.equal(resolveProtectedDamage(0, 10, 2), 0);
  assert.equal(resolveProtectedDamage(7, 10, 2, 3), 5);
});

test('umbrales de atributos derivados de héroe', () => {
  const options = {level:1, cls:'arcanista', weapon:0, agile:false, masteryHP:0, rush:0,
    reflex:false, extraCrit:0, slots:2};
  for (let n = 0; n <= 32; n++) {
    const base = i => baseStats(Array.from({length:10}, (_, j) => i === j ? n : 0), options);
    assert.equal(base(1).move, 1 + Math.floor(n / 5));
    assert.equal(base(1).durBonus, Math.floor(n / 3));
    assert.equal(base(1).actions, 2 + Math.floor(n / 7));
    assert.equal(base(2).fv, 1 + Math.floor(n / 5));
    assert.equal(base(3).fv, 1);
    assert.equal(base(3).penetration, Math.floor(n / 4));
    assert.equal(base(3).single, Math.floor(n / 2));
    assert.equal(base(3).area, Math.floor(n / 3));
    assert.equal(base(6).hp, 5 + 2 * Math.floor(n / 3));
    assert.equal(base(6).general, Math.floor(n / 3));
    assert.equal(base(6).fv, 1 + Math.floor(n / 4));
    assert.equal(base(6).move, 1);
    assert.equal(base(9).saves, Math.floor(n / 10));
  }
});
