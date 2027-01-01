import test from 'node:test';
import assert from 'node:assert/strict';
import { createTalentViews } from '../../js/ui/talents.mjs';

function fixture(overrides = {}) {
  const api = {
    TAL: {
      normal: ['Talento normal', 'Descripcion normal'],
      normal2: ['Talento mejorado', 'Descripcion mejorada'],
      signature: ['Firma', 'Descripcion generica'],
      enFeedback: ['Feedback', 'Descripcion feedback'],
      ecoSwap: ['Intercambio', 'Descripcion intercambio'],
      evStrike: ['Golpe espectral', 'Primer rango'],
      evStrike3: ['Golpe espectral III', 'Tercer rango']
    },
    RT: {
      normal: [null, null, 'Segundo nivel', 'Tercer nivel']
    },
    SIGN: {
      barbaro: 'Descripcion propia del barbaro'
    },
    EV_TAL: {
      evStrike: ['Golpe espectral', 'Primer rango', 'Segundo rango', 'Tercer rango']
    },
    talentOptions: () => ['normal', 'normal2', 'signature'],
    initialTalent: p => p.talents.length > 0,
    hasTalent: (p, k) => p.talents.includes(k),
    canTalent: () => true,
    specs: () => [],
    specLimit: () => 1,
    stormRank: () => 0,
    ...overrides
  };

  const p = {
    cls: 'barbaro',
    level: 1,
    tp: 1,
    talents: []
  };

  return {api, p, views: createTalentViews(api)};
}

test('la creacion conserva la seleccion inicial y sus restricciones', () => {
  const {p, views} = fixture({
    talentOptions: () => [
      'normal', 'normal2', 'signature', 'enFeedback', 'ecoSwap'
    ]
  });

  const html = views.talentUI(p, 0, true);

  assert.match(html, /0 \/ 1 elegido/);
  assert.match(html, /data-talent="0,normal"/);
  assert.match(html, /data-talent="0,signature"/);
  assert.doesNotMatch(html, /data-talent="0,normal2"/);
  assert.doesNotMatch(html, /data-talent="0,enFeedback"/);
  assert.doesNotMatch(html, /data-talent="0,ecoSwap"/);
});

test('la creacion muestra los rangos y el talento elegido', () => {
  const {p, views} = fixture();

  p.talents = ['normal'];

  const html = views.talentUI(p, 0, true);

  assert.match(html, /1 \/ 1 elegido/);
  assert.match(html, /talent learned/);
  assert.match(html, /Talento normal I/);
  assert.match(html, /II: Segundo nivel/);
  assert.match(html, /III: Tercer nivel/);
  assert.match(html, /Descripcion propia del barbaro/);
});

test('el refugio respeta los puntos y requisitos de talentos', () => {
  const {api, p, views} = fixture();

  p.talents = ['normal'];
  p.tp = 0;

  let html = views.talentUI(p, 'hero', false);

  assert.match(html, /0 disponibles/);
  assert.match(html, /data-talent="hero,normal2"[^>]*disabled/);

  p.tp = 1;
  api.canTalent = (p, k) => k === 'normal2';

  html = views.talentUI(p, 'hero', false);

  assert.doesNotMatch(html, /data-talent="hero,normal2"[^>]*disabled/);
  assert.match(html, /data-talent="hero,signature"[^>]*disabled/);
  assert.match(html, /data-talent="hero,normal"[^>]*disabled/);
});

test('el zahori conserva especializaciones y confluencia', () => {
  const {api, p, views} = fixture();

  p.cls = 'conjurador';

  let html = views.talentUI(p, 0, true);

  assert.match(html, /Talentos y especializaciones/);
  assert.match(html, /0\/1 elementos/);
  assert.match(html, /segundo elemento/);
  assert.match(html, /Tempestad: nivel 16/);

  api.specs = () => ['fire', 'air'];
  api.specLimit = () => 2;
  api.stormRank = (p, k) => k === 'stormFlow' ? 1 : 2;

  html = views.talentUI(p, 'hero', false);

  assert.match(html, /2\/2 elementos/);
  assert.match(html, /Confluencia: 2 combinaci.n/);
  assert.match(html, /principales: 3/);
});

test('Tempestad conserva sus mensajes de disponibilidad', () => {
  const {p, views} = fixture();

  p.cls = 'conjurador';
  p.level = 16;

  let html = views.talentUI(p, 'hero', false);

  assert.match(html, /Completa tres elementos/);

  p.talents = ['tempestSpec'];
  html = views.talentUI(p, 'hero', false);
  assert.match(html, /Drag.n utilizable a nivel 20/);
  p.level = 20;

  html = views.talentUI(p, 'hero', false);

  assert.match(html, /Drag.n desbloqueado/);
});

test('el hechicero conserva los tres rangos de golpe espectral', () => {
  const {p, views} = fixture({
    talentOptions: () => ['evStrike']
  });

  p.cls = 'evocador';

  const creation = views.talentUI(p, 0, true);
  const camp = views.talentUI(p, 'hero', false);

  assert.match(creation, /Primer rango/);
  assert.match(creation, /II: Segundo rango/);
  assert.match(creation, /III: Tercer rango/);

  assert.doesNotMatch(camp, /II: Segundo rango/);
  assert.doesNotMatch(camp, /III: Tercer rango/);
});

test('la presentacion no modifica al heroe y admite repertorios vacios', () => {
  const {api, p, views} = fixture();

  const before = structuredClone(p);

  views.talentUI(p, 0, true);
  views.talentUI(p, 'hero', false);

  assert.deepEqual(p, before);

  api.talentOptions = () => [];

  assert.equal(views.talentUI(p, 0, true), '');
});
