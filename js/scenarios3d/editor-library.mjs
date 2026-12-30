// Búsqueda de recursos, biblioteca de prefabs y previsualización.
import { catalog, categories } from './catalog/index.mjs';
import { PREFABS_KEY } from './drafts.mjs';
import { capturePrefab, resolvePrefab, validatePrefabs } from './prefabs.mjs';
import { createPreview } from './resource-preview.mjs';
import { slug } from './layers.mjs';

const plain = text => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export function createLibraryPanel({ doc, selection, attempt, download, storage, $ }) {
  const preview = createPreview($('resource-preview'));
  let shipped = [];
  let own = [];

  const library = () => [...shipped, ...own];
  const current = () => ($('prefab').value ? resolvePrefab(library(), $('prefab').value) : null);

  function renderResources() {
    const query = plain($('resource-search').value.trim());
    const chosen = $('resource').value;
    const groups = categories().map(category => {
      const group = Object.assign(document.createElement('optgroup'), { label: category });
      group.append(...Object.entries(catalog)
        .filter(([id, entry]) => entry.category === category && plain(`${id} ${entry.label} ${category}`).includes(query))
        .map(([id, entry]) => new Option(entry.label, id)));
      return group;
    }).filter(group => group.children.length);
    $('resource').replaceChildren(...groups);
    if ([...$('resource').options].some(option => option.value === chosen)) $('resource').value = chosen;
  }

  function renderPrefabs(chosen = $('prefab').value) {
    $('prefab').replaceChildren(...library().map(prefab =>
      new Option(`${prefab.name}${own.includes(prefab) ? ' (propio)' : ''}`, prefab.id)));
    if (library().some(prefab => prefab.id === chosen)) $('prefab').value = chosen;
  }

  const showResource = () => $('resource').value && preview.show({ objects: [{ type: $('resource').value }] });
  const showPrefab = () => attempt(() => current() && preview.show(current()));

  function keep(next) {
    validatePrefabs({ version: 1, prefabs: [...shipped, ...next] });
    own = next;
    storage.setItem(PREFABS_KEY, JSON.stringify({ version: 1, prefabs: own }));
  }

  function save(variantOf) {
    const indices = selection.refs.filter(ref => ref.key === 'objects').map(ref => ref.index);
    const name = $('prefab-name').value.trim();
    if (!name) throw new Error('Escribe un nombre para el prefab.');
    const id = slug(name, new Set(library().map(prefab => prefab.id)), 'prefab');
    const captured = capturePrefab(doc.map, indices, id, name);
    keep([...own, variantOf ? { ...captured, variantOf } : captured]);
    renderPrefabs(id);
    $('prefab-name').value = '';
    showPrefab();
  }

  return {
    current,
    async bind() {
      renderResources();
      $('resource-search').addEventListener('input', () => {
        renderResources();
        showResource();
      });
      $('resource').addEventListener('change', showResource);
      $('prefab').addEventListener('change', showPrefab);
      $('prefab-save').addEventListener('click', () => attempt(() => save()));
      $('prefab-variant').addEventListener('click', () => attempt(() => {
        const base = library().find(prefab => prefab.id === $('prefab').value);
        if (!base) throw new Error('Elige el prefab base.');
        save(base.variantOf ?? base.id);
      }));
      $('prefab-delete').addEventListener('click', () => attempt(() => {
        const id = $('prefab').value;
        if (!own.some(prefab => prefab.id === id)) throw new Error('Solo se pueden borrar los prefabs propios.');
        keep(own.filter(prefab => prefab.id !== id));
        renderPrefabs();
      }));
      $('prefab-export').addEventListener('click', () =>
        download('prefabs.json', JSON.stringify({ version: 1, prefabs: own }, null, 2)));
      $('prefab-file').addEventListener('change', async () => {
        const [file] = $('prefab-file').files;
        $('prefab-file').value = '';
        if (!file) return;
        const text = await file.text();
        attempt(() => {
          const imported = JSON.parse(text).prefabs ?? [];
          const taken = new Set(imported.map(prefab => prefab.id));
          keep([...own.filter(prefab => !taken.has(prefab.id)), ...imported]);
          renderPrefabs();
        });
      });
      showResource();
      const response = await fetch(new URL('../../assets/scenarios/prefabs.json', import.meta.url));
      if (!response.ok) throw new Error(`No se pudo leer la biblioteca de prefabs (${response.status}).`);
      shipped = validatePrefabs(await response.json()).prefabs;
      attempt(() => {
        const saved = storage.getItem(PREFABS_KEY);
        if (saved) own = validatePrefabs({ version: 1, prefabs: [...shipped, ...JSON.parse(saved).prefabs] })
          .prefabs.slice(shipped.length);
      });
      renderPrefabs();
    }
  };
}
