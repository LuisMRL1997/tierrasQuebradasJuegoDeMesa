// Exploración de una campaña compartida: cada jugador mueve su héroe y el servidor confirma lo demás.
import { pendingDecisions } from '../campaign/progression.mjs';
import { createCampaignRules } from '../campaign/rules.mjs';
import { unassignedLoot } from '../campaign/spoils.mjs';
import { combatInOverlay, onlineManageInOverlay } from '../exploration/combat-overlay.mjs';
import { createEventBus } from '../exploration/events.mjs';
import { figure } from '../exploration/party-members.mjs';
import { createOnlineResults } from '../exploration/online-results.mjs';
import { explorationHints } from '../tutorial/lessons.mjs';
import { showTutorial } from '../tutorial/view.mjs';
import { createSharedFight } from '../exploration/shared-fight.mjs';
import { createExploration } from './exploration.mjs';
import { containerType, merchantStock } from '../exploration/region-encounters.mjs';
import { questProgress } from '../exploration/quest-progress.mjs';
import { surveyTile, usesFog } from '../exploration/spatial-discovery.mjs';
import { scenarioOf } from '../exploration/state.mjs';
import { loadMap } from './registry.mjs';
import { createNavigationHud } from './navigation-hud.mjs';
import { createView } from './view.mjs';
import { explorationPresentation } from './exploration-presentation.mjs';
import { installAudio, musicalIdentity } from '../audio/index.mjs';
import { connectExploration } from '../audio/exploration-sounds.mjs';
import { audioDialogOpen } from '../ui/audio-settings.mjs';
import { createPresenceGate } from './presence-gate.mjs';

const POSE_INTERVAL = 160;
const messages = {
  OUT_OF_RANGE: 'Acércate más.', LOCKED: 'El paso está cerrado por ahora.', INVALID_TARGET: 'Esa posición no es válida.',
  ILLEGAL_ACTION: 'Ahora no se puede hacer eso.', ACK_UNKNOWN: 'Sin confirmación del servidor: vuelve a la sala y reintenta.'
};
const $ = id => document.getElementById(id);
const audio = installAudio(window, { button: true });

function start(api) {
  return new Promise(resolve => {
    const view = createView($('viewport'), { presentationFor: explorationPresentation });
    // La exploración individual ya respeta esta preferencia al iniciar el ambiente.
    $('effects').value = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'reduced' : 'full';
    view.setEffects($('effects').value);
    const events = createEventBus();
    connectExploration(events, audio);
    const progress = audio.observer();
    const hero = api.heroId();
    const own = `p${Number(hero.slice(1)) + 1}`;
    let exploration = null;
    let hud = null;
    let scenario = null;
    let loading = false;
    let talking = null;
    let lastPose = 0;
    let resting = null;
    let surveying = false;
    const livePose = createPresenceGate();
    let appliedSeq;
    let connection;
    const rules = createCampaignRules();
    const results = createOnlineResults({ dialog: $('results'), api });

    // El botón avisa de lo que este jugador tiene pendiente de decidir.
    function notice(state) {
      const own = state.party.filter(unit => unit.id === hero);
      const mine = { ...state, party: own, spoils: {}, traitChoices: state.traitVotes?.[hero] ? [] : state.traitChoices };
      const pending = pendingDecisions(mine, rules.queries(state));
      if (unassignedLoot(state).some(item => !state.lootVotes?.[item.id]?.[hero])) pending.push('Botín por votar');
      $('manage').classList.toggle('pending', pending.length > 0);
      $('manage').title = pending.join(' · ');
      $('manage').setAttribute('aria-label', pending.length ? 'Personajes (hay decisiones pendientes)' : 'Personajes');
    }

    async function service(kind, id) {
      if (kind === 'rest') {
        const result = await send({ kind: 'manage', op: 'rest', args: [] });
        if (result.accepted) {
          audio.play('world.rest');
          $('status').textContent = 'El grupo descansa y recupera fuerzas.';
        }
        return;
      }
      await onlineManageInOverlay(document.body, {
        api, mode: kind === 'merchant' ? 'shop' : 'characters',
        stock: kind === 'merchant' ? merchantStock(exploration.map.id, id) : null
      });
    }

    const game = () => api.view().snapshot.game;
    const report = result => {
      if (!result.accepted) $('status').textContent = messages[result.error] ?? `El servidor respondió: ${result.error}`;
      // Un rechazo puede dejar la figura donde el servidor no la admite.
      return result;
    };
    const send = intent => api.send(intent).then(report);
    const at = pose => ({ x: pose.x, z: pose.z, rotation: pose.rotation });

    const remote = {
      use: (target, pose) => send({
        kind: containerType(scenario, target) ? 'search' : 'interact', ...at(pose), target
      }),
      choose: option => send({ kind: 'choose', option }),
      near: pose => send({ kind: 'move', ...at(pose) }),
      moved(pose, moving) {
        const now = performance.now();
        if (moving) {
          resting = null;
          if (now - lastPose < POSE_INTERVAL) return;
          lastPose = now;
          if (api.view().connection === 'live' && livePose.changed(pose, scenario, now)) {
            api.presence({ ...at(pose), moving, scenario });
          }
          const saved = game()?.exploration.participants.find(item => item.id === own);
          if (!surveying && saved && usesFog(exploration.map)
            && surveyTile(saved) !== surveyTile(pose) && api.view().connection === 'live') {
            surveying = true;
            send({ kind: 'move', ...at(pose) }).finally(() => { surveying = false; });
          }
        } else if (!resting || Math.hypot(resting.x - pose.x, resting.z - pose.z) > 0.05) {
          // Al detenerse se confirma dónde queda: es lo que se guarda.
          resting = pose;
          livePose.reset();
          const saved = game()?.exploration.participants.find(item => item.id === own);
          if (saved && Math.hypot(saved.x - pose.x, saved.z - pose.z) > 0.05) {
            api.presence({ ...at(pose), moving, scenario });
            send({ kind: 'move', ...at(pose) });
          }
        }
      }
    };

    // Para quien juega, «presentes» son los que están en su mismo escenario.
    const local = exploring => {
      const here = scenarioOf(exploring, own);
      return {
        ...exploring, scenario: here,
        participants: exploring.participants.map(item =>
          ({ ...item, connected: item.connected && scenarioOf(exploring, item.id) === here }))
      };
    };
    // Posiciones que da el servidor; cada cual en su escenario.
    const teammates = () => {
      const shared = game()?.exploration;
      return (shared?.participants ?? []).map((item, index) => ({
        ...item, name: game().party[index]?.name ?? item.name, scenario: scenarioOf(shared, item.id), self: item.id === own
      }));
    };
    const places = new Map();
    let pinged = 0;

    async function whereabouts(id) {
      if (!places.has(id)) places.set(id, (await loadMap(id)).name);
      return places.get(id);
    }

    async function locate(state) {
      const next = state.exploration;
      const me = next.participants.find(item => item.id === own);
      const lines = await Promise.all(state.party.map(async (unit, index) => {
        const mate = next.participants[index];
        if (mate.id === own) return null;
        const there = scenarioOf(next, mate.id);
        const distance = there === scenarioOf(next, own) ? ` · a ${Math.round(Math.hypot(mate.x - me.x, mate.z - me.z))} m` : '';
        return `${unit.name}: ${await whereabouts(there)}${distance}`;
      }));
      $('teammates').textContent = lines.filter(Boolean).join(' · ');
      const [from, ping] = Object.entries(next.pings ?? {}).sort((a, b) => b[1].count - a[1].count)[0] ?? [];
      if (!ping || ping.count <= pinged) return;
      pinged = ping.count;
      const caller = state.party[Number(from.slice(1)) - 1]?.name;
      const place = await whereabouts(ping.scenario);
      $('status').textContent = from === own ? 'Has señalado este lugar.' : `${caller} señala algo en ${place}.`;
    }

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
        .map(([id, status]) => {
          const progress = status === 'accepted' && questProgress(state.exploration, id);
          const detail = progress ? `, ${progress.done}/${progress.total} ${progress.unit}` : '';
          return `${id.replaceAll('-', ' ')} (${status === 'done' ? 'completada' : 'aceptada'}${detail})`;
        })].join(' ');
    }

    async function show(state) {
      loading = true;
      try {
        const next = local(state.exploration);
        if (!exploration) {
          exploration = createExploration({
            view, loadMap, events, remote, service,
            guide: (scenario, kind) => showTutorial(document.body, explorationHints(scenario, kind), { host: $('viewport').parentNode }),
            paused: () => $('results').open || hud?.open || audioDialogOpen(document),
            modalOpen: () => $('results').open || hud?.open, openCharacters: () => exploration.attend('characters'),
            members: state.party.map(figure),
            initial: { ...next, controlled: own },
            fallen: () => new Set((['victory', 'won'].includes(game()?.phase) ? game().party : [])
              .flatMap((unit, index) => (unit.hp > 0 ? [] : [`p${index + 1}`]))),
            ui: { title: $('map-name'), status: $('status'), dialog: $('dialog'), action: $('action'), stick: $('stick') }
          });
          window.scenarioExplorer = exploration;
          exploration.start();
          hud = createNavigationHud({
            document, host: document.querySelector('.stage'), loadMap, getStorage: () => window.localStorage,
            owner: `online:${api.view().snapshot.id}:${hero}`,
            exploration: () => exploration,
            party: teammates,
            blocked: () => $('results').open || game()?.phase === 'battle' || audioDialogOpen(document)
          });
        }
        scenario = next.scenario;
        resting = null;
        livePose.reset();
        await exploration.enter(await loadMap(next.scenario), undefined,
          next.participants.filter(item => item.connected).map(({ id, x, z, rotation }) => ({ id, x, z, rotation })));
        // La sala puede cerrarse, y con ella la partida, mientras carga el mapa.
        if (game()) exploration.sync(local(game().exploration));
      } finally {
        loading = false;
      }
      apply();
    }

    const fight = createSharedFight({
      open: () => combatInOverlay(document.body, api),
      active: () => game()?.phase === 'battle',
      leave: () => {
        hud?.close();
        exploration?.stop();
        scenario = null;
      },
      back: () => {
        exploration?.start();
        apply();
      },
      report: error => { $('status').textContent = `No se pudo abrir el combate. ${error.message}`; }
    });

    function apply(current = api.view()) {
      const state = current.snapshot?.game;
      if (!state?.exploration || loading || fight.holds()) return;
      appliedSeq = current.snapshot.seq;
      audio.music.set('identity', musicalIdentity(state.party.find(unit => unit.id === hero)));
      roster(state);
      progress.follow(state, { id: 'online' });
      notice(state);
      if (state.phase === 'battle') {
        if (current.connection === 'live' && exploration?.map && scenario === state.exploration.combat?.scenario) {
          exploration.sync(local(state.exploration));
        }
        return fight.open();
      }
      locate(state).catch(() => {});
      if (scenarioOf(state.exploration, own) !== scenario) return show(state);
      exploration.sync(local(state.exploration));
      const talk = state.exploration.talks[own];
      const key = talk ? JSON.stringify(talk) : null;
      if (key !== talking) {
        talking = key;
        const map = exploration.map;
        exploration.talkRemote(talk?.page, map?.interactions.find(item => item.id === talk?.item)?.kind, talk?.item);
      }
      results.show(state);
    }

    const unsubscribe = api.subscribe(current => {
      const changed = connection !== current.connection;
      if (changed) {
        connection = current.connection;
        $('connection').textContent = connection === 'live' ? '' : 'Reconectando…';
        livePose.reset();
        // Lo ocurrido sin conexión no se repite al recuperarla.
        if (connection !== 'live') progress.reset();
      }
      if (changed || current.snapshot?.seq !== appliedSeq) apply(current);
    });
    const unpresence = api.onPresence(pose => {
      if (pose.heroId !== hero && pose.scenario === scenario) exploration?.peer(`p${Number(pose.heroId.slice(1)) + 1}`, pose);
    });
    $('rotate-left').onclick = () => exploration?.rotate(-1);
    $('rotate-right').onclick = () => exploration?.rotate(1);
    $('zoom-in').onclick = () => view.setZoom(view.zoom - 2);
    $('zoom-out').onclick = () => view.setZoom(view.zoom + 2);
    $('ping').onclick = () => {
      if (!exploration?.map) return;
      const { x, z } = exploration.state();
      const { rotation } = exploration.story.participants.find(item => item.id === own);
      send({ kind: 'ping', x, z, rotation });
    };
    $('manage').onclick = () => exploration?.attend('characters');
    $('effects').onchange = () => view.setEffects($('effects').value);
    $('leave').onclick = () => {
      unsubscribe();
      unpresence();
      hud?.dispose();
      exploration?.dispose();
      resolve();
    };
  });
}

window.tqOnline = { start };
