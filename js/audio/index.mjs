// Punto de entrada del audio: un motor por pestaña, compartido por las pantallas superpuestas.
import { AmbiencePlayer } from './ambience.mjs';
import { createCampaignObserver } from './campaign-sounds.mjs';
import { SOUND_CATALOG } from './catalog/index.mjs';
import { MUSIC_ELEMENTS } from './catalog/music.mjs';
import { planCastSound, planCombatSounds } from './combat-sounds.mjs';
import { AudioEngine } from './engine.mjs';
import { MusicDirector } from './music.mjs';
import { createStateObserver } from './state-sounds.mjs';
import { connectUi } from './ui-sounds.mjs';
import { mountAudioButton } from '../ui/audio-settings.mjs';
import { combatDanger, isCombatBoss } from './danger.mjs';
import { createGameEffects } from '../vfx3d/catalog.mjs';

const OUTCOME_DELAY = 0.9;
const OUTCOME_SECONDS = 12;
const LATE = new Set(['combat.victory', 'combat.defeat', 'ui.combatend']);
const DUCK_CUES = new Set(['combat.critical', 'combat.death', 'combat.explosion']);

export function musicalIdentity(hero) {
  return hero && { cls: hero.cls, specialization: MUSIC_ELEMENTS.find(key => hero.talents?.includes(key)) };
}

export function createAudio(win, { engine = new AudioEngine({
  catalog: SOUND_CATALOG,
  createContext: () => new (win.AudioContext ?? win.webkitAudioContext)(),
  storage: () => win.localStorage,
  fetcher: url => win.fetch(url)
}), music = new MusicDirector(engine), ambience = new AmbiencePlayer(engine) } = {}) {
  const registry = createGameEffects();
  const combatVoices = new Set();
  let outcomeTimer;
  const play = (id, options) => engine.play(id, options);
  const fight = (id, options) => {
    const voice = play(id, { ...options, onEnd: ended => combatVoices.delete(ended) });
    if (voice && !voice.ended) combatVoices.add(voice);
    return voice;
  };
  const outcome = name => {
    clearTimeout(outcomeTimer);
    music.set('outcome', name);
    if (name) outcomeTimer = setTimeout(() => music.set('outcome', null), OUTCOME_SECONDS * 1000);
    outcomeTimer?.unref?.();
  };

  return {
    engine,
    music,
    ambience,
    play,
    get pendingCombatVoices() {
      return combatVoices.size;
    },
    combat(event, units, speed = 1) {
      const hero = units.get(event.sourceId) ?? units.get(event.targetId);
      if (hero) engine.listener = { x: hero.x, z: hero.y };
      const bossHit = event.side === 'Enemigo' && event.to < event.from &&
        isCombatBoss(units.get(event.sourceId) ?? { name: event.source });
      for (const cue of planCombatSounds(event, units, registry)) {
        const delay = cue.at / speed;
        const voice = fight(cue.id, { delay, position: cue.position, volume: cue.volume });
        if (voice && (DUCK_CUES.has(cue.id) || (bossHit && cue.at > 0))) {
          engine.duck?.({ delay: Math.max(0, delay - .08) });
        }
      }
    },
    cast(skillId, speed = 1) {
      const { id, special } = planCastSound(skillId, registry);
      const accent = special && special !== id;
      const voice = fight(id);
      const detail = accent && fight(special, { volume: .65, delay: .22 / speed });
      if (special === 'combat.explosion' && (accent ? detail : voice)) engine.duck?.({ delay: accent ? .14 / speed : 0 });
    },
    cancelCombat() {
      for (const voice of combatVoices) voice.stop();
      combatVoices.clear();
    },
    // Un observador por fuente de estado; el primero que recibe solo fija la base.
    observer({ heroId } = {}) {
      let difficult = false;
      const health = new Map();
      const sounds = createStateObserver(id => {
        const voice = play(id, LATE.has(id) ? { delay: OUTCOME_DELAY } : {});
        if (voice && DUCK_CUES.has(id)) engine.duck?.();
        if (id === 'combat.victory') outcome('victory');
        if (id === 'combat.defeat') outcome('defeat');
      });
      // El dinero y la experiencia ya tienen aquí su propio sonido.
      const campaign = createCampaignObserver(id => play(id));
      return {
        reset() {
          difficult = false;
          health.clear();
          sounds.reset();
          campaign.reset();
        },
        // Para pantallas que no presentan el combate: lo anuncia el tablero y al volver solo se fija la base.
        follow(state, options) {
          campaign.observe(state, options);
          if (state.phase === 'battle') sounds.reset();
          else this.observe(state, options);
        },
        observe(state, options) {
          if (state.phase === 'battle') {
            const danger = combatDanger(state, difficult, health);
            difficult = danger.difficult;
            const hero = heroId == null ? state.party?.[0] : state.party?.find(unit => unit.id === heroId);
            music.set('combat', { ...danger, ...musicalIdentity(hero) });
            outcome(null);
          }
          sounds.observe(state, options);
          if (state.phase !== 'battle') {
            difficult = false;
            health.clear();
            music.set('combat', null);
          }
        }
      };
    },
    // Al cerrar una pantalla superpuesta no deben quedar su combate ni su escenario sonando.
    closed(screen) {
      this.cancelCombat();
      music.set('combat', null);
      if (screen === 'tqRoomCreator') music.showScreen({ name: 'menu' });
      if (screen === 'tqOnline') {
        ambience.enter(null);
        music.set('scenario', null);
        music.set('narrative', null);
      }
    }
  };
}

// Se llama una vez desde cada documento. «button» añade el acceso a las opciones donde no hay menú.
export function installAudio(win, { button = false } = {}) {
  if (win.tqAudio) return win.tqAudio;
  let shared = null;
  try {
    if (win.parent !== win) shared = win.parent.tqAudio ?? null;
  } catch {
    shared = null;
  }
  const audio = shared ?? createAudio(win);
  win.tqAudio = audio;
  const unlock = () => {
    if (!audio.engine.unlocked) audio.engine.unlock();
  };
  // Fuera de un navegador (pruebas) no hay documento que escuchar.
  if (!win.document?.addEventListener) return audio;
  for (const type of ['pointerdown', 'pointerup', 'keydown']) win.document.addEventListener(type, unlock, true);
  connectUi(win.document, id => audio.play(id));
  if (!shared) {
    audio.music.set('screen', { name: 'menu' });
    win.addEventListener('pagehide', () => {
      audio.ambience.stop({ keepPreset: true });
      audio.engine.stopAll();
      audio.engine.unload();
    });
    win.addEventListener('pageshow', event => {
      if (!event.persisted) return;
      if (audio.engine.unlocked) {
        audio.music.apply();
        audio.ambience.start();
      } else if (audio.engine.context) unlock();
    });
    // Otra pestaña del mismo navegador puede cambiar los volúmenes.
    win.addEventListener('storage', event => {
      if (event.key === 'tq:audio') audio.engine.reload();
    });
  }
  if (button) mountAudioButton(win.document, audio);
  return audio;
}
