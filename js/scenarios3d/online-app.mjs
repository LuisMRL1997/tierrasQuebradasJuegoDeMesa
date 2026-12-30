// Exploración de una campaña compartida: cada jugador mueve su héroe y el servidor confirma lo demás.
import { combatInOverlay } from '../exploration/combat-overlay.mjs';
import { createEventBus } from '../exploration/events.mjs';
import { figure } from '../exploration/party-members.mjs';
import { createExploration } from './exploration.mjs';
import { loadMap } from './registry.mjs';
import { createView } from './view.mjs';

const POSE_INTERVAL = 160;
const messages = {
  OUT_OF_RANGE: 'Acércate más.', LOCKED: 'El paso está cerrado por ahora.', INVALID_TARGET: 'Esa posición no es válida.',
  ILLEGAL_ACTION: 'Ahora no se puede hacer eso.', ACK_UNKNOWN: 'Sin confirmación del servidor: vuelve a la sala y reintenta.'
};
const $ = id => document.getElementById(id);

function start(api) {
  return new Promise(resolve => {
    const view = createView($('viewport'));
    const events = createEventBus();
    const hero = api.heroId();
    const own = `p${Number(hero.slice(1)) + 1}`;
    let exploration = null;
    let scenario = null;
    let loading = false;
    let fighting = false;
    let talking = null;
    let lastPose = 0;
    let resting = null;

    const game = () => api.view().snapshot.game;
    const report = result => {
      if (!result.accepted) $('status').textContent = messages[result.error] ?? `El servidor respondió: ${result.error}`;
      // Un rechazo puede dejar la figura donde el servidor no la admite.
      return result;
    };
    const send = intent => api.send(intent).then(report);
    const at = pose => ({ x: pose.x, z: pose.z, rotation: pose.rotation });

    const remote = {
      use: (target, pose) => send({ kind: 'interact', ...at(pose), target }),
      choose: option => send({ kind: 'choose', option }),
      near: pose => send({ kind: 'move', ...at(pose) }),
      moved(pose, moving) {
        const now = performance.now();
        if (moving) {
          resting = null;
          if (now - lastPose < POSE_INTERVAL) return;
          lastPose = now;
          api.presence({ ...at(pose), moving, scenario });
        } else if (!resting || Math.hypot(resting.x - pose.x, resting.z - pose.z) > 0.05) {
          // Al detenerse se confirma dónde queda: es lo que se guarda.
          resting = pose;
          const saved = game().exploration.participants.find(item => item.id === own);
          if (Math.hypot(saved.x - pose.x, saved.z - pose.z) > 0.05) {
            api.presence({ ...at(pose), moving, scenario });
            send({ kind: 'move', ...at(pose) });
          }
        }
      }
    };

    function roster(state) {
      const snapshot = api.view().snapshot;
      $('roster').replaceChildren(...state.party.map(unit => {
        const item = document.createElement('li');
        const member = snapshot.members.find(entry => entry.id === snapshot.assignments[unit.id]);
        item.textContent = `${unit.name} (${member?.name ?? '—'}) · PS ${unit.hp} · nivel ${unit.level}${unit.id === hero ? ' · tú' : ''}`;
        return item;
      }));
      const { quests } = state.exploration;
      $('journal').textContent = [`${state.wallets?.[hero] ?? 0} monedas en tu bolsa.`, ...Object.entries(quests)
        .map(([id, status]) => `${id.replaceAll('-', ' ')} (${status === 'done' ? 'completada' : 'aceptada'})`)].join(' ');
    }

    async function show(state) {
      loading = true;
      try {
        const next = state.exploration;
        if (!exploration) {
          exploration = createExploration({
            view, loadMap, events, remote, members: state.party.map(figure),
            initial: { ...next, controlled: own },
            fallen: () => new Set((['victory', 'won'].includes(game().phase) ? game().party : [])
              .flatMap((unit, index) => (unit.hp > 0 ? [] : [`p${index + 1}`]))),
            ui: { title: $('map-name'), status: $('status'), dialog: $('dialog'), action: $('action'), stick: $('stick') }
          });
          window.scenarioExplorer = exploration;
          exploration.start();
        }
        scenario = next.scenario;
        resting = null;
        await exploration.enter(await loadMap(next.scenario), undefined,
          next.participants.map(({ id, x, z, rotation }) => ({ id, x, z, rotation })));
        exploration.sync(game().exploration);
      } finally {
        loading = false;
      }
      apply();
    }

    async function fight() {
      fighting = true;
      exploration?.stop();
      scenario = null;
      try {
        await combatInOverlay(document.body, api);
      } catch (error) {
        $('status').textContent = `No se pudo abrir el combate. ${error.message}`;
        return;
      }
      fighting = false;
      exploration?.start();
      apply();
    }

    function apply() {
      const state = api.view().snapshot?.game;
      if (!state?.exploration || loading || fighting) return;
      roster(state);
      if (state.phase === 'battle') return fight();
      if (state.exploration.scenario !== scenario) return show(state);
      exploration.sync(state.exploration);
      const talk = state.exploration.talks[own];
      const key = talk ? JSON.stringify(talk) : null;
      if (key !== talking) {
        talking = key;
        exploration.talkRemote(talk?.page);
      }
    }

    const unsubscribe = api.subscribe(current => {
      $('connection').textContent = current.connection === 'live' ? '' : 'Reconectando…';
      apply();
    });
    const unpresence = api.onPresence(pose => {
      if (pose.heroId !== hero && pose.scenario === scenario) exploration?.peer(`p${Number(pose.heroId.slice(1)) + 1}`, pose);
    });
    $('rotate-left').onclick = () => exploration?.rotate(-1);
    $('rotate-right').onclick = () => exploration?.rotate(1);
    $('zoom-in').onclick = () => view.setZoom(view.zoom - 2);
    $('zoom-out').onclick = () => view.setZoom(view.zoom + 2);
    $('effects').onchange = () => view.setEffects($('effects').value);
    $('leave').onclick = () => {
      unsubscribe();
      unpresence();
      exploration?.dispose();
      resolve();
    };
  });
}

window.tqOnline = { start };
