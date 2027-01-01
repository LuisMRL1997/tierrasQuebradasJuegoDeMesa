// Director musical: cada capa declara su contexto y solo se cambia de pista si cambia la elegida.
import { COMBAT_INTENSITY, MUSIC_MAP, MUSIC_PRIORITY } from './catalog/music.mjs';

export const CROSSFADE = 1.6;

// De la más concreta a la general: sin grabación propia de la especialización suena la de la clase.
export function familyTracks(map, mode, cls, specialization) {
  return [map.specializations?.[`${cls}:${specialization}`], map.families[cls]].map(family => family?.[mode]).filter(Boolean);
}

// Candidatas { rank, track } de un contexto, para ordenarlas según la prioridad.
export function candidates(layers, map = MUSIC_MAP, musicMode = 'contextual') {
  const found = [];
  const add = (rank, track) => {
    if (track) found.push({ rank, track });
  };
  const { screen, scenario, combat, narrative, outcome, identity, preview } = layers;
  if (outcome) add('outcome', map[outcome]);
  if (narrative) add('narrative', map.narrative);
  if (preview) add('preview', preview);
  if (combat) {
    if (combat.boss) add('boss', map.combat.boss);
    if (musicMode === 'class') {
      for (const track of familyTracks(map, 'combat', combat.cls, combat.specialization)) add('classCombat', track);
    }
    add('combat', map.combat.default);
  }
  if (scenario) {
    const location = scenario.id !== 'default' && Object.hasOwn(map.exploration, scenario.id)
      ? map.exploration[scenario.id] : scenario.safe ? map.safe : null;
    add('location', location);
    if (musicMode === 'class' && identity) {
      for (const track of familyTracks(map, 'exploration', identity.cls, identity.specialization)) add('class', track);
    }
    add('ambient', map.exploration.default);
  }
  if (screen) {
    if (screen.cls) {
      for (const track of familyTracks(map, 'exploration', screen.cls, screen.specialization)) add('class', track);
    }
    add('screen', map[screen.name]);
  }
  return found;
}

export function chooseTrack(layers, { tracks, map = MUSIC_MAP, priority = MUSIC_PRIORITY, musicMode }) {
  // La clase solo desplaza a la pista general cuando tiene una grabación propia.
  const usable = candidates(layers, map, musicMode)
    .filter(item => !['class', 'classCombat', 'preview'].includes(item.rank) || tracks[item.track]?.files?.length)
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
    this.previewVolume = .75;
    engine.onUnlock(() => this.apply());
    engine.onPreferences?.(() => this.apply());
  }

  set(layer, context) {
    if (context) this.layers[layer] = context;
    else delete this.layers[layer];
    this.apply();
  }

  showScreen(context) {
    delete this.layers.preview;
    this.set('screen', context);
  }

  setPreviewVolume(value) {
    this.previewVolume = value;
    if (this.layers.preview === this.track) this.voice?.setVolume?.(value);
  }

  apply() {
    const musicMode = this.engine.settings?.musicMode;
    const next = chooseTrack(this.layers, { tracks: this.engine.catalog, map: this.map, priority: this.priority, musicMode });
    const preview = next && next === this.layers.preview;
    const classCombat = musicMode === 'class' && this.layers.combat && !preview &&
      familyTracks(this.map, 'combat', this.layers.combat.cls, this.layers.combat.specialization).includes(next);
    const classGain = classCombat ? .83 + .17 * (this.layers.combat.intensity ?? 0) : 1;
    if (next !== this.track) {
      this.skippedOutcome = false;
      this.intense?.stop(CROSSFADE);
      this.intense = null;
      const previous = this.voice;
      this.voice = null;
      this.track = next;
      previous?.stop(CROSSFADE);
    }
    if (next && (!this.voice || (this.voice.ended && this.voice.loop && !this.engine.isMissing?.(next))) &&
      (!this.layers.outcome || !this.skippedOutcome)) {
      this.voice = this.engine.play(next, {
        loop: this.engine.catalog[next]?.loop ?? true, fade: CROSSFADE,
        ...(preview || classCombat ? { volume: preview ? this.previewVolume : classGain } : {}),
        ...(preview ? { onEnd: ended => {
          if (this.voice === ended && this.layers.preview === next) {
            queueMicrotask(() => {
              if (this.voice === ended && this.layers.preview === next &&
                (!ended.loop || this.engine.isMissing?.(next))) this.set('preview', null);
            });
          }
        } } : {})
      });
      if (this.layers.outcome && this.engine.unlocked && !this.voice) this.skippedOutcome = true;
    }
    if (classCombat) this.voice?.setVolume?.(classGain, CROSSFADE);
    else if (!preview) this.voice?.setVolume?.(1, CROSSFADE);
    const intensity = next === this.map.combat.default ? this.layers.combat?.intensity ?? 0 : 0;
    if (intensity && this.voice && (!this.intense || this.intense.ended) && !this.engine.isMissing?.(COMBAT_INTENSITY)) {
      this.intense = this.engine.play(COMBAT_INTENSITY, {
        loop: true, fade: CROSSFADE, volume: intensity, sync: this.voice
      });
    }
    this.intense?.setVolume?.(intensity, CROSSFADE);
  }
}
