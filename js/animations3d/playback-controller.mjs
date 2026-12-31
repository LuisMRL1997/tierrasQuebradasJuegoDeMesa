import { getAnchor } from "./anchors.mjs";
import { getAnimation } from "./catalog.mjs";
import { createThreePlaybackDriver } from "./three-playback-driver.mjs";

export { fromPlaybackEvents } from "./playback-events.mjs";
export { createThreePlaybackDriver } from "./three-playback-driver.mjs";

const noDriver = {};
const epsilon = 1e-9;

function rate(value) {
  if (!Number.isFinite(value) || value <= 0) throw new RangeError("Velocidad de animación no válida");
  return value;
}

function pathBetween(from, to) {
  if (from == null && to == null) return null;
  const keys = Object.keys(from ?? {});
  if (!keys.length || !to || Array.isArray(from) !== Array.isArray(to)
    || keys.length !== Object.keys(to).length || !keys.every(key => Number.isFinite(from[key]) && Number.isFinite(to[key]))) {
    throw new RangeError("Desplazamiento visual no válido");
  }
  const origin = { ...from };
  const destination = { ...to };
  const array = Array.isArray(from);
  return ratio => {
    const coordinates = keys.map(key => origin[key] + (destination[key] - origin[key]) * ratio);
    return array ? coordinates : Object.fromEntries(keys.map((key, i) => [key, coordinates[i]]));
  };
}

function makeTrack(animationId, options, driver, sequence) {
  const entry = getAnimation(animationId);
  if (!entry) throw new RangeError(`Animación desconocida: ${animationId}`);
  const { crossFade = 0.15, speed = 1, loop = sequence ? false : entry.loop, cycles, visualHeight, delay = 0 } = options;
  if (!Number.isFinite(crossFade) || crossFade < 0) throw new RangeError("Transición de animación no válida");
  if (typeof loop !== "boolean") throw new RangeError("Repetición de animación no válida");
  if (!Number.isFinite(delay) || delay < 0) throw new RangeError("Retraso de animación no válido");
  if (cycles !== undefined && (!Number.isInteger(cycles) || cycles < 1)) throw new RangeError("Número de ciclos no válido");
  if (visualHeight !== undefined && entry.supportsVisualHeight && (!Number.isFinite(visualHeight) || visualHeight < 0)) {
    throw new RangeError("Altura visual no válida");
  }
  const cues = [["release", entry.releaseAt], ["impact", entry.impactAt]]
    .filter(([, at]) => at !== null).map(([type, at]) => ({ type, at, time: at * entry.duration }))
    .sort((a, b) => a.time - b.time);
  const repetitions = loop ? (cycles ?? (sequence ? 1 : Infinity)) : 1;
  return {
    entry, options, driver: options.driver ?? driver, crossFade, speed: rate(speed), loop, visualHeight, cues,
    total: repetitions * entry.duration, elapsed: 0, delay, started: false,
    interpolate: pathBetween(options.fromPos, options.toPos),
  };
}

export class AnimationPlaybackController {
  #driver;
  #clock;
  #speed = 1;
  #paused = false;
  #tracks = [];
  #queue = [];
  #drivers = new Set();
  #revision = 0;
  #onDisplacement;

  constructor({ driver, clock, onDisplacement, mixer, THREE, existingClips } = {}) {
    this.#driver = driver ?? (mixer ? createThreePlaybackDriver({ mixer, THREE, existingClips }) : noDriver);
    this.#clock = clock;
    this.#onDisplacement = onDisplacement;
  }

  get isPlaying() {
    return this.#tracks.length > 0 || this.#queue.length > 0;
  }

  play(animationId, options = {}) {
    const track = makeTrack(animationId, options, this.#driver, false);
    this.#replace([[track]]);
  }

  playSequence(steps) {
    const group = step => {
      const options = typeof step === "string" ? { animationId: step } : step;
      return makeTrack(options.animationId, options, this.#driver, true);
    };
    this.#replace(steps.map(step => (step?.parallel ?? [step]).map(group)).filter(tracks => tracks.length));
  }

  #replace(groups) {
    this.#revision++;
    if (!groups.length) {
      for (const track of this.#tracks) track.driver.hold?.(track.handle);
    }
    this.#queue = groups;
    this.#next();
  }

  #next() {
    const revision = this.#revision;
    this.#tracks = this.#queue.shift() ?? [];
    for (const track of this.#tracks) {
      if (!track.delay) this.#start(track);
      if (revision !== this.#revision) return;
    }
  }

  #start(track) {
    const revision = this.#revision;
    track.started = true;
    this.#drivers.add(track.driver);
    track.handle = track.driver.start?.(track.entry, track);
    this.#displace(track, 0);
    if (revision === this.#revision) this.#emit(track);
  }

  setSpeed(value) {
    this.#speed = rate(value);
  }

  pause() {
    this.#paused = true;
  }

  resume() {
    this.#paused = false;
  }

  skip() {
    const tracks = [...this.#tracks, ...this.#queue.flat()];
    this.#tracks = [];
    this.#queue = [];
    const revision = ++this.#revision;
    for (const track of tracks) {
      track.driver.finish?.(track.handle);
      this.#displace(track, 1);
      if (revision !== this.#revision) return;
      track.options.onComplete?.({ animationId: track.entry.id, skipped: true });
      if (revision !== this.#revision) return;
    }
  }

  #displace(track, ratio) {
    if (!track.interpolate) return;
    const onDisplacement = track.options.onDisplacement ?? this.#onDisplacement;
    onDisplacement?.(track.interpolate(ratio), { animationId: track.entry.id, progress: ratio });
  }

  #emit(track) {
    const revision = this.#revision;
    const { entry, options } = track;
    while (track.cues[0]?.time <= track.elapsed + epsilon) {
      const { type, at, time } = track.cues.shift();
      const anchorOptions = { anatomy: entry.anatomy, grip: options.grip ?? entry.grip, weapon: options.weapon, weaponAnchors: options.weaponAnchors };
      const anchorNames = entry.vfxAnchors;
      const primary = type === "release" ? entry.projectileOrigin ?? anchorNames[0]
        : anchorNames.includes("target") ? "target" : anchorNames[0];
      const cue = {
        type, animationId: entry.id, at, time,
        anchor: getAnchor(primary, anchorOptions),
        anchors: anchorNames.map(name => getAnchor(name, anchorOptions)).filter(Boolean),
      };
      const callback = type === "release" ? options.onRelease : options.onImpact;
      callback?.(cue);
      if (revision !== this.#revision) return;
      options.vfx?.(cue);
      if (revision !== this.#revision) return;
    }
  }

  update(dt = this.#clock?.getDelta() ?? 0) {
    if (!Number.isFinite(dt) || dt < 0) throw new RangeError("Tiempo de animación no válido");
    if (this.#paused) return;
    let remaining = dt * this.#speed;
    while (remaining > 0 && !this.#paused) {
      const revision = this.#revision;
      const tracks = this.#tracks;
      const slice = tracks.reduce((min, track) => {
        if (!track.started) return Math.min(min, track.delay);
        const boundary = Math.min(track.total, track.cues[0]?.time ?? Infinity);
        return Math.min(min, Math.max(0, boundary - track.elapsed) / track.speed);
      }, remaining);
      remaining -= slice;
      for (const driver of this.#drivers) driver.update?.(slice);
      for (const track of tracks) {
        if (!track.started) {
          track.delay -= slice;
          if (track.delay <= epsilon) this.#start(track);
          if (revision !== this.#revision) return;
          continue;
        }
        track.elapsed = Math.min(track.total, track.elapsed + slice * track.speed);
        const movementDuration = Number.isFinite(track.total) ? track.total : track.entry.duration;
        this.#displace(track, Math.min(1, track.elapsed / movementDuration));
        if (revision !== this.#revision) return;
        this.#emit(track);
        if (revision !== this.#revision) return;
      }
      const completed = tracks.filter(track => track.elapsed >= track.total - epsilon);
      this.#tracks = tracks.filter(track => !completed.includes(track));
      for (const track of completed) {
        track.driver.finish?.(track.handle);
        track.options.onComplete?.({ animationId: track.entry.id, skipped: false });
        if (revision !== this.#revision) return;
      }
      if (!this.#tracks.length && this.#queue.length) this.#next();
      if (revision !== this.#revision) return;
    }
  }
}
