// Teclado (WASD y flechas) y palanca táctil. Devuelve una dirección relativa a la pantalla.
const KEYS = {
  KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1],
  KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0]
};
const FORM = 'input, select, textarea';

export function createControls(window, stick, onInteract) {
  const held = new Set();
  let touch = null;
  const down = event => {
    if (event.target.closest?.(FORM) || event.ctrlKey || event.metaKey) return;
    if (KEYS[event.code]) {
      held.add(event.code);
      event.preventDefault();
    }
    if (event.code === 'KeyE' && !event.repeat) onInteract();
    if (event.key === 'Shift') held.add('Shift');
  };
  const up = event => held.delete(event.key === 'Shift' ? 'Shift' : event.code);
  const blur = () => held.clear();
  const drag = event => {
    if (event.type === 'pointerdown') stick.setPointerCapture(event.pointerId);
    else if (!stick.hasPointerCapture(event.pointerId)) return;
    const box = stick.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width * 2 - 1;
    const z = (event.clientY - box.top) / box.height * 2 - 1;
    const length = Math.max(1, Math.hypot(x, z));
    touch = [x / length, z / length];
    // El centro de la palanca acompaña al dedo.
    stick.style.setProperty('--knob-x', `${touch[0] * 30}%`);
    stick.style.setProperty('--knob-y', `${touch[1] * 30}%`);
  };
  const release = () => {
    touch = null;
    stick.style.removeProperty('--knob-x');
    stick.style.removeProperty('--knob-y');
  };
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  window.addEventListener('blur', blur);
  stick.addEventListener('pointerdown', drag);
  stick.addEventListener('pointermove', drag);
  stick.addEventListener('lostpointercapture', release);

  return {
    read() {
      if (touch) {
        const strength = Math.hypot(...touch);
        // Empujar poco permite avanzar despacio; a fondo, correr.
        const pace = Math.min(1, Math.max(0.35, strength / 0.7));
        return {
          x: touch[0] / (strength || 1), z: touch[1] / (strength || 1),
          run: strength > 0.85, moving: strength > 0.15, pace
        };
      }
      let x = 0;
      let z = 0;
      for (const code of held) {
        x += KEYS[code]?.[0] ?? 0;
        z += KEYS[code]?.[1] ?? 0;
      }
      const length = Math.hypot(x, z) || 1;
      return { x: x / length, z: z / length, run: held.has('Shift'), moving: Boolean(x || z) };
    },
    dispose() {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', blur);
      stick.removeEventListener('pointerdown', drag);
      stick.removeEventListener('pointermove', drag);
      stick.removeEventListener('lostpointercapture', release);
      held.clear();
      touch = null;
    }
  };
}
