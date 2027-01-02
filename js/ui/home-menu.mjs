import { KITS } from '../realtime/kits.mjs';
import { classSummaries } from '../tutorial/lessons.mjs';
import { showTutorial } from '../tutorial/view.mjs';

const modes = {
  root: {
    title: 'Tierras Quebradas',
    copy: 'Forma tu grupo y explora Cazal, encuentro a encuentro.',
    options: [
      ['solo', 'En solitario', 'Continúa una campaña guardada o comienza una nueva.'],
      ['online', 'Online', 'Crea una sala y prueba el combate con amigos.'],
      ['tutorial', 'Tutorial', 'Aprende a moverte, combatir y preparar al grupo.']
    ]
  },
  solo: {
    title: 'En solitario',
    copy: 'Tus campañas se guardan localmente en este navegador.',
    options: [
      ['realtime', 'Campaña', 'Crea tu héroe o continúa tu aventura en Cazal en tiempo real.'],
      ['realtime-library', 'Partidas en tiempo real', 'Crea, carga o elimina partidas de Cazal.'],
      ['realtime-classes', 'Elegir clase inicial', 'Elige una clase para tu nuevo héroe en tiempo real.'],
      ['archive', 'Archivo por turnos', 'Conserva y consulta tus partidas de la versión anterior.'],
      ['solo-infinite', 'Juego infinito', 'Próximamente']
    ]
  },
  'realtime-classes': {
    title: 'Elige tu clase',
    copy: 'Cada clase tiene su propia partida en las Calles de Cazal.',
    options: Object.entries(KITS).map(([id, kit]) => [`realtime:${id}`, kit.name, 'Un héroe · Tiempo real'])
  },
  online: {
    title: 'Online',
    copy: 'Prueba el combate cooperativo conectado a un servidor de partida.',
    options: [
      ['online-playtest', 'Combate cooperativo', 'Prueba online · sala de 2 a 4 jugadores.'],
      ['online-campaign', 'Campaña', 'La misma campaña, en una sala de 1 a 4 jugadores.'],
      ['online-infinite', 'Juego infinito', 'Próximamente']
    ]
  }
};

const previews = {
  'solo-infinite': ['Juego infinito', 'El modo infinito en solitario aún está en preparación.', 'solo', 'En solitario'],
  'online-infinite': ['Juego infinito', 'El modo infinito en línea aún está en preparación.', 'online', 'Online']
};

const tutorial = [
  ['Crea tu expedición', 'Elige una clase y un nombre. Reparte atributos, aprende una habilidad, elige un talento y revisa el equipo. Puedes reunir hasta cuatro héroes.'],
  ['Acciones libres en tu turno', 'Pulsa una casilla dorada para moverte o un enemigo para atacarlo: golpeas si tu arma llega y, si no, lanzas tu mejor munición. El menú (teclas 1 a 4) reúne habilidades, consumibles, descanso y reparación; Esc cancela. Cuando termines, pulsa Finalizar turno.'],
  ['Recursos: PS, FV y energía de clase', 'Los puntos de salud (PS) indican cuánto daño puedes resistir. La fuerza de voluntad (FV) alimenta las técnicas de clase. Consulta su coste y las advertencias antes de gastar o forzar tu energía.'],
  ['Exploración y progresión', 'Entre encuentros, usa «Personajes» para ajustar el equipo y gastar puntos de mejora, y visita al mercader para comprar. Si el grupo entero cae, la campaña termina.']
];

const arrow = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M4 12h15m-6-6 6 6-6 6"/></svg>`;
const compass = `<svg class="home-compass" viewBox="0 0 180 180" fill="none" stroke="currentColor" aria-hidden="true">
  <circle cx="90" cy="90" r="70"/><circle cx="90" cy="90" r="61" stroke-dasharray="1 5"/>
  <path d="M90 7l14 68 69 15-69 14-14 69-14-69L7 90l69-15z M90 7v166 M7 90h166 M54 54l72 72m0-72-72 72"/>
  <path fill="currentColor" d="M90 7l14 68-14 15z M173 90l-69 14-14-14z M90 173l-14-69 14-14z M7 90l69-15 14 15z"/>
  <circle cx="90" cy="90" r="9" fill="var(--bg)"/>
</svg>`;

function title(text) {
  return `<h1 id="homeTitle" tabindex="-1">${text}</h1>`;
}

function renderModes(view) {
  const { title: heading, copy, options } = modes[view];
  return `<div class="home-menu__body home-menu__modes">
    <div class="home-lead">${compass}${title(heading)}<p>${copy}</p></div>
    <nav class="home-options" aria-label="${view === 'root' ? 'Modos de juego' : heading}">
      ${options.map(([key, label, detail]) => `<button type="button" class="home-option" data-home="${key}">
        <strong>${label}</strong><small>${detail}</small>${arrow}
      </button>`).join('')}
    </nav>
  </div>${view === 'root' ? '' : view === 'realtime-classes'
    ? '<div class="home-menu__foot"><button type="button" data-home="solo">Volver a En solitario</button></div>'
    : '<div class="home-menu__foot"><button type="button" data-home="root">Volver al menú principal</button></div>'}`;
}

function renderPreview(view) {
  const [heading, copy, parent, parentLabel] = previews[view];
  return `<div class="home-menu__body home-menu__preview">
    <article>${title(heading)}<strong>Próximamente</strong><p>${copy}</p></article>
  </div><div class="home-menu__foot"><button type="button" data-home="${parent}">Volver a ${parentLabel}</button></div>`;
}

function renderTutorial() {
  return `<div class="home-menu__body home-tutorial">
    ${title('Tutorial')}
    <p>Cuatro pasos para jugar tu primera expedición.</p>
    <ol>${tutorial.map(([heading, copy], index) => `<li>
      <details name="tutorial-step" ${index === 0 ? 'open' : ''}>
        <summary><span aria-hidden="true">${index + 1}</span>${heading}</summary>
        <p>${copy}</p>
      </details>
    </li>`).join('')}</ol>
    <section aria-label="Las siete clases">
      <h2>Las siete clases</h2>
      <ul>${classSummaries.map(({ title, text }) => `<li><strong>${title}</strong><p>${text}</p></li>`).join('')}</ul>
    </section>
    <p>Activa las ayudas para verlas durante tu próxima partida. Puedes minimizarlas u omitirlas en cualquier momento.</p>
    <div data-tutorial-reference></div>
  </div>
  <div class="home-menu__foot">
    <button type="button" data-home="root">Volver al menú principal</button>
    <button type="button" data-home="manual">Abrir Manual completo</button>
    <button type="button" class="btn-primary" data-home="archive">Ir a Campaña</button>
  </div>`;
}

export class HomeMenu {
  constructor(shell, openOnline = () => globalThis.location.assign('./multiplayer.html')) {
    this.shell = shell;
    this.openOnline = openOnline;
    this.view = 'root';
  }

  show(view, actions, focus = false) {
    if (view !== 'tutorial' && !Object.hasOwn(modes, view) && !Object.hasOwn(previews, view)) view = 'root';
    this.view = view;
    const content = Object.hasOwn(modes, view) ? renderModes(view)
      : view === 'tutorial' ? renderTutorial() : renderPreview(view);
    const { root } = this.shell;
    root.innerHTML = `<section class="home-menu" aria-labelledby="homeTitle">${content}</section>`;
    for (const button of root.querySelectorAll('[data-home]')) {
      const target = button.dataset.home;
      if (target === 'realtime') {
        button.onclick = () => globalThis.location.assign('./realtime.html');
        continue;
      }
      if (target.startsWith('realtime:')) {
        button.onclick = () => globalThis.location.assign(`./realtime.html?nueva=1&clase=${target.slice('realtime:'.length)}`);
        continue;
      }
      if (target === 'realtime-library') {
        button.onclick = () => globalThis.location.assign('./realtime.html?partidas=1');
        continue;
      }
      button.onclick = actions[target] || (['online-playtest', 'online-campaign'].includes(target) ? this.openOnline : () => this.show(target, actions, true));
    }
    this.shell.report('');
    this.shell.show(`home:${view}`, view === 'tutorial' ? 'Cómo jugar' : 'Menú principal');
    if (view === 'tutorial') showTutorial(root.querySelector('[data-tutorial-reference]'), [], { reference: true });
    if (focus) root.querySelector('#homeTitle')?.focus({ preventScroll: true });
  }
}
