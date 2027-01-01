// Mezclador y reproductor: cinco canales, límites de voces, caché de ficheros y respaldo procedural.
import { createVisualRandom } from '../vfx3d/random.mjs';
import { CHANNELS, normalizeSettings, readSettings, writeSettings } from './settings.mjs';
import { recipeLength, renderRecipe } from './synth.mjs';

export const MAX_VOICES = 24;
export const MAX_BUFFERS = 24;
const PER_SOUND = 4;
const FADE = 0.05;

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
    this.buffers = new Map();
    this.missing = new Set();
    this.listener = { x: 0, z: 0 };
    this.listeners = new Set();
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

  connect() {
    const master = this.context.createDynamicsCompressor?.() ?? this.context.destination;
    if (master !== this.context.destination) master.connect(this.context.destination);
    for (const channel of CHANNELS) this.buses[channel] = this.context.createGain();
    this.buses.general.connect(master);
    for (const channel of CHANNELS) {
      if (channel !== 'general') this.buses[channel].connect(this.buses.general);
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
    return writeSettings(this.storage, this.settings);
  }

  reload() {
    this.settings = readSettings(this.storage);
    this.applyVolumes();
  }

  // Devuelve un manejador con stop(); null si el sonido no puede empezar.
  play(id, { delay = 0, position, listener = this.listener, loop = false, fade = 0, volume = 1, pitch = 1, onEnd } = {}) {
    const sound = this.catalog[id];
    if (!sound || !this.unlocked) return null;
    // Los bucles siguen en silencio para retomarse; un efecto inaudible no llega a crearse.
    const silent = this.settings.muted || this.settings.general === 0 || this.settings[sound.channel] === 0;
    if (silent && !loop) return null;
    const same = [...this.voices].filter(voice => voice.id === id);
    if (same.length >= (sound.limit ?? PER_SOUND)) return null;
    if (this.voices.size >= MAX_VOICES) {
      const oldest = [...this.voices].find(voice => !voice.loop);
      if (!oldest) return null;
      oldest.stop();
    }
    const context = this.context;
    const vary = amount => 1 + (this.random() * 2 - 1) * (amount ?? 0);
    const mix = positionalMix(position, listener);
    const gain = context.createGain();
    // Varias copias a la vez (un área sobre muchos objetivos) no suman todo su volumen.
    const level = (sound.volume ?? 1) * vary(sound.vary?.volume) * mix.gain * volume / (1 + same.length / 2);
    const when = context.currentTime + delay;
    if (fade) {
      gain.gain.setValueAtTime(0.0001, when);
      gain.gain.linearRampToValueAtTime(level, when + fade);
    } else {
      gain.gain.value = level;
    }
    let output = this.buses[sound.channel];
    if (mix.pan && context.createStereoPanner) {
      const panner = context.createStereoPanner();
      panner.pan.value = mix.pan;
      panner.connect(output);
      output = panner;
    }
    gain.connect(output);
    let sources = [];
    let timer = null;
    let stopped = false;
    // Termine solo o se corte, quien guarde el manejador puede soltarlo.
    const release = () => {
      this.voices.delete(voice);
      voice.ended = true;
      onEnd?.(voice);
    };
    const voice = {
      id,
      loop,
      ended: false,
      stop: (seconds = FADE) => {
        if (stopped) return;
        stopped = true;
        clearTimeout(timer);
        release();
        const now = context.currentTime;
        gain.gain.cancelScheduledValues?.(now);
        gain.gain.setValueAtTime(gain.gain.value, now);
        gain.gain.linearRampToValueAtTime(0, now + seconds);
        for (const source of sources) {
          try {
            source.stop(now + seconds);
          } catch {
            // La fuente ya había terminado.
          }
        }
      }
    };
    this.voices.add(voice);
    this.history = [...this.history.slice(-99), id];
    const finishIn = seconds => {
      if (!loop) timer = setTimeout(release, (delay + seconds) * 1000);
      timer?.unref?.();
    };
    const rate = pitch * vary(sound.vary?.pitch);
    const synthesize = () => {
      if (!sound.synth) {
        release();
        return;
      }
      sources = renderRecipe(context, sound.synth, gain, { when: Math.max(when, context.currentTime), pitch: rate, loop });
      finishIn(recipeLength(sound.synth));
    };
    const url = sound.files?.[Math.floor(this.random() * sound.files.length)];
    if (!url || this.missing.has(url)) {
      synthesize();
      return voice;
    }
    this.load(url).then(buffer => {
      if (stopped) return;
      if (!buffer) return synthesize();
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.loop = loop;
      source.playbackRate.value = rate;
      source.connect(gain);
      source.start(Math.max(when, context.currentTime));
      sources = [source];
      finishIn(buffer.duration / rate);
    });
    return voice;
  }

  // Un fichero ausente o ilegible se anota y no vuelve a pedirse.
  load(url) {
    if (!this.buffers.has(url)) {
      const request = this.fetcher(url)
        .then(response => {
          if (!response.ok) throw new Error(`Audio no disponible: ${url}`);
          return response.arrayBuffer();
        })
        .then(data => this.context.decodeAudioData(data))
        .catch(() => {
          this.missing.add(url);
          this.buffers.delete(url);
          return null;
        });
      this.buffers.set(url, request);
      if (this.buffers.size > MAX_BUFFERS) this.buffers.delete(this.buffers.keys().next().value);
    }
    return this.buffers.get(url);
  }

  unload() {
    this.buffers.clear();
  }

  stopAll() {
    for (const voice of [...this.voices]) voice.stop();
  }
}
