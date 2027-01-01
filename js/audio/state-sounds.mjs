// Sonidos deducidos al comparar dos estados de la misma partida: turnos, progreso y desenlaces.
const units = state => [...(state.party ?? []), ...(state.enemies ?? []), ...(state.fam ?? [])];
const skills = hero => Object.values(hero.learned ?? {}).reduce((total, rank) => total + (Number(rank) || 1), 0)
  + (hero.talents?.length ?? 0);
const actorId = state => state.order?.[state.active];

export function snapshotOf(state) {
  return {
    stage: state.stage,
    phase: state.phase,
    actor: state.phase === 'battle' ? actorId(state) : undefined,
    gold: (state.gold ?? 0) + Object.values(state.wallets ?? {}).reduce((total, coins) => total + coins, 0),
    heroes: new Set((state.party ?? []).map(unit => unit.id)),
    units: new Map(units(state).map(unit => [unit.id,
      { hp: unit.hp, armor: unit.armorDur ?? 0, level: unit.level ?? 1, skills: skills(unit) }]))
  };
}

// combat: añade daño, curación y bajas; solo hace falta donde no hay reproducción de acciones.
// «summons»: solo las invocaciones, que la reproducción no anuncia.
export function diffSounds(before, after, { combat = false } = {}) {
  if (!before) return [];
  const found = new Set();
  const fighting = before.phase === 'battle';
  for (const [id, unit] of after.units) {
    const old = before.units.get(id);
    if (!old) {
      if (combat && fighting) found.add('combat.summon');
      continue;
    }
    if (unit.level > old.level) found.add('ui.levelup');
    else if (unit.skills > old.skills) found.add('ui.learn');
    if (combat !== true) continue;
    if (unit.hp < old.hp) found.add(unit.hp <= 0 ? 'combat.death' : 'combat.damage');
    else if (unit.hp > old.hp) found.add('combat.heal');
    if (unit.armor < old.armor) found.add(unit.armor <= 0 ? 'combat.armorbreak' : 'combat.armor');
    else if (unit.armor > old.armor) found.add('combat.repair');
  }
  if (after.gold > before.gold) found.add('ui.reward');
  if (fighting && after.phase !== 'battle') {
    found.add(after.phase === 'lost' ? 'combat.defeat' : 'combat.victory');
    found.add('ui.combatend');
  } else if (after.phase === 'battle' && after.actor !== before.actor && after.heroes.has(after.actor)) {
    found.add('ui.turn');
  }
  return [...found];
}

const MAX_GAP = 4;

// El primer estado y los saltos (recarga o reconexión) solo fijan la base: no se repite lo ocurrido.
export function createStateObserver(play) {
  let last = null;
  let key = null;
  let sequence = null;
  return {
    observe(state, { id = 'local', seq, combat = false } = {}) {
      if (seq !== undefined && seq === sequence && id === key) return;
      const next = snapshotOf(state);
      // Un salto grande de revisiones es una recuperación, no una jugada.
      const skipped = seq !== undefined && sequence !== null && seq - sequence > MAX_GAP;
      const baseline = id !== key || skipped;
      if (!baseline) {
        for (const sound of diffSounds(last, next, { combat })) play(sound);
      }
      key = id;
      sequence = seq ?? null;
      last = next;
    },
    reset() {
      last = null;
      key = null;
      sequence = null;
    }
  };
}
