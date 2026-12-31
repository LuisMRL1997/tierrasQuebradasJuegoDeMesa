// Selectores del inspector para las variantes que declara cada recurso.
export function createVariantsPanel({ doc, commit, selection, $ }) {
  function choose(name, value) {
    commit(() => doc.change(map => {
      // El inspector muestra la última pieza elegida.
      const type = map.objects[selection.refs.at(-1).index].type;
      for (const { index } of selection.refs.filter(ref => ref.key === 'objects')) {
        const object = map.objects[index];
        if (object.type === type) object.options = { ...object.options, [name]: value };
      }
    }));
  }

  return {
    render(entry, item) {
      $('variant-fields').replaceChildren(...Object.entries(entry?.variants ?? {}).map(([name, { label, values }]) => {
        const field = Object.assign(document.createElement('label'), { textContent: `${label} ` });
        const input = Object.assign(document.createElement('select'), { id: `variant-${name}` });
        input.append(...Object.entries(values).map(([value, text]) => new Option(text, value)));
        input.value = item.options?.[name] ?? Object.keys(values)[0];
        input.addEventListener('change', () => choose(name, input.value));
        field.append(input);
        return field;
      }));
    }
  };
}
