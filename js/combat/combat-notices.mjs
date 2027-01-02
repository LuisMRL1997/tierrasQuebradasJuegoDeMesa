// Proyección de avisos: observa resultados confirmados, nunca ejecuta una acción.
export function captureNoticeState(state, getStats) {
  const party = new Map((state.party ?? []).map(unit => [unit.id, {
    name: unit.name, hp: unit.hp, maxHp: unit.hp > 0 && getStats ? getStats(unit)?.hp : null,
    fv: unit.fv, armorDur: unit.armorDur, auraSpent: unit.auraSpent
  }]));
  const enemies = new Map((state.enemies ?? []).map(unit => [unit.id, unit.name]));
  const familiars = new Map((state.fam ?? []).map(unit => [unit.id, { name: unit.name, owner: unit.owner }]));
  return { party, enemies, familiars };
}

const notice = (kind, text) => ({ kind, text });
const lowHp = unit => Number.isFinite(unit.maxHp) && unit.maxHp > 0 && unit.hp > 0 && unit.hp <= Math.max(1, unit.maxHp * 0.3);

export function resourceNotices(before, after, viewerId) {
  if (!before || !after) return [];
  const result = [];
  for (const [id, current] of after.party) {
    const previous = before.party.get(id);
    if (!previous || !(current.hp > 0) || !(previous.hp > 0)) continue;
    const own = id === viewerId;
    const name = current.name;
    if (current.hp < previous.hp && lowHp(current) && !lowHp(previous)) {
      result.push(notice('danger', own ? 'Tienes poca vida.' : `${name} tiene poca vida.`));
    }
    if (previous.armorDur > 0 && current.armorDur === 0) {
      result.push(notice('warning', own ? 'Tu armadura se rompió. Intenta repararla.' : `La armadura de ${name} se rompió.`));
    }
    const depleted = previous.fv > 0 && current.fv === 0;
    const low = previous.fv > 1 && current.fv === 1;
    if (depleted || low) {
      if (current.auraSpent) {
        result.push(notice('warning', own ? 'Aura agotada hasta el próximo combate.' : `Aura agotada: ${name} debe esperar al próximo combate.`));
      } else {
        const text = own
          ? `${depleted ? 'Te quedaste sin' : 'Te queda poca'} fuerza de voluntad. Intenta descansar para recuperarla.`
          : `${name} ${depleted ? 'se quedó sin' : 'tiene poca'} fuerza de voluntad. Necesita descansar.`;
        result.push(notice('warning', text));
      }
    }
  }
  return result;
}

// Solo una transición registrada de vivo a muerto acredita la derrota a su origen.
export function defeatNotices(events, before, after, viewerId, seen = new Set()) {
  if (!before || !after) return [];
  const result = [];
  for (const event of events) {
    const id = event.targetId;
    const enemy = after.enemies.get(id) ?? before.enemies.get(id);
    if (!enemy || !Number.isFinite(event.from) || !Number.isFinite(event.to) || !(event.from > 0) || !(event.to <= 0) || seen.has(id)) continue;
    seen.add(id);
    const sourceId = event.sourceId;
    const ally = before.party.get(sourceId) ?? after.party.get(sourceId);
    const familiar = before.familiars.get(sourceId) ?? after.familiars.get(sourceId);
    const friendly = familiar && (before.party.has(familiar.owner) || after.party.has(familiar.owner));
    const name = ally?.name ?? (friendly ? familiar.name : null);
    const text = sourceId === viewerId && ally ? `Has derrotado a ${enemy}.`
      : name ? `${name} ha derrotado a ${enemy}.` : `${enemy} ha sido derrotado.`;
    result.push(notice('success', text));
  }
  return result;
}

// Conserva una sola base confirmada por revisión en multijugador. Una reconexión no
// reproduce avisos antiguos, y saltarse una animación no duplica sus derrotas.
export class CombatNoticeTracker {
  constructor(viewerId) {
    this.viewerId = viewerId;
    this.reset();
  }

  reset() {
    this.base = null;
    this.revision = -1;
    this.defeatRevision = -1;
    this.seenDefeats = new Set();
  }

  defeats(snapshot, events) {
    const revision = snapshot.gameRevision;
    if (!Number.isSafeInteger(revision) || !this.base || revision <= this.revision || snapshot.presentation?.revision !== revision) return [];
    if (this.defeatRevision !== revision) {
      this.defeatRevision = revision;
      this.seenDefeats.clear();
    }
    return defeatNotices(events, this.base, captureNoticeState(snapshot.game), this.viewerId, this.seenDefeats);
  }

  confirm(snapshot, getStats) {
    if (snapshot.game.phase !== 'battle' || !Number.isSafeInteger(snapshot.gameRevision) || snapshot.gameRevision <= this.revision) return [];
    const after = captureNoticeState(snapshot.game, getStats);
    const notices = resourceNotices(this.base, after, this.viewerId);
    this.base = after;
    this.revision = snapshot.gameRevision;
    return notices;
  }
}
