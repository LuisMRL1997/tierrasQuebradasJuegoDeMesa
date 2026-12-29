import test from 'node:test';
import assert from 'node:assert/strict';
import { C } from '../../js/data/class-catalog.mjs';
import { ENEMY_COLORS } from '../../js/data/enemies.mjs';
import { CLASS_THEMES, resolveClassTheme } from '../../js/data/class-themes.mjs';

test('las siete clases comparten tema entre héroes y enemigos', () => {
  const accents = {
    aruspice: '#ffda35', conjurador: '#ff882e', evocador: '#48db86', arcanista: '#3b82f6',
    barbaro: '#b46a3c', encantador: '#f4f7fb', mistico: '#ff83c6'
  };
  assert.deepEqual(Object.keys(CLASS_THEMES).sort(), Object.keys(C).sort());
  for (const [key, accent] of Object.entries(accents)) {
    const theme = resolveClassTheme(key);
    assert.equal(theme.accent, accent);
    assert.equal(theme.border, ENEMY_COLORS[key]);
    assert.equal(C[key].color, accent);
    assert.equal(theme.hasClass, true);
    assert.equal(resolveClassTheme({ cls: key }), theme);
    assert.equal(resolveClassTheme({ cls: 'unknown', magic: key }), theme);
  }
});

test('una unidad sin clase conocida usa el tema neutro', () => {
  const neutral = resolveClassTheme();
  assert.equal(neutral.key, 'neutral');
  assert.equal(neutral.hasClass, false);
  for (const input of [{}, { cls: 'centinela' }, { magic: 'constructor' }, 'inventada']) {
    assert.equal(resolveClassTheme(input), neutral);
  }
});

test('el códice conserva las siete descripciones oficiales literalmente', () => {
  const official = {
    aruspice: ['Radiancia', 'Canalizan una energía dorada que les permite sanar heridas, potenciar otras magias, controlar la vegetación y generar llamas sagradas. Su faceta oscura, el Pecado, se especializa en el sufrimiento y la manipulación de la sangre y la carne. El abuso de la Radiancia provoca un intenso calor corporal.'],
    conjurador: ['Barión', 'Conjuran los elementos de la naturaleza, como el fuego, el agua, el hielo, la tierra y la electricidad. Pueden invocar familiares elementales y combinar distintas afinidades. Su faceta oscura, el Caos, altera las propiedades naturales de los elementos. El abuso del Barión provoca mareos, náuseas y agotamiento.'],
    evocador: ['Éter', 'Crean barreras protectoras, estructuras cristalinas y manifestaciones espectrales. Poseen una estrecha conexión con el mundo espiritual y pueden preservar la vida. Su faceta oscura, la nigromancia, permite controlar espíritus, reanimar cadáveres y poseer a los vivos. El abuso del Éter provoca frío e inmovilidad.'],
    arcanista: ['Arcano', 'Manipulan el espacio y el tiempo mediante la telequinesis, la teletransportación y la creación de singularidades. Su faceta oscura, el Abismo, permite absorber energía y alterar la realidad. El uso excesivo de lo Arcano provoca la pérdida progresiva de los sentidos.'],
    barbaro: ['Aura interna', 'Canalizan el Aura a través de sus cuerpos para adquirir fuerza, velocidad, agilidad y resistencia sobrehumanas. Despiertan su poder mediante el entrenamiento y la disciplina, aunque sus reservas de energía se agotan rápidamente.'],
    encantador: ['Aura externa', 'Canalizan el Aura hacia objetos inanimados, otorgándoles propiedades sobrenaturales. Destacan por su ingenio y capacidad inventiva, desarrollando armas, armaduras y dispositivos tecnológicos potenciados mediante la magia.'],
    mistico: ['Eco', 'Reproducen las facultades de otros magos mediante vínculos afectivos. Su poder nace de la admiración y el afecto, aunque su faceta oscura les permite apropiarse de poderes ajenos y adoptar la apariencia de otras personas. Su mayor peligro es perder su propia identidad.']
  };
  for (const [key, [source, lore]] of Object.entries(official)) {
    const entry = C[key];
    assert.equal(entry.energyTitle, source, key);
    assert.equal(entry.lore, lore, key);
    assert.ok(entry.role.trim(), key);
  }
});
