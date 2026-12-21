import test from 'node:test';
import assert from 'node:assert/strict';
import { createSkillViews } from '../../js/ui/skills.mjs';

function fixture(overrides = {}) {
  const api = {
    S: {
      lash: ['Latigo'],
      heal: ['Curacion'],
      ultimate: ['Definitiva']
    },
    BA25: [],
    EN37: [],
    ULT: ['ultimate'],
    skillPool: () => ['lash', 'heal'],
    wisdomFree: () => 3,
    wisdom: () => 5,
    rank: (p, k) => p.learned[k] || 0,
    skillCost: (p, k) => (p.learned[k] || 0) + 1,
    canRank: () => true,
    isUlt: k => k === 'ultimate',
    rankedFVCost: () => 2,
    skillDescription: () => 'Descripcion de prueba',
    rangePreview: () => ' Alcance 3',
    freeElement: () => false,
    specs: () => ['element'],
    ...overrides
  };

  const p = {
    cls: 'aruspice',
    level: 1,
    learned: {}
  };

  return {api, p, views: createSkillViews(api)};
}

test('el repertorio conserva puntos, orden, costes y descripciones', () => {
  const {p, views} = fixture();
  const html = views.wisdomUI(p, 0, true);

  assert.match(html, /3 \/ 5 disponibles/);
  assert.match(html, /Aprender/);
  assert.match(html, /1 PA/);
  assert.match(html, /Descripcion de prueba Alcance 3/);
  assert.ok(html.indexOf('Latigo') < html.indexOf('Curacion'));
  assert.match(html, /Pecado/);
  assert.match(html, /Virtud/);
  assert.match(html, /dark-spell/);
});

test('la interfaz deshabilita el aprendizaje sin puntos suficientes', () => {
  const {p, views} = fixture({
    wisdomFree: () => 0
  });

  const html = views.wisdomUI(p, 0, true);

  assert.match(html, /data-wisdom="0,lash,1"[^>]*disabled/);
  assert.match(html, /data-wisdom="0,heal,1"[^>]*disabled/);
});

test('los rangos aprendidos permiten mejorar y liberar durante la creacion', () => {
  const {p, views} = fixture();

  p.learned.lash = 2;

  const creation = views.wisdomUI(p, 0, true);
  const camp = views.wisdomUI(p, 'hero', false);

  assert.match(creation, /Nivel 2 \/ 5/);
  assert.match(creation, /Mejorar a 3/);
  assert.match(creation, /data-wisdom="0,lash,-1"/);
  assert.doesNotMatch(camp, /data-wisdom="hero,lash,-1"/);
});

test('el zahori requiere especializacion y protege su tecnica gratuita', () => {
  const {api, p, views} = fixture({
    specs: () => [],
    freeElement: (p, k) => k === 'lash'
  });

  p.cls = 'conjurador';

  let html = views.wisdomUI(p, 0, true);

  assert.match(html, /especializaci.n/);
  assert.doesNotMatch(html, /data-wisdom/);

  api.specs = () => ['element'];
  p.learned.lash = 1;

  html = views.wisdomUI(p, 0, true);

  assert.doesNotMatch(html, /data-wisdom="0,lash,-1"/);

  p.learned.lash = 2;

  html = views.wisdomUI(p, 0, true);

  assert.match(html, /data-wisdom="0,lash,-1"/);
});

test('las definitivas conservan sus requisitos de nivel', () => {
  const {p, views} = fixture({
    skillPool: () => ['ultimate'],
    BA25: ['ultimate'],
    canRank: () => false
  });

  p.cls = 'barbaro';

  const html = views.wisdomUI(p, 0, true);

  assert.match(html, /Requiere nivel 10/);
  assert.doesNotMatch(html, /data-wisdom="0,ultimate,1"/);
});

test('la presentacion consulta el estado vigente sin modificar al heroe', () => {
  const {api, p, views} = fixture();

  const before = structuredClone(p);

  api.wisdomFree = () => 2;
  api.canRank = () => false;

  const html = views.wisdomUI(p, 0, true);

  assert.match(html, /2 \/ 5 disponibles/);
  assert.doesNotMatch(html, /data-wisdom/);
  assert.deepEqual(p, before);
});
