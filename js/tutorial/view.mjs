import { nextHint, tutorialProgress, TUTORIAL_KEY } from './progress.mjs';

const guides = new WeakMap();

function guide(document, key) {
  if (guides.has(key)) return guides.get(key);
  const win = document.defaultView;
  const progress = tutorialProgress(() => win.localStorage);
  const stylesheet = document.createElement('link');
  stylesheet.rel = 'stylesheet';
  stylesheet.href = new URL('../../css/tutorial.css', import.meta.url).href;
  if (!document.head.querySelector('[data-tutorial-style]')) {
    stylesheet.dataset.tutorialStyle = '';
    document.head.append(stylesheet);
  }
  const panel = document.createElement('aside');
  panel.className = 'tq-guide';
  panel.setAttribute('aria-label', 'Tutorial interactivo');
  let context;
  let marked;
  let collapsed = false;

  function render(focus = false) {
    marked?.classList.remove('tq-guide-target');
    marked = null;
    if (!panel.isConnected) return;
    const { lessons, scope, reference } = context;
    const saved = progress.read();
    const hint = !collapsed && !reference && nextHint(lessons, saved);
    panel.replaceChildren();
    panel.classList.toggle('tq-guide--open', Boolean(hint));
    const button = (label, action) => {
      const control = document.createElement('button');
      control.type = 'button';
      control.textContent = label;
      control.onclick = () => { action(); render(true); };
      panel.append(control);
    };
    if (hint) {
      const copy = document.createElement('div');
      copy.setAttribute('role', 'status');
      const title = document.createElement('strong');
      title.textContent = hint.title;
      const message = document.createElement('p');
      message.textContent = hint.text;
      copy.append(title, message);
      panel.append(copy);
      marked = hint.target ? scope.querySelector(hint.target) : null;
      marked?.classList.add('tq-guide-target');
      button(nextHint(lessons, { ...saved, seen: [...saved.seen, hint.id] }) ? 'Siguiente' : 'Entendido',
        () => progress.complete(hint.id));
      button('Minimizar', () => { collapsed = true; });
      button('Omitir tutorial', () => progress.skip());
    } else if (reference) {
      button(saved.mode === 'active' ? 'Omitir tutorial' : 'Activar tutorial interactivo',
        () => saved.mode === 'active' ? progress.skip() : progress.enable());
      if (saved.seen.length) button('Reiniciar pasos', () => progress.reset());
    } else if (lessons.length) {
      button('Ayuda', () => {
        collapsed = false;
        if (saved.mode !== 'active') progress.enable();
        else if (!nextHint(lessons, saved)) progress.resetHints(lessons);
      });
    }
    if (!progress.persistent && panel.childElementCount) {
      const note = document.createElement('small');
      note.className = 'tq-guide-storage';
      note.textContent = 'No se puede guardar el tutorial. Los cambios se conservan en esta pantalla.';
      panel.append(note);
    }
    if (focus) panel.querySelector('button')?.focus();
  }

  const controller = {
    show(scope, lessons, { reference = false, host = scope, before = null } = {}) {
      context = { scope, lessons, reference };
      panel.classList.toggle('tq-guide--inline', reference || host.localName === 'dialog' || Boolean(before));
      if (panel.parentNode !== host) host.insertBefore(panel, before);
      panel.hidden = false;
      render();
    }
  };
  win.addEventListener('storage', event => { if (event.key === TUTORIAL_KEY) render(); });
  guides.set(key, controller);
  return controller;
}

export function showTutorial(scope, lessons, options) {
  if (!scope?.ownerDocument?.defaultView?.addEventListener) return;
  const key = options?.host?.localName === 'dialog' ? options.host : scope.ownerDocument;
  guide(scope.ownerDocument, key).show(scope, lessons, options);
}
