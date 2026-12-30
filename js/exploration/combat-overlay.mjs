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

async function overlay(host, request, { className, title, src, api }) {
  const frame = host.ownerDocument.createElement('iframe');
  frame.className = className;
  frame.title = title;
  frame.src = src;
  host.append(frame);
  try {
    const screen = await ready(frame, api);
    frame.classList.add('is-ready');
    frame.focus();
    return await screen.start(request);
  } finally {
    frame.remove();
  }
}

export const createInOverlay = (host, request) => overlay(host, request,
  { className: 'creator-frame', title: 'Creador de personajes', src: 'room-creator.html', api: 'tqRoomCreator' });

export const fightInOverlay = (host, request) => overlay(host, request,
  { className: 'combat-frame', title: `Combate: ${request.map.name}`, src: 'explore-combat.html', api: 'tqExploreCombat' });

export const manageInOverlay = (host, request) => overlay(host, request,
  { className: 'manage-frame', title: 'Gestión del grupo', src: 'manage.html', api: 'tqExploreManage' });

export const onlineInOverlay = (host, api) => overlay(host, api,
  { className: 'combat-frame', title: 'Partida compartida', src: 'online-explore.html', api: 'tqOnline' });

export const combatInOverlay = (host, api) => overlay(host, api,
  { className: 'combat-frame', title: 'Combate compartido', src: 'online-combat.html', api: 'tqOnlineCombat' });

export const onlineManageInOverlay = (host, request) => overlay(host, request,
  { className: 'manage-frame', title: 'Gestión del personaje', src: 'online-manage.html', api: 'tqOnlineManage' });
