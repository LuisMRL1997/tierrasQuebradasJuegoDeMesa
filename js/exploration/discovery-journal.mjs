// Bitácora de lo ya confirmado por el grupo: no guarda datos ni revela el total de secretos.
import { hiddenDiscovery, placeDiscovery } from './discovery-notices.mjs';

export function discoveryJournal(state, maps) {
  const byId = new Map(maps.map(map => [map.id, map]));
  const found = new Set(state.discovered);
  return [...new Set(state.visited)].flatMap(id => {
    const map = byId.get(id);
    if (!map) return [];
    const { kind, name } = placeDiscovery(map);
    const findings = map.interactions.flatMap(item => {
      if (!found.has(`${id}/${item.id}`)) return [];
      const notice = hiddenDiscovery(item);
      return notice ? [{ id: item.id, kind: notice.kind, name: notice.name }] : [];
    });
    return [{ id, name, kind, findings }];
  });
}
