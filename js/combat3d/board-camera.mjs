// Encuadre del tablero: giro, zoom y desplazamiento. No conoce Three.js ni el combate.
const OFFSET = Object.freeze({ x: 10, y: 15.55, z: 15 });
export const CAMERA_DISTANCE = Math.hypot(OFFSET.x, OFFSET.y, OFFSET.z);
const TARGET_HEIGHT = 0.45;
export const ZOOM = Object.freeze({ min: 0.7, max: 3, focus: 1.8 });
export const TURN = Math.PI / 4;

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export function createBoardCamera() {
  let yaw = 0;
  let zoom = 1;
  let pan = { x: 0, z: 0 };
  let bounds = null;
  let version = 0;

  const centre = () => ({ x: (bounds.minX + bounds.maxX) / 2, z: (bounds.minY + bounds.maxY) / 2 });
  const offset = () => ({
    x: OFFSET.x * Math.cos(yaw) + OFFSET.z * Math.sin(yaw),
    y: OFFSET.y,
    z: -OFFSET.x * Math.sin(yaw) + OFFSET.z * Math.cos(yaw)
  });

  function moveTo(x, z) {
    if (!bounds) return;
    const middle = centre();
    pan = {
      x: clamp(x, bounds.minX, bounds.maxX) - middle.x,
      z: clamp(z, bounds.minY, bounds.maxY) - middle.z
    };
    version++;
  }

  const target = () => ({ x: centre().x + pan.x, z: centre().z + pan.z });

  return {
    get yaw() { return yaw; },
    get zoom() { return zoom; },
    get version() { return version; },
    get target() { return bounds ? target() : null; },
    frame(next) { bounds = next; version++; },
    rotate(steps) { yaw = (yaw + steps * TURN) % (Math.PI * 2); version++; },
    zoomBy(factor) { zoom = clamp(zoom * factor, ZOOM.min, ZOOM.max); version++; },
    focus(x, z) {
      zoom = Math.max(zoom, ZOOM.focus);
      moveTo(x, z);
    },
    moveTo,
    // Desplazamiento en píxeles de pantalla; unitsPerPixel depende del alto visible.
    drag(dx, dy, unitsPerPixel) {
      if (!bounds) return;
      const { x, y, z } = offset();
      const flat = Math.hypot(x, z);
      const tilt = Math.sin(Math.atan2(y - TARGET_HEIGHT, flat));
      const across = -dx * unitsPerPixel;
      const along = dy * unitsPerPixel / tilt;
      const from = target();
      moveTo(from.x + across * z / flat - along * x / flat, from.z - across * x / flat - along * z / flat);
    },
    reset() {
      yaw = 0;
      zoom = 1;
      pan = { x: 0, z: 0 };
      version++;
    },
    // Posición, punto de mira y semialtura para una cámara ortográfica.
    view(aspect) {
      const at = target();
      const from = offset();
      const span = Math.max(bounds.maxX - bounds.minX, bounds.maxY - bounds.minY);
      return {
        position: [at.x + from.x, from.y + TARGET_HEIGHT, at.z + from.z],
        target: [at.x, TARGET_HEIGHT, at.z],
        halfHeight: Math.max(span * 0.47 + 0.55, (span * 0.71 + 0.3) / aspect) / zoom
      };
    }
  };
}
