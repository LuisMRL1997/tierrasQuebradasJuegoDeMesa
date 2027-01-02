const clampStick = (x, z) => {
  const length = Math.hypot(x, z);
  return length < 0.2 ? { x: 0, z: 0 } : { x: x / Math.max(1, length), z: z / Math.max(1, length) };
};

function bindStick(element, update) {
  let pointer;
  const move = event => {
    if (event.pointerId !== pointer) return;
    const box = element.getBoundingClientRect();
    const vector = clampStick((event.clientX - box.left) * 2 / box.width - 1, (event.clientY - box.top) * 2 / box.height - 1);
    element.firstElementChild.style.transform = `translate(${vector.x * 23}px, ${vector.z * 23}px)`;
    update(vector);
  };
  element.addEventListener('pointerdown', event => {
    if (pointer !== undefined) return;
    pointer = event.pointerId;
    element.setPointerCapture(pointer);
    move(event);
  });
  element.addEventListener('pointermove', move);
  for (const type of ['lostpointercapture', 'pointerup', 'pointercancel']) element.addEventListener(type, event => {
    if (event.pointerId !== pointer) return;
    pointer = undefined;
    element.firstElementChild.style.transform = '';
    update({ x: 0, z: 0 });
  });
}

export function bindInput({ viewport, stick, aimStick, basic, skills, sprint, getAim, screenVector, fire, swap, hotkeys, useItem,
  blocked = () => false }) {
  const win = viewport.ownerDocument.defaultView;
  const keys = new Set();
  let aimId;
  let touch = { x: 0, z: 0 };
  let aim;
  let mousePoint;
  let attack = false;
  let running = false;
  let previousPad = [];
  let queued = [];
  const pointAim = ({ clientX, clientY, pointerType }) => {
    if (pointerType === 'mouse') mousePoint = [clientX, clientY];
    else {
      mousePoint = undefined;
      aim = getAim(clientX, clientY) ?? aim;
    }
  };
  const setSprint = next => {
    running = next;
    sprint.setAttribute('aria-pressed', String(next));
  };
  const clear = () => {
    keys.clear();
    attack = false;
    touch = { x: 0, z: 0 };
    queued = [];
    setSprint(false);
  };
  win.addEventListener('keydown', event => {
    if (blocked() || event.target.closest?.('input, select, textarea') || event.ctrlKey || event.metaKey || event.altKey) return;
    keys.add(event.code);
    if (event.repeat) return;
    const slot = hotkeys.indexOf(event.code);
    if (slot >= 0) queued.push(slot);
    else if (event.code === 'KeyQ') swap();
    else if (event.code === 'KeyR') useItem('potion');
    else if (event.code === 'KeyF') useItem('repair');
    else if (event.code !== 'Space') return;
    else queued.push(-1);
    event.preventDefault();
  });
  win.addEventListener('keyup', event => keys.delete(event.code));
  win.addEventListener('blur', clear);
  viewport.addEventListener('pointerdown', event => {
    if (event.button !== 0) return;
    viewport.setPointerCapture(event.pointerId);
    aimId = event.pointerId;
    pointAim(event);
    if (event.pointerType === 'mouse') {
      attack = true;
      queued.push(-1);
    }
  });
  viewport.addEventListener('pointermove', event => {
    if (event.pointerType === 'mouse' || aimId === event.pointerId) pointAim(event);
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) viewport.addEventListener(type, event => {
    if (aimId !== event.pointerId) return;
    aimId = undefined;
    attack = false;
  });
  bindStick(stick, vector => { touch = vector; });
  if (aimStick) bindStick(aimStick, ({ x, z }) => {
    if (!x && !z) return;
    mousePoint = undefined;
    aim = screenVector(x, z);
  });
  for (const [slot, button] of [basic, ...skills].entries()) {
    let start;
    button.addEventListener('pointerdown', event => {
      if (event.button !== 0 || start) return;
      start = event;
      button.setPointerCapture(event.pointerId);
    });
    button.addEventListener('pointerup', event => {
      if (start?.pointerId !== event.pointerId) return;
      if (Math.hypot(event.clientX - start.clientX, event.clientY - start.clientY) > 12) pointAim(event);
      start = null;
      queued.push(slot - 1);
    });
    button.addEventListener('pointercancel', () => { start = null; });
    button.addEventListener('click', event => { if (!event.detail) queued.push(slot - 1); });
  }
  sprint.onclick = () => setSprint(!running);

  return {
    clear,
    read() {
      const pad = Array.from(win.navigator.getGamepads?.() ?? []).find(Boolean);
      const down = pad?.buttons.map(button => button.pressed) ?? [];
      const fresh = index => down[index] && !previousPad[index];
      if (fresh(4)) swap();
      if (fresh(7)) queued.push(-1);
      for (let index = 0; index < 4; index++) if (fresh(index)) queued.push(index);
      previousPad = down;
      const padMove = clampStick(pad?.axes[0] ?? 0, pad?.axes[1] ?? 0);
      const padAim = clampStick(pad?.axes[2] ?? 0, pad?.axes[3] ?? 0);
      if (padAim.x || padAim.z) {
        mousePoint = undefined;
        aim = screenVector(padAim.x, padAim.z);
      } else if (mousePoint) aim = getAim(...mousePoint) ?? aim;
      const x = Number(keys.has('KeyD')) - Number(keys.has('KeyA')) + touch.x + padMove.x;
      const z = Number(keys.has('KeyS')) - Number(keys.has('KeyW')) + touch.z + padMove.z;
      return {
        ...screenVector(x, z), aimX: aim?.x, aimZ: aim?.z, aimDistance: aim?.distance,
        attack: attack || keys.has('Space') || down[7],
        sprint: running || keys.has('ShiftLeft') || keys.has('ShiftRight') || down[10]
      };
    },
    flush() {
      for (const slot of queued) fire(slot);
      queued = [];
    }
  };
}
