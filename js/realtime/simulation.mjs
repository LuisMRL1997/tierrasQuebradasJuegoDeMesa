import { REGION_FOES } from '../data/region-foes.mjs';
import { resolveProtectedDamage } from '../systems/damage-balance.mjs';
import { BALANCE, DEFAULT_BARS, SKILLS, WEAPONS, scaleEnemy, unitStats } from './balance.mjs';
import { createClassCombat } from './class-combat.mjs';
import { fixedClock } from './clock.mjs';
import { enemyPattern, regionTechnique } from './enemy.mjs';
import { createEffects } from './effects-engine.mjs';
import { defaultLoadout, loadoutProfile, validateLoadout } from './loadout.mjs';
import { along, circleImpact, createSpace, direction, distance } from './space.mjs';
import { applyImpactStatus, canAct, canMove, periodic, preferTarget, speedMultiplier, tickPeriodic, tickStatus } from './status.mjs';
import { COMBAT_COOLDOWN, RAT_PRINCE_SUMMON_COOLDOWN, turns } from './timing.mjs';
import { THROW_ACTIONS } from './throwables.mjs';

const EPS = 1e-7;
const FRONT = { x: 0, z: 1 };
const sameHeight = (a, b) => Math.abs(a.y - b.y) <= BALANCE.hitHeight;

export function createSimulation({ map, spawn, enemies = [], save = {}, attributes, cls = 'arcanista', weapon = 'sword',
  skills = SKILLS, initialBars = DEFAULT_BARS, playerCount = 1, enableLoadout = false, initialEquipment, ownsEquipment,
  onEvent = () => {} }) {
  const space = createSpace(map);
  const combat = save.combat ?? {};
  const classCombat = createClassCombat(cls, combat.classCombat);
  const loadoutWarning = enableLoadout && save.loadout ? validateLoadout(save.loadout, cls, attributes, skills) : '';
  let loadout = enableLoadout && (save.loadout && !loadoutWarning ? structuredClone(save.loadout)
    : { ...defaultLoadout(cls, attributes, skills), ...initialEquipment });
  let gear = loadout ? loadoutProfile(loadout, cls, attributes) : null;
  const baseStats = () => {
    const stats = gear ? { ...gear.stats } : unitStats(attributes);
    if (cls === 'conjurador') stats.maxHp += stats.mastery;
    const armorBonus = cls === 'evocador' ? stats.mastery : 0;
    return {
      ...stats, armor: (gear ? gear.armor : 1) + armorBonus, accessoryArmor: gear?.accessoryArmor ?? 0,
      maxDurability: gear ? gear.maxDurability + (gear.maxDurability ? armorBonus : 0) : 5 + armorBonus
    };
  };
  const stats = baseStats();
  const defeated = new Set(save.defeated ?? []);
  const learned = id => Object.hasOwn(THROW_ACTIONS, id) || (Object.hasOwn(skills, id) && (!loadout || loadout.learned.includes(id)));
  const bars = initialBars.map((bar, index) => bar.map((skill, slot) => {
    const assigned = save.bars?.[index]?.[slot];
    return learned(assigned) ? assigned : learned(skill) ? skill : loadout?.learned[0] ?? null;
  }));
  const inventory = { potion: 3, bread: 2, water: 2, repair: 2, knife: 0, shuriken: 0, disc: 0, tomahawk: 0, ...save.inventory };
  const savedHero = save.hero;
  const armorDurability = { ...save.armorDurability };
  const savedDurability = (loadout ? armorDurability[loadout.armor] : undefined) ?? savedHero?.durability;
  const position = savedHero && space.free(savedHero.x, savedHero.z) ? savedHero : spawn;
  const timeAtLoad = combat.time ?? 0;
  const conditionKeys = ['rooted', 'stunned', 'silenced', 'disarmed', 'slowed', 'dazed',
    'tauntUntil', 'tauntedBy', 'burn', 'venom', 'bleed', 'renewal', 'repairBot'];
  const conditions = unit => Object.fromEntries(conditionKeys.filter(key => unit?.[key] !== undefined)
    .map(key => [key, structuredClone(unit[key])]));
  const hero = {
    id: 'hero', team: 'hero', x: position.x, z: position.z, y: space.ground(position), radius: 0.24, aim: FRONT, moving: false,
    ...stats, hp: Math.min(savedHero?.hp ?? stats.maxHp, stats.maxHp),
    fv: Math.min(savedHero?.fv ?? stats.maxFv, stats.maxFv),
    stamina: Math.min(combat.stamina ?? stats.maxStamina, stats.maxStamina),
    durability: Math.min(savedDurability ?? stats.maxDurability, stats.maxDurability),
    savedAt: Array.from({ length: stats.saves }, (_, index) => combat.savedAt?.[index] ?? 0),
    cooldowns: { ...combat.cooldowns }, meter: combat.meter ?? 0, ...conditions(combat.heroStatus)
  };
  function makeEnemy(enemy, index) {
    const base = REGION_FOES[enemy.kind];
    const { foe } = enemy;
    const princePack = enemy.kind === 'ratPrince' || enemy.encounter === 'principe-rata' || enemy.summoner?.kind === 'ratPrince';
    const { hp, damage } = princePack ? { hp: base.hp, damage: base.dmg }
      : scaleEnemy(foe ? { hp: foe.hp, dmg: foe.dmg } : base, playerCount);
    const previous = combat.enemies?.[enemy.id];
    const spot = previous && space.free(previous.x, previous.z) ? previous : enemy;
    const wounded = previous?.hp !== undefined && (previous.maxHp === undefined || previous.hp < previous.maxHp);
    return {
      ...enemy, x: spot.x, z: spot.z, name: foe?.name ?? base.name, team: 'enemy', y: space.ground(spot),
      radius: enemy.kind === 'rat' ? 0.19 : 0.24,
      hp: wounded ? Math.min(previous.hp, hp) : hp, maxHp: hp, damage, armor: foe?.armor ?? base.armor,
      durability: Math.min(previous?.durability ?? Infinity, foe?.armorDur ?? base.armorDur),
      pattern: enemyPattern(enemy.kind, base.range > 1), side: index % 2 ? -1 : 1,
      speed: 1 + base.mobility * 0.35, ready: previous?.ready ?? 0, aim: FRONT,
      cooldowns: { ...previous?.cooldowns }, savedAt: [], home: { x: enemy.x, z: enemy.z },
      nextSummon: previous?.nextSummon, ...conditions(previous)
    };
  }
  const units = [hero, ...enemies.filter(enemy => enemy.id !== hero.id && !defeated.has(enemy.id)).map(makeEnemy)];
  const projectiles = [];
  const scheduled = [];
  const barriers = [];
  const grenades = structuredClone(combat.grenades ?? []);
  let intent = {};
  let time = timeAtLoad;
  let coins = save.coins ?? 0;
  let bar = 0;
  let sequence = 0;
  let recovery = null;
  let buffered;
  let sprintBlend = 0;
  let masteryReady = combat.masteryReady ?? time + BALANCE.masteryInterval;
  let arcaneReady = combat.arcaneReady ?? 0;
  let blockReady = combat.blockReady ?? 0;
  let combatUntil = combat.combatUntil ?? 0;
  const inCombat = () => time < combatUntil;
  const effects = createEffects(combat.effects ?? (save.stagnantUsed ? { stagnant: time + COMBAT_COOLDOWN } : {}));
  const trigger = (event, context) => effects.dispatch(event, time, gear?.effects ?? [], context);
  const emit = (kind, detail) => onEvent({ kind, ...detail });
  const opponents = actor => units.filter(unit => unit.team !== actor.team && unit.hp > 0);
  const point = ({ x, y, z }) => ({ x, y, z });
  const engaged = new Set(combat.engaged);
  const engage = enemy => {
    if (enemy.team !== 'enemy' || enemy.summoned) return;
    combatUntil = time + 4;
    const id = enemy.encounter ?? enemy.id;
    if (engaged.has(id)) return;
    engaged.add(id);
    trigger('onCombatStart', { summon: summonEquipmentAlly });
  };

  function callBurrowRat(prince, aim) {
    prince.nextSummon ??= time + RAT_PRINCE_SUMMON_COOLDOWN;
    if (prince.nextSummon > time + EPS) return;
    for (const heading of [{ x: -aim.z, z: aim.x }, { x: aim.z, z: -aim.x }, { x: -aim.x, z: -aim.z }, aim]) {
      const spot = placement(prince, heading, { range: 0.8 }, 0.19);
      if (!spot) continue;
      units.push(makeEnemy({ ...spot, id: `rat-summon-${++sequence}`, kind: 'rat', model: 'rata_parda',
        summoner: prince, summoned: true }, units.length));
      prince.nextSummon = time + RAT_PRINCE_SUMMON_COOLDOWN;
      return;
    }
  }

  function summonEquipmentAlly(kind) {
    const model = kind === 'rat' ? 'rata_parda' : 'serpiente_verde';
    if (units.some(unit => unit.team === 'hero' && unit.equipmentSummon && unit.kind === kind && unit.hp > 0)) return false;
    for (const aim of [hero.aim, { x: -hero.aim.z, z: hero.aim.x }, { x: hero.aim.z, z: -hero.aim.x }]) {
      const spot = placement(hero, aim, { range: 0.8 }, 0.2);
      if (!spot) continue;
      const base = REGION_FOES[kind];
      units.push({ ...makeEnemy({ ...spot, id: `gear-summon-${++sequence}`, model, kind }, units.length),
        name: kind === 'rat' ? 'Rata aliada' : 'Serpiente aliada', team: 'hero', hp: base.hp, maxHp: base.hp,
        damage: base.dmg, armor: 0, durability: 0, equipmentSummon: true, summoned: true, due: time + COMBAT_COOLDOWN });
      return true;
    }
    return false;
  }

  function wearArmor(target, amount) {
    if (!target.armor || !target.durability) return false;
    target.durability = Math.max(0, target.durability - amount);
    if (target.durability === 0) {
      emit('break', { target: target.id, at: point(target) });
      trigger('onArmorBreak', { target });
    }
    return true;
  }

  function hurt(owner, target, attack) {
    if (target.hp <= 0 || !attack.damage) return false;
    if (owner === hero) engage(target);
    if (target === hero && owner.team === 'enemy') combatUntil = time + 4;
    const saveSlot = target.savedAt.findIndex(ready => ready <= time);
    if (saveSlot >= 0) {
      target.savedAt[saveSlot] = time + BALANCE.saveCooldown;
      emit('dodge', { target: target.id, at: point(target) });
      return false;
    }
    if (!attack.counted && owner === hero && !attack.periodic) {
      owner.meter += owner.crit;
      trigger('onCritProgress', { advanceCrit: amount => {
        owner.meter += amount * owner.crit;
        return true;
      } });
      attack.critical = owner.meter + EPS >= 1;
      if (attack.critical) owner.meter = Math.max(0, owner.meter - 1);
      attack.counted = true;
    }
    const armor = target.durability > 0 ? target.armor : 0;
    const guard = target === hero ? classCombat.guard(time) : 0;
    const protection = armor + (target.accessoryArmor ?? 0) + guard + (guard ? gear?.talent.guard ?? 0 : 0);
    const criticalDamage = attack.critical ? attack.damage + (attack.criticalDamage ?? 0) : 0;
    let damage = attack.raw ? attack.damage : resolveProtectedDamage(attack.damage + criticalDamage + (attack.direct ?? 0),
      protection, attack.penetration, attack.direct);
    if (target === hero && gear?.block && damage > 0 && !attack.periodic && time >= blockReady) {
      damage = Math.max(0, damage - gear.block);
      blockReady = time + 1;
    }
    if (!attack.periodic) wearArmor(target, 1);
    const oldHp = target.hp;
    target.hp = Math.max(0, target.hp - damage);
    const impact = { hpDamage: oldHp - target.hp };
    if (target === hero && damage > 0) {
      trigger('onDamaged', { owner, target, damage });
      trigger('onHealthThreshold', { target, previous: oldHp });
    }
    emit('hit', { actor: owner.id, target: target.id, damage, critical: attack.critical, at: point(target),
      from: point(owner), impactAim: attack.impactAim ?? owner.aim });
    if (owner === hero && !attack.periodic && !attack.classCounted) {
      classCombat.successfulHit(attack.id, attack.critical);
      attack.classCounted = true;
    }
    if (owner === hero && !attack.periodic) {
      if (attack.critical) trigger('onCrit', { target, damage });
      trigger('onHit', {
        target, damage, time,
        wear: power => wearArmor(target, power),
        drain: power => {
          if (!target.hp) return false;
          const hp = target.hp;
          hurt(owner, target, { damage: Math.min(power, hp), periodic: true, raw: true });
          heal(owner, hp - target.hp);
          return true;
        },
        bleed: power => {
          if (!target.hp || (target.armor && target.durability)) return false;
          periodic(target, 'bleed', owner, power, time, 2);
          return true;
        }
      });
      if (oldHp > damage && !target.hp) return impact;
    }
    if (owner.kind === 'serpent' && !attack.periodic && target.hp && target.armor > 0 && !target.durability && !target.venom) {
      periodic(target, 'venom', owner, 1, time, 3);
    }
    if (target === hero && !attack.periodic) {
      classCombat.damageTaken();
      const reflect = classCombat.reflect(time);
      if (reflect && distance(owner, target) <= 1.5 && sameHeight(owner, target)) {
        hurt(hero, owner, { damage: reflect, periodic: true });
      }
    }
    if (target === hero && damage > 0) recovery = null;
    if (target.hp !== 0) return impact;
    if (target !== hero && !target.summoned && !defeated.has(target.id)) {
      defeated.add(target.id);
      if (owner.team === 'hero') trigger('onKill', { target });
      const last = !target.encounter || !units.some(unit => unit.encounter === target.encounter && unit.hp > 0 && !unit.summoned);
      if (last) {
        const gain = target.encounterReward?.coins ?? target.reward ?? 2;
        coins += gain;
        emit('reward', { target: target.id, coins: gain, encounter: target.encounter, reward: target.encounterReward });
      }
    }
    emit('death', { target: target.id, at: point(target) });
    return impact;
  }

  function impacts(owner, from, aim, range, radius = 0) {
    const wall = space.shotWall(from, aim, range, radius, barriers);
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
      return !aim || space.shotWall(hero, aim, range, 0, barriers) === Infinity;
    }).sort((a, b) => distance(hero, a) - distance(hero, b))[0];
  }

  function heal(target, hp) {
    if (!target) return;
    const gain = Math.min(target.maxHp - target.hp, hp + (target.renewal ? 1 : 0));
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

  function impactStatus(target, owner, skill, impact) {
    if (skill.technique && (!impact?.hpDamage || target.hp <= 0)) return;
    if (skill.wear) wearArmor(target, 1);
    if (skill.bleed && target.hp > 0) periodic(target, 'bleed', owner, 1, time, 2);
    applyImpactStatus(target, owner, skill, time);
  }

  function resolve(owner, aim, skill, id, target, telegraph) {
    const attack = { id, damage: skill.damage, impactAim: aim, criticalDamage: skill.criticalDamage, penetration: skill.penetration };
    if (owner.dazed && attack.damage) {
      attack.damage = Math.max(0, attack.damage - owner.dazed);
      delete owner.dazed;
    }
    if (owner === hero && skill.damage) {
      const area = ['area', 'arc', 'grenade'].includes(skill.type);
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
    } else if (skill.type === 'grenade') {
      to = target;
      grenades.push({ ...to, due: time + skill.delay, radius: skill.radius, damage: attack.damage });
    } else if (skill.type === 'beam') {
      const { wall, hits } = impacts(owner, from, aim, skill.range);
      const hit = hits[0];
      to = along(from, aim, Math.min(wall, hit?.at ?? skill.range));
      const landed = hit && hurt(owner, hit.target, attack);
      if (landed) {
        impactStatus(hit.target, owner, skill, landed);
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
        if (landed) impactStatus(target, owner, skill, landed);
        if (skill.force && ray && target.hp > 0) {
          const sign = Math.sign(skill.force);
          space.dash(target, { x: ray.x * sign, z: ray.z * sign }, Math.abs(skill.force), units, barriers);
        }
      }
    } else if (skill.type === 'dash') {
      const dragged = skill.drag && canMove(owner, time)
        ? impacts(owner, from, aim, skill.range, owner.radius).hits.map(hit => hit.target) : [];
      if (canMove(owner, time)) space.dash(owner, aim, skill.range, units.filter(unit => !dragged.includes(unit)), barriers);
      to = point(owner);
      if (skill.drag) {
        const traveled = distance(from, to);
        const hits = traveled > EPS ? impacts(owner, from, aim, traveled, owner.radius).hits : [];
        for (const { target: enemy } of hits) {
          space.dash(enemy, aim, Math.min(traveled, Math.max(0, distance(enemy, to) - owner.radius - enemy.radius)), units, barriers);
          hurt(owner, enemy, attack);
        }
      } else if (skill.damage) {
        const { hits } = impacts(owner, to, aim, 0.5);
        if (hits[0]) hurt(owner, hits[0].target, attack);
      }
    } else if (skill.type === 'heal') {
      const amount = skill.heal + owner.general + owner.single + (gear?.talent.renewal ?? 0);
      if (skill.renewal) periodic(target, 'renewal', owner, amount, time, skill.renewal, turns(1) / 2);
      else heal(target, amount);
    } else if (skill.type === 'restore') {
      if (owner.hp < owner.maxHp) heal(owner, skill.heal);
      owner.fv = Math.min(owner.maxFv, owner.fv + skill.restoreFv);
    } else if (skill.type === 'repair') {
      periodic(target, 'repairBot', owner, skill.heal, time, skill.duration);
      to = point(target);
    } else if (skill.type === 'boost' && skill.taunt) {
      for (const enemy of opponents(owner)) {
        if (sameHeight(owner, enemy) && distance(owner, enemy) <= skill.range) impactStatus(enemy, owner, skill);
      }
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
      : learned(id) && (THROW_ACTIONS[id] ?? skills[id]);
    let skill = definition && classCombat.prepare(definition, time);
    if (!canAct(hero, time, { magic: id !== 'basic' && (skill?.magic ?? !['barbaro', 'encantador'].includes(cls)),
      weapon: id === 'basic' || skill?.weapon })) return false;
    if (skill && id !== 'basic' && gear?.abilityRange && ['projectile', 'beam'].includes(skill.type)) {
      skill = { ...skill, range: skill.range + gear.abilityRange };
    }
    if (!skill || (hero.cooldowns[id] ?? 0) > time + EPS || (skill.ammo && !inventory[skill.ammo])) return false;
    if (skill.thrownBonus !== undefined) {
      skill = { ...skill, damage: (gear?.basic.damage ?? skill.damage) + skill.thrownBonus };
    }
    if (hero.fv + EPS < (skill.fv ?? 0)) {
      emit('lowWill', { actor: hero.id });
      return false;
    }
    let target;
    if (skill.type === 'heal') {
      target = healingTarget(hero, skill.range);
      if (!target) return false;
    } else if (skill.type === 'barrier' || skill.type === 'summon') {
      target = placement(hero, hero.aim, skill, skill.type === 'barrier' ? 0.34 : 0.25);
      if (!target || (skill.type === 'barrier' && skill.range <= 0.65)) return false;
    } else if (skill.type === 'grenade') {
      const range = Number.isFinite(intent.aimDistance) ? Math.max(0, Math.min(intent.aimDistance, skill.range)) : skill.range;
      const wall = space.shotWall(hero, hero.aim, range, 0, barriers);
      const to = along(hero, hero.aim, Math.max(0, Math.min(wall - 0.04, range)));
      target = { ...to, y: space.ground(to) };
    } else if (skill.type === 'repair') {
      target = hero.maxDurability && !hero.repairBot && hero;
      if (!target) return false;
    } else if (skill.type === 'restore' && hero.hp === hero.maxHp && hero.fv === hero.maxFv) {
      return false;
    } else if (skill.imprint || skill.allyEcho) {
      target = nearestEchoTarget(skill);
      if (!target) return false;
      classCombat.imprint(target, skill.allyEcho ? time + turns(1) : undefined);
    }
    hero.fv = Math.max(0, hero.fv - (skill.fv ?? 0));
    if (skill.ammo) inventory[skill.ammo]--;
    const overdrive = cls === 'encantador' && id === 'basic' && skill.type === 'arc' ? hero.mastery : 0;
    hero.cooldowns[id] = time + skill.cooldown / (1 + overdrive / 3);
    classCombat.cast(skill, time, id);
    if (id !== 'basic' && opponents(hero).some(enemy => sameHeight(hero, enemy) && distance(hero, enemy) <= 8)) {
      trigger('onSkillUse', { summon: summonEquipmentAlly });
    }
    const aim = skill.imprint && direction(target.x - hero.x, target.z - hero.z);
    resolve(hero, aim || hero.aim, skill, id, target);
    return true;
  }

  function requestCast(id) {
    if (hero.hp <= 0 || (id !== 'basic' && !learned(id))) return;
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
    if (ownsEquipment && !ownsEquipment(next)) return 'Solo puedes equipar objetos que posees.';
    if (ownsEquipment && inCombat() && JSON.stringify(loadout) !== JSON.stringify(next)) {
      return 'No puedes cambiar el equipo ni las técnicas durante el combate.';
    }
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
        if (!learned(id)) row[index] = loadout.learned[0] ?? null;
      });
    }
    buffered = undefined;
    return '';
  }

  function recover(id) {
    if (!Object.hasOwn(BALANCE.recovery, id) || recovery || hero.hp <= 0 || (id !== 'rest' && !inventory[id])) return false;
    if (id === 'rest') classCombat.breakLink();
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
    if (!heading || !canMove(unit, time)) return;
    speed *= speedMultiplier(unit, time);
    const previous = point(unit);
    space.move(unit, heading.x * speed * dt, heading.z * speed * dt, units, barriers);
    unit.moving = distance(previous, unit) > EPS;
  }

  function think(unit, dt) {
    if (unit.summoner?.hp <= 0) unit.hp = 0;
    if (unit.hp <= 0) {
      unit.windup = null;
      return;
    }
    const pattern = unit.pattern ?? enemyPattern(unit.kind, false);
    const allowed = canAct(unit, time, { weapon: !unit.summoned && !['rat', 'serpent', 'ratPrince', 'sewerCrocodile'].includes(unit.kind),
      magic: pattern.magic });
    if (unit.windup) {
      const windup = unit.windup;
      if (!allowed || distance(unit, windup.from) > 0.05) {
        unit.windup = null;
        unit.ready = time + pattern.cooldown;
        return;
      }
      if (time + EPS < windup.due) return;
      const telegraph = windup.type === 'arc' ? windup : undefined;
      const skill = windup.skill;
      resolve(unit, windup.aim, skill, 'enemy', undefined, telegraph);
      if (skill.technique) unit.cooldowns[skill.technique] = time + skill.recharge;
      if (skill.selfHeal) heal(unit, Math.ceil(unit.maxHp / 4));
      unit.windup = null;
      unit.ready = time + pattern.cooldown;
      return;
    }
    const targets = opponents(unit);
    const target = preferTarget(unit, targets, time) || targets.sort((a, b) => distance(unit, a) - distance(unit, b))[0];
    if (!target) return;
    const range = distance(unit, target);
    if (unit.foe && unit.kind === 'sewerCrocodile' && distance(unit.home, target) > 4) {
      move(unit, direction(unit.home.x - unit.x, unit.home.z - unit.z), unit.speed, dt);
      return;
    }
    const aim = direction(target.x - unit.x, target.z - unit.z);
    if (!aim || range > 8) return;
    const reach = pattern.reach ?? pattern.range;
    const raycast = pattern.type === 'projectile' ? space.shotWall : space.walls;
    const visible = sameHeight(unit, target) && raycast(unit, aim, range, 0, barriers) === Infinity;
    unit.aim = aim;
    if (visible && unit.team === 'enemy' && target.team === 'hero' && range <= reach) engage(unit);
    if (unit.kind === 'ratPrince' && visible && allowed && (range <= reach || unit.nextSummon !== undefined)) {
      callBurrowRat(unit, aim);
    }
    const technique = unit.foe && allowed && visible && time >= unit.ready && regionTechnique(unit, time, range);
    if (!technique && visible && pattern.retreat && range < pattern.retreat && canMove(unit, time)) {
      move(unit, { x: -aim.x, z: -aim.z }, unit.speed, dt);
    } else if (allowed && visible && range <= reach && time >= unit.ready) {
      const from = point(unit);
      const skill = technique || { ...pattern, damage: unit.damage };
      const wall = skill.type === 'projectile' ? space.shotWall : space.walls;
      const length = Math.min(skill.range, wall(unit, aim, skill.range, 0, barriers));
      unit.windup = { due: time + skill.windup, start: time, aim, from, length, type: skill.type, angle: skill.angle };
      emit('windup', { actor: unit.id, ...unit.windup, technique: skill.name, to: { ...along(unit, aim, length), y: from.y } });
      unit.windup.skill = skill;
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
        if (hit) impactStatus(target, shot.owner, shot.skill, hit);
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
    trigger('onInterval', { hero, time, inventory, inCombat: inCombat() });
    if (recovery && recovery.end <= time + EPS) finishRecovery();
    const heading = direction(intent.x ?? 0, intent.z ?? 0);
    hero.aim = direction(intent.aimX, intent.aimZ) ?? hero.aim;
    hero.running = Boolean(heading && canMove(hero, time) && intent.sprint && !recovery && hero.stamina + EPS >= dt * BALANCE.sprintCost);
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
    const tickDamage = (id, target, damage) => hurt(units.find(unit => unit.id === id) ?? target,
      target, { damage, periodic: true, raw: true });
    tickStatus(hero, time, tickDamage);
    tickPeriodic(hero, 'renewal', time, (_, target, power) => heal(target, power));
    tickPeriodic(hero, 'repairBot', time, (_, target, power) => {
      target.durability = Math.min(target.maxDurability, target.durability + power);
      emit('recover', { actor: target.id, item: 'enRepair', at: point(target) });
    });
    for (let index = units.length - 1; index > 0; index--) {
      const unit = units[index];
      tickStatus(unit, time, tickDamage);
      tickPeriodic(unit, 'renewal', time, (_, target, power) => heal(target, power));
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
    for (let index = grenades.length - 1; index >= 0; index--) {
      const grenade = grenades[index];
      if (grenade.due > time + EPS) continue;
      grenades.splice(index, 1);
      const attack = { id: 'enGrenade', damage: grenade.damage };
      for (const enemy of opponents(hero)) {
        const range = distance(grenade, enemy);
        const aim = direction(enemy.x - grenade.x, enemy.z - grenade.z);
        if (sameHeight(grenade, enemy) && range <= grenade.radius + enemy.radius
            && (!aim || space.shotWall(grenade, aim, range, 0, barriers) === Infinity)) {
          hurt(hero, enemy, attack);
        }
      }
      emit('cast', { actor: hero.id, skill: 'enGrenade', type: 'area', from: grenade, to: grenade });
    }
  });

  return {
    hero, units, projectiles, barriers, bars, inventory, cast, recover,
    get time() { return time; },
    get bar() { return bar; },
    get coins() { return coins; },
    changeCoins(amount) {
      if (!Number.isSafeInteger(amount) || coins + amount < 0) return false;
      coins += amount;
      return true;
    },
    get recovery() { return recovery; },
    get inCombat() { return inCombat(); },
    get classResource() { return classCombat.resource(); },
    get loadout() { return loadout ? structuredClone(loadout) : null; },
    loadoutWarning, equip,
    setIntent(value) {
      intent = value;
      hero.aim = direction(value.aimX, value.aimZ) ?? hero.aim;
    },
    setBar(index) { if (Number.isInteger(index) && bars[index]) bar = index; },
    assign(index, slot, id) {
      if (!bars[index] || !Number.isInteger(slot) || slot < 0 || slot >= 4 || !learned(id)) return false;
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
      combat: { time, masteryReady, arcaneReady, blockReady, combatUntil, stamina: hero.stamina, meter: hero.meter,
        savedAt: [...hero.savedAt], cooldowns: { ...hero.cooldowns }, classCombat: classCombat.save(),
        effects: effects.save(), engaged: [...engaged], heroStatus: conditions(hero), grenades: structuredClone(grenades),
        enemies: { ...combat.enemies, ...Object.fromEntries(units.filter(unit => unit.team === 'enemy' && !unit.summoned && unit.hp > 0)
          .map(unit => [unit.id, { x: unit.x, z: unit.z, maxHp: unit.maxHp,
            ...(unit.hp < unit.maxHp ? { hp: unit.hp } : {}), durability: unit.durability,
            ready: unit.ready, cooldowns: { ...unit.cooldowns },
            ...(unit.nextSummon === undefined ? {} : { nextSummon: unit.nextSummon }), ...conditions(unit) }])) } },
      ...(loadout ? { loadout: structuredClone(loadout),
        armorDurability: { ...armorDurability, [loadout.armor]: hero.durability } } : {}),
      hero: { x: hero.x, z: hero.z, hp: hero.hp, fv: hero.fv, durability: hero.durability }
    })
  };
}
