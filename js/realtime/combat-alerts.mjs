import { captureBarkCast, CombatBarkTracker } from '../combat/combat-barks.mjs';

export function createCombatAlerts({ cls, appearance, now, sample }) {
  const tracker = new CombatBarkTracker({ now, sample });
  const target = { id: 'hero', cls, appearance3d: appearance };
  const last = new Map();
  return function alert(event, unit, hero, time) {
    if (event.kind === 'hit' && event.target === 'hero' && event.damage > 0) {
      if (hero.hp > 0 && hero.hp <= hero.maxHp * 0.25 && now() - (last.get('health') ?? -Infinity) >= 8000) {
        last.set('health', now());
        return 'Te queda poca salud.';
      }
      if (unit?.team !== 'enemy') return;
      const enemy = { ...unit, foeKind: unit.kind, appearance3d: {
        body: unit.kind === 'knifer' ? 'humanoid_female' : 'humanoid_male'
      } };
      const line = tracker.consider([{ sourceId: unit.id, targetId: hero.id, side: 'Enemigo', action: 'Ataque básico',
        from: hero.hp + event.damage, to: hero.hp, round: Math.floor(time) }], captureBarkCast({
        stage: unit.encounter, party: [target], enemies: [enemy]
      }));
      if (line) return `${line.speaker}: ${line.text}`;
    }
    if (event.kind === 'break' && event.target === hero.id) return 'Tu armadura se ha roto.';
    if (event.kind === 'death' && unit?.team === 'enemy' && !unit.summoned) return `${unit.name}: derrotado.`;
    if (event.kind === 'lowWill' && now() - (last.get('will') ?? -Infinity) >= 3500) {
      last.set('will', now());
      return 'No tienes suficiente fuerza de voluntad.';
    }
  };
}
