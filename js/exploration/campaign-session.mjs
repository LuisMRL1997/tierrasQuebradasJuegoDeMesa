// Monta el motor y sus vistas sobre la campaña local, para el combate y la gestión al explorar.
import { CombatPlayback } from '../combat/playback.mjs';
import { createCommandCharacter } from '../engine/command-character.mjs';
import { createGameSession } from '../engine/create-game-session.mjs';
import { SaveRepository } from '../storage/saves.mjs';
import { BattleView } from '../ui/battle.mjs';
import { createBrowserPlatform } from '../ui/browser-platform.mjs';
import { Creator } from '../ui/creator.mjs';
import { createGamePresentation } from '../ui/game-presentation.mjs';
import { HomeMenu } from '../ui/home-menu.mjs';
import { library } from '../ui/library.mjs';
import { SettingsMenu } from '../ui/menu.mjs';
import { Shell } from '../ui/shell.mjs';

const DEMO_TITLE = 'Expedición de demostración';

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

export function mountCampaign(request) {
  const platform = createBrowserPlatform(window);
  const storage = () => window.localStorage;
  const repository = new SaveRepository(storage);
  let ports;
  let presentation;
  const { context } = createGameSession(platform, options => {
    ports = options;
    presentation = createGamePresentation(options);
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
    repo: repository
  });
  const state = openSession(request, ports, repository);
  return { context, ports, panels: presentation.panels, battle, state };
}
