// Combate compartido: la vista habitual muestra el estado del servidor y le envía las órdenes.
// El motor local solo responde consultas (alcance, objetivos, costes); nunca resuelve una acción.
import { CombatPlayback } from '../combat/playback.mjs';
import { COMBAT_CHOICES } from '../engine/campaign-command-session.mjs';
import { createGameSession } from '../engine/create-game-session.mjs';
import { loadMap } from '../scenarios3d/registry.mjs';
import { SaveRepository } from '../storage/saves.mjs';
import { BattleView } from '../ui/battle.mjs';
import { createBrowserPlatform } from '../ui/browser-platform.mjs';
import { Creator } from '../ui/creator.mjs';
import { createGamePresentation } from '../ui/game-presentation.mjs';
import { HomeMenu } from '../ui/home-menu.mjs';
import { library } from '../ui/library.mjs';
import { SettingsMenu } from '../ui/menu.mjs';
import { Shell } from '../ui/shell.mjs';

const messages = {
  NOT_YOUR_TURN: 'Es el turno de otro jugador.', ILLEGAL_ACTION: 'El servidor no admite esa acción.',
  PENDING_ACTION: 'Completa antes la acción pendiente.', ACK_UNKNOWN: 'Sin confirmación del servidor.'
};

function mount(intercept) {
  const platform = createBrowserPlatform(window);
  // La partida vive en el servidor: nada de esta pantalla toca las campañas locales.
  const values = new Map();
  const storage = () => ({
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: key => values.delete(key)
  });
  let ports;
  let presentation;
  const { context } = createGameSession({ ...platform, getStorage: storage }, options => {
    ports = options;
    const domain = Object.defineProperties({}, Object.getOwnPropertyDescriptors(options.domain));
    presentation = createGamePresentation({ ...options, domain: intercept(domain, options) });
    return presentation;
  });
  const shell = new Shell();
  const combat = new CombatPlayback();
  const battle = new BattleView(shell, combat);
  context.startApp({
    shell, combat, battle, library,
    homeMenu: new HomeMenu(shell, () => {}),
    menu: new SettingsMenu({ storage }),
    busy: () => document.querySelector('#duel').open || document.querySelector('#menuDialog').open,
    creator: new Creator(),
    repo: new SaveRepository(storage)
  });
  return { context, ports, panels: presentation.panels, battle };
}

async function start(api) {
  const { combat: fight, scenario } = api.view().snapshot.game.exploration;
  const { region } = (await loadMap(scenario)).encounters.find(item => item.id === fight.encounter) ?? {};
  // La vista 3D reconstruye el mismo escenario en el que se estaba explorando.
  document.documentElement.dataset.combatScenario = region ? `${scenario}@${region}` : scenario;
  const hero = api.heroId();
  let session;
  let seq = -1;
  const mine = () => api.view().snapshot.actorId === hero;
  const status = text => { document.querySelector('#turn-status').textContent = text; };
  const send = intent => api.send(intent).then(result => {
    if (!result.accepted) status(messages[result.error] ?? `El servidor respondió: ${result.error}`);
    // Aun rechazada, se vuelve a pintar lo que el servidor tiene.
    seq = -1;
    apply(api.view());
  });
  const choices = () => Object.fromEntries(COMBAT_CHOICES
    .flatMap(key => (session.ports.sessionState[key] === undefined ? [] : [[key, session.ports.sessionState[key]]])));
  const order = intent => { if (mine()) send(intent); };
  const act = (x, y) => order({ kind: 'act', action: session.ports.sessionState.selected, target: { x, y }, choices: choices() });
  const endTurn = () => order({ kind: 'endTurn' });
  const itemUse = key => order({ kind: 'item', key });
  const useConjItem = key => order({ kind: 'conjItem', key });
  // Elegir una habilidad solo cambia la vista; las que se ejecutan al elegirlas van al servidor.
  const immediate = new Set(['repair', 'rest', 'collectStones']);
  let chooseLocal;
  const selectBattleAction = key => {
    if (immediate.has(key)) return order({ kind: 'select', action: key, choices: choices() });
    chooseLocal(key);
  };

  session = mount((domain, options) => {
    chooseLocal = domain.selectBattleAction;
    for (const [name, value] of Object.entries({ act, endTurn, itemUse, useConjItem, selectBattleAction })) {
      Object.defineProperty(domain, name, { value, enumerable: true, configurable: true });
    }
    Object.defineProperty(domain, 'save', { value: () => true, enumerable: true, configurable: true });
    return domain;
  });
  const { context, ports, panels, battle } = session;
  Object.assign(context, { act, endTurn, selectBattleAction, save: () => true });
  panels.use(() => { document.querySelector('#app').innerHTML = ''; });

  const bar = document.createElement('div');
  bar.className = 'explore-combat__bar';
  const turn = document.createElement('p');
  turn.id = 'turn-status';
  turn.setAttribute('role', 'status');
  bar.append(turn);
  document.body.append(bar);
  let shown = false;
  let done = null;

  function apply(view) {
    const snapshot = view.snapshot;
    if (!snapshot?.game) return;
    if (snapshot.game.phase !== 'battle') return done?.();
    if (snapshot.seq === seq) return;
    seq = snapshot.seq;
    const previous = ports.sessionState.selected;
    ports.sessionState.state = structuredClone(snapshot.game);
    const actor = context.current();
    ports.sessionState.selected = actor && context.skillDef(actor, previous) ? previous : 'move';
    ports.sessionState.mode = 'battle';
    document.documentElement.classList.toggle('not-my-turn', !mine());
    status(mine() ? `Tu turno: ${actor.name}.` : `Turno de ${actor?.name ?? 'otro jugador'}. Espera.`);
    context.render();
    if (!shown) {
      shown = true;
      battle.representation.select('3d');
    }
  }

  window.tqOnlineCombat.snapshot = () => structuredClone(context.state);
  window.addEventListener('resize', () => battle.layout?.());

  await new Promise(resolve => {
    let unsubscribe = () => {};
    done = () => {
      done = null;
      unsubscribe();
      battle.representation.close();
      resolve();
    };
    unsubscribe = api.subscribe(apply);
  });
}

window.tqOnlineCombat = { start };
