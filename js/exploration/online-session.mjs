// Sesión local que solo presenta la partida del servidor: vive en memoria y nunca se guarda.
import { CombatPlayback } from '../combat/playback.mjs';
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

// intercept recibe las operaciones del motor y devuelve las que enviarán órdenes.
export function mountOnlineSession(intercept) {
  const platform = createBrowserPlatform(window);
  document.documentElement.dataset.audioRemote = 'true';
  const values = new Map();
  const storage = () => ({
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: key => values.delete(key)
  });
  let ports;
  let presentation;
  const { context } = createGameSession({ ...platform, getStorage: storage }, options => {
    ports = { ...options };
    const domain = Object.defineProperties({}, Object.getOwnPropertyDescriptors(options.domain));
    ports.domain = intercept(domain, options);
    presentation = createGamePresentation({ ...options, domain: ports.domain });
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
