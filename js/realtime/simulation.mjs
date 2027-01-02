import { REGION_FOES } from '../data/region-foes.mjs';
import { resolveProtectedDamage } from '../systems/damage-balance.mjs';
import { BALANCE, DEFAULT_BARS, SKILLS, WEAPONS, scaleEnemy, unitStats } from './balance.mjs';
import { createClassCombat } from './class-combat.mjs';
import { fixedClock } from './clock.mjs';
import { enemyPattern } from './enemy.mjs';
import { defaultLoadout, loadoutProfile, validateLoadout } from './loadout.mjs';
import { along, circleImpact, createSpace, direction, distance } from './space.mjs';

const EPS = 1e-7;
const FRONT = { x: 0, z: 1 };
const sameHeight = (a, b) => Math.abs(a.y - b.y) <= BALANCE.hitHeight;

export function createSimulation({ map, spawn, enemies = [], save = {}, attributes, cls = 'arcanista', weapon = 'sword',
  skills = SKILLS, initialBars = DEFAULT_BARS, playerCount = 1, enableLoadout = false, onEvent = () => {} }) {
  const space = createSpace(map);
  const classCombat = createClassCombat(cls);
  const loadoutWarning = enableLoadout && save.loadout ? validateLoadout(save.loadout, cls, attributes, skills) : '';
  let loadout = enableLoadout && (save.loadout && !loadoutWarning ? structuredClone(save.loadout) : defaultLoadout(cls, attributes, skills));
  let gear = loadout ? loadoutProfile(loadout, cls, attributes) : null;
  const baseStats = () => {
    const stats = gear ? { ...gear.stats } : unitStats(attributes);
    if (cls === 'conjurador') stats.maxHp += stats.mastery;
    const armorBonus = cls === 'evocador' ? stats.mastery : 0;
    return {
      ...stats, armor: (gear ? gear.armor : 1) + armorBonus,
      maxDurability: gear ? gear.maxDurability + (gear.maxDurability ? armorBonus : 0) : 5 + armorBonus
    };
  };
  const stats = baseStats();
  const defeated = new Set(save.defeated ?? []);
  const bars = initialBars.map((bar, index) => bar.map((skill, slot) => {
    const assigned = save.bars?.[index]?.[slot];
    const isLearned = id => Object.hasOwn(skills, id) && (!loadout || loadout.learned.includes(id));
    return isLearned(assigned) ? assigned : isLearned(skill) ? skill : loadout?.learned[0] ?? null;
  }));
  const inventory = { potion: 3, bread: 2, water: 2, repair: 2, thrown: 8, ...save.inventory };
  const savedHero = save.hero;
  const armorDurability = { ...save.armorDurability };
  const savedDurability = (loadout ? armorDurability[loadout.armor] : undefined) ?? savedHero?.durability;
  const position = savedHero && space.free(savedHero.x, savedHero.z) ? savedHero : spawn;
  const hero = {
    id: 'hero', team: 'hero', x: position.x, z: position.z, y: space.ground(position), radius: 0.24, aim: FRONT, moving: false,
    ...stats, hp: Math.min(savedHero?.hp ?? stats.maxHp, stats.maxHp),
    fv: Math.min(savedHero?.fv ?? stats.maxFv, stats.maxFv), stamina: stats.maxStamina,
    durability: Math.min(savedDurability ?? stats.maxDurability, stats.maxDurability),
    savedAt: Array(stats.saves).fill(0), cooldowns: {}, meter: 0
  };
  const units = [hero, ...enemies.filter(enemy => enemy.id !== hero.id && !defeated.has(enemy.id)).map((enemy, index) => {
    const base = REGION_FOES[enemy.kind];
    const { hp, damage } = scaleEnemy(base, playerCount);
    return {
      ...enemy, name: base.name, team: 'enemy', y: space.ground(enemy), radius: enemy.kind === 'rat' ? 0.19 : 0.24,
      hp, maxHp: hp, damage, armor: base.armor, durability: base.armorDur,
      pattern: enemyPattern(enemy.kind, base.range > 1), side: index % 2 ? -1 : 1,
      speed: 1 + base.mobility * 0.35, ready: 0, aim: FRONT, cooldowns: {}, savedAt: []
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
  let buffered;
  let sprintBlend = 0;
  let masteryReady = BALANCE.masteryInterval;
  let arcaneReady = 0;
  let blockReady = 0;
  let stagnantUsed = Boolean(save.stagnantUsed);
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
    const armor = target.durability > 0 ? target.armor : 0;
    const guard = target === hero ? classCombat.guard(time) : 0;
    const protection = armor + guard + (guard ? gear?.talent.guard ?? 0 : 0);
    const criticalDamage = attack.critical ? attack.damage + (attack.criticalDamage ?? 0) : 0;
    let damage = resolveProtectedDamage(attack.damage + criticalDamage + (attack.direct ?? 0),
      protection, attack.penetration, attack.direct);
    if (target === hero && gear?.block && damage > 0 && !attack.periodic && time >= blockReady) {
      damage = Math.max(0, damage - gear.block);
      blockReady = time + 1;
    }
    if (armor && !attack.periodic && --target.durability === 0) emit('break', { target: target.id, at: point(target) });
    const oldHp = target.hp;
    target.hp = Math.max(0, target.hp - damage);
    if (target === hero && gear?.stagnant && !stagnantUsed && oldHp >= hero.maxHp / 2 && hero.hp < hero.maxHp / 2) {
      hero.fv = Math.min(hero.maxFv, hero.fv + 2);
      stagnantUsed = true;
    }
    emit('hit', { target: target.id, damage, critical: attack.critical, at: point(target),
      from: point(owner), impactAim: attack.impactAim ?? owner.aim });
    if (owner === hero && !attack.periodic && !attack.classCounted) {
      classCombat.successfulHit(attack.id, attack.critical);
      attack.classCounted = true;
    }
    if (target === hero && !attack.periodic) {
      classCombat.damageTaken();
      const reflect = classCombat.reflect(time);
      if (reflect && distance(owner, target) <= 1.5 && sameHeight(owner, target)) {
        hurt(hero, owner, { damage: reflect, periodic: true });
      }
    }
    if (target === hero && damage > 0) recovery = null;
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
      wall, hits: opponents(owner).filter(target => sameHeight(from, target)).map(target => ({
        target, at: circleImpact(from, aim, range, target, target.radius + radius)
      })).filter(hit => hit.at !== Infinity && hit.at < wall).sort((a, b) => a.at - b.at)
    };
  }

  function fire(owner, aim, skill, attack) {
    projectiles.push({
      id: ++sequence, owner, aim, skill, attack, position: point(owner), remaining: skill.range, struck: new Set()
    });
  }

  function healingTarget(owner, range) {
    return units.filter(unit => unit.team === owner.team && unit.hp > 0 && unit.hp < unit.maxHp
      && sameHeight(owner, unit) && distance(owner, unit) <= range).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
  }

  function nearestEchoTarget(skill) {
    return units.filter(unit => {
      if (unit === hero || unit.hp <= 0 || !unit.pattern || !sameHeight(hero, unit)) return false;
      if ((unit.team === hero.team) !== Boolean(skill.allyEcho)) return false;
      const range = distance(hero, unit);
      if (range > skill.range) return false;
      const aim = direction(unit.x - hero.x, unit.z - hero.z);
      return !aim || space.walls(hero, aim, range, 0, barriers) === Infinity;
    }).sort((a, b) => distance(hero, a) - distance(hero, b))[0];
  }

  function heal(target, hp) {
    if (!target) return;
    const gain = Math.min(target.maxHp - target.hp, hp);
    target.hp += gain;
    emit('heal', { target: target.id, gain, at: point(target) });
  }

  function placement(owner, aim, skill, margin) {
    const to = along(owner, aim, skill.range);
    if (!space.free(to.x, to.z, owner.y, margin) || space.walls(to, aim, 0, margin, barriers) !== Infinity
        || space.walls(owner, aim, skill.range, 0, barriers) !== Infinity
        || units.some(unit => unit.hp > 0 && distance(unit, to) <= unit.radius + margin)) return;
    return { ...to, y: space.ground(to) };
  }

  function resolve(owner, aim, skill, id, target, telegraph) {
    const attack = { id, damage: skill.damage, impactAim: aim, criticalDamage: skill.criticalDamage, penetration: skill.penetration };
    if (owner === hero && skill.damage) {
      const area = skill.type === 'area' || skill.type === 'arc';
      attack.damage += hero.general + classCombat.empowered(time) + (gear?.knifeBonus ?? 0);
      if (id !== 'basic') {
        attack.damage += (area ? hero.area : hero.single) + (gear?.focusDamage ?? 0);
        attack.penetration = hero.penetration;
      }
      if (cls === 'barbaro') attack.direct = hero.mastery;
      if (cls === 'arcanista' && id !== 'basic' && !area && hero.mastery && time >= arcaneReady) {
        attack.direct = hero.mastery;
        arcaneReady = time + BALANCE.masteryInterval;
      }
      if (id === 'acVoid' && gear?.talent.voidEdge) attack.damage += gear.basic.damage;
      if (hero.hp <= hero.maxHp / 2) attack.direct = (attack.direct ?? 0) + (gear?.talent.lowHealthDamage ?? 0);
      if (cls === 'mistico' && (skill.copy || skill.imprint)) {
        attack.direct = hero.mastery + (gear?.talent.echoDamage ?? 0);
      }
    }
    const from = telegraph?.from ?? point(owner);
    const strikeRange = telegraph?.length ?? skill.range;
    let to = along(from, aim, strikeRange ?? 0);
    if (skill.type === 'projectile') {
      fire(owner, aim, skill, attack);
      for (let index = 1; index < (skill.count ?? 1); index++) {
        scheduled.push({ due: time + index * 0.12, owner, aim, skill, attack });
      }
    } else if (skill.imprint) {
      to = point(target);
      hurt(owner, target, attack);
    } else if (skill.type === 'beam') {
      const { wall, hits } = impacts(owner, from, aim, skill.range);
      const hit = hits[0];
      to = along(from, aim, Math.min(wall, hit?.at ?? skill.range));
      if (hit && hurt(owner, hit.target, attack)) {
        if (skill.burn && hit.target.hp > 0) hit.target.burn = { owner, next: time + 1, remaining: skill.burn };
        if (skill.leech) heal(healingTarget(owner, 0), skill.leech);
      }
    } else if (skill.type === 'arc' || skill.type === 'area') {
      const angle = telegraph?.angle ?? skill.angle;
      for (const target of opponents(owner)) {
        if (!sameHeight(from, target)) continue;
        const ray = direction(target.x - from.x, target.z - from.z);
        const range = distance(from, target);
        const reach = telegraph ? strikeRange : strikeRange + target.radius;
        if (range > reach || (ray && space.walls(from, ray, range, 0, barriers) < range)) continue;
        if (skill.type === 'arc' && (!ray || ray.x * aim.x + ray.z * aim.z < Math.cos(angle))) continue;
        const landed = hurt(owner, target, attack);
        if (skill.root && landed) target.rooted = time + skill.root;
        if (skill.force && ray && target.hp > 0) {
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
      heal(target, skill.heal + owner.general + owner.single + (gear?.talent.renewal ?? 0));
    } else if (skill.type === 'restore') {
      if (owner.hp < owner.maxHp) heal(owner, skill.heal);
      owner.fv = Math.min(owner.maxFv, owner.fv + skill.restoreFv);
    } else if (skill.type === 'repair') {
      hero.durability = Math.min(hero.maxDurability, hero.durability + skill.heal);
    } else if (skill.type === 'barrier') {
      to = target;
      barriers.push({ ...to, id: ++sequence, halfW: 0.32, halfD: 0.32, angle: 0, due: time + skill.duration });
    } else if (skill.type === 'summon') {
      to = target;
      const bonus = classCombat.summonBonus() + (cls === 'conjurador' ? hero.mastery : 0) + (gear?.talent.summonBonus ?? 0);
      units.push({
        ...to, id: `summon-${++sequence}`, team: owner.team, summoned: true,
        name: skill.summon, model: skill.model, hp: 4 + bonus, maxHp: 4 + bonus, radius: 0.2,
        speed: skill.turret ? 0 : 2, aim, armor: skill.armor ?? 0, durability: skill.armor ? 3 : 0,
        pattern: skill.turret ? { type: 'projectile', range: 6, speed: 16, windup: 0.35, cooldown: 1.2 }
          : enemyPattern(undefined, false),
        damage: 1 + bonus, ready: time + 0.5, savedAt: [], due: time + skill.duration
      });
    }
    emit('cast', { actor: owner.id, skill: id, type: skill.type, from, to: { y: from.y, ...to } });
  }

  function cast(id) {
    if (hero.hp <= 0 || recovery) return false;
    const definition = id === 'basic' ? gear?.basic ?? WEAPONS[weapon]
      : Object.hasOwn(skills, id) && (!loadout || loadout.learned.includes(id)) && skills[id];
    let skill = definition && classCombat.prepare(definition);
    if (skill && id !== 'basic' && gear?.abilityRange && ['projectile', 'beam'].includes(skill.type)) {
      skill = { ...skill, range: skill.range + gear.abilityRange };
    }
    if (!skill || (hero.cooldowns[id] ?? 0) > time + EPS || hero.fv + EPS < (skill.fv ?? 0)
        || (skill.ammo && !inventory[skill.ammo])) return false;
    let target;
    if (skill.type === 'heal') {
      target = healingTarget(hero, skill.range);
      if (!target) return false;
    } else if (skill.type === 'barrier' || skill.type === 'summon') {
      target = placement(hero, hero.aim, skill, skill.type === 'barrier' ? 0.34 : 0.25);
      if (!target || (skill.type === 'barrier' && skill.range <= 0.65)) return false;
    } else if (skill.type === 'repair' && hero.durability === hero.maxDurability) {
      return false;
    } else if (skill.type === 'restore' && hero.hp === hero.maxHp && hero.fv === hero.maxFv) {
      return false;
    } else if (skill.imprint || skill.allyEcho) {
      target = nearestEchoTarget(skill);
      if (!target) return false;
      classCombat.imprint(target);
    }
    hero.fv = Math.max(0, hero.fv - (skill.fv ?? 0));
    if (skill.ammo) inventory[skill.ammo]--;
    const overdrive = cls === 'encantador' && id === 'basic' && skill.type === 'arc' ? hero.mastery : 0;
    hero.cooldowns[id] = time + skill.cooldown / (1 + overdrive / 3);
    classCombat.cast(skill, time);
    const aim = skill.imprint && direction(target.x - hero.x, target.z - hero.z);
    resolve(hero, aim || hero.aim, skill, id, target);
    return true;
  }

  function requestCast(id) {
    if (hero.hp <= 0 || (id !== 'basic' && (!Object.hasOwn(skills, id) || (loadout && !loadout.learned.includes(id))))) return;
    buffered = undefined;
    if (cast(id)) return;
    const available = Math.max(hero.cooldowns[id] ?? time, recovery?.end ?? time);
    if (available > time && available <= time + BALANCE.inputBuffer + EPS) {
      buffered = { id, expires: time + BALANCE.inputBuffer };
    }
  }

  function equip(next) {
    if (!loadout || hero.hp <= 0) return 'El equipo no está disponible.';
    const problem = validateLoadout(next, cls, attributes, skills);
    if (problem) return problem;
    const previousArmor = loadout.armor;
    armorDurability[previousArmor] = hero.durability;
    loadout = structuredClone(next);
    gear = loadoutProfile(loadout, cls, attributes);
    Object.assign(hero, baseStats());
    hero.hp = Math.min(hero.hp, hero.maxHp);
    hero.fv = Math.min(hero.fv, hero.maxFv);
    hero.stamina = Math.min(hero.stamina, hero.maxStamina);
    hero.durability = Math.min(armorDurability[loadout.armor] ?? hero.maxDurability, hero.maxDurability);
    if (previousArmor !== loadout.armor && recovery?.id === 'repair') recovery = null;
    hero.savedAt = Array.from({ length: hero.saves }, (_, index) => hero.savedAt[index] ?? time + BALANCE.saveCooldown);
    for (const row of bars) {
      row.forEach((id, index) => {
        if (!loadout.learned.includes(id)) row[index] = loadout.learned[0] ?? null;
      });
    }
    buffered = undefined;
    return '';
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
    if (data.hp && hero.hp < hero.maxHp) heal(hero, data.hp);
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
    if (unit.hp <= 0) {
      unit.windup = null;
      return;
    }
    const pattern = unit.pattern ?? enemyPattern(unit.kind, false);
    if (unit.windup) {
      const windup = unit.windup;
      if (unit.rooted > time || distance(unit, windup.from) > 0.05) {
        unit.windup = null;
        unit.ready = time + pattern.cooldown;
        return;
      }
      if (time + EPS < windup.due) return;
      const telegraph = windup.type === 'arc' ? windup : undefined;
      resolve(unit, windup.aim, { ...pattern, damage: unit.damage }, 'enemy', undefined, telegraph);
      unit.windup = null;
      unit.ready = time + pattern.cooldown;
      return;
    }
    const target = opponents(unit).sort((a, b) => distance(unit, a) - distance(unit, b))[0];
    if (!target) return;
    const range = distance(unit, target);
    const aim = direction(target.x - unit.x, target.z - unit.z);
    if (!aim || range > 8) return;
    const reach = pattern.reach ?? pattern.range;
    const visible = sameHeight(unit, target) && space.walls(unit, aim, range, 0, barriers) === Infinity;
    unit.aim = aim;
    if (visible && pattern.retreat && range < pattern.retreat) {
      move(unit, { x: -aim.x, z: -aim.z }, unit.speed, dt);
    } else if (visible && range <= reach && time >= unit.ready && !(unit.rooted > time)) {
      const from = point(unit);
      const length = Math.min(pattern.range, space.walls(unit, aim, pattern.range, 0, barriers));
      unit.windup = { due: time + pattern.windup, start: time, aim, from, length, type: pattern.type, angle: pattern.angle };
      emit('windup', { actor: unit.id, ...unit.windup, to: { ...along(unit, aim, length), y: from.y } });
    } else if (visible && pattern.flank && range <= 3) {
      const forward = range > reach ? 0.65 : 0;
      const side = unit.side ?? 1;
      move(unit, direction(aim.x * forward - aim.z * side, aim.z * forward + aim.x * side), unit.speed, dt);
      if (!unit.moving) move(unit, aim, unit.speed, dt);
    } else if (visible && range <= reach) {
      return;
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
        if (hit && shot.skill.heal) heal(healingTarget(shot.owner, 4), shot.skill.heal
          + (shot.owner.general ?? 0) + (shot.owner.single ?? 0));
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
    if (cls === 'aruspice' && hero.mastery && time + EPS >= masteryReady) {
      masteryReady += BALANCE.masteryInterval;
      for (let point = 0; point < hero.mastery; point++) heal(healingTarget(hero, 4), 1);
    }
    for (const unit of units) unit.moving = false;
    const ramp = dt / BALANCE.sprintRamp;
    sprintBlend = hero.running ? Math.min(1, sprintBlend + ramp) : Math.max(0, sprintBlend - ramp);
    const speed = hero.speed * (1 + classCombat.speed(time));
    move(hero, heading, speed * (recovery ? BALANCE.recoverySpeed : 1 + sprintBlend * (BALANCE.sprint - 1)), dt);
    if (buffered && time > buffered.expires + EPS) buffered = undefined;
    if (buffered && cast(buffered.id)) buffered = undefined;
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
    get classResource() { return classCombat.resource(); },
    get loadout() { return loadout ? structuredClone(loadout) : null; },
    loadoutWarning, equip,
    setIntent(value) {
      intent = value;
      hero.aim = direction(value.aimX, value.aimZ) ?? hero.aim;
    },
    setBar(index) { if (Number.isInteger(index) && bars[index]) bar = index; },
    assign(index, slot, id) {
      if (!bars[index] || !Number.isInteger(slot) || slot < 0 || slot >= 4 || !Object.hasOwn(skills, id)
          || (loadout && !loadout.learned.includes(id))) return false;
      bars[index][slot] = id;
      return true;
    },
    use(slot) { return cast(bars[bar][slot]); },
    request(slot) { requestCast(slot === -1 ? 'basic' : bars[bar][slot]); },
    cancelRecovery() { recovery = null; },
    advance: clock.advance,
    suspend() {
      buffered = undefined;
      intent = {};
      sprintBlend = 0;
      clock.reset();
    },
    save: () => ({
      defeated: [...defeated], coins, bars: bars.map(row => [...row]), inventory: { ...inventory },
      ...(loadout ? { loadout: structuredClone(loadout), stagnantUsed,
        armorDurability: { ...armorDurability, [loadout.armor]: hero.durability } } : {}),
      hero: { x: hero.x, z: hero.z, hp: hero.hp, fv: hero.fv, durability: hero.durability }
    })
  };
}
