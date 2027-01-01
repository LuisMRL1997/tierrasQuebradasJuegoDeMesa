import assert from 'node:assert/strict';
import test from 'node:test';
import { skillSources, createGameEffects } from '../../js/vfx3d/catalog.mjs';
import { components } from '../../js/vfx3d/components.mjs';
import { UNIT_STATES } from '../../js/vfx3d/states.mjs';
import { createVfxTextures, starOutline, vfxCanvas } from '../../js/vfx3d/texture-art.mjs';
import { planEffect } from '../../js/vfx3d/timeline.mjs';

function render(kind) {
  const commands = [];
  const recording = name => (...args) => commands.push([name, ...args]);
  const ctx = Object.fromEntries([
    'beginPath', 'moveTo', 'lineTo', 'quadraticCurveTo', 'closePath', 'fill', 'fillRect', 'arc',
    'stroke', 'strokeRect', 'save', 'restore', 'translate', 'rotate'
  ].map(name => [name, recording(name)]));
  ctx.createRadialGradient = ctx.createLinearGradient = () => ({ addColorStop: recording('stop') });
  const canvas = vfxCanvas({ createElement: () => ({ getContext: () => ctx }) }, kind);
  assert.equal(canvas.width, 256);
  assert.equal(canvas.height, 256);
  return commands;
}

test('el taquión tiene cuatro puntas triangulares y un núcleo más luminoso', () => {
  const tachyons = UNIT_STATES.find(state => state.id === 'tachions');
  assert.equal(components[tachyons.component].params.shape, 'star');
  const outline = starOutline();
  assert.equal(outline.length, 8);
  outline.forEach(([x, y], index) => assert.ok(Math.abs(Math.hypot(x, y) - (index % 2 ? 0.21 : 0.92)) < 1e-8));
  const commands = render('star');
  assert.deepEqual(commands.filter(command => command[0] === 'stop').at(0), ['stop', 0, 'rgba(255,255,255,1)']);
  assert.deepEqual(commands.filter(command => command[0] === 'stop').at(-1), ['stop', 1, 'rgba(255,255,255,0.18)']);
});

test('las texturas son reproducibles sin roundRect y se reutilizan hasta liberar la escena', () => {
  for (const kind of ['star', 'trail', 'runes', 'slash', 'flash', 'ember', 'frost', 'bolt', 'gear', 'shadow', 'mist', 'grit', 'radiance']) {
    assert.deepEqual(render(kind), render(kind));
  }
  assert.notDeepEqual(render('bolt'), render('ember'));
  let released = 0;
  const cache = createVfxTextures(kind => ({ kind, dispose: () => { released++; } }));
  cache.dispose();
  const star = cache.get('star');
  assert.equal(cache.get('star'), star);
  assert.notEqual(cache.get('trail'), star);
  cache.dispose();
  cache.dispose();
  assert.equal(released, 2);
  assert.throws(() => createVfxTextures(() => { throw new Error('Canvas'); }).get('star'), /Canvas/);
});

test('los descriptores de las siete clases llegan a la canalización de acabados', () => {
  const registry = createGameEffects();
  for (const [owner, source] of Object.entries(skillSources)) {
    if (owner === 'universal') continue;
    const plans = Object.keys(source).flatMap(id => planEffect(registry.get(id), {
      source: 'caster', targets: [{ unit: 'target' }]
    }));
    assert.ok(plans.length && plans.every(instance => instance.texture && instance.colors.glow), owner);
  }
});
