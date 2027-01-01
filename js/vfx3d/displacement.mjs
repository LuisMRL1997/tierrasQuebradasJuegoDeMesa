const riftSkills = new Set(['acTeleport', 'teleport', 'acSwap', 'acUbiSwap']);

export function riftRoute(event) {
  const { moved, skillId, fromX, fromY, x, y } = event;
  if (!moved || !riftSkills.has(skillId) || ![fromX, fromY, x, y].every(Number.isFinite)) return null;
  return { from: [fromX, fromY], to: [x, y] };
}
