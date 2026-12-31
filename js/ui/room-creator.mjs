// El creador completo para el héroe de una sala: devuelve la ficha que valida el servidor.
import { CombatPlayback } from '../combat/playback.mjs';
import { createGameSession } from '../engine/create-game-session.mjs';
import { SaveRepository } from '../storage/saves.mjs';
import { BattleView } from './battle.mjs';
import { createBrowserPlatform } from './browser-platform.mjs';
import { Creator } from './creator.mjs';
import { createGamePresentation } from './game-presentation.mjs';
import { HomeMenu } from './home-menu.mjs';
import { library } from './library.mjs';
import { SettingsMenu } from './menu.mjs';
import { Shell } from './shell.mjs';
import { watchHeroPortraits } from './hero-portraits.mjs';
import { installAudio } from '../audio/index.mjs';

function memoryStorage() {
  const values = new Map();
  return {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: key => values.delete(key),
    key: index => [...values.keys()][index] ?? null,
    get length() { return values.size; }
  };
}

function toSheet(hero) {
  const { name, cls, portrait, weapon, attrs, learned, talents, offhand = 'none', appearance3d, discarded } = hero;
  return structuredClone({
    name: name.trim(), cls, portrait, weapon, attrs, learned, talents, offhand,
    armor: hero.gear?.armor ?? 1,
    ...(appearance3d && { appearance3d }),
    ...(discarded && { discarded })
  });
}

function draftFrom(sheet, playerName) {
  if (!sheet) return { name: playerName.slice(0, 40), cls: 'barbaro', portrait: 1, level: 1, weapon: 0, attrs: null, learned: {}, talents: [] };
  const { armor = 1, ...hero } = structuredClone(sheet);
  return { ...hero, level: 1, gear: { armor, relics: [], weaponLevels: {}, armorLevels: {} } };
}

function start({ hero: sheet, playerName }) {
  return new Promise(resolve => {
    const storage = memoryStorage();
    const platform = { ...createBrowserPlatform(window), getStorage: () => storage };
    let ports;
    const { context } = createGameSession(platform, options => {
      ports = options;
      return createGamePresentation(options);
    });
    const creator = new Creator();
    const show = creator.show.bind(creator);
    const hero = draftFrom(sheet, playerName);
    hero.attrs ??= ports.domain.zeroAttrs();
    creator.show = api => {
      show({
        ...api,
        reviewHint: 'Revisa cada bloque antes de usar este personaje en la sala.',
        start: () => resolve(toSheet(api.party[0])),
        exit: () => resolve(null)
      });
      const confirmButton = document.querySelector('#start');
      if (confirmButton) confirmButton.textContent = 'Usar este personaje';
    };
    ports.sessionState.draft = [hero];
    ports.sessionState.creating = true;
    ports.sessionState.expedition = 'Sala cooperativa';
    const shell = new Shell();
    const combat = new CombatPlayback();
    context.startApp({
      shell, combat, battle: new BattleView(shell, combat), library,
      homeMenu: new HomeMenu(shell, () => {}),
      menu: new SettingsMenu({ storage: () => storage }),
      busy: () => false,
      creator,
      repo: new SaveRepository(() => storage)
    });
  });
}

installAudio(window);
watchHeroPortraits(document);
window.tqRoomCreator = { start };
