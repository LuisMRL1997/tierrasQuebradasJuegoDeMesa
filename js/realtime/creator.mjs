import { ATTRIBUTE_BUDGET, ATTRIBUTE_LABELS, ATTRIBUTE_MAX, createCharacter } from './character.mjs';
import { defaultAppearanceForClass } from '../characters3d/appearance-contract.mjs';
import { KITS } from './kits.mjs';
import { SESSION_ATTRIBUTES } from './loadout.mjs';

export function chooseCharacter(dialog, requested, save) {
  const form = dialog.querySelector('form');
  const field = name => form.elements.namedItem(name);
  const classes = field('cls');
  classes.replaceChildren(...Object.entries(KITS).map(([id, kit]) => new Option(kit.name, id)));
  classes.value = Object.hasOwn(KITS, requested) ? requested : 'arcanista';
  const fields = dialog.querySelector('[data-attributes]');
  const status = dialog.querySelector('[data-creator-status]');
  const submit = form.querySelector('button[type=submit]');
  for (const [id, name] of Object.entries(ATTRIBUTE_LABELS)) {
    const label = dialog.ownerDocument.createElement('label');
    label.textContent = name;
    const input = dialog.ownerDocument.createElement('input');
    Object.assign(input, { name: id, type: 'number', min: 0, max: ATTRIBUTE_MAX, required: true, value: SESSION_ATTRIBUTES[id] });
    label.append(input);
    fields.append(label);
  }
  const attributes = () => Object.fromEntries(Object.keys(ATTRIBUTE_LABELS).map(id => [id, field(id).valueAsNumber]));
  const refresh = () => {
    const remaining = ATTRIBUTE_BUDGET - Object.values(attributes()).reduce((total, value) => total + value, 0);
    status.textContent = Number.isFinite(remaining) ? `Puntos por repartir: ${remaining}` : 'Completa todos los atributos.';
    submit.disabled = remaining !== 0;
  };
  const color = () => { field('shirtColor').value = defaultAppearanceForClass(classes.value).shirtColor; };
  classes.addEventListener('change', color);
  form.addEventListener('input', refresh);
  dialog.addEventListener('cancel', event => event.preventDefault());
  color();
  refresh();
  dialog.showModal();
  return new Promise(resolve => {
    form.addEventListener('submit', async event => {
      event.preventDefault();
      submit.disabled = true;
      try {
        const character = createCharacter({
          name: field('name').value, cls: classes.value, attributes: attributes(),
          appearance: { body: field('body').value, shirtColor: field('shirtColor').value }
        });
        await save(character);
        dialog.close();
        resolve(character);
      } catch (error) {
        status.textContent = error.message;
        submit.disabled = false;
      }
    });
  });
}
