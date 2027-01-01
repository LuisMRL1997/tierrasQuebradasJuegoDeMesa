// Muestra el combate o la gestión sobre el explorador, que queda detrás tal como estaba.
const READY_TIMEOUT = 20000;

function ready(frame, api) {
  return new Promise((resolve, reject) => {
    const began = Date.now();
    const wait = () => {
      if (frame.contentWindow?.[api]) return resolve(frame.contentWindow[api]);
      if (Date.now() - began > READY_TIMEOUT) return reject(new Error('La pantalla no terminó de cargar.'));
      setTimeout(wait, 100);
    };
    wait();
  });
}

async function overlay(host, request, { className, title, src, api, resumed = item => item }) {
  const frame = host.ownerDocument.createElement('iframe');
  frame.className = className;
  frame.title = title;
  frame.src = src;
  host.append(frame);
  try {
    const screen = await ready(frame, api);
    let started = frame.contentDocument;
    return await new Promise((resolve, reject) => {
      const run = (current, input) => {
        frame.classList.add('is-ready');
        frame.focus();
        Promise.resolve(current.start(input)).then(resolve, reject);
      };
      // Si la pantalla se recarga (reintento del 3D), el documento nuevo necesita arrancar otra vez.
      frame.addEventListener('load', () => {
        if (frame.contentDocument === started) return;
        started = frame.contentDocument;
        ready(frame, api).then(next => run(next, resumed(request)), reject);
      });
      run(screen, request);
    });
  } finally {
    host.ownerDocument.defaultView?.tqAudio?.closed(api);
    frame.remove();
  }
}

export const createInOverlay = (host, request) => overlay(host, request,
  { className: 'creator-frame', title: 'Creador de personajes', src: 'room-creator.html', api: 'tqRoomCreator' });

export const fightInOverlay = (host, request) => overlay(host, request,
  { className: 'combat-frame', title: `Combate: ${request.map.name}`, src: 'explore-combat.html', api: 'tqExploreCombat',
    // El combate ya está guardado: al recargar se continúa, no se empieza de nuevo.
    resumed: item => ({ ...item, resume: true }) });

export const manageInOverlay = (host, request) => overlay(host, request,
  { className: 'manage-frame', title: 'Gestión del grupo', src: 'manage.html', api: 'tqExploreManage' });

export const onlineInOverlay = (host, api) => overlay(host, api,
  { className: 'combat-frame', title: 'Partida compartida', src: 'online-explore.html', api: 'tqOnline' });

export const combatInOverlay = (host, api) => overlay(host, api,
  { className: 'combat-frame', title: 'Combate compartido', src: 'online-combat.html', api: 'tqOnlineCombat' });

export const onlineManageInOverlay = (host, request) => overlay(host, request,
  { className: 'manage-frame', title: 'Gestión del personaje', src: 'online-manage.html', api: 'tqOnlineManage' });
