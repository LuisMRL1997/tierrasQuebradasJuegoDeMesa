import test from 'node:test';
import assert from 'node:assert/strict';
import { nextHint, tutorialProgress } from '../../js/tutorial/progress.mjs';
import { memoryStorage } from '../helpers/fake-audio.mjs';

test('la guía es opcional y avanza solo al reconocer un paso', () => {
  const storage = memoryStorage();
  const guide = tutorialProgress(() => storage);
  const steps = [{ id: 'turn' }, { id: 'class:mistico' }];
  const next = () => nextHint(steps, guide.read())?.id;
  assert.equal(next(), undefined);
  guide.enable();
  assert.equal(next(), 'turn');
  guide.complete('turn');
  assert.equal(next(), 'class:mistico');
  guide.skip();
  assert.equal(next(), undefined);
  const reopened = tutorialProgress(() => storage);
  assert.equal(reopened.read().mode, 'skipped');
  reopened.enable();
  assert.equal(next(), 'class:mistico');
  guide.complete('class:mistico');
  assert.equal(next(), undefined);
  guide.reset();
  assert.equal(next(), 'turn');
});

test('cada perfil conserva su avance incluso si el almacenamiento falla', () => {
  const unavailable = tutorialProgress(() => { throw new Error('sin almacenamiento'); });
  const other = tutorialProgress(memoryStorage);
  unavailable.enable();
  unavailable.complete('creator');
  assert.deepEqual(unavailable.read(), { mode: 'active', seen: ['creator'] });
  assert.deepEqual(other.read(), { mode: 'off', seen: [] });
  assert.equal(nextHint([], unavailable.read()), undefined);
});
