export function tileKey(x, y) {
  return `${x},${y}`;
}

export function projectTiles(board) {
  return [...board.children].flatMap(button => {
    const { x, y } = button.dataset;
    if (x === undefined || y === undefined || !Number.isInteger(+x) || !Number.isInteger(+y)) return [];
    return [{ key: tileKey(+x, +y), x: +x, y: +y, button, wall: button.classList.contains('wall') }];
  });
}

export function boardBounds(tiles) {
  if (!tiles.length) return null;
  return {
    minX: Math.min(...tiles.map(tile => tile.x)) - 0.5,
    maxX: Math.max(...tiles.map(tile => tile.x)) + 0.5,
    minY: Math.min(...tiles.map(tile => tile.y)) - 0.5,
    maxY: Math.max(...tiles.map(tile => tile.y)) + 0.5
  };
}

export function pointerNdc(clientX, clientY, { left, top, width, height }) {
  if (width <= 0 || height <= 0) return null;
  return { x: 2 * (clientX - left) / width - 1, y: 1 - 2 * (clientY - top) / height };
}

export function tileHighlight(button) {
  const classes = button.classList;
  if (classes.contains('is-pending-target')) return 'pending';
  if (classes.contains('is-preview-path')) return 'path';
  if (classes.contains('is-preview-area')) return 'area';
  if (classes.contains('target')) return 'target';
  if (classes.contains('move')) return 'move';
  if (button.style.outline || button.style.boxShadow || button.style.backgroundColor) return 'area';
  if (classes.contains('rad-grass')) return 'grass';
  return null;
}

export function isTouchSelection(event, coarse = false) {
  if (event?.pointerType) return event.pointerType === 'touch';
  return Boolean(event?.sourceCapabilities?.firesTouchEvents || (coarse && event?.detail > 0));
}

export function clickTile(button, event) {
  const Pointer = button.ownerDocument?.defaultView?.PointerEvent;
  if (Pointer && isTouchSelection(event, button.ownerDocument.defaultView.matchMedia('(pointer: coarse)').matches)) {
    button.dispatchEvent(new Pointer('click', { bubbles: true, cancelable: true, pointerType: 'touch' }));
  } else {
    button.click();
  }
}

export function delegateTile(tiles, key, event) {
  const tile = tiles.get(key);
  if (!tile || !tile.button.isConnected) return false;
  clickTile(tile.button, event);
  return true;
}

// Durante una reproducción, animada o solo sonora, el tablero no admite órdenes: el clic pide saltársela.
export function createPlaybackGuard() {
  let playing = false;
  let interrupt;
  return {
    hold(onPick) {
      playing = true;
      interrupt = onPick;
    },
    release() {
      playing = false;
      interrupt = undefined;
    },
    click({ dragged, select }) {
      if (dragged) return;
      if (playing) interrupt?.();
      else select();
    },
    get playing() {
      return playing;
    }
  };
}
