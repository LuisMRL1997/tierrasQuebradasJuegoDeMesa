// Controles de escenario, cuadrícula y cámara. Sus preferencias son del dispositivo, no de la partida.
export const SCENARIO_KEY = 'tq:combat-scenario';
export const GRID_KEY = 'tq:combat-grid';
export const GRIDS = Object.freeze(['discreet', 'full', 'off']);

// Los escenarios registrados se insertan entre estas dos opciones fijas.
const FIXED = [['auto', 'Escenario de campaña'], ['generic', 'Tablero genérico']];
const GRID_LABELS = { discreet: 'Rejilla discreta', full: 'Rejilla marcada', off: 'Sin rejilla' };

function read(storage, key, allowed) {
  try {
    const value = storage?.getItem(key);
    return allowed.includes(value) ? value : allowed[0];
  } catch {
    return allowed[0];
  }
}

function readChoice(storage) {
  try {
    const value = storage?.getItem(SCENARIO_KEY);
    return /^[a-z0-9_-]{1,64}(@[a-z0-9_-]{1,64})?$/.test(value ?? '') ? value : 'auto';
  } catch {
    return 'auto';
  }
}

function write(storage, key, value) {
  try {
    storage?.setItem(key, value);
  } catch {
    // Sin almacenamiento la preferencia dura lo que la escena.
  }
}

export function createToolbar(viewport, storage, actions) {
  const doc = viewport.ownerDocument;
  const bar = doc.createElement('div');
  bar.className = 'combat3d-toolbar';
  bar.setAttribute('role', 'toolbar');
  bar.setAttribute('aria-label', 'Escenario y cámara');
  // Un combate iniciado al explorar fija su escenario sin tocar la preferencia del dispositivo.
  const forced = doc.documentElement.dataset.combatScenario;
  const state = {
    scenario: forced ?? readChoice(storage),
    grid: read(storage, GRID_KEY, GRIDS),
    follow: false
  };

  function select(label, entries, key, storageKey) {
    const node = doc.createElement('select');
    node.setAttribute('aria-label', label);
    node.append(...entries.map(([value, text]) => new Option(text, value)));
    // El escenario explorado puede no figurar en la lista de combate.
    if (key === 'scenario' && state[key] === forced) node.add(new Option('Escenario explorado', state[key]));
    node.value = state[key];
    node.onchange = () => {
      state[key] = node.value;
      if (!(forced && key === 'scenario')) write(storage, storageKey, node.value);
      actions[key]();
    };
    bar.append(node);
    return node;
  }

  function button(text, label, action) {
    const node = doc.createElement('button');
    node.type = 'button';
    node.textContent = text;
    node.title = label;
    node.setAttribute('aria-label', label);
    node.onclick = action;
    bar.append(node);
    return node;
  }

  // En pantallas pequeñas los controles se pliegan para no tapar casillas.
  const toggle = button('Vista', 'Controles de vista', () => {
    toggle.setAttribute('aria-expanded', String(bar.classList.toggle('is-open')));
  });
  toggle.className = 'combat3d-toolbar-toggle';
  toggle.setAttribute('aria-expanded', 'false');

  const saved = state.scenario;
  const fixed = FIXED.some(([id]) => id === saved) ? FIXED : [FIXED[0], [saved, saved], FIXED[1]];
  const scenario = select('Escenario de combate', fixed, 'scenario', SCENARIO_KEY);
  actions.scenarios().then(entries => {
    const chosen = state.scenario;
    const explored = forced && !entries.some(([id]) => id === forced) ? [[forced, 'Escenario explorado']] : [];
    scenario.replaceChildren(...[FIXED[0], ...entries, ...explored, FIXED[1]]
      .map(([value, text]) => new Option(text, value)));
    const known = [...scenario.options].some(option => option.value === chosen);
    scenario.value = known ? chosen : 'auto';
    if (!known) {
      state.scenario = 'auto';
      actions.scenario();
    }
  }).catch(() => {
    // El fallo del registro ya lo avisa la carga del escenario.
  });
  select('Cuadrícula táctica', GRIDS.map(id => [id, GRID_LABELS[id]]), 'grid', GRID_KEY);
  button('⟲', 'Girar a la izquierda', () => actions.camera(camera => camera.rotate(-1)));
  button('⟳', 'Girar a la derecha', () => actions.camera(camera => camera.rotate(1)));
  button('+', 'Acercar', () => actions.camera(camera => camera.zoomBy(1.25)));
  button('−', 'Alejar', () => actions.camera(camera => camera.zoomBy(0.8)));
  button('◎', 'Enfocar la unidad activa', actions.focus);
  button('↺', 'Vista general', () => actions.camera(camera => camera.reset()));
  const follow = doc.createElement('label');
  const box = doc.createElement('input');
  box.type = 'checkbox';
  box.onchange = () => { state.follow = box.checked; };
  follow.append(box, ' Seguir acciones');
  const status = doc.createElement('span');
  status.setAttribute('role', 'status');
  bar.append(follow, status);
  viewport.append(bar);
  return {
    state,
    report(message) { status.textContent = message; },
    dispose() { bar.remove(); }
  };
}

// Arrastrar desplaza, la rueda o dos dedos amplían; una pulsación sin arrastre sigue siendo un clic.
export function bindCameraGestures(canvas, camera, { unitsPerPixel, changed }) {
  const pointers = new Map();
  let travelled = 0;
  let spread = 0;
  const distance = () => {
    const [a, b] = [...pointers.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  };
  const down = event => {
    if (!pointers.size) travelled = 0;
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.size === 2) spread = distance();
  };
  const move = event => {
    const last = pointers.get(event.pointerId);
    if (!last) return;
    const dx = event.clientX - last.x;
    const dy = event.clientY - last.y;
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    travelled += Math.hypot(dx, dy);
    if (pointers.size === 2) {
      const next = distance();
      if (spread) camera.zoomBy(next / spread);
      spread = next;
      travelled += 10;
    } else if (travelled > 6) {
      canvas.setPointerCapture?.(event.pointerId);
      camera.drag(dx, dy, unitsPerPixel());
    } else return;
    changed();
  };
  const up = event => pointers.delete(event.pointerId);
  const wheel = event => {
    event.preventDefault();
    camera.zoomBy(event.deltaY > 0 ? 1 / 1.12 : 1.12);
    changed();
  };
  canvas.addEventListener('pointerdown', down);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('pointerleave', up);
  canvas.addEventListener('wheel', wheel, { passive: false });
  return { dragged: () => travelled > 6 };
}
