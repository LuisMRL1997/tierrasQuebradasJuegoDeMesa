// Paneles de capas y niveles verticales.
import { keptRefs } from './document.mjs';
import { addEntry, removeLayer, removeLevel } from './layers.mjs';

const node = (tag, props = {}) => Object.assign(document.createElement(tag), props);

export function createLayersPanel({ doc, commit, selection, $ }) {
  const objects = () => selection.refs.filter(ref => ref.key === 'objects');

  function assign(field, id, extra = () => ({})) {
    commit(() => doc.change(map => {
      if (!objects().length) throw new Error('Selecciona antes alguna pieza.');
      for (const { index } of objects()) Object.assign(map.objects[index], { [field]: id }, extra(map));
    }));
  }

  function button(text, label, action) {
    const element = node('button', { type: 'button', textContent: text, onclick: action });
    element.setAttribute('aria-label', label);
    return element;
  }

  function toggle(layer, field, text) {
    const label = node('label');
    const input = node('input', { type: 'checkbox', checked: field === 'hidden' ? !layer.hidden : Boolean(layer.locked) });
    input.setAttribute('aria-label', `${text} ${layer.name}`);
    input.onchange = () => commit(() => doc.change(map => {
      const target = map.layers.find(item => item.id === layer.id);
      target[field] = field === 'hidden' ? !input.checked : input.checked;
    }));
    label.append(input, ` ${text}`);
    return label;
  }

  function options(select, entries, empty) {
    const chosen = select.value;
    select.replaceChildren(new Option(empty, ''), ...entries.map(item => new Option(item.name, item.id)));
    select.value = entries.some(item => item.id === chosen) ? chosen : '';
  }

  function render() {
    const { layers, levels } = doc.map;
    options($('active-layer'), layers, 'Sin capa');
    $('layers').replaceChildren(...layers.map(layer => {
      const row = node('li');
      const count = doc.map.objects.filter(object => object.layer === layer.id).length;
      row.append(node('span', { textContent: `${layer.name} (${count})` }),
        toggle(layer, 'hidden', 'Visible'), toggle(layer, 'locked', 'Bloqueada'),
        button('Asignar', `Asignar selección a ${layer.name}`, () => assign('layer', layer.id)),
        button('✕', `Eliminar capa ${layer.name}`, () => commit(() => doc.change(map => removeLayer(map, layer.id)))));
      return row;
    }));
    $('levels').replaceChildren(...levels.map(level => {
      const row = node('li');
      row.append(node('span', { textContent: `${level.name} · ${level.elevation}` }),
        button('Asignar', `Subir selección a ${level.name}`, () => assign('level', level.id, () => ({ y: level.elevation }))),
        button('✕', `Eliminar nivel ${level.name}`, () => commit(() => {
          const before = doc.map;
          doc.change(map => removeLevel(map, level.id));
          selection.refs = keptRefs(before, doc.map, selection.refs);
        })));
      return row;
    }));
    for (const id of ['connection-from', 'connection-to']) options($(id), levels, '—');
  }

  return {
    render,
    bind() {
      $('layer-add').addEventListener('click', () => commit(() => {
        doc.change(map => addEntry(map, 'layers', $('layer-name').value));
        $('layer-name').value = '';
      }));
      $('level-add').addEventListener('click', () => commit(() => {
        const elevation = Number($('level-elevation').value);
        doc.change(map => addEntry(map, 'levels', $('level-name').value, { elevation }));
        $('level-name').value = '';
      }));
    }
  };
}
