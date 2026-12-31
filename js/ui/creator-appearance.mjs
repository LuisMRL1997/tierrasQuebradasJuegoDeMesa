import { randomizeAppearance, sanitizeAppearance } from '../characters3d/appearance-contract.mjs';
import { builds, components } from '../characters3d/catalog.mjs';

const fields = [
  ['body', 'Cuerpo', components.body], ['build', 'Complexión', builds],
  ['skinColor', 'Color de piel'], ['eyeColor', 'Color de ojos'],
  ['hair', 'Peinado', components.hair], ['hairColor', 'Color de cabello'],
  ['beard', 'Barba', components.beard], ['beardColor', 'Color de barba'],
  ['shirt', 'Prenda superior', components.shirt], ['shirtColor', 'Color de prenda superior'],
  ['pants', 'Pantalones', components.pants], ['pantsColor', 'Color de pantalones'],
  ['boots', 'Calzado', components.boots], ['bootsColor', 'Color de calzado'],
  ['gloves', 'Guantes', components.gloves], ['glovesColor', 'Color de guantes'],
  ['belt', 'Cinturón', components.belt], ['beltColor', 'Color de cinturón'],
  ['cape', 'Capa', components.cape], ['capeColor', 'Color de capa'],
  ['modelVariant', 'Variante de modelo', { refined: { label: 'Refinado' }, original: { label: 'Original' } }],
];

function renderField([field, label, catalog], appearance, e) {
  const value = appearance[field];
  if (!catalog) {
    return `<label>${label}<input type="color" data-appearance="${field}" value="${e(value)}"></label>`;
  }
  const options = Object.entries(catalog);
  if (Object.hasOwn(components, field) && field !== 'body') {
    options.unshift(['none', { label: 'Sin pieza' }]);
  }
  return `<label>${label}<select data-appearance="${field}">${options.map(([id, item]) =>
    `<option value="${e(id)}" ${id === value ? 'selected' : ''}>${e(item.label)}</option>`).join('')}</select></label>`;
}

const groups = [
  ['body', 'Cuerpo', ['body', 'build', 'skinColor', 'eyeColor', 'modelVariant']],
  ['hair', 'Cabello y barba', ['hair', 'hairColor', 'beard', 'beardColor']],
  ['clothes', 'Ropa', ['shirt', 'shirtColor', 'pants', 'pantsColor', 'boots', 'bootsColor']],
  ['extras', 'Complementos', ['gloves', 'glovesColor', 'belt', 'beltColor', 'cape', 'capeColor']]
];

export function renderAppearanceOptions({ hero, openGroups = new Set(['body']), escape: e }) {
  const appearance = sanitizeAppearance(hero.appearance3d, hero.cls);
  const sections = groups.map(([id, title, names]) => `<details class="creator-appearance__group" data-appearance-group="${id}" ${openGroups.has(id) ? 'open' : ''}>
      <summary>${title}</summary>
      <div class="creator-appearance__grid">${fields.filter(([field]) => names.includes(field))
        .map(field => renderField(field, appearance, e)).join('')}</div>
    </details>`).join('');
  return `<section class="creator-section creator-appearance" aria-label="Apariencia del personaje">
    <fieldset class="creator-appearance__fields">
      <legend>Apariencia cosmética</legend>
      <p>No cambia estadísticas, habilidades ni equipamiento jugable.</p>
      <button type="button" class="btn-secondary" data-random-appearance>Apariencia aleatoria</button>
      ${sections}
    </fieldset>
  </section>`;
}

export function bindAppearanceOptions(root, hero, update, rng = Math.random) {
  const controls = root.querySelectorAll('[data-appearance]');
  const randomize = root.querySelector('[data-random-appearance]');
  function change(appearance) {
    hero.appearance3d = appearance;
    for (const control of controls) {
      const value = appearance[control.dataset.appearance];
      if (control.value !== (control.type === 'color' ? value.toLowerCase() : value)) control.value = value;
    }
    update();
  }
  for (const control of controls) {
    const event = control.type === 'color' ? 'oninput' : 'onchange';
    control[event] = () => change(sanitizeAppearance({
      ...sanitizeAppearance(hero.appearance3d, hero.cls),
      [control.dataset.appearance]: control.value,
    }, hero.cls));
  }
  if (randomize) randomize.onclick = () => change(randomizeAppearance(rng));
}
