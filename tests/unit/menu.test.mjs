import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PREFS_KEY,
  SettingsMenu,
  applyPrefs,
  normalizePrefs
} from '../../js/ui/menu.mjs';

function memoryStorage() {
  const data = new Map();
  return {
    getItem: key => (data.has(key) ? data.get(key) : null),
    setItem: (key, val) => data.set(key, String(val))
  };
}

function fakeDoc() {
  const nodes = {
    '#rulesBtn': { textContent: 'Reglas' },
    '#homeBtn': { textContent: 'Archivo' },
    '#menuBtn': { textContent: 'Menú', onclick: null },
    '.sync-pill__text': { textContent: 'Sincronizado: Local [Navegador]' },
    '#menuDialog': null
  };
  return {
    documentElement: { dataset: {}, lang: 'es' },
    querySelector: sel => nodes[sel] || null,
    nodes
  };
}

test('normaliza preferencias con valores seguros por defecto', () => {
  assert.deepEqual(normalizePrefs(null), {
    theme: 'obsidian',
    font: 'classic',
    scale: 'normal',
    lang: 'es'
  });
  assert.deepEqual(normalizePrefs({ theme: 'invalido', font: 'readable', scale: 'large', lang: 'en' }), {
    theme: 'obsidian',
    font: 'readable',
    scale: 'large',
    lang: 'en'
  });
});

test('applyPrefs actualiza tema, fuente, escala e idioma en el documento', () => {
  const doc = fakeDoc();
  applyPrefs(doc, { theme: 'emerald', font: 'modern', scale: 'large', lang: 'en' });
  assert.equal(doc.documentElement.dataset.theme, 'emerald');
  assert.equal(doc.documentElement.dataset.font, 'modern');
  assert.equal(doc.documentElement.dataset.scale, 'large');
  assert.equal(doc.documentElement.lang, 'en');
  assert.equal(doc.nodes['#rulesBtn'].textContent, 'Rules');
  assert.equal(doc.nodes['#homeBtn'].textContent, 'Archive');
  assert.equal(doc.nodes['#menuBtn'].textContent, 'Menu');
});

test('SettingsMenu guarda y recupera preferencias sin tocar localStorage real', () => {
  const store = memoryStorage();
  const doc = fakeDoc();
  const menu = new SettingsMenu({ storage: store, doc });
  menu.bind();
  menu.update({ theme: 'sapphire', font: 'readable', lang: 'en' });
  const saved = JSON.parse(store.getItem(PREFS_KEY));
  assert.equal(saved.theme, 'sapphire');
  assert.equal(saved.font, 'readable');
  assert.equal(saved.lang, 'en');

  const reloaded = new SettingsMenu({ storage: store, doc });
  assert.deepEqual(reloaded.prefs, {
    theme: 'sapphire',
    font: 'readable',
    scale: 'normal',
    lang: 'en'
  });
});
