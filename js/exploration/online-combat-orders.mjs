export function createOnlineCombatOrders({ api, replay, displayedSeq, interactive, mine, refresh, reject }) {
  async function send(intent) {
    const result = await api.send(intent);
    if (!result.accepted) reject(result.error);
    refresh(api.view(), !result.accepted && !replay.playing);
  }

  function order(intent) {
    const current = displayedSeq() === api.view().snapshot?.seq;
    const canSend = current && mine() && (!replay.playing || interactive());
    if (replay.playing) replay.skip();
    if (canSend) return send(intent);
  }

  return { order, send };
}
