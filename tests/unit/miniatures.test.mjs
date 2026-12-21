import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ARENAS, MINIATURES, getArenaForStage, miniatureImagePath, resolveMiniature } from '../../js/data/miniatures.mjs';
import { renderMiniatureSvg } from '../../js/ui/miniature-art.mjs';

test('resuelve la arena de fondo según el capítulo de la historia con límites seguros', () => {
  assert.equal(ARENAS.length, 5);
  assert.equal(getArenaForStage(0).id, 'cap-1');
  assert.equal(getArenaForStage(2).id, 'cap-3');
  assert.equal(getArenaForStage(4).id, 'cap-5');
  assert.equal(getArenaForStage(-2).id, 'cap-1');
  assert.equal(getArenaForStage(99).id, 'cap-5');
});

test('resuelve estatuas de héroes, arquetipos enemigos, jefes e invocaciones sin mutar la unidad', () => {
  assert.equal(resolveMiniature({ name: 'Aprendiz', cls: 'barbaro' }).id, 'barbaro');
  assert.equal(resolveMiniature({ name: 'Centinela Zahorí', archetype: 'centinela' }, { isEnemy: true }).id, 'centinela');
  assert.equal(resolveMiniature({ name: 'Guardián del pozo' }, { isEnemy: true }).id, 'guardian_pozo');
  assert.equal(resolveMiniature({ name: 'Dragón de Tempestad' }, { isFamiliar: true }).id, 'dragon_tempestad');
  assert.equal(resolveMiniature({ name: 'Torreta Automática' }, { isFamiliar: true }).id, 'torreta');
  assert.equal(resolveMiniature({ name: 'Muro de Cristal' }, { isFamiliar: true }).id, 'muro_cristal');
});

test('prioriza transformaciones activas sobre la clase base y ofrece fallback seguro', () => {
  assert.equal(resolveMiniature({ name: 'Ada', cls: 'aruspice', tiger: true }).id, 'forma_tigre');
  assert.equal(resolveMiniature({ name: 'Ada', cls: 'aruspice', wolf: true }).id, 'forma_lobo');
  assert.equal(resolveMiniature({ name: 'Bram', cls: 'encantador', suit37: true }).id, 'exotraje');
  assert.equal(resolveMiniature({ name: 'Enemigo', sheep: true }, { isEnemy: true }).id, 'oveja');
  assert.equal(resolveMiniature({ name: 'Entidad desconocida' }).id, 'desconocido');
  assert.equal(resolveMiniature(null).id, 'desconocido');
});

test('renderiza todas las miniaturas del catálogo en SVG válido y dispone de sus archivos .webp reales', () => {
  for (const item of Object.values(MINIATURES)) {
    const svg = renderMiniatureSvg(item, { side: item.category === 'boss' ? 'enemy' : 'ally', active: true });
    assert.match(svg, /^<svg class="statue-svg"/);
    assert.match(svg, /<\/svg>$/);
    const imgPath = miniatureImagePath(item);
    if (item.category !== 'fallback') {
      assert.equal(fs.existsSync(imgPath), true, `Falta miniatura ilustrada: ${imgPath}`);
    } else {
      assert.equal(imgPath, '');
    }
  }
});
