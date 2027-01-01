// Mezclador y reproductor: cinco canales, límites de voces, caché de ficheros y respaldo procedural.
import { createVisualRandom } from '../vfx3d/random.mjs';
import { CHANNELS, normalizeSettings, readSettings, writeSettings } from './settings.mjs';
import { renderRecipe } from './synth.mjs';

export const MAX_VOICES = 24;
export const MAX_BUFFERS = 4;
const PER_SOUND = 4;
const FADE = 0.05;
const ACOUSTICS = { warm: [.047, .09, 1400], metal: [.12, .19, 2400], damp: [.19, .23, 850] };

function ramp(param, value, now, seconds) {
  if (param.cancelAndHoldAtTime) param.cancelAndHoldAtTime(now);
  else {
    param.cancelScheduledValues?.(now);
    param.setValueAtTime(param.value, now);
  }
  param.linearRampToValueAtTime(value, now + seconds);
}

export function positionalMix(position, listener = { x: 0, z: 0 }) {
  if (!position) return { pan: 0, gain: 1 };
  const dx = position.x - listener.x;
  const distance = Math.hypot(dx, (position.z ?? 0) - (listener.z ?? 0));
  return { pan: Math.max(-0.8, Math.min(0.8, dx / 8)), gain: 1 / (1 + Math.max(0, distance - 2) / 10) };
}

export class AudioEngine {
  constructor({ catalog, createContext, storage, fetcher, random = createVisualRandom() } = {}) {
    this.catalog = catalog;
    this.createContext = createContext;
    this.storage = storage;
    this.fetcher = fetcher;
    this.random = random;
    this.settings = readSettings(storage);
    this.context = null;
    this.buses = {};
    this.voices = new Set();
    this.fading = new Set();
    this.buffers = new Map();
    this.loading = new Map();
    this.missing = new Set();
    this.listener = { x: 0, z: 0 };
    this.listeners = new Set();
    this.preferenceListeners = new Set();
    // Últimos sonidos arrancados, para pruebas y depuración.
    this.history = [];
  }

  get unlocked() {
    return this.context?.state === 'running';
  }

  // Los navegadores solo permiten sonar tras un gesto: se llama desde uno.
  async unlock() {
    try {
      if (!this.context) {
        this.context = this.createContext();
        this.connect();
      }
      if (this.context.state !== 'running') await this.context.resume();
    } catch {
      this.context = null;
    }
    if (this.unlocked) {
      for (const listener of [...this.listeners]) listener();
    }
    return this.unlocked;
  }

  onUnlock(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  onPreferences(listener) {
    this.preferenceListeners.add(listener);
    return () => this.preferenceListeners.delete(listener);
  }

  audible(channel) {
    return !this.settings.muted && this.settings.general > 0 && this.settings[channel] > 0;
  }

  connect() {
    const master = this.context.createDynamicsCompressor?.() ?? this.context.destination;
    if (master !== this.context.destination) {
      master.threshold.value = -14;
      master.knee.value = 12;
      master.ratio.value = 5;
      master.attack.value = .005;
      master.release.value = .21;
      master.connect(this.context.destination);
    }
    for (const channel of CHANNELS) this.buses[channel] = this.context.createGain();
    this.buses.general.connect(master);
    this.musicDuck = this.context.createGain();
    this.musicDuck.connect(this.buses.general);
    for (const channel of CHANNELS) {
      if (channel !== 'general') this.buses[channel].connect(channel === 'music' ? this.musicDuck : this.buses.general);
    }
    this.applyVolumes();
  }

  applyVolumes() {
    for (const [channel, bus] of Object.entries(this.buses)) {
      const muted = channel === 'general' && this.settings.muted;
      bus.gain.value = muted ? 0 : this.settings[channel];
    }
  }

  configure(patch) {
    this.settings = normalizeSettings({ ...this.settings, ...patch });
    this.applyVolumes();
    for (const listener of this.preferenceListeners) listener();
    return writeSettings(this.storage, this.settings);
  }

  reload() {
    this.settings = readSettings(this.storage);
    this.applyVolumes();
    for (const listener of this.preferenceListeners) listener();
  }

  isMissing(id) {
    const files = this.catalog[id]?.files;
    return files?.length > 0 && files.every(url => this.missing.has(url));
  }

  duck({ amount = .47, delay = 0, duration = .65 } = {}) {
    if (!this.unlocked || this.settings.muted || !this.settings.general || !this.settings.music) return;
    const now = this.context.currentTime;
    const when = now + delay;
    const end = when + duration;
    if (this.duckUntil >= end && this.duckAmount >= amount) return;
    this.duckUntil = Math.max(end, this.duckUntil ?? 0);
    this.duckAmount = now < (this.duckRelease ?? 0) ? Math.max(amount, this.duckAmount) : amount;
    this.duckRelease = this.duckUntil + .48;
    const gain = this.musicDuck.gain;
    ramp(gain, 1 - this.duckAmount, when, .08);
    gain.setValueAtTime(1 - this.duckAmount, this.duckUntil);
    gain.linearRampToValueAtTime(1, this.duckRelease);
  }

  acousticSend(input, output, nodes) {
    const preset = ACOUSTICS[this.acoustics];
    if (!preset || !this.context.createDelay) return;
    const [seconds, level, cutoff] = preset;
    const delay = this.context.createDelay(.25);
    const filter = this.context.createBiquadFilter();
    const wet = this.context.createGain();
    delay.delayTime.value = seconds;
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    wet.gain.value = level;
    input.connect(delay);
    delay.connect(filter);
    filter.connect(wet);
    wet.connect(output);
    nodes.push(delay, filter, wet);
    return seconds;
  }

  // Devuelve un manejador con stop(); null si el sonido no puede empezar.
  play(id, { delay = 0, position, listener = this.listener, loop = false, fade = 0, volume = 1, pitch = 1,
    sync, onEnd } = {}) {
    const sound = this.catalog[id];
    if (!sound || !this.unlocked) return null;
    if (!this.audible(sound.channel)) return null;
    const same = [...this.voices].filter(voice => voice.id === id);
    if (loop && same.length) return same[0];
    if (loop) for (const voice of this.fading) {
      if (voice.id === id) voice.stop(0);
    }
    if (same.length >= (sound.limit ?? PER_SOUND)) return null;
    if (this.voices.size + this.fading.size >= MAX_VOICES) {
      const oldest = [...this.voices].find(voice => !voice.loop);
      if (!oldest) return null;
      oldest.stop(0);
    }
    const context = this.context;
    const vary = amount => 1 + (this.random() * 2 - 1) * (amount ?? 0);
    const mix = positionalMix(position, listener);
    const gain = context.createGain();
    // Varias copias a la vez (un área sobre muchos objetivos) no suman todo su volumen.
    const scale = sound.channel === 'ambience' ? .88 : sound.channel === 'ui' ? .85 : 1;
    const level = (sound.volume ?? 1) * scale * vary(sound.vary?.volume) * mix.gain / (1 + same.length / 2);
    const when = context.currentTime + delay;
    if (fade) {
      gain.gain.setValueAtTime(0.0001, when);
      gain.gain.linearRampToValueAtTime(level * volume, when + fade);
    } else {
      gain.gain.value = level * volume;
    }
    let output = this.buses[sound.channel];
    const nodes = [gain];
    if (mix.pan && context.createStereoPanner) {
      const panner = context.createStereoPanner();
      panner.pan.value = mix.pan;
      panner.connect(output);
      output = panner;
      nodes.push(panner);
    }
    gain.connect(output);
    const tail = !loop && ['ambience', 'sfx'].includes(sound.channel) ? this.acousticSend(gain, output, nodes) : 0;
    let sources = [];
    let tailTimer;
    let cleaned = false;
    const release = () => {
      if (voice.ended) return;
      this.voices.delete(voice);
      voice.ended = true;
      onEnd?.(voice);
    };
    const cleanup = () => {
      if (cleaned) return;
      cleaned = true;
      clearTimeout(tailTimer);
      this.fading.delete(voice);
      for (const source of sources) {
        source.onended = null;
        source.disconnect?.();
      }
      for (const node of nodes) node.disconnect?.();
      sources = [];
      nodes.length = 0;
      release();
    };
    let resolveStart;
    const voice = {
      id,
      loop,
      ended: false,
      started: new Promise(resolve => { resolveStart = resolve; }),
      setVolume: (value, seconds = FADE) => {
        if (voice.ended || volume === value) return;
        volume = value;
        ramp(gain.gain, level * volume, context.currentTime, seconds);
      },
      stop: (seconds = FADE) => {
        if (voice.ended && seconds > 0) return;
        resolveStart(null);
        release();
        const now = context.currentTime;
        if (seconds && sources.length) {
          this.fading.add(voice);
          ramp(gain.gain, 0, now, seconds);
        }
        for (const source of sources) {
          try {
            source.stop(now + seconds);
          } catch {
            // La fuente ya había terminado.
          }
        }
        if (!seconds || !sources.length) cleanup();
      }
    };
    this.voices.add(voice);
    this.history = [...this.history.slice(-99), id];
    const watchSources = () => {
      let remaining = sources.length;
      if (!remaining) return cleanup();
      for (const source of sources) source.onended = () => {
        if (--remaining) return;
        if (!tail || voice.ended) cleanup();
        else {
          release();
          this.fading.add(voice);
          tailTimer = setTimeout(cleanup, tail * 1000);
          tailTimer?.unref?.();
        }
      };
    };
    const rate = pitch * vary(sound.vary?.pitch);
    const synthesize = () => {
      if (!sound.synth?.length) {
        resolveStart(null);
        cleanup();
        return;
      }
      const start = Math.max(when, context.currentTime);
      sources = renderRecipe(context, sound.synth, gain, { when: start, pitch: rate, loop, nodes });
      watchSources();
      resolveStart({ start, rate });
    };
    const url = sound.files?.[Math.floor(this.random() * sound.files.length)];
    if (!url || this.missing.has(url)) {
      synthesize();
      return voice;
    }
    this.load(url).then(async buffer => {
      const base = sync ? await sync.started : null;
      if (voice.ended) return;
      if (sync && (!base || sync.ended)) return voice.stop(0);
      if (!buffer || (sync && !base.buffered)) return synthesize();
      const start = Math.max(when, context.currentTime, base?.start ?? 0);
      if (fade) {
        gain.gain.cancelScheduledValues?.(start);
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.linearRampToValueAtTime(level * volume, start + fade);
      }
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.loop = loop;
      source.playbackRate.value = base?.rate ?? rate;
      source.connect(gain);
      sources = [source];
      watchSources();
      source.start(start, base ? ((start - base.start) * base.rate) % buffer.duration : 0);
      resolveStart({ start, rate, buffered: true });
    });
    return voice;
  }

  // Un fichero ausente o ilegible se anota y no vuelve a pedirse.
  load(url) {
    if (this.buffers.has(url)) {
      const buffer = this.buffers.get(url);
      this.buffers.delete(url);
      this.buffers.set(url, buffer);
      return Promise.resolve(buffer);
    }
    if (!this.loading.has(url)) {
      const request = (this.fetcher?.(url) ?? Promise.resolve({ ok: false }))
        .then(response => {
          if (!response.ok) throw new Error(`Audio no disponible: ${url}`);
          return response.arrayBuffer();
        })
        .then(data => this.context.decodeAudioData(data))
        .then(buffer => {
          if (this.loading.get(url) === request) {
            this.buffers.set(url, buffer);
            if (this.buffers.size > MAX_BUFFERS) this.buffers.delete(this.buffers.keys().next().value);
          }
          return buffer;
        })
        .catch(() => {
          this.missing.add(url);
          return null;
        })
        .finally(() => {
          if (this.loading.get(url) === request) this.loading.delete(url);
        });
      this.loading.set(url, request);
    }
    return this.loading.get(url);
  }

  unload() {
    this.buffers.clear();
    this.loading.clear();
  }

  stopAll() {
    for (const voice of [...this.voices, ...this.fading]) voice.stop(0);
  }
}
