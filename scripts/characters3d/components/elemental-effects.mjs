export const elementalStyles = {
  effect: { color: [0.32, 0.64, 0.84, 1], roughness: 0.45, emissive: [0.08, 0.20, 0.30] },
  effect_edge: { color: [0.84, 0.89, 0.96, 1], roughness: 0.33, emissive: [0.28, 0.35, 0.42] },
};

const profiles = {
  ice_crystals: { points: [[0, 0, 0, 0.6], [0.1, 0.48, -0.15, 0.8], [0.27, 1, -0.44, 0.035]], sides: 5 },
  fire_flames: { points: [[0, 0, 0, 0.9], [0.1, 0.35, 0, 0.69], [-0.18, 0.62, -0.13, 0.44], [0.37, 1, -0.4, 0.025]], sides: 8 },
  earth_stones: { points: [[0, -0.1, 0, 0.46], [0.13, 0.29, -0.05, 1.1], [0.03, 0.66, -0.17, 0.86], [-0.18, 0.85, -0.26, 0.38]], sides: 5 },
  storm_arcs: { points: [[-0.28, 0.07, 0, 0.11], [0.28, 0.45, -0.1, 0.21], [-0.17, 0.58, -0.23, 0.16], [0.4, 0.96, -0.28, 0.035]], sides: 4 },
  water_mist: { points: [[0.5, 0.20, 0.14, 0.04], [-0.39, 0.40, 0, 0.41], [-0.10, 0.68, -0.45, 0.58], [0.55, 0.77, -0.90, 0.04]], sides: 10 },
  air_wisps: { points: [[-0.54, 0.10, 0.13, 0.04], [0.5, 0.27, -0.08, 0.40], [0.59, 0.52, -0.51, 0.28], [-0.37, 0.70, -0.95, 0.04]], sides: 8 },
};

export function elementalSurfaces(loft, id, anchors) {
  const { points, sides } = profiles[id];
  return anchors.flatMap(([joint, [x, y, z], size], index) => {
    const direction = index % 2 === 0 ? 1 : -1;
    return loft("effect", points.map(([dx, dy, dz, radius]) => [
      x + dx * size * direction, y + dy * size, z + dz * size, radius * size * 0.32, radius * size * 0.21, joint,
    ]), {
      sides,
      flat: sides <= 5,
      faceMaterial: (row, angle) => angle > 3.2 && id !== "earth_stones" ? "effect_edge" : "effect",
    });
  });
}
