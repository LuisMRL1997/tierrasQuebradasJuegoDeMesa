import test from 'node:test';
import assert from 'node:assert/strict';
import {campaignProgress, campaignClassMeta, featuredShowcase, selectCampaigns} from '../../js/ui/library.mjs';

const maps = [{title: 'I · Escuela'}, {title: 'II · Ruinas'}, {title: 'III · Cámara'}];
const cards = [
  {id: 'a', title: 'Expedición Alborada', phase: 'battle', stage: 1, updated: 20,
    group: [{name: 'Ada'}, {name: 'Bruno'}]},
  {id: 'b', title: 'Las Ruinas de Cazal', phase: 'victory', stage: 1, updated: 30,
    group: [{name: 'Cora'}]},
  {id: 'c', title: 'Senda del Quebranto', phase: 'won', stage: 2, updated: 10,
    group: [{name: 'Dario'}]}
];

test('el progreso cuenta misiones completadas, no la misión en curso', () => {
  assert.equal(campaignProgress(cards[0], maps.length), 33);
  assert.equal(campaignProgress(cards[1], maps.length), 67);
  assert.equal(campaignProgress(cards[2], maps.length), 100);
});

test('los filtros y la búsqueda usan campañas, misiones y exploradores reales', () => {
  assert.deepEqual(selectCampaigns(cards, {filter: 'active'}, maps).map(c => c.id), ['b', 'a']);
  assert.deepEqual(selectCampaigns(cards, {filter: 'won'}, maps).map(c => c.id), ['c']);
  assert.deepEqual(selectCampaigns(cards, {query: 'córà'}, maps).map(c => c.id), ['b']);
  assert.deepEqual(selectCampaigns(cards, {query: 'cámara'}, maps).map(c => c.id), ['c']);
  assert.deepEqual(selectCampaigns(cards, {sort: 'title'}, maps).map(c => c.id), ['a', 'b', 'c']);
});

test('la vitrina de portada siempre muestra 4 cartas priorizando exploradores guardados', () => {
  const single = [{id: 'x', group: [{name: 'Aprendiz', cls: 'barbaro', portrait: 1}]}];
  const showcase = featuredShowcase(single, 4);
  assert.equal(showcase.length, 4);
  assert.equal(showcase[0].name, 'Aprendiz');
  assert.equal(new Set(showcase.map(m => m.cls)).size, 4);
});

test('las portadas muestran el nombre de clase sin repetir el tipo de energía', () => {
  assert.equal(campaignClassMeta('encantador').label, 'Encantador');
  assert.equal(campaignClassMeta('barbaro').label, 'Bárbaro');
  assert.equal(campaignClassMeta('arcanista').label, 'Arcanista');
  assert.equal(campaignClassMeta('constructor').label, 'Explorador');
});
