// Acciones de exploración separadas del dispositivo: mandos o más jugadores añaden sus propios enlaces.
export const KEY_BINDINGS = Object.freeze({
  KeyQ: 'rotateLeft', KeyR: 'rotateRight', KeyC: 'switchMember', KeyI: 'openCharacters'
});

export function createActions(handlers) {
  // player distingue a cada participante cuando haya cooperativo local.
  return (action, { player = 0 } = {}) => handlers[action]?.({ player });
}
