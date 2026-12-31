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
  const node = extra => ({ connect() {}, ...extra });
  const source = () => node({
    frequency: param(), playbackRate: param(), start(when) { started.push(when); }, stop() {}
  });
  return {
    started,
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
    createBuffer: (channels, length) => ({ getChannelData: () => new Float32Array(length) }),
    decodeAudioData: async () => ({ duration: 1 })
  };
}

export function memoryStorage() {
  const data = new Map();
  return { getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, String(value)) };
}

export const settle = () => new Promise(resolve => setImmediate(resolve));
