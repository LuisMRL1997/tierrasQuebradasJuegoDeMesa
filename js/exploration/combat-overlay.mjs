// Muestra el combate sobre el explorador, que queda detrás tal como estaba.
const READY_TIMEOUT = 20000;

function ready(frame) {
  return new Promise((resolve, reject) => {
    const began = Date.now();
    const wait = () => {
      if (frame.contentWindow?.tqExploreCombat) return resolve(frame.contentWindow.tqExploreCombat);
      if (Date.now() - began > READY_TIMEOUT) return reject(new Error('El combate no terminó de cargar.'));
      setTimeout(wait, 100);
    };
    wait();
  });
}

export async function fightInOverlay(host, request) {
  const frame = host.ownerDocument.createElement('iframe');
  frame.className = 'combat-frame';
  frame.title = `Combate: ${request.map.name}`;
  frame.src = 'explore-combat.html';
  host.append(frame);
  try {
    const combat = await ready(frame);
    frame.classList.add('is-ready');
    frame.focus();
    return await combat.start(request);
  } finally {
    frame.remove();
  }
}
