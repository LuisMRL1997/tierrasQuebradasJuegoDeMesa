import { REGION_FOES } from '../data/region-foes.mjs';
import { BALANCE, DEFAULT_BARS, SKILLS, WEAPONS, unitStats } from './balance.mjs';
import { fixedClock } from './clock.mjs';
import { along, circleImpact, createSpace, direction, distance } from './space.mjs';

const EPS = 1e-7;
const FRONT = { x: 0, z: 1 };

export function createSimulation({ map, spawn, enemies = [], save = {}, attributes, weapon = 'sword',
  skills = SKILLS, initialBars = DEFAULT_BARS, onEvent = () => {} }) {
  const space = createSpace(map);
  const stats = unitStats(attributes);
  const defeated = new Set(save.defeated ?? []);
  const bars = initialBars.map((bar, index) => bar.map((skill, slot) => {
    const assigned = save.bars?.[index]?.[slot];
    return Object.hasOwn(skills, assigned) ? assigned : skill;
  }));
  const inventory = { potion: 3, bread: 2, water: 2, repair: 2, thrown: 8, ...save.inventory };
  const hero = {
    id: 'hero', team: 'hero', x: spawn.x, z: spawn.z, y: space.ground(spawn), radius: 0.24, aim: FRONT, moving: false,
    ...stats, hp: stats.maxHp, fv: stats.maxFv, stamina: stats.maxStamina, armor: 1, durability: 5, maxDurability: 5,
    savedAt: Array(stats.saves).fill(0), cooldowns: {}, meter: 0
  };
  const units = [hero, ...enemies.filter(enemy => !defeated.has(enemy.id)).map(enemy => {
    const base = REGION_FOES[enemy.kind];
    return {
      ...enemy, name: base.name, team: 'enemy', y: space.ground(enemy), radius: enemy.kind === 'rat' ? 0.19 : 0.24,
      hp: base.hp, maxHp: base.hp, damage: base.dmg, armor: base.armor, durability: base.armorDur,
      ranger: base.range > 1, speed: 1 + base.mobility * 0.35, ready: 0, aim: FRONT, cooldowns: {}, savedAt: []
    };
  })];
  const projectiles = [];
  const scheduled = [];
  const barriers = [];
  let intent = {};
  let time = 0;
  let coins = save.coins ?? 0;
  let bar = 0;
  let sequence = 0;
  let recovery = null;
  const emit = (kind, detail) => onEvent({ kind, ...detail });
  const opponents = actor => units.filter(unit => unit.team !== actor.team && unit.hp > 0);
  const point = ({ x, y, z }) => ({ x, y, z });

  function hurt(owner, target, attack) {
    if (target.hp <= 0 || !attack.damage) return false;
    const saveSlot = target.savedAt.findIndex(ready => ready <= time);
    if (saveSlot >= 0) {
      target.savedAt[saveSlot] = time + BALANCE.saveCooldown;
      emit('dodge', { target: target.id, at: point(target) });
      return false;
    }
    if (!attack.counted && owner === hero && !attack.periodic) {
      owner.meter += owner.crit;
      attack.critical = owner.meter + EPS >= 1;
      if (attack.critical) owner.meter = Math.max(0, owner.meter - 1);
      attack.counted = true;
    }
    const protection = target.durability > 0 ? target.armor : 0;
    const damage = Math.max(1, attack.damage * (attack.critical ? 2 : 1) - protection);
    if (protection && --target.durability === 0) emit('break', { target: target.id, at: point(target) });
    target.hp = Math.max(0, target.hp - damage);
    emit('hit', { target: target.id, damage, critical: attack.critical, at: point(target) });
    if (target === hero) recovery = null;
    if (target.hp !== 0) return true;
    if (target !== hero && !target.summoned && !defeated.has(target.id)) {
      defeated.add(target.id);
      coins += target.reward ?? 2;
      emit('reward', { target: target.id, coins });
    }
    emit('death', { target: target.id, at: point(target) });
    return true;
  }

  function impacts(owner, from, aim, range, radius = 0) {
    const wall = space.walls(from, aim, range, radius, barriers);
    return {
      wall, hits: opponents(owner).map(target => ({
        target, at: circleImpact(from, aim, range, target, target.radius + radius)
      })).filter(hit => hit.at !== Infinity && hit.at < wall).sort((a, b) => a.at - b.at)
    };
  }

  function fire(owner, aim, skill, attack) {
    projectiles.push({
      id: ++sequence, owner, aim, skill, attack, position: point(owner), remaining: skill.range, struck: new Set()
    });
  }

  function heal(owner, range, hp) {
    const target = units.filter(unit => unit.team === owner.team && unit.hp > 0 && unit.hp < unit.maxHp
      && distance(owner, unit) <= range).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
    if (!target) return;
    target.hp = Math.min(target.maxHp, target.hp + hp);
    emit('heal', { target: target.id, at: point(target) });
  }

  function resolve(owner, aim, skill, id) {
    const attack = { damage: skill.damage };
    const from = point(owner);
    let to = along(from, aim, skill.range ?? 0);
    if (skill.type === 'projectile') {
      fire(owner, aim, skill, attack);
      for (let index = 1; index < (skill.count ?? 1); index++) {
        scheduled.push({ due: time + index * 0.12, owner, aim, skill, attack });
      }
    } else if (skill.type === 'beam') {
      const { wall, hits } = impacts(owner, from, aim, skill.range);
      const hit = hits[0];
      to = along(from, aim, Math.min(wall, hit?.at ?? skill.range));
      if (hit && hurt(owner, hit.target, attack) && skill.burn && hit.target.hp > 0) {
        hit.target.burn = { owner, next: time + 1, remaining: skill.burn };
      }
    } else if (skill.type === 'arc' || skill.type === 'area') {
      for (const target of opponents(owner)) {
        const ray = direction(target.x - from.x, target.z - from.z);
        const range = distance(from, target);
        if (!ray || range > skill.range + target.radius || space.walls(from, ray, range, 0, barriers) < range) continue;
        if (skill.type === 'arc' && ray.x * aim.x + ray.z * aim.z < Math.cos(skill.angle)) continue;
        const landed = hurt(owner, target, attack);
        if (skill.root && landed) target.rooted = time + skill.root;
        if (skill.force && target.hp > 0) {
          const sign = Math.sign(skill.force);
          space.dash(target, { x: ray.x * sign, z: ray.z * sign }, Math.abs(skill.force), units, barriers);
        }
      }
    } else if (skill.type === 'dash') {
      space.dash(owner, aim, skill.range, units, barriers);
      to = point(owner);
      if (skill.damage) {
        const { hits } = impacts(owner, to, aim, 0.5);
        if (hits[0]) hurt(owner, hits[0].target, attack);
      }
    } else if (skill.type === 'heal') {
      heal(owner, skill.range, skill.heal);
    } else if (skill.type === 'barrier') {
      if (distance(owner, to) > 0.65 && space.walls(from, aim, skill.range, 0.24, barriers) === Infinity
        && units.every(unit => unit.hp <= 0 || distance(unit, to) > unit.radius + 0.34)) {
        barriers.push({ ...to, y: space.ground(to), id: ++sequence, halfW: 0.32, halfD: 0.32, angle: 0, due: time + skill.duration });
      }
    } else if (skill.type === 'summon') {
      if (space.walls(from, aim, skill.range, 0.25, barriers) === Infinity
        && units.every(unit => unit.hp <= 0 || distance(unit, to) > unit.radius + 0.25)) {
        units.push({
          ...to, y: space.ground(to), id: `summon-${++sequence}`, team: owner.team, summoned: true,
          name: skill.summon, model: skill.model, hp: 4, maxHp: 4, radius: 0.2, speed: 2, aim,
          damage: 1, ready: time + 0.5, savedAt: [], due: time + skill.duration
        });
      }
    }
    emit('cast', { actor: owner.id, skill: id, type: skill.type, from, to: { y: from.y, ...to } });
  }

  function cast(id) {
    if (hero.hp <= 0 || recovery) return false;
    const skill = id === 'basic' ? WEAPONS[weapon] : Object.hasOwn(skills, id) && skills[id];
    if (!skill || (hero.cooldowns[id] ?? 0) > time + EPS || hero.fv + EPS < (skill.fv ?? 0)
        || (skill.ammo && !inventory[skill.ammo])) return false;
    hero.fv = Math.max(0, hero.fv - (skill.fv ?? 0));
    if (skill.ammo) inventory[skill.ammo]--;
    hero.cooldowns[id] = time + skill.cooldown;
    resolve(hero, hero.aim, skill, id);
    return true;
  }

  function recover(id) {
    if (!Object.hasOwn(BALANCE.recovery, id) || recovery || hero.hp <= 0 || (id !== 'rest' && !inventory[id])) return false;
    const data = BALANCE.recovery[id];
    recovery = { id, start: time, end: time + data.duration, data };
    if (!data.duration) finishRecovery();
    return true;
  }

  function finishRecovery() {
    const { id, data } = recovery;
    recovery = null;
    if (id !== 'rest') inventory[id]--;
    hero.hp = Math.min(hero.maxHp, hero.hp + (data.hp ?? 0));
    hero.fv = Math.min(hero.maxFv, hero.fv + (data.fv ?? 0));
    if (id === 'repair') hero.durability = hero.maxDurability;
    emit('recover', { actor: hero.id, item: id, at: point(hero) });
  }

  function move(unit, heading, speed, dt) {
    if (!heading || unit.rooted > time) return;
    const previous = point(unit);
    space.move(unit, heading.x * speed * dt, heading.z * speed * dt, units, barriers);
    unit.moving = distance(previous, unit) > EPS;
  }

  function think(unit, dt) {
    if (unit.hp <= 0) return;
    const target = opponents(unit).sort((a, b) => distance(unit, a) - distance(unit, b))[0];
    if (!target) return;
    const range = distance(unit, target);
    const aim = direction(target.x - unit.x, target.z - unit.z);
    if (!aim || range > 8) {
      unit.windup = null;
      return;
    }
    const reach = unit.ranger ? 5.5 : 0.95;
    const visible = space.walls(unit, aim, range, 0, barriers) === Infinity;
    if (unit.windup) {
      if (time < unit.windup.due) return;
      resolve(unit, unit.windup.aim, unit.ranger
        ? { type: 'projectile', range: 7, speed: 12, damage: unit.damage }
        : { type: 'arc', range: reach, angle: 0.65, damage: unit.damage }, 'enemy');
      unit.windup = null;
      unit.ready = time + (unit.ranger ? 1.6 : 1.05);
      return;
    }
    unit.aim = aim;
    if (visible && unit.ranger && range < 2.2) {
      move(unit, { x: -aim.x, z: -aim.z }, unit.speed, dt);
    } else if (visible && range <= reach) {
      if (time >= unit.ready) {
        unit.windup = { due: time + (unit.ranger ? 0.62 : 0.42), aim };
        emit('windup', { actor: unit.id, from: point(unit), to: along(unit, aim, reach) });
      }
    } else if (visible || range < 5) {
      move(unit, aim, unit.speed, dt);
    }
  }

  function updateProjectiles(dt) {
    for (let index = projectiles.length - 1; index >= 0; index--) {
      const shot = projectiles[index];
      const length = Math.min(shot.remaining, shot.skill.speed * dt);
      const { hits, wall } = impacts(shot.owner, shot.position, shot.aim, length, 0.07);
      let landed = false;
      for (const { target } of hits) {
        if (shot.struck.has(target.id)) continue;
        shot.struck.add(target.id);
        const hit = hurt(shot.owner, target, shot.attack);
        if (hit && shot.skill.root && target.hp > 0) target.rooted = time + shot.skill.root;
        if (hit && shot.skill.heal) heal(shot.owner, 4, shot.skill.heal);
        if (!shot.skill.piercing) {
          landed = true;
          break;
        }
      }
      if (landed || wall !== Infinity || shot.remaining <= length) projectiles.splice(index, 1);
      else {
        Object.assign(shot.position, along(shot.position, shot.aim, length));
        shot.remaining -= length;
      }
    }
  }

  const clock = fixedClock(dt => {
    if (hero.hp <= 0) return;
    time += dt;
    if (recovery && recovery.end <= time + EPS) finishRecovery();
    const heading = direction(intent.x ?? 0, intent.z ?? 0);
    hero.aim = direction(intent.aimX, intent.aimZ) ?? hero.aim;
    hero.running = Boolean(heading && intent.sprint && !recovery && hero.stamina + EPS >= dt * BALANCE.sprintCost);
    hero.stamina = Math.max(0, Math.min(hero.maxStamina, hero.stamina
      + dt * (hero.running ? -BALANCE.sprintCost : intent.sprint && heading ? 0 : hero.staminaRegen)));
    hero.hp = Math.min(hero.maxHp, hero.hp + hero.hpRegen * dt);
    hero.fv = Math.min(hero.maxFv, hero.fv + hero.fvRegen * dt);
    for (const unit of units) unit.moving = false;
    move(hero, heading, hero.speed * (recovery ? BALANCE.recoverySpeed : hero.running ? BALANCE.sprint : 1), dt);
    if (intent.attack) cast('basic');
    for (let index = units.length - 1; index > 0; index--) {
      const unit = units[index];
      const burn = unit.burn;
      if (burn?.next <= time && burn.remaining > 0) {
        hurt(burn.owner, unit, { damage: 1, periodic: true });
        burn.remaining--;
        burn.next++;
      }
      if (unit.due <= time) units.splice(index, 1);
      else think(unit, dt);
    }
    for (let index = barriers.length - 1; index >= 0; index--) if (barriers[index].due <= time) barriers.splice(index, 1);
    for (let index = scheduled.length - 1; index >= 0; index--) {
      const next = scheduled[index];
      if (next.due > time) continue;
      if (next.owner.hp > 0) fire(next.owner, next.aim, next.skill, next.attack);
      scheduled.splice(index, 1);
    }
    updateProjectiles(dt);
  });

  return {
    hero, units, projectiles, barriers, bars, inventory, cast, recover,
    get time() { return time; },
    get bar() { return bar; },
    get coins() { return coins; },
    get recovery() { return recovery; },
    setIntent(value) {
      intent = value;
      hero.aim = direction(value.aimX, value.aimZ) ?? hero.aim;
    },
    setBar(index) { if (Number.isInteger(index) && bars[index]) bar = index; },
    assign(index, slot, id) {
      if (!bars[index] || !Number.isInteger(slot) || slot < 0 || slot >= 4 || !Object.hasOwn(skills, id)) return false;
      bars[index][slot] = id;
      return true;
    },
    use(slot) { return cast(bars[bar][slot]); },
    cancelRecovery() { recovery = null; },
    advance: clock.advance,
    suspend: clock.reset,
    save: () => ({ defeated: [...defeated], coins, bars: bars.map(row => [...row]), inventory: { ...inventory } })
  };
}
