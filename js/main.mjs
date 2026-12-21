import { startApp } from './game.mjs';
import { SaveRepository } from './storage/saves.mjs';
import { Shell } from './ui/shell.mjs';
import { library } from './ui/library.mjs';
import { Creator } from './ui/creator.mjs';
import { CombatPlayback } from './combat/playback.mjs';
import { BattleView } from './ui/battle.mjs';

const shell=new Shell(), combat=new CombatPlayback(), battle=new BattleView(shell,combat);
window.addEventListener('resize',()=>{if(document.querySelector('.board'))battle.layout?.()});
startApp({shell,combat,battle,library,busy:()=>document.querySelector('#duel').open,
  creator:new Creator(),repo:new SaveRepository(()=>window.localStorage)});
