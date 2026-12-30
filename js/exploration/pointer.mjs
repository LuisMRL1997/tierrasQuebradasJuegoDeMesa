// Gestos sobre el escenario: un toque corto fija destino y dos dedos acercan o alejan.
export function createPointerInput(canvas, { tap, zoom }) {
  const fingers = new Map();
  let pressed = null;
  let spread = 0;

  const distance = () => {
    const [a, b] = [...fingers.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  };
  const press = event => {
    fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    pressed = fingers.size === 1 && event.button === 0 ? { x: event.clientX, y: event.clientY } : null;
    if (fingers.size === 2) spread = distance();
  };
  const drag = event => {
    if (!fingers.has(event.pointerId)) return;
    fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (fingers.size !== 2) return;
    const next = distance();
    if (next > 0 && spread > 0) zoom(spread / next);
    spread = next;
  };
  const lift = event => {
    fingers.delete(event.pointerId);
    if (event.type === 'pointerup' && pressed
      && Math.hypot(event.clientX - pressed.x, event.clientY - pressed.y) <= 8) tap(event.clientX, event.clientY);
    pressed = null;
  };
  const events = { pointerdown: press, pointermove: drag, pointerup: lift, pointercancel: lift, pointerleave: lift };
  for (const [name, handler] of Object.entries(events)) canvas.addEventListener(name, handler);
  return () => {
    for (const [name, handler] of Object.entries(events)) canvas.removeEventListener(name, handler);
  };
}
