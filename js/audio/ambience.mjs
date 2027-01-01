// Ambiente del escenario actual: sustituye las capas al cambiar de lugar y para al cerrarlo.
import { createVisualRandom } from '../vfx3d/random.mjs';
import { AMBIENCES, SCENARIO_AMBIENCE } from './catalog/ambience.mjs';

export const AMBIENCE_FADE = 1.2;

export class AmbiencePlayer {
  constructor(engine, { random = createVisualRandom(), timers = globalThis } = {}) {
    this.engine = engine;
    this.random = random;
    this.timers = timers;
    this.preset = null;
    this.loops = new Map();
    this.pending = new Set();
    this.lastScatter = null;
    this.scatterVoices = new Set();
    engine.onUnlock(() => this.start());
    engine.onPreferences?.(() => {
      if (engine.audible('ambience')) this.start();
      else this.stop({ keepPreset: true });
    });
  }

  enter(scenario, zone = null) {
    const district = scenario === 'cazal-streets' && ['market', 'alley'].includes(zone) ? zone : null;
    const preset = scenario ? district ?? SCENARIO_AMBIENCE[scenario] ?? 'interior' : null;
    if (preset === this.preset) return;
    this.stopScatter();
    this.stopLoopsExcept(AMBIENCES[preset]?.loops ?? []);
    this.preset = preset;
    this.engine.acoustics = AMBIENCES[preset]?.acoustics;
    this.start();
  }

  start() {
    const ambience = AMBIENCES[this.preset];
    if (!ambience || !this.engine.unlocked || this.pending.size) return;
    this.engine.acoustics = ambience.acoustics;
    if (this.engine.audible?.('ambience') === false) return;
    for (const id of ambience.loops) {
      const current = this.loops.get(id);
      if (current && !current.ended) continue;
      const voice = this.engine.play(id, { loop: true, fade: AMBIENCE_FADE });
      if (voice) this.loops.set(id, voice);
    }
    for (const item of ambience.scatter) this.schedule(item);
  }

  schedule([id, min, max]) {
    const timer = this.timers.setTimeout(() => {
      this.pending.delete(timer);
      const scatter = AMBIENCES[this.preset]?.scatter ?? [];
      if (this.scatterVoices.size === 0 && (id !== this.lastScatter || scatter.length < 2)) {
        const angle = this.random() * 2 * Math.PI;
        const distance = 3 + this.random() * 10;
        const voice = this.engine.play(id, {
          position: { x: Math.cos(angle) * distance, z: Math.sin(angle) * distance },
          listener: { x: 0, z: 0 },
          onEnd: ended => this.scatterVoices.delete(ended)
        });
        if (voice && !voice.ended) {
          this.scatterVoices.add(voice);
          this.lastScatter = id;
        }
      }
      this.schedule([id, min, max]);
    }, (min + this.random() * (max - min)) * 1000);
    this.pending.add(timer);
  }

  stopLoopsExcept(keep) {
    for (const [id, voice] of this.loops) {
      if (keep.includes(id)) continue;
      voice.stop(AMBIENCE_FADE);
      this.loops.delete(id);
    }
  }

  stopScatter() {
    for (const timer of this.pending) this.timers.clearTimeout(timer);
    for (const voice of this.scatterVoices) voice.stop();
    this.pending.clear();
    this.scatterVoices.clear();
    this.lastScatter = null;
  }

  stop({ keepPreset = false } = {}) {
    this.stopLoopsExcept([]);
    this.stopScatter();
    if (!keepPreset) {
      this.preset = null;
      this.engine.acoustics = undefined;
    }
  }
}
