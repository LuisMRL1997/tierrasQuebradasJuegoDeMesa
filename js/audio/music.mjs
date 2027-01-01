// Director musical: cada capa declara su contexto y solo se cambia de pista si cambia la elegida.
import { COMBAT_INTENSITY, MUSIC_MAP, MUSIC_PRIORITY } from './catalog/music.mjs';

export const CROSSFADE = 1.6;

// De la más concreta a la general: sin grabación propia de la especialización suena la de la clase.
export function familyTracks(map, mode, cls, specialization) {
  return [map.specializations?.[`${cls}:${specialization}`], map.families[cls]].map(family => family?.[mode]).filter(Boolean);
}

// Candidatas { rank, track } de un contexto, para ordenarlas según la prioridad.
export function candidates(layers, map = MUSIC_MAP) {
  const found = [];
  const add = (rank, track) => {
    if (track) found.push({ rank, track });
  };
  const { screen, scenario, combat, narrative, outcome } = layers;
  if (outcome) add('outcome', map[outcome]);
  if (narrative) add('narrative', map.narrative);
  if (combat) {
    if (combat.boss) add('boss', map.combat.boss);
    for (const track of familyTracks(map, 'combat', combat.cls, combat.specialization)) add('class', track);
    add('combat', map.combat.default);
  }
  if (scenario) {
    add('ambient', map.exploration[scenario.id] ?? (scenario.safe ? map.safe : map.exploration.default));
  }
  if (screen) {
    if (screen.cls) {
      for (const track of familyTracks(map, 'exploration', screen.cls, screen.specialization)) add('class', track);
    }
    add('screen', map[screen.name]);
  }
  return found;
}

export function chooseTrack(layers, { tracks, map = MUSIC_MAP, priority = MUSIC_PRIORITY }) {
  // La clase solo desplaza a la pista general cuando tiene una grabación propia.
  const usable = candidates(layers, map)
    .filter(item => item.rank !== 'class' || tracks[item.track]?.files?.length)
    .sort((a, b) => priority.indexOf(a.rank) - priority.indexOf(b.rank));
  return usable[0]?.track ?? null;
}

export class MusicDirector {
  constructor(engine, { map = MUSIC_MAP, priority = MUSIC_PRIORITY } = {}) {
    this.engine = engine;
    this.map = map;
    this.priority = priority;
    this.layers = {};
    this.track = null;
    this.voice = null;
    this.intense = null;
    engine.onUnlock(() => this.apply());
    engine.onPreferences?.(() => this.apply());
  }

  set(layer, context) {
    if (context) this.layers[layer] = context;
    else delete this.layers[layer];
    this.apply();
  }

  apply() {
    const next = chooseTrack(this.layers, { tracks: this.engine.catalog, map: this.map, priority: this.priority });
    if (next !== this.track) {
      this.skippedOutcome = false;
      this.intense?.stop(CROSSFADE);
      this.intense = null;
      this.voice?.stop(CROSSFADE);
      this.voice = null;
      this.track = next;
    }
    if (next && (!this.voice || (this.voice.ended && this.voice.loop && !this.engine.isMissing?.(next))) &&
      (!this.layers.outcome || !this.skippedOutcome)) {
      this.voice = this.engine.play(next, { loop: this.engine.catalog[next]?.loop ?? true, fade: CROSSFADE });
      if (this.layers.outcome && this.engine.unlocked && !this.voice) this.skippedOutcome = true;
    }
    const intensity = next === this.map.combat.default ? this.layers.combat?.intensity ?? 0 : 0;
    if (intensity && this.voice && (!this.intense || this.intense.ended) && !this.engine.isMissing?.(COMBAT_INTENSITY)) {
      this.intense = this.engine.play(COMBAT_INTENSITY, {
        loop: true, fade: CROSSFADE, volume: intensity, sync: this.voice
      });
    }
    this.intense?.setVolume?.(intensity, CROSSFADE);
  }
}
