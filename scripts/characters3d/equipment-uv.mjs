const axes = [[2, 1], [0, 2], [0, 1]];

export function withEquipmentUV(part, skinned) {
  const result = { material: part.material, positions: [], normals: [], joints: [], weights: [], uv: [], indices: [] };
  const gain = skinned ? 3 : 5;
  const remapped = new Map();
  for (let i = 0; i < part.indices.length; i += 3) {
    const face = part.indices.slice(i, i + 3);
    const a = face[0] * 3;
    const b = face[1] * 3;
    const c = face[2] * 3;
    const p = part.positions;
    const u = axes.map((_, j) => p[b + j] - p[a + j]);
    const v = axes.map((_, j) => p[c + j] - p[a + j]);
    const normal = axes.map((_, j) => Math.abs(u[(j + 1) % 3] * v[(j + 2) % 3] - u[(j + 2) % 3] * v[(j + 1) % 3]));
    const axis = normal.indexOf(Math.max(...normal));
    const [s, t] = !skinned && axis === 0 ? [1, 2] : axes[axis];
    for (const index of face) {
      const key = index * 3 + axis;
      if (!remapped.has(key)) {
        remapped.set(key, result.uv.length / 2);
        const offset = index * 3;
        result.positions.push(...p.slice(offset, offset + 3));
        result.normals.push(...part.normals.slice(offset, offset + 3));
        result.joints.push(...part.joints.slice(index * 4, index * 4 + 4));
        result.weights.push(...part.weights.slice(index * 4, index * 4 + 4));
        result.uv.push(p[offset + s] * gain, -p[offset + t] * gain);
      }
      result.indices.push(remapped.get(key));
    }
  }
  return result;
}
