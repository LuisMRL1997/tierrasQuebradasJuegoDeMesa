import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { S } from '../../js/data/abilities.mjs';
import { createGameEffects, skillSources } from '../../js/vfx3d/catalog.mjs';
import { components, PRIMITIVES } from '../../js/vfx3d/components.mjs';
import { createEffectRegistry } from '../../js/vfx3d/registry.mjs';
import { validateEffect } from '../../js/vfx3d/schema.mjs';
import { withEcho } from '../../js/vfx3d/event-plan.mjs';
import { coverageMatrix } from '../../scripts/vfx3d/coverage-matrix.mjs';

const valid = { id: 'demo', coverage: 'composed', palette: 'fuego', impact: [{ component: 'llamas' }] };

test('todas las habilidades del motor tienen una configuración válida', () => {
  const registry = createGameEffects();
  assert.deepEqual(Object.keys(S).filter(id => !registry.get(id)), []);
  for (const id of registry.ids()) assert.doesNotThrow(() => validateEffect(registry.get(id)), id);
});

test('el catálogo no declara identificadores ajenos al motor ni repetidos entre clases', () => {
  const ids = Object.values(skillSources).flatMap(source => Object.keys(source));
  assert.equal(new Set(ids).size, ids.length);
  assert.deepEqual(ids.filter(id => !S[id]), []);
});

test('cada componente usa una primitiva disponible', () => {
  for (const [name, component] of Object.entries(components)) {
    assert.ok(PRIMITIVES.includes(component.primitive), name);
  }
});

test('las siete clases tienen efectos propios', () => {
  for (const [owner, source] of Object.entries(skillSources)) {
    if (owner === 'universal') continue;
    assert.ok(Object.values(source).some(effect => effect.coverage !== 'generic'), owner);
  }
});

test('las configuraciones no válidas se rechazan', () => {
  const cases = [
    null,
    { ...valid, id: 'con espacios' },
    { ...valid, coverage: 'total' },
    { ...valid, palette: 'inexistente' },
    { ...valid, palette: { primary: 'red', secondary: '#000000', glow: '#ffffff' } },
    { ...valid, extra: true },
    { ...valid, impact: [{ component: '__proto__' }] },
    { ...valid, impact: [{ component: 'llamas', count: 1000 }] },
    { ...valid, impact: [{ component: 'llamas', anchor: 'cola' }] },
    { ...valid, impact: [] }
  ];
  for (const effect of cases) assert.throws(() => validateEffect(effect), Error, JSON.stringify(effect));
});

test('registrar, resolver e importar respeta identificadores y es todo o nada', () => {
  const { id, ...anonymous } = valid;
  const registry = createEffectRegistry({ fallbacks: { 'generic:cast': { ...anonymous, coverage: 'generic' } } });
  assert.equal(registry.resolve('nada').coverage, 'generic');
  registry.register(valid);
  assert.throws(() => registry.register(valid), /duplicado/);
  assert.throws(() => registry.importJSON(JSON.stringify([{ ...valid, palette: 'hielo' }, { id: 'roto' }])));
  assert.equal(registry.get('demo').palette, 'fuego');
  assert.deepEqual(registry.importJSON(JSON.stringify({ ...valid, palette: 'hielo' })), ['demo']);
  assert.equal(JSON.parse(registry.exportJSON(['demo']))[0].palette, 'hielo');
});

test('una técnica copiada por el Místico reutiliza el efecto original y añade su eco', () => {
  const registry = createGameEffects();
  const original = registry.get('fireball');
  const copy = withEcho(original, 'mistico', registry.ownerOf('fireball'));
  assert.deepEqual(copy.impact, original.impact);
  assert.equal(copy.cast.at(-1).component, 'eco');
  assert.equal(withEcho(original, 'conjurador', 'conjurador'), original);
  assert.equal(withEcho(registry.get('echo'), 'mistico', 'mistico'), registry.get('echo'));
  assert.doesNotThrow(() => validateEffect(copy));
});

test('la matriz de cobertura documentada coincide con los catálogos', () => {
  const written = readFileSync(new URL('../../docs/vfx-3d-cobertura.md', import.meta.url), 'utf8');
  assert.equal(written.replaceAll('\r\n', '\n'), coverageMatrix());
});
