// Abrir, registrar, guardar borradores, importar, exportar y validar mapas.
import { blankMap } from './document.mjs';
import { createDraftStore } from './drafts.mjs';
import { dressMap, loadRegistry, loadScenario, mapsFor } from './registry.mjs';
import { parseMap, serializeMap } from './schema.mjs';
import { inspectMap } from './validator.mjs';

export function download(name, text) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 0);
}

export function createFilesPanel({ doc, view, commit, attempt, clearSelection, storage, $ }) {
  const drafts = createDraftStore(storage);
  let registry = null;
  // Borrador que este mapa puede sobrescribir sin preguntar: el último que abrió o guardó.
  let ownDraft = null;

  function replace(map) {
    ownDraft = null;
    commit(() => {
      doc.load(map);
      clearSelection();
    });
    view.setZoom(Math.max(map.size.width, map.size.depth));
  }

  function renderDrafts(chosen = $('draft-list').value) {
    attempt(() => {
      const names = drafts.list();
      $('draft-list').replaceChildren(...names.map(name => new Option(name, name)));
      if (names.includes(chosen)) $('draft-list').value = chosen;
    });
  }

  async function validate() {
    const maps = new Map();
    for (const id of Object.keys(registry?.maps ?? {})) maps.set(id, await loadScenario(registry, id));
    maps.set(doc.map.id, doc.map);
    const combat = registry?.maps[doc.map.id]?.modes.includes('combat');
    const issues = inspectMap(doc.map, { maps, combat });
    const lines = issues.length
      ? issues.map(issue => `${issue.level === 'error' ? 'Error' : 'Aviso'}: ${issue.message}`)
      : ['Sin problemas.'];
    $('validation').replaceChildren(...lines.map(text =>
      Object.assign(document.createElement('li'), { textContent: text })));
  }

  async function loadExamples() {
    registry = await loadRegistry();
    for (const [category, label] of Object.entries(registry.categories)) {
      const group = Object.assign(document.createElement('optgroup'), { label });
      group.append(...Object.entries(registry.maps).filter(([, entry]) => entry.category === category)
        .map(([id, entry]) => new Option(entry.label, id)));
      if (group.children.length) $('builtin').append(group);
    }
    $('ambience').append(...Object.entries(registry.ambiences).map(([id, entry]) => new Option(entry.label, id)));
    $('item-target').append(...mapsFor(registry, 'exploration').map(([id, entry]) => new Option(entry.label, id)));
  }

  return {
    async bind() {
      $('new').addEventListener('click', () => replace(blankMap()));
      $('builtin').addEventListener('change', async () => {
        const id = $('builtin').value;
        if (!id) return;
        try {
          const { variant, ambience } = registry.maps[id];
          replace(dressMap(registry, await loadScenario(registry, id), { scenario: id }));
          if (variant || ambience) {
            $('status').textContent = 'Ambientación del registro aplicada: al exportar quedará guardada en el mapa.';
          }
        } catch (error) {
          $('status').textContent = error.message;
        }
        $('builtin').value = '';
      });
      $('ambience').addEventListener('change', () => {
        const entry = registry.ambiences[$('ambience').value];
        if (entry) commit(() => doc.change(map => {
          map.lighting = { ...map.lighting, ...entry.lighting };
          map.atmosphere = { ...map.atmosphere, ...entry.atmosphere };
        }));
        $('ambience').value = '';
      });
      $('export').addEventListener('click', () => {
        const text = serializeMap(doc.map);
        $('json-map').value = text;
        download(`${doc.map.id}.json`, text);
      });
      const importText = text => commit(() => {
        doc.load(parseMap(text));
        ownDraft = null;
        clearSelection();
      });
      $('import').addEventListener('click', () => importText($('json-map').value));
      $('file').addEventListener('change', async () => {
        const [file] = $('file').files;
        if (file) importText(await file.text());
        $('file').value = '';
      });
      $('draft-save').addEventListener('click', () => {
        const { id } = doc.map;
        if (id !== ownDraft && attempt(() => drafts.list())?.includes(id)
          && !window.confirm(`Ya hay un borrador «${id}». ¿Sobrescribirlo?`)) return;
        const saved = attempt(() => {
          drafts.save(doc.map);
          return true;
        });
        if (!saved) return;
        ownDraft = id;
        renderDrafts(doc.map.id);
        $('status').textContent = `Borrador «${doc.map.id}» guardado en este dispositivo.`;
      });
      $('draft-open').addEventListener('click', () => {
        const map = attempt(() => drafts.load($('draft-list').value));
        if (!map) return;
        replace(map);
        ownDraft = map.id;
      });
      $('draft-delete').addEventListener('click', () => {
        attempt(() => drafts.remove($('draft-list').value));
        renderDrafts();
      });
      $('validate').addEventListener('click', () => validate().catch(error => { $('status').textContent = error.message; }));
      renderDrafts();
      await loadExamples();
    }
  };
}
