import { relicGeneralBonus, relicStatBonuses, relicWeaponDamageBonus } from './relics.mjs';
import { accessoryTotal } from './unique-gear.mjs';

const specialized = new Set(['aruspice', 'conjurador', 'evocador', 'arcanista', 'barbaro', 'encantador']);
const versatilityDamage = value => Math.floor(value / 3);
const singleDamage = value => Math.floor(value / 2);
const areaDamage = value => Math.floor(value / 3);

// Los índices corresponden al orden persistido de ATTR. La Agilidad adicional de
// Ágil modifica las estadísticas derivadas, pero no cambia el atributo almacenado.
export function baseStats(attributes, { level, cls, weapon, agile, masteryHP, rush,
  reflex, extraCrit, slots }) {
  const [, agility, intellect, cunning, endurance, spirit, versatility, luck, mastery, dexterity] = attributes;
  const speed = agility + (agile ? 2 : 0);
  const general = versatilityDamage(versatility);
  return {
    hp: 5 + level - 1 + 2 * endurance + 2 * general + masteryHP,
    dmg: level + weapon + (specialized.has(cls) ? 0 : Math.floor(mastery / 3)),
    fv: 1 + spirit + Math.floor(intellect / 5) + Math.floor(versatility / 4),
    hpRegen: Math.floor(endurance / 5),
    durBonus: Math.floor(speed / 3),
    general,
    single: singleDamage(cunning),
    area: areaDamage(cunning),
    penetration: Math.floor(cunning / 4),
    regen: Math.floor(spirit / 3),
    actions: 2 + Number(cls === "encantador") + Math.floor(speed / 7),
    move: rush + 1 + Math.floor(speed / 5),
    saves: Math.floor(dexterity / 10) + Number(!!reflex),
    critEvery: Math.max(4, 7 - Math.floor(luck / 10)),
    crit: 1 + luck + extraCrit,
    reduction: specialized.has(cls) ? 0 : Math.floor(mastery / 5),
    relicSlots: slots,
    armor: 0
  };
}

export function createPlayerStats(context, rules) {
  const {
    ATTR, WEAP, ARM, effectiveAttr, hasTalent, adapted, combatRank, weapon32, relicCap,
    offhandItem, equipLv, echoRank, hasRelic, talRank, rank, earthGuard, distCount,
    distMoveCut, acR, acFade, alive, distance, contactBasic, power45, zone31,
    scaleArm, spellAdjustment, equippedRelicDefs, isArea58
  } = rules;

  function conjMastery(p) {
    const active = adapted(p) === 'conjurador' || (p.cls === 'conjurador' && context.echo?.p !== p);
    return active ? Math.floor((effectiveAttr(p, 8) || 0) / 3) : 0;
  }

  function basicWeaponPower(p) {
    return (WEAP[p.weapon]?.[1] || 0) + (offhandItem(p).knifeBonus || 0) + Number(hasRelic(p, 'lens'));
  }

  function weaponDamageBonus(p) {
    const frenzyBonus=p.cls==='barbaro'&&p.baFrenzyState?(combatRank(p,'baCorner')||0):0;
    return Math.floor(effectiveAttr(p, 9) / 2) + relicWeaponDamageBonus(equippedRelicDefs(p)) +
      (p.cls==='barbaro'?(p.baRageDamage||0)+frenzyBonus:0);
  }

  function armContribution(p, close, spell = false, area = false) {
    const raw = basicWeaponPower(p) + (spell ? spellAdjustment(p) : 0) + weaponDamageBonus(p);
    return scaleArm(raw, close, area);
  }

  const dexBonus = p => Math.floor(effectiveAttr(p, 9) / 2);
  const general58 = p => versatilityDamage(effectiveAttr(p, 6)) +
    relicGeneralBonus(equippedRelicDefs(p), p.hp, getStats(p).hp);
  function sacrificeAbilityPower(p) {
    const original = context.echo?.p === p ? {...p, ...context.echo.old} : p;
    if (original.cls !== 'aruspice' || !Number.isFinite(p.hp) || p.hp <= 0) return 0;
    const missing = Math.max(0, getStats(p).hp - p.hp);
    const martyr = talRank(original, 'radMartyr');
    return Math.floor(missing / (5 - Math.min(2, martyr))) +
      Number(martyr >= 3 && p.hp * 2 < getStats(p).hp) + (original.radTransfusionPower||0);
  }

  const area58 = p => general58(p) + areaDamage(effectiveAttr(p, 3)) + sacrificeAbilityPower(p);
  const skill58 = (p, key) => isArea58(p, key) ? area58(p) :
    general58(p) + singleDamage(effectiveAttr(p, 3)) + (key === 'hit' ? 0 : sacrificeAbilityPower(p));

  function battlePresence(p) {
    const game = context.loading || context.state;
    const creating = !p.id && context.draft.some(d => d === p || d.attrs === p.attrs);
    const team = creating ? context.draft : game?.party;
    if (!creating && (!p.id || !team?.some(q => q.id === p.id))) return 0;
    let total = 0;
    for (const q of team) {
      if (!creating && game.phase === 'battle' && (!alive(q) || q.auraSpent)) continue;
      const cls = context.echo?.p === q ? context.echo.old.cls : q.cls;
      if (cls === 'barbaro' || (cls === 'mistico' && adapted(q) === 'barbaro')) {
        total += Math.floor(effectiveAttr(q, 8) / 3);
      }
    }
    return total;
  }

  function symbiosis(p) {
    const { state } = context;
    if (state?.phase !== 'battle' || !p?.id || !alive(p)) return 0;
    let bonus = 0;
    for (const m of state.party) {
      if (!m.copyAlly || !alive(m) || !m.fv) continue;
      const ally = state.party.find(q => q.id === m.copyAlly);
      if (ally && alive(ally) && (p.id === ally.id || p.id === m.id) && distance(m, ally) === 1) {
        bonus = Math.max(bonus, echoRank(m, 'ecoSym'));
      }
    }
    return bonus;
  }

  function equipmentAndForms(p, s) {
    const armor = ARM[p.gear?.armor] || ARM[0];
    const upgrade = equipLv(p, 'armor');
    s.hp += (armor.hp || 0) + 4 * echoRank(p, 'vigor');
    s.dmg += equipLv(p, 'weapon') + Number(hasRelic(p, 'lens'));
    s.fv += hasRelic(p, 'spirit') ? 2 : 0;
    s.armor = armor.armor + (armor.armor ? upgrade : 0) + (armor.dur && hasRelic(p, 'ward') ? 1 : 0);
    s.dur = armor.dur ? armor.dur + upgrade + s.durBonus : 0;
    if (armor.dur && (p.cls==='evocador'||adapted(p)==='evocador')) {
      const bonus=Math.floor(effectiveAttr(p,8)/3);
      s.armor+=bonus; s.dur+=bonus;
    }
    s.armor += accessoryTotal(p, 'armor');
    s.move += accessoryTotal(p, 'move');
    const broken = armor.actions === 1 && p.armorBroken && context.state?.phase === 'battle';
    s.actions = Math.max(1, s.actions + (broken ? 0 : armor.actions || 0));
    if (p.wolf) {
      s.move += 4;
      s.reduction += 4 + talRank(p, 'wildAruspice');
    } else {
      if (p.tiger) s.move += 3;
      if (p.bear) s.reduction += 1 + rank(p, 'bear') + talRank(p, 'wildAruspice');
    }
    if(p.cls==='barbaro'&&p.baFrenzyState)s.reduction+=p.baFrenzyState.protection||0;
    s.reduction += earthGuard(p);
    if (p.earthDazedActive) s.move = Math.max(1, s.move - p.earthDazedActive);
    s.dmg += offhandItem(p).knifeBonus || 0;
  }

  function distortionAndArcane(p, s) {
    const marks = distCount(p);
    s.move = Math.max(1, s.move - distMoveCut(p));
    s.fv = Math.max(0, s.fv - Number(marks >= 3));
    s.actions = Math.max(1, s.actions - Number(marks >= 4));
    s.fv += Math.min(2, acR(p, 'acSky'));
    if (p.acHasteMove) s.move += p.acHasteMove;
    if (!context.rawVision && acFade(p)) s.move = Math.max(0, s.move - acFade(p));
  }

  function echoBonuses(p, s) {
    s.reduction += symbiosis(p);
    if (p.cls !== 'mistico' || context.echo?.p === p) return;
    const cls = adapted(p);
    const mastery = effectiveAttr(p, 8);
    if (specialized.has(cls)) {
      s.dmg -= Math.floor(mastery / 3);
      s.reduction -= Math.floor(mastery / 5);
    }
    s.reduction += p.copyEnemy?.armor || 0;
  }

  function weaponAndProtection(p, s) {
    const close = contactBasic(p);
    s.unarmed = s.dmg - basicWeaponPower(p);
    s.weaponBase58 = (close ? power45(p) : 0) + (p.suit37 && close ? 3 : 0) +
      s.unarmed + armContribution(p, close);
    s.directBase = s.weaponBase58 + s.general;
    s.dmg = s.directBase + battlePresence(p);
    const battle = context.state?.phase === 'battle';
    if (battle && p.id?.startsWith('p')) s.reduction += (p.bone31 || 0) + zone31(p);
    if ((context.loading || context.state)?.phase === 'battle' && s.dur > 0 && p.armor32?.master47) {
      s.dur += p.armor32.master47;
    }
    if (battle && p.suit37) s.move = Math.max(1, s.move - 2);
  }

  function applyRelics(p, s) {
    const bonus = relicStatBonuses(equippedRelicDefs(p), { hp: p.hp, maxHp: s.hp });
    s.fv += bonus.maxFV;
    s.move += bonus.move;
    s.dur += bonus.durability;
    s.crit += bonus.crit;
    s.general += bonus.general;
    if (bonus.general && Number.isFinite(s.directBase)) {
      s.directBase += bonus.general;
      s.dmg += bonus.general;
    }
    s.weaponDamage = weaponDamageBonus(p);
    s.weaponPower = basicWeaponPower(p) + s.weaponDamage;
    s.relicSlots = relicCap(p);
  }

  function getStats(p) {
    // Al prestar una técnica, el Eco conserva su ficha para las primeras etapas.
    const original = context.echo?.p === p ? { ...p, ...context.echo.old } : p;
    const attributes = ATTR.map((_, i) => effectiveAttr(original, i));
    const s = baseStats(attributes, {
      level: original.level || 1, cls: original.cls, weapon: WEAP[original.weapon][1],
      agile: hasTalent(original, 'agile'), masteryHP: conjMastery(original), rush: original.rush26 || 0,
      reflex: combatRank(original, 'baReflex'), extraCrit: weapon32(original, 'enCrit'), slots: relicCap(original)
    });
    equipmentAndForms(original, s);
    distortionAndArcane(original, s);
    echoBonuses(p, s);
    weaponAndProtection(p, s);
    applyRelics(p, s);
    return s;
  }

  return { getStats, conjMastery, basicWeaponPower, weaponDamageBonus, armContribution,
    dexBonus, general58, area58, skill58, sacrificeAbilityPower, battlePresence, symbiosis };
}

export function isAreaSkill(areas58,p,k,{specs,acR}){return areas58.has(k)||(k==='stormCombined'&&specs(p).includes('air'))||(k==='acExtract'&&!!acR(p,'acMass'))}
