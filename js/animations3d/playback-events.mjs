export function fromPlaybackEvents(events, resolver) {
  return Array.from(events ?? []).flatMap((record, index) => {
    const event = { ...record };
    const { moved, fromX, fromY, x, y, from, to } = event;
    const hasPath = moved && [fromX, fromY, x, y].every(Number.isFinite);
    const path = hasPath ? { fromPos: { x: fromX, y: fromY }, toPos: { x, y } } : {};
    const intent = moved ? "move" : to < from ? (to <= 0 ? "death" : "hit") : null;
    const resolved = resolver(event, { index, intent, ...path });
    const steps = Array.isArray(resolved) ? resolved : [resolved];
    return steps.filter(Boolean).map(step => {
      if (typeof step === "string") return { ...path, animationId: step };
      if (step.parallel) return { ...step, parallel: [...step.parallel] };
      return { ...path, ...step };
    });
  });
}
