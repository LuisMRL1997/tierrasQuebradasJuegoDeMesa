import { loadoutBudget, loadoutChoices, validateLoadout } from './loadout.mjs';

export function bindLoadoutPanel({ dialog, open, game, cls, attributes, skills, rewards, initial, canEquip, onApply, onOpen }) {
  const doc = dialog.ownerDocument;
  const fields = dialog.querySelector('form');
  const info = dialog.querySelector('[data-loadout-summary]');
  const error = dialog.querySelector('[data-loadout-error]');
  const currentChoices = () => {
    const loot = rewards?.();
    const relics = loot && [...new Set(loot.filter(item => item.category === 'relic').map(item => item.key))];
    return loadoutChoices(cls, relics, loot, initial);
  };
  let choices = currentChoices();
  const controls = {};
  const descriptions = new Map();
  const make = (tag, text) => {
    const element = doc.createElement(tag);
    if (text) element.textContent = text;
    return element;
  };
  const option = ({ id, name, cost }) => {
    const item = make('option', cost === undefined ? name : `${name} · ${cost} FUE`);
    item.value = id;
    return item;
  };
  const fieldsFor = { weapon: 'weapons', armor: 'armors', offhand: 'offhands', gloves: 'gloves', boots: 'boots' };
  for (const [key, name, items] of [
    ['weapon', 'Arma', choices.weapons], ['armor', 'Armadura', choices.armors],
    ['offhand', 'Equipo auxiliar', choices.offhands], ['gloves', 'Guantes', choices.gloves], ['boots', 'Botas', choices.boots],
    ['talent', 'Talento', [{ id: '', name: 'Sin talento' }, ...choices.talents]]
  ]) {
    const label = make('label', name);
    const select = make('select');
    select.id = `loadout-${key}`;
    label.htmlFor = select.id;
    select.append(...items.map(option));
    controls[key] = select;
    const field = make('div');
    const note = make('small');
    note.id = `loadout-note-${key}`;
    select.setAttribute('aria-describedby', note.id);
    field.append(label, select, note);
    dialog.querySelector('[data-loadout-gear]').append(field);
    descriptions.set(key, () => {
      note.textContent = (choices[fieldsFor[key]] ?? items).find(item => String(item.id) === select.value)?.description ?? '';
    });
  }
  const groups = [
    ['relics', choices.relics], ['learned', Object.entries(skills).map(([id, skill]) => ({ id, name: skill.name }))]
  ];
  function addChoices(key, items) {
    controls[key] ??= new Map();
    for (const { id, name, description } of items) {
      if (controls[key].has(id)) continue;
      const label = make('label');
      const input = make('input');
      input.type = 'checkbox';
      label.append(input, doc.createTextNode(name));
      if (description) {
        label.title = description;
        input.addEventListener('change', () => {
          dialog.querySelector('[data-loadout-relic-note]').textContent = description;
        });
      }
      dialog.querySelector(`[data-loadout-${key}]`).append(label);
      controls[key].set(id, input);
    }
  }
  for (const [key, items] of groups) addChoices(key, items);
  const read = () => {
    const checked = key => [...controls[key]].filter(([, input]) => input.checked).map(([id]) => id);
    return {
      weapon: Number(controls.weapon.value), armor: Number(controls.armor.value), offhand: controls.offhand.value,
      talent: controls.talent.value, relics: checked('relics'), learned: checked('learned'),
      gloves: controls.gloves.value, boots: controls.boots.value
    };
  };
  const refresh = () => {
    const draft = read();
    const budget = loadoutBudget(draft, cls, attributes);
    info.textContent = `Fuerza: ${budget.used}/${budget.equipment} · Reliquias: ${draft.relics.length}/${budget.relics} · Intelecto: ${draft.learned.length}/${budget.skills}`;
    for (const update of descriptions.values()) update();
    error.textContent = validateLoadout(draft, cls, attributes, skills) || canEquip?.(draft) || '';
  };
  fields.addEventListener('change', refresh);
  open.addEventListener('click', () => {
    if (rewards) {
      choices = currentChoices();
      for (const [key, group] of Object.entries(fieldsFor)) controls[key].replaceChildren(...choices[group].map(option));
      addChoices('relics', choices.relics);
    }
    const current = game.loadout;
    dialog.querySelector('[data-loadout-relic-note]').textContent = '';
    for (const key of [...Object.keys(fieldsFor), 'talent']) controls[key].value = current[key] ?? '';
    for (const [key] of groups) {
      for (const [id, input] of controls[key]) input.checked = current[key].includes(id);
    }
    refresh();
    onOpen();
    dialog.showModal();
  });
  dialog.querySelector('[data-loadout-close]').addEventListener('click', () => dialog.close());
  fields.addEventListener('submit', event => {
    event.preventDefault();
    const old = game.loadout;
    const next = read();
    error.textContent = canEquip?.(next) || game.equip(next);
    if (error.textContent) return;
    dialog.close();
    onApply(old, next);
  });
}
