const riftSkills = new Set(['acTeleport', 'teleport', 'acSwap', 'acUbiSwap']);

export function riftRoute(event) {
  const { moved, skillId, fromX, fromY, x, y } = event;
  if (!moved || !riftSkills.has(skillId) || ![fromX, fromY, x, y].every(Number.isFinite)) return null;
  return { from: [fromX, fromY], to: [x, y] };
}

export function previewRifts(skillId, caster, subject) {
  const event = (unit, destination) => ({
    moved: true, skillId, sourceId: caster.id, targetId: unit.id,
    fromX: unit.x, fromY: unit.y, x: destination.x, y: destination.y
  });
  const swap = skillId === 'acSwap' || skillId === 'acUbiSwap';
  return (swap ? [event(caster, subject), event(subject, caster)] : [event(subject, { x: 0, y: 0 })])
    .filter(riftRoute);
}
