// Niebla y partículas ambientales como datos.
import { createSceneRandom } from './random.mjs';

export const LEVELS = Object.freeze({ off: 0, reduced: 0.35, full: 1 });

export function fogSettings(atmosphere, override, sky, level) {
  const { effects, fogColor = sky, fogNear = 40, fogFar = 70 } = { ...atmosphere, ...override };
  return level !== 'off' && effects?.includes('fog') ? [fogColor, fogNear, fogFar] : null;
}

export const PARTICLES = Object.freeze({
  ash: { count: 420, color: '#b9aaa0', size: 3, fall: -0.45, drift: 0.25, height: 7, opacity: 0.8 },
  rain: { count: 700, color: '#9fc3e8', size: 2, fall: -7, drift: 0.05, height: 8, opacity: 0.6 },
  smoke: { count: 70, color: '#4a4140', size: 46, fall: 0.18, drift: 0.2, height: 6, opacity: 0.16 }
});

export function createParticles(kind, { width, depth }, level = 'full', seed = 7) {
  const style = PARTICLES[kind];
  const count = Math.round((style?.count ?? 0) * LEVELS[level]);
  const random = createSceneRandom(seed);
  const positions = new Float32Array(count * 3);
  for (let index = 0; index < count; index++) {
    positions.set([(random() - 0.5) * width, random() * style.height, (random() - 0.5) * depth], index * 3);
  }
  let time = 0;
  return {
    positions, count, style,
    update(dt) {
      time += dt;
      for (let index = 0; index < count; index++) {
        const offset = index * 3;
        positions[offset] += Math.sin(time * 0.7 + index) * style.drift * dt;
        positions[offset + 1] += style.fall * dt;
        if (positions[offset + 1] < 0) positions[offset + 1] += style.height;
        if (positions[offset + 1] > style.height) positions[offset + 1] -= style.height;
      }
    }
  };
}
