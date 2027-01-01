import { renderVoice } from './voices.mjs';

export const SAMPLE_RATE = 44100;
const TARGET_RMS = 10 ** (-24 / 20);
const MAX_PEAK = 10 ** (-8 / 20);
const room = [
  [.023, .18, .05], [.041, .06, .14], [.069, .12, -.07], [.097, -.08, .11],
  [.153, .10, .05], [.207, -.04, .08], [.282, .055, -.035],
  [.368, -.036, .045], [.483, .024, .021], [.621, -.013, .016]
];

export function mix({ events, seconds }, loop) {
  const frames = Math.round(seconds * SAMPLE_RATE);
  const left = new Float32Array(frames);
  const right = new Float32Array(frames);
  function add(samples, offset, leftGain, rightGain) {
    for (let i = 0; i < samples.length; i++) {
      let frame = offset + i;
      if (frame >= frames) {
        if (!loop) break;
        frame %= frames;
      }
      left[frame] += samples[i] * leftGain;
      right[frame] += samples[i] * rightGain;
    }
  }
  for (const [index, event] of events.entries()) {
    const samples = renderVoice(event, SAMPLE_RATE, index + 31);
    const start = Math.round(event.start * SAMPLE_RATE);
    const pan = (event.pan + 1) * Math.PI / 4;
    const l = Math.cos(pan) * event.level;
    const r = Math.sin(pan) * event.level;
    add(samples, start, l, r);
    for (const [delay, wetLeft, wetRight] of room) {
      add(samples, start + Math.round(delay * SAMPLE_RATE), wetLeft * (l + r * .37), wetRight * (r + l * .37));
    }
  }
  let square = 0;
  let peak = 0;
  for (let i = 0; i < frames; i++) {
    square += left[i] ** 2 + right[i] ** 2;
    peak = Math.max(peak, Math.abs(left[i]), Math.abs(right[i]));
  }
  const gain = Math.min(TARGET_RMS / Math.sqrt(square / (frames * 2)), MAX_PEAK / peak);
  return { left, right, gain };
}

export function wav({ left, right, gain }) {
  const dataBytes = left.length * 4;
  const buffer = Buffer.allocUnsafe(44 + dataBytes);
  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + dataBytes, 4);
  buffer.write('WAVEfmt ', 8);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(2, 22);
  buffer.writeUInt32LE(SAMPLE_RATE, 24);
  buffer.writeUInt32LE(SAMPLE_RATE * 4, 28);
  buffer.writeUInt16LE(4, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(dataBytes, 40);
  for (let i = 0; i < left.length; i++) {
    buffer.writeInt16LE(Math.round(left[i] * gain * 32767), 44 + i * 4);
    buffer.writeInt16LE(Math.round(right[i] * gain * 32767), 46 + i * 4);
  }
  return buffer;
}
