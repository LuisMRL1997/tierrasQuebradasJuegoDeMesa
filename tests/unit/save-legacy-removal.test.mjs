import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SaveRepository,
  LEGACY_SAVE_KEY
} from '../../js/storage/saves.mjs';

function fixture() {
  const data = new Map();
  const storage = {
    get length() { return data.size; },
    key: i => [...data.keys()][i] ?? null,
    getItem: k => data.get(k) ?? null,
    setItem: (k,v) => data.set(k,String(v)),
    removeItem: k => data.delete(k)
  };
  const repo = new SaveRepository(storage);
  const game = {
    stage: 0,
    phase: 'camp',
    party: [{name:'Kevin',cls:'barbaro'}]
  };
  return {storage,repo,game};
}

test('la expedicion original eliminada no reaparece al migrar', () => {
  const {storage,repo,game} = fixture();

  repo.writeLegacy(game);
  repo.migrate();

  assert.equal(repo.list().length,1);

  repo.remove('original');

  assert.equal(storage.getItem(LEGACY_SAVE_KEY),null);

  repo.migrate();
  repo.migrate();

  assert.equal(repo.list().length,0);
});

test('borrar otra expedicion conserva el guardado original', () => {
  const {storage,repo,game} = fixture();

  repo.writeLegacy(game);
  repo.migrate();
  repo.write('other',game,'Otra expedicion');

  repo.remove('other');

  assert.notEqual(storage.getItem(LEGACY_SAVE_KEY),null);
  assert.deepEqual(repo.read('original'),game);
  assert.equal(repo.list().length,1);
});

test('borrar la expedicion original conserva las demas', () => {
  const {repo,game} = fixture();

  repo.writeLegacy(game);
  repo.migrate();
  repo.write('other',game,'Otra expedicion');

  repo.remove('original');
  repo.migrate();

  assert.equal(repo.list().length,1);
  assert.deepEqual(repo.read('other'),game);
});
