// Une la exploración con el minimapa, el mapa regional y el diario. Solo lee: nunca mueve ni cambia la partida.
import { mapGeometry } from '../exploration/map-geometry.mjs';
import { journalScenarios, knownScenarios, mapPlaces, objectiveTargets, routeDoor } from '../exploration/map-knowledge.mjs';
import { questJournal } from '../exploration/quest-journal.mjs';
import { discoveryJournal } from '../exploration/discovery-journal.mjs';
import { fogWindows, knowsPosition, surveyedTiles } from '../exploration/spatial-discovery.mjs';
import { createNavigationPreferences } from '../storage/navigation-preferences.mjs';
import { createMinimap } from '../ui/minimap.mjs';
import { createNavigationDialog } from '../ui/navigation-dialog.mjs';

const INTERVAL = 150;
const KEYS = { KeyM: 'map', KeyJ: 'journal', KeyN: 'minimap' };

// exploration(): recorrido activo. party(): { id, name, x, z, rotation, scenario, connected, self }.
export function createNavigationHud({ document, host, owner, loadMap, exploration, party, blocked, getStorage }) {
  const window = document.defaultView;
  const preferences = createNavigationPreferences(getStorage, owner);
  const maps = new Map();
  const loading = new Set();
  const plans = new WeakMap();
  const windows = new WeakMap();
  let selected = null;
  let minimapKey = '';
  let dialogKey = '';

  const minimap = createMinimap(document, host, {
    expand: () => open('map'), journal: () => open('journal'), toggle
  });
  const dialog = createNavigationDialog(document, {
    select(id) {
      selected = id;
      refresh();
    },
    track(id) {
      remember({ tracked: id });
      refresh();
    },
    closed: () => { dialogKey = ''; }
  });

  function remember(change) {
    if (!preferences.set(change)) {
      const status = document.getElementById('status');
      status.textContent = 'No se puede guardar la preferencia del mapa en este navegador.';
    }
  }

  function toggle() {
    remember({ hidden: !preferences.hidden });
    refresh();
  }

  const planOf = map => {
    if (!plans.has(map)) plans.set(map, mapGeometry(map));
    return plans.get(map);
  };

  function windowsOf(state, map) {
    const tiles = surveyedTiles(state, map);
    if (!tiles) return null;
    if (!windows.has(tiles)) windows.set(tiles, fogWindows(tiles));
    return windows.get(tiles);
  }

  function fetchMap(id) {
    if (maps.has(id) || loading.has(id)) return;
    loading.add(id);
    // Un escenario que no carga queda fuera del mapa; se reintenta en la siguiente consulta.
    loadMap(id).then(map => maps.set(id, map)).catch(() => {}).finally(() => loading.delete(id));
  }

  // Reúne en un momento dado lo que se sabe; devuelve null mientras no haya escenario.
  function survey() {
    const walk = exploration();
    const here = walk?.locate();
    if (!here) return null;
    const state = walk.story;
    const ids = knownScenarios(state, here.map.id);
    maps.set(here.map.id, here.map);
    const remembered = journalScenarios(state, here.map.id);
    remembered.forEach(fetchMap);
    const loaded = list => list.map(id => maps.get(id)).filter(Boolean);
    const known = loaded(ids);
    const rememberedMaps = loaded(remembered);
    const journal = questJournal(state, rememberedMaps);
    const followed = journal.find(entry => entry.id === preferences.tracked && entry.status !== 'done') ?? null;
    const targets = new Map(journal.map(entry => [entry.id, objectiveTargets(state, entry, known)]));
    return { state, here, known, ids, journal, followed, targets, remembered: rememberedMaps };
  }

  const markersFor = (data, map) => {
    const goals = [...data.targets.values()].flat().filter(point => point.map === map.id
      && (data.journal.find(entry => entry.id === point.quest).status === 'active' || point.quest === data.followed?.id));
    const route = data.followed && routeDoor(data.known, map.id, data.targets.get(data.followed.id), data.state);
    return [
      ...mapPlaces(data.state, map),
      ...goals.map(point => ({
        ...point, kind: point.main ? 'main' : 'side', tracked: point.quest === data.followed?.id,
        label: `${data.journal.find(entry => entry.id === point.quest).title}: ${point.label}`
      })),
      ...(route && knowsPosition(data.state, map, route) ? [{
        ...route, kind: data.followed.kind, quest: data.followed.id, tracked: true,
        label: `${data.followed.title}: ${route.label}`
      }] : [])
    ];
  };

  const figure = member => ({ id: member.id, x: member.x, z: member.z, rotation: member.rotation, label: member.name });

  function figuresIn(data, id) {
    const mine = data.here.map.id === id;
    return party().filter(member => member.connected && (member.self ? mine : member.scenario === id)).map(member => {
      if (!mine) return figure(member);
      // En el mismo escenario manda la posición de la figura que se está viendo.
      const seen = data.here.figures.find(item => item.id === member.id);
      return { ...figure(member), ...seen, own: member.self };
    // La figura propia se dibuja la última para que nadie la tape.
    }).sort((a, b) => Number(Boolean(a.own)) - Number(Boolean(b.own)));
  }

  function placeOf(data, entry) {
    const points = data.targets.get(entry.id);
    if (!points.length) return 'Ubicación desconocida.';
    const names = [...new Set(points.map(point => maps.get(point.map).name))];
    return `En el mapa: ${names.join(', ')}.`;
  }

  function dialogModel(data) {
    if (!data.ids.includes(selected)) selected = data.here.map.id;
    const map = maps.get(selected);
    return {
      scenarios: data.known.map(item => ({ id: item.id, name: item.name, here: item.id === data.here.map.id })),
      plan: map ? planOf(map) : null,
      windows: map ? windowsOf(data.state, map) : null,
      markers: map ? markersFor(data, map) : [],
      figures: figuresIn(data, selected),
      journal: data.journal.map(entry => ({ ...entry, place: placeOf(data, entry) })),
      discoveries: discoveryJournal(data.state, data.remembered),
      tracked: data.followed?.id ?? null
    };
  }

  function refresh() {
    const data = survey();
    minimap.element.hidden = !data;
    if (!data) return;
    const id = data.here.map.id;
    const figures = figuresIn(data, id);
    const self = figures.find(item => item.own);
    if (!self) return;
    const targets = data.followed && data.targets.get(data.followed.id);
    const small = {
      self, mates: figures.filter(item => !item.own), hidden: preferences.hidden,
      tiles: surveyedTiles(data.state, data.here.map),
      markers: markersFor(data, data.here.map),
      objective: !data.followed ? '' : `${data.followed.title} · ${data.followed.progress
        ? `${data.followed.progress.done}/${data.followed.progress.total}` : targets.length ? 'en el mapa' : 'ubicación desconocida'}`
    };
    // Sin cambios no se toca el dibujo.
    const key = JSON.stringify([id, small]);
    if (key !== minimapKey) {
      minimapKey = key;
      minimap.draw({ ...small, plan: planOf(data.here.map), windows: windowsOf(data.state, data.here.map) });
    }
    if (!dialog.open) return;
    const model = dialogModel(data);
    const next = JSON.stringify([model.plan?.id, { ...model, plan: null }]);
    if (next !== dialogKey) {
      dialogKey = next;
      dialog.update(model);
    }
  }

  function open(tab) {
    const data = survey();
    if (!data || blocked()) return;
    selected = data.here.map.id;
    const model = dialogModel(data);
    dialogKey = JSON.stringify([model.plan?.id, { ...model, plan: null }]);
    dialog.show(tab, model);
  }

  function keys(event) {
    const action = KEYS[event.code];
    if (!action || event.repeat || event.ctrlKey || event.metaKey || event.altKey
      || event.target.closest?.('input, select, textarea') || !exploration()?.locate()) return;
    if (action === 'minimap') toggle();
    else if (dialog.open && dialog.tab === action) dialog.close();
    else open(action);
  }

  window.addEventListener('keydown', keys);
  const timer = window.setInterval(() => {
    // Combate, resultados o derrota no conviven con el mapa.
    if (blocked()) dialog.close();
    refresh();
  }, INTERVAL);

  return {
    get open() { return dialog.open; },
    close: () => dialog.close(),
    refresh,
    dispose() {
      window.clearInterval(timer);
      window.removeEventListener('keydown', keys);
      dialog.dispose();
      minimap.element.remove();
    }
  };
}
