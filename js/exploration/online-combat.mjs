// Combate compartido: la vista habitual muestra el estado del servidor y le envía las órdenes.
// El motor local solo responde consultas (alcance, objetivos, costes); nunca resuelve una acción.
import { THROW_ITEMS } from '../data/throwables.mjs';
import { COMBAT_CHOICES } from '../engine/campaign-command-session.mjs';
import { loadMap } from '../scenarios3d/registry.mjs';
import { createCombatReplay, playSteps } from './combat-replay.mjs';
import { createOnlineCombatOrders } from './online-combat-orders.mjs';
import { blocksPlaybackInput } from '../combat/playback-timing.mjs';
import { CombatNoticeTracker } from '../combat/combat-notices.mjs';
import { captureBarkCast } from '../combat/combat-barks.mjs';
import { mountOnlineSession } from './online-session.mjs';
import { findEncounter } from './region-encounters.mjs';
import { watchHeroPortraits } from '../ui/hero-portraits.mjs';
import { installAudio } from '../audio/index.mjs';

const messages = {
  NOT_YOUR_TURN: 'Es el turno de otro jugador.', ILLEGAL_ACTION: 'El servidor no admite esa acción.',
  PENDING_ACTION: 'Completa antes la acción pendiente.', ACK_UNKNOWN: 'Sin confirmación del servidor.'
};

const audio = installAudio(window);
async function start(api) {
  // Otro jugador puede terminar el combate mientras esta pantalla carga o se recarga.
  const active = () => api.view().snapshot?.game?.phase === 'battle';
  if (!active()) return;
  const { combat: fight, scenario } = api.view().snapshot.game.exploration;
  const { region } = findEncounter(await loadMap(scenario), fight.encounter) ?? {};
  if (!active()) return;
  // La vista 3D reconstruye el mismo escenario en el que se estaba explorando.
  document.documentElement.dataset.combatScenario = region ? `${scenario}@${region}` : scenario;
  const hero = api.heroId();
  let session;
  let seq = -1;
  const mine = () => api.view().snapshot.actorId === hero;
  const status = text => { document.querySelector('#turn-status').textContent = text; };
  const choices = () => Object.fromEntries(COMBAT_CHOICES
    .flatMap(key => (session.ports.sessionState[key] === undefined ? [] : [[key, session.ports.sessionState[key]]])));
  const act = (x, y) => order({ kind: 'act', action: session.ports.sessionState.selected, target: { x, y }, choices: choices() });
  const endTurn = () => order({ kind: 'endTurn' });
  const combatPreference = ({ op, value }) => send({ kind: 'prefs', op, value });
  const preferenceHero = () => session.context.state.party.find(item => item.id === hero);
  // Los arrojadizos y el gel solo eligen objetivo; la orden sale al pulsar la casilla.
  let aimItem;
  const itemUse = key => {
    if (!Object.hasOwn(THROW_ITEMS, key) && key !== 'gel') order({ kind: 'item', key });
    else if (mine()) aimItem(key);
  };
  const useConjItem = key => order({ kind: 'conjItem', key });
  // Elegir una habilidad solo cambia la vista; las que se ejecutan al elegirlas van al servidor.
  const immediate = new Set(['repair', 'rest']);
  let chooseLocal;
  const selectBattleAction = key => {
    if (immediate.has(key)) return order({ kind: 'select', action: key, choices: choices() });
    chooseLocal(key);
  };

  session = mountOnlineSession((domain, options) => {
    chooseLocal = domain.selectBattleAction;
    aimItem = domain.itemUse;
    for (const [name, value] of Object.entries({ act, endTurn, itemUse, useConjItem, selectBattleAction, combatPreference, preferenceHero })) {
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
  const feedback = document.createElement('p');
  feedback.setAttribute('role', 'alert');
  feedback.hidden = true;
  bar.append(turn, feedback);
  document.body.append(bar);
  let done = null;
  const heard = audio.observer({ heroId: hero });
  const notices = new CombatNoticeTracker(hero);
  const announceDefeats = (snapshot, events) => battle.notices.add(notices.defeats(snapshot, events));

  // Muestra el estado confirmado; con «presented» los golpes ya han sonado al reproducirse.
  function show(snapshot, presented) {
    if (battle.deferOnlinePlayback) {
      battle.deferOnlinePlayback = false;
      battle.representation.sync({ resume: true });
    }
    announceDefeats(snapshot, snapshot.presentation?.events ?? []);
    showSnapshot(snapshot, presented);
    if (snapshot.game.phase === 'battle') {
      battle.notices.add(notices.confirm({ ...snapshot, game: context.state }, context.getStats));
    }
  }

  function showSnapshot(snapshot, presented) {
    const options = { id: 'online', combat: presented ? 'summons' : true };
    if (snapshot.game.phase !== 'battle') {
      heard.observe(snapshot.game, options);
      return done?.();
    }
    if (snapshot.seq === seq) return;
    seq = snapshot.seq;
    feedback.hidden = true;
    feedback.textContent = '';
    heard.observe(snapshot.game, { ...options, seq });
    const previous = ports.sessionState.selected;
    const priorActorId = ports.sessionState.state && context.current()?.id;
    ports.sessionState.state = structuredClone(snapshot.game);
    const actor = context.current();
    ports.sessionState.selected = actor && actor.id === priorActorId && context.skillDef(actor, previous) ? previous : 'move';
    ports.sessionState.mode = 'battle';
    document.documentElement.classList.toggle('not-my-turn', !mine());
    status(mine() ? `Tu turno: ${actor.name}.` : `Turno de ${actor?.name ?? 'otro jugador'}. Espera.`);
    context.render();
    const side = document.querySelector('.battle-turn__side');
    if (!mine() && side?.textContent === 'TU TURNO') side.textContent = 'TURNO ALIADO';
  }

  const replay = createCombatReplay({
    show,
    // Sin tablero 3D no hay con qué sincronizar: el sonido se deduce del estado.
    ready: () => !!battle.representation.scene && !!ports.sessionState.state,
    present(steps, finished, snapshot) {
      const barkCast = captureBarkCast(context.state);
      const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
      const closing = snapshot.game.phase !== 'battle';
      const interactive = !closing && mine() && snapshot.seq === api.view().snapshot.seq &&
        !blocksPlaybackInput(steps.events);
      if (interactive) {
        battle.deferOnlinePlayback = true;
        showSnapshot(snapshot, true);
      } else {
        document.documentElement.classList.add('not-my-turn');
        status('Resolviendo la acción…');
      }
      return playSteps(steps, {
        scene: battle.representation, still, closing, blocking: !interactive, onSkip: () => replay.skip(),
        onBeat: beat => {
          announceDefeats(snapshot, beat);
          battle.notices.say(battle.barks.consider(beat, barkCast));
        }
      }, finished);
    }
  });
  const { send, order } = createOnlineCombatOrders({
    api, mine, replay, refresh: apply,
    displayedSeq: () => seq,
    interactive: () => battle.deferOnlinePlayback,
    reject(error) {
      audio.play('ui.invalid');
      feedback.hidden = false;
      feedback.textContent = messages[error] ?? `El servidor respondió: ${error}`;
    }
  });

  function apply(view, force = false) {
    if (view.connection && view.connection !== 'live') {
      heard.reset();
      notices.reset();
      battle.notices.clear();
      battle.deferOnlinePlayback = false;
      seq = -1;
      return replay.reset();
    }
    if (force) seq = -1;
    if (view.snapshot?.game) replay.accept(view.snapshot);
  }

  window.tqOnlineCombat.snapshot = () => structuredClone(context.state);
  window.tqOnlineCombat.order = intent => api.send(intent);
  window.tqOnlineCombat.actor = () => api.view().snapshot.actorId;
  window.addEventListener('resize', () => battle.layout?.());

  await new Promise(resolve => {
    let unsubscribe = () => {};
    done = () => {
      done = null;
      unsubscribe();
      battle.representation.close();
      battle.notices.clear();
      resolve();
    };
    unsubscribe = api.subscribe(apply);
    // La suscripción vive en la página contenedora y no debe sobrevivir a una recarga.
    window.addEventListener('pagehide', () => unsubscribe(), { once: true });
  });
}

watchHeroPortraits(document);
window.tqOnlineCombat = { start };
