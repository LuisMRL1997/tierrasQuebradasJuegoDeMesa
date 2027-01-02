const HEARTBEAT = 1000;

export function createPresenceGate() {
  let last;
  return {
    changed({ x, z, rotation }, scenario, now) {
      if (last && last.scenario === scenario && last.x === x && last.z === z && last.rotation === rotation
        && now - last.now < HEARTBEAT) return false;
      last = { x, z, rotation, scenario, now };
      return true;
    },
    reset() {
      last = undefined;
    }
  };
}
