// Ejecuta el motor y la vista de combate existentes para un encuentro iniciado al explorar.
// Trabaja sobre una copia del grupo en memoria: no toca las campañas guardadas ni da recompensas.
import { CombatPlayback } from '../combat/playback.mjs';
import { MAPS } from '../data/maps.mjs';
import { createCommandCharacter } from '../engine/command-character.mjs';
import { createGameSession } from '../engine/create-game-session.mjs';
import { SaveRepository } from '../storage/saves.mjs';
import { enemyCount } from '../systems/combat-encounter.mjs';
import { BattleView } from '../ui/battle.mjs';
import { createBrowserPlatform } from '../ui/browser-platform.mjs';
import { Creator } from '../ui/creator.mjs';
import { createGamePresentation } from '../ui/game-presentation.mjs';
import { HomeMenu } from '../ui/home-menu.mjs';
import { library } from '../ui/library.mjs';
import { SettingsMenu } from '../ui/menu.mjs';
import { Shell } from '../ui/shell.mjs';
import { planDeployment } from './deployment.mjs';

function memoryStorage() {
  const values = new Map();
  return {
    get length() { return values.size; },
    key: index => [...values.keys()][index] ?? null,
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: key => values.delete(key)
  };
}

function control(label, action) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = label;
  button.onclick = action;
  return button;
}

// request: { party: { heroes } | { state }, stage, scenario, map, participants: [{ ref, x, z }] }
function start(request) {
  // El motor exige objetos de esta ventana y los recibidos pertenecen a la que explora.
  const { party, stage, scenario, map, participants } = structuredClone(request);
  document.documentElement.dataset.combatScenario = scenario;
  const storage = memoryStorage();
  const platform = { ...createBrowserPlatform(window), getStorage: () => storage };
  let ports;
  const { context } = createGameSession(platform, options => {
    ports = options;
    return createGamePresentation(options);
  });
  const shell = new Shell();
  const combat = new CombatPlayback();
  const battle = new BattleView(shell, combat);
  context.startApp({
    shell, combat, battle, library,
    homeMenu: new HomeMenu(shell, () => {}),
    menu: new SettingsMenu({ storage: () => storage }),
    busy: () => document.querySelector('#duel').open || document.querySelector('#menuDialog').open,
    creator: new Creator(),
    repo: new SaveRepository(() => storage)
  });

  const { sessionState, domain } = ports;
  if (party.state) {
    // La apertura normal aplica las migraciones del guardado, sobre la copia en memoria.
    storage.setItem('tq:campaign:exploracion', JSON.stringify({ game: party.state }));
    sessionState.state = domain.openCampaign('exploracion');
    sessionState.slot = 'exploracion';
  } else {
    sessionState.draft = party.heroes.map(hero => createCommandCharacter(hero, domain));
    if (sessionState.draft.some(hero => !hero)) throw new Error('El grupo de demostración no es válido.');
    domain.start();
  }
  const { state } = sessionState;
  const size = state.party.length;
  if (participants.length !== size) throw new Error('El grupo explorador no coincide con el de combate.');
  const plan = planDeployment(map, participants, enemyCount(MAPS[stage], size));
  Object.assign(state, { stage, practice: true });
  domain.newEncounter({
    walls: plan.obstacles,
    party: plan.participants.map(item => item.cell),
    enemies: plan.enemies
  });
  // Consulta para pruebas y depuración.
  window.tqExploreCombat.snapshot = () => structuredClone(context.state);
  // Solo para pruebas: deja sin vida a los enemigos y cierra el turno por el camino normal.
  window.tqExploreCombat.finishForTest = () => {
    for (const enemy of context.state.enemies) enemy.hp = 0;
    context.endTurn();
  };
  sessionState.selected = 'move';
  context.render();
  battle.representation.select('3d');
  window.addEventListener('resize', () => battle.layout?.());

  return new Promise(resolve => {
    const finish = won => {
      clearInterval(watch);
      battle.representation.close();
      resolve({ won, plan });
    };
    const bar = document.createElement('div');
    bar.className = 'explore-combat__bar';
    bar.append(control('Abandonar combate', () => finish(false)));
    document.body.append(bar);
    const watch = setInterval(() => {
      const { phase } = context.state;
      if (phase === 'battle' || document.querySelector('#duel').open) return;
      clearInterval(watch);
      const won = phase !== 'lost';
      const dialog = document.createElement('dialog');
      dialog.className = 'explore-combat__result';
      dialog.addEventListener('cancel', event => event.preventDefault());
      const title = document.createElement('p');
      title.textContent = won ? 'Encuentro superado.' : 'El grupo ha caído. El encuentro sigue pendiente.';
      dialog.append(title, control('Volver a explorar', () => finish(won)));
      bar.remove();
      document.body.append(dialog);
      dialog.showModal();
    }, 500);
  });
}

window.tqExploreCombat = { start };
