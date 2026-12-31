// Un tablero quieto no se redibuja: repetir el mismo fotograma satura la GPU y retrasa los clics.
export function createFrameGate() {
  let stale = true;
  return {
    invalidate() {
      stale = true;
    },
    due(animating) {
      const draw = animating || stale;
      stale = false;
      return draw;
    }
  };
}
