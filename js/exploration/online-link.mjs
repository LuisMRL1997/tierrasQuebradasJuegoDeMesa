// Une la pantalla de exploración compartida con el cliente de la sala.
const RETRIES = 4;

export function createOnlineLink(client) {
  const listeners = new Set();
  let view = client.view();
  let queue = Promise.resolve();
  const unsubscribe = client.subscribe(next => {
    view = next;
    for (const listener of listeners) listener(view);
  });
  const heroId = () => Object.keys(view.snapshot?.assignments ?? {})
    .find(id => view.snapshot.assignments[id] === view.memberId) ?? null;
  const idle = () => new Promise(resolve => {
    const wait = () => (view.busy || view.connection !== 'live' ? setTimeout(wait, 80) : resolve());
    wait();
  });

  // Otro jugador puede adelantarse: se repite la orden sobre el estado nuevo, que el servidor vuelve a validar.
  async function transmit(intent) {
    for (let attempt = 0; attempt < RETRIES; attempt++) {
      await idle();
      if (view.pending) return { accepted: false, error: 'ACK_UNKNOWN' };
      try {
        const result = await client.send('game.campaign', { actorId: heroId(), intent });
        if (result.error !== 'STALE_SEQ') return result;
        await client.refresh();
      } catch (error) {
        return { accepted: false, error: error.message };
      }
    }
    return { accepted: false, error: 'STALE_SEQ' };
  }

  return Object.freeze({
    heroId,
    view: () => view,
    send(intent) {
      const result = queue.then(() => transmit(intent));
      queue = result.catch(() => {});
      return result;
    },
    presence: pose => client.presence(pose),
    onPresence: listener => client.onPresence(listener),
    subscribe(listener) {
      listeners.add(listener);
      listener(view);
      return () => listeners.delete(listener);
    },
    dispose() {
      unsubscribe();
      listeners.clear();
    }
  });
}
