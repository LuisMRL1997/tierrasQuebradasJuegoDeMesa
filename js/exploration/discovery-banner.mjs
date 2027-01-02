// Una sola cartela no modal; el reloj no participa en el estado de la partida.
const DURATION = 3000;
const MAX_NOTICES = 4;

export function createDiscoveryBanner(document, host, clock = globalThis) {
  const banner = document.createElement('div');
  banner.className = 'discovery-banner';
  banner.setAttribute('role', 'status');
  banner.setAttribute('aria-live', 'polite');
  banner.setAttribute('aria-atomic', 'true');
  const title = document.createElement('span');
  const name = document.createElement('strong');
  banner.append(title, name);
  host.append(banner);
  let timer = null;
  let queue = [];

  function next() {
    const notice = queue.shift();
    if (!notice) {
      timer = null;
      banner.dataset.active = 'false';
      title.textContent = '';
      name.textContent = '';
      return;
    }
    banner.dataset.kind = notice.kind;
    title.textContent = notice.title;
    name.textContent = notice.name;
    banner.dataset.active = 'true';
    timer = clock.setTimeout(next, DURATION);
  }

  function clear() {
    if (timer !== null) clock.clearTimeout(timer);
    timer = null;
    queue = [];
    banner.dataset.active = 'false';
    title.textContent = '';
    name.textContent = '';
  }

  clear();
  return {
    show(notices) {
      if (!notices.length) return;
      const capacity = MAX_NOTICES - (timer === null ? 0 : 1) - queue.length;
      queue.push(...notices.slice(0, Math.max(0, capacity)));
      if (timer === null) next();
    },
    clear,
    dispose() {
      clear();
      banner.remove();
    }
  };
}
