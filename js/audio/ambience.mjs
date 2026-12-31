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
    this.loops = [];
    this.pending = new Set();
    engine.onUnlock(() => this.start());
  }

  enter(scenario) {
    const preset = scenario ? SCENARIO_AMBIENCE[scenario] ?? 'interior' : null;
    if (preset === this.preset) return;
    this.stop();
    this.preset = preset;
    this.start();
  }

  start() {
    const ambience = AMBIENCES[this.preset];
    if (!ambience || !this.engine.unlocked || this.loops.length) return;
    this.loops = ambience.loops
      .map(id => this.engine.play(id, { loop: true, fade: AMBIENCE_FADE }))
      .filter(Boolean);
    for (const item of ambience.scatter) this.schedule(item);
  }

  schedule([id, min, max]) {
    const timer = this.timers.setTimeout(() => {
      this.pending.delete(timer);
      this.engine.play(id);
      this.schedule([id, min, max]);
    }, (min + this.random() * (max - min)) * 1000);
    this.pending.add(timer);
  }

  stop() {
    for (const voice of this.loops) voice.stop(AMBIENCE_FADE);
    for (const timer of this.pending) this.timers.clearTimeout(timer);
    this.loops = [];
    this.pending.clear();
    this.preset = null;
  }
}
