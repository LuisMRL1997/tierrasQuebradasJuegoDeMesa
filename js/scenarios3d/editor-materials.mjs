// Materiales propios del mapa: se crean aquí y se asignan como acabado a las piezas seleccionadas.
import { materials } from './materials.mjs';
import { createPreview } from './resource-preview.mjs';

export function createMaterialsPanel({ doc, commit, selection, $ }) {
  const preview = createPreview($('material-preview'));
  let shown = '';

  const draft = () => ({
    base: $('custom-base').value,
    color: $('custom-color').value,
    roughness: Number($('custom-roughness').value),
    metalness: Number($('custom-metalness').value),
    opacity: Number($('custom-opacity').value),
    ...($('custom-glow').checked && { emissive: $('custom-emissive').value })
  });

  function fill(source) {
    const base = materials[source.base];
    $('custom-base').value = source.base;
    $('custom-color').value = source.color ?? base.color;
    $('custom-roughness').value = source.roughness ?? base.roughness ?? 0.9;
    $('custom-metalness').value = source.metalness ?? base.metalness ?? 0;
    $('custom-opacity').value = source.opacity ?? base.opacity ?? 1;
    $('custom-glow').checked = Boolean(source.emissive ?? base.emissive);
    $('custom-emissive').value = source.emissive ?? base.emissive ?? '#000000';
  }

  // Un barril muestra metal y madera; la muestra es un bloque con el material completo.
  function show() {
    if (!$('materials-section').open) return;
    const name = 'muestra';
    preview.show({
      materials: { [name]: draft() },
      objects: [{ type: 'column', finishes: Object.fromEntries(Object.keys(materials).map(slot => [slot, name])) }]
    });
  }

  function options(select, names, empty) {
    const chosen = select.value;
    select.replaceChildren(new Option(empty, ''), ...names.map(name => new Option(name, name)));
    select.value = names.includes(chosen) ? chosen : '';
  }

  function render() {
    const names = Object.keys(doc.map.materials);
    options($('custom-material'), names, 'Nuevo…');
    options($('finish'), names, 'Original');
    const [first] = selection.refs.filter(ref => ref.key === 'objects');
    $('finish').value = (first && doc.get(first)?.finishes?.[$('material').value]) ?? '';
    if (shown !== doc.map.id) {
      shown = doc.map.id;
      fill({ base: 'wood' });
    }
  }

  return {
    render,
    bind() {
      $('custom-base').append(...Object.keys(materials).map(slot => new Option(slot, slot)));
      fill({ base: 'wood' });
      $('materials-section').addEventListener('toggle', show);
      $('custom-base').addEventListener('change', () => {
        fill({ base: $('custom-base').value });
        show();
      });
      for (const id of ['color', 'roughness', 'metalness', 'opacity', 'glow', 'emissive']) {
        $(`custom-${id}`).addEventListener('input', show);
      }
      $('custom-material').addEventListener('change', () => {
        const name = $('custom-material').value;
        $('custom-name').value = name;
        if (name) fill(doc.map.materials[name]);
        show();
      });
      $('custom-save').addEventListener('click', () => commit(() => {
        const name = $('custom-name').value.trim();
        if (!name) throw new Error('Escribe un identificador para el material.');
        doc.change(map => { map.materials[name] = draft(); });
        $('custom-material').value = name;
      }));
      $('custom-delete').addEventListener('click', () => commit(() => doc.change(map => {
        const name = $('custom-material').value;
        delete map.materials[name];
        for (const object of map.objects) {
          for (const [slot, value] of Object.entries(object.finishes ?? {})) {
            if (value === name) delete object.finishes[slot];
          }
        }
      })));
      $('finish').addEventListener('change', () => commit(() => doc.change(map => {
        const slot = $('material').value;
        for (const ref of selection.refs.filter(item => item.key === 'objects')) {
          const object = map.objects[ref.index];
          object.finishes = { ...object.finishes };
          if ($('finish').value) object.finishes[slot] = $('finish').value;
          else delete object.finishes[slot];
        }
      })));
    }
  };
}
