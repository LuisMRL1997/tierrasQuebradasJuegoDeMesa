// Sonidos provisionales generados con Web Audio: osciladores y ruido, sin grabaciones.
import { createVisualRandom } from '../vfx3d/random.mjs';

const noiseBuffers = new WeakMap();

function noise(context) {
  if (!noiseBuffers.has(context)) {
    const buffer = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
    const data = buffer.getChannelData(0);
    const random = createVisualRandom();
    for (let index = 0; index < data.length; index++) data[index] = random() * 2 - 1;
    noiseBuffers.set(context, buffer);
  }
  return noiseBuffers.get(context);
}

export const recipeLength = layers => Math.max(0, ...layers.map(layer => (layer.at ?? 0) + layer.length));

// Capa: { wave, from, to?, at?, length, gain?, filter? }. Con wave «noise», from/to mueven el filtro.
export function renderRecipe(context, layers, destination, { when, pitch = 1, loop = false }) {
  return layers.map(layer => {
    const start = when + (layer.at ?? 0);
    const end = start + layer.length;
    const gain = context.createGain();
    const level = layer.gain ?? 0.3;
    const source = layer.wave === 'noise' ? context.createBufferSource() : context.createOscillator();
    let input = gain;
    let frequency = source.frequency;
    if (layer.wave === 'noise') {
      source.buffer = noise(context);
      source.loop = true;
      const filter = context.createBiquadFilter();
      filter.type = layer.filter ?? 'bandpass';
      filter.connect(gain);
      input = filter;
      frequency = filter.frequency;
    } else {
      source.type = layer.wave;
    }
    frequency.setValueAtTime(layer.from * pitch, start);
    if (layer.to) frequency.exponentialRampToValueAtTime(layer.to * pitch, end);
    if (loop) {
      gain.gain.setValueAtTime(level, start);
    } else {
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(level, start + Math.min(0.02, layer.length / 4));
      gain.gain.exponentialRampToValueAtTime(0.0001, end);
    }
    source.connect(input);
    gain.connect(destination);
    source.start(start);
    if (!loop) source.stop(end + 0.02);
    return source;
  });
}
