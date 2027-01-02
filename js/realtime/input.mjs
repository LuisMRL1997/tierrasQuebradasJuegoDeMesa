const clampStick = (x, z) => {
  const length = Math.hypot(x, z);
  return length < 0.2 ? { x: 0, z: 0 } : { x: x / Math.max(1, length), z: z / Math.max(1, length) };
};

export function bindInput({ viewport, stick, basic, skills, sprint, getAim, screenVector, fire, swap, hotkeys, useItem }) {
  const keys = new Set();
  let stickId;
  let aimId;
  let touch = { x: 0, z: 0 };
  let aim;
  let attack = false;
  let running = false;
  let previousPad = [];
  let queued = [];
  const setAim = (x, y) => { aim = getAim(x, y) ?? aim; };
  const setSprint = next => {
    running = next;
    sprint.setAttribute('aria-pressed', String(next));
  };
  window.addEventListener('keydown', event => {
    if (event.target.closest?.('input, select, textarea') || event.ctrlKey || event.metaKey || event.altKey) return;
    keys.add(event.code);
    if (event.repeat) return;
    const slot = hotkeys.indexOf(event.code);
    if (slot >= 0) queued.push(slot);
    else if (event.code === 'KeyQ') swap();
    else if (event.code === 'KeyR') useItem('potion');
    else if (event.code === 'KeyF') useItem('repair');
    else if (event.code !== 'Space') return;
    event.preventDefault();
  });
  window.addEventListener('keyup', event => keys.delete(event.code));
  window.addEventListener('blur', () => {
    keys.clear();
    attack = false;
    queued = [];
    setSprint(false);
  });
  viewport.addEventListener('pointerdown', event => {
    if (event.button !== 0) return;
    viewport.setPointerCapture(event.pointerId);
    aimId = event.pointerId;
    setAim(event.clientX, event.clientY);
    if (event.pointerType === 'mouse') attack = true;
  });
  viewport.addEventListener('pointermove', event => {
    if (event.pointerType === 'mouse' || aimId === event.pointerId) setAim(event.clientX, event.clientY);
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) viewport.addEventListener(type, event => {
    if (aimId !== event.pointerId) return;
    aimId = undefined;
    attack = false;
  });
  const moveStick = event => {
    const box = stick.getBoundingClientRect();
    touch = clampStick((event.clientX - box.left) * 2 / box.width - 1, (event.clientY - box.top) * 2 / box.height - 1);
    stick.firstElementChild.style.transform = `translate(${touch.x * 23}px, ${touch.z * 23}px)`;
  };
  stick.addEventListener('pointerdown', event => {
    if (stickId !== undefined) return;
    stickId = event.pointerId;
    stick.setPointerCapture(event.pointerId);
    moveStick(event);
  });
  stick.addEventListener('pointermove', event => { if (event.pointerId === stickId) moveStick(event); });
  for (const type of ['lostpointercapture', 'pointerup', 'pointercancel']) stick.addEventListener(type, event => {
    if (event.pointerId !== stickId) return;
    stickId = undefined;
    touch = { x: 0, z: 0 };
    stick.firstElementChild.style.transform = '';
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
      if (Math.hypot(event.clientX - start.clientX, event.clientY - start.clientY) > 12) setAim(event.clientX, event.clientY);
      start = null;
      queued.push(slot - 1);
    });
    button.addEventListener('pointercancel', () => { start = null; });
    button.addEventListener('click', event => { if (!event.detail) queued.push(slot - 1); });
  }
  sprint.onclick = () => setSprint(!running);

  return {
    read() {
      const pad = Array.from(navigator.getGamepads?.() ?? []).find(Boolean);
      const down = pad?.buttons.map(button => button.pressed) ?? [];
      const fresh = index => down[index] && !previousPad[index];
      if (fresh(4)) swap();
      for (let index = 0; index < 4; index++) if (fresh(index)) queued.push(index);
      previousPad = down;
      const padMove = clampStick(pad?.axes[0] ?? 0, pad?.axes[1] ?? 0);
      const padAim = clampStick(pad?.axes[2] ?? 0, pad?.axes[3] ?? 0);
      if (padAim.x || padAim.z) aim = screenVector(padAim.x, padAim.z);
      const x = Number(keys.has('KeyD')) - Number(keys.has('KeyA')) + touch.x + padMove.x;
      const z = Number(keys.has('KeyS')) - Number(keys.has('KeyW')) + touch.z + padMove.z;
      return {
        ...screenVector(x, z), aimX: aim?.x, aimZ: aim?.z,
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
