import { createBrowserPlatform } from './ui/browser-platform.mjs';
import { startApp } from './game.mjs';
import { SaveRepository } from './storage/saves.mjs';
import { Shell } from './ui/shell.mjs';
import { library } from './ui/library.mjs';
import { Creator } from './ui/creator.mjs';
import { SettingsMenu } from './ui/menu.mjs';
import { CombatPlayback } from './combat/playback.mjs';
import { BattleView } from './ui/battle.mjs';
import { HomeMenu } from './ui/home-menu.mjs';
import { watchHeroPortraits } from './ui/hero-portraits.mjs';
import { createCampaignEntry } from './ui/campaign-entry.mjs';
import { installAudio } from './audio/index.mjs';

installAudio(window);
watchHeroPortraits(document);
const shell = new Shell();
const combat = new CombatPlayback();
const battle = new BattleView(shell, combat);
const menu = new SettingsMenu({ storage: () => window.localStorage });
window.addEventListener('resize', () => {
  if (document.querySelector('.board')) {
    battle.layout?.();
  }
});
startApp({
  shell,
  combat,
  battle,
  library,
  homeMenu: new HomeMenu(shell, () => window.location.assign('./multiplayer.html')),
  menu,
  adventure: createCampaignEntry(window.location),
  busy: () => document.querySelector('#duel').open || document.querySelector('#menuDialog').open,
  creator: new Creator(),
  repo: new SaveRepository(() => window.localStorage)
}, createBrowserPlatform(window));
