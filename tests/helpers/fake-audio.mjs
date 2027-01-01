// Doble mínimo de Web Audio: registra qué fuentes arrancan.
const param = () => ({
  value: 0,
  setValueAtTime(value) { this.value = value; },
  linearRampToValueAtTime() {},
  exponentialRampToValueAtTime() {},
  cancelScheduledValues() {}
});

export function fakeContext() {
  const started = [];
  const sources = [];
  const connected = new Set();
  const node = extra => ({
    connect() { connected.add(this); }, disconnect() { connected.delete(this); }, ...extra
  });
  const source = () => {
    const voice = node({
      frequency: param(), playbackRate: param(),
      start(when, offset) { started.push(when); this.offset = offset; },
      stop() {}
    });
    sources.push(voice);
    return voice;
  };
  return {
    started,
    sources,
    connected,
    state: 'suspended',
    currentTime: 0,
    sampleRate: 100,
    destination: {},
    async resume() { this.state = 'running'; },
    createGain: () => node({ gain: param() }),
    createOscillator: source,
    createBufferSource: source,
    createBiquadFilter: () => node({ frequency: param() }),
    createStereoPanner: () => node({ pan: param() }),
    createDelay: () => node({ delayTime: param() }),
    createBuffer: (channels, length) => ({ getChannelData: () => new Float32Array(length) }),
    decodeAudioData: async () => ({ duration: 1 })
  };
}

export function memoryStorage() {
  const data = new Map();
  return { getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, String(value)) };
}

export const settle = () => new Promise(resolve => setImmediate(resolve));
