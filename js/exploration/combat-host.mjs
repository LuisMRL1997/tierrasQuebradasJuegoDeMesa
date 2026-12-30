// Ejecuta el motor y la vista de combate existentes para un encuentro iniciado al explorar.
// Juega sobre la campaña guardada: experiencia, recompensas, consumibles y bajas quedan registrados.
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
import { encounterBlock } from './campaign.mjs';
import { planDeployment } from './deployment.mjs';

const DEMO_TITLE = 'Expedición de demostración';

function control(label, action) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = label;
  button.onclick = action;
  return button;
}

// Abre la campaña local (o crea la de demostración) sobre el almacenamiento real del navegador.
function openSession(request, ports, repository) {
  const { sessionState, domain } = ports;
  const cover = repository.list().find(item => item.id === request.slot);
  if (cover) {
    sessionState.state = domain.openCampaign(request.slot);
    sessionState.slot = request.slot;
    sessionState.expedition = cover.title;
  } else {
    if (!request.heroes) throw new Error('No se encontró la campaña.');
    sessionState.draft = request.heroes.map(hero => createCommandCharacter(hero, domain));
    if (sessionState.draft.some(hero => !hero)) throw new Error('El grupo de demostración no es válido.');
    sessionState.slot = request.slot;
    sessionState.expedition = DEMO_TITLE;
    domain.start();
  }
  return sessionState.state;
}

// Empieza el encuentro con las reglas de avance del refugio y lo deja anotado en la campaña.
function begin(request, state, domain) {
  const { stage, map, participants, exploration } = request;
  if (participants.length !== state.party.length) throw new Error('El grupo explorador no coincide con el de combate.');
  const block = encounterBlock(state, stage, domain.campOperations.hasPendingTalents(state));
  if (block) throw new Error(block);
  if (domain.campOperations.advanceMission(state) !== 'encounter') throw new Error('La campaña no puede avanzar.');
  const plan = planDeployment(map, participants, enemyCount(MAPS[stage], participants.length));
  domain.newEncounter({
    walls: plan.obstacles,
    party: plan.participants.map(item => item.cell),
    enemies: plan.enemies
  });
  state.exploration = { ...exploration, combat: { ...exploration.combat, encounterId: state.encounterId, stage } };
}

// request: { slot, heroes?, stage, scenario, map, participants: [{ ref, x, z }], exploration, resume }
function start(request) {
  // El motor exige objetos de esta ventana y los recibidos pertenecen a la que explora.
  const data = structuredClone(request);
  document.documentElement.dataset.combatScenario = data.scenario;
  const platform = createBrowserPlatform(window);
  const storage = () => window.localStorage;
  const repository = new SaveRepository(storage);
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
    menu: new SettingsMenu({ storage }),
    busy: () => document.querySelector('#duel').open || document.querySelector('#menuDialog').open,
    creator: new Creator(),
    repo: repository
  });

  const state = openSession(data, ports, repository);
  if (!data.resume) begin(data, state, ports.domain);
  if (context.save() === false) throw new Error('No se pudo guardar el combate en la campaña.');
  // Consulta para pruebas y depuración.
  window.tqExploreCombat.snapshot = () => structuredClone(context.state);
  // Solo para pruebas: un pan menos y el último personaje caído.
  window.tqExploreCombat.consumeForTest = () => {
    const [first] = context.state.party;
    first.inventory.bread = (first.inventory.bread ?? 1) - 1;
    context.state.party.at(-1).hp = 0;
    return first.inventory.bread;
  };
  // Solo para pruebas: deja sin vida a los enemigos y cierra el turno por el camino normal.
  window.tqExploreCombat.finishForTest = () => {
    for (const enemy of context.state.enemies) enemy.hp = 0;
    context.endTurn();
  };
  ports.sessionState.selected = 'move';
  context.render();
  battle.representation.select('3d');
  window.addEventListener('resize', () => battle.layout?.());

  return new Promise(resolve => {
    const finish = () => {
      clearInterval(watch);
      battle.representation.close();
      resolve();
    };
    const bar = document.createElement('div');
    bar.className = 'explore-combat__bar';
    // El combate ya forma parte de la campaña: salir no lo deshace.
    bar.append(control('Salir (el combate queda guardado)', () => window.parent.location.assign('index.html')));
    document.body.append(bar);
    const watch = setInterval(() => {
      const { phase } = context.state;
      if (phase === 'battle' || document.querySelector('#duel').open) return;
      clearInterval(watch);
      const dialog = document.createElement('dialog');
      dialog.className = 'explore-combat__result';
      dialog.addEventListener('cancel', event => event.preventDefault());
      const title = document.createElement('p');
      title.textContent = phase === 'lost'
        ? 'El grupo ha caído. El encuentro sigue pendiente.'
        : 'Encuentro superado. La campaña guarda experiencia, recompensas y bajas.';
      dialog.append(title, control('Volver a explorar', finish));
      bar.remove();
      document.body.append(dialog);
      dialog.showModal();
    }, 500);
  });
}

window.tqExploreCombat = { start };
