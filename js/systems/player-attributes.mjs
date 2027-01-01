import { bookAttributeBonus } from './books.mjs';
import { equippedAccessories } from './unique-gear.mjs';
import { relicAttributeBonus } from './relics.mjs';
import { isArmorBroken } from './armor-break.mjs';

const armorAttribute = { enLight: 1, enInsight: 3, enLife: 4, enWill: 5, enAdapt: 6, enSkill: 9 };
const enchantmentScale = [0, 2, 3, 4, 5, 7];
const scale41 = rank => enchantmentScale[rank] || 0;

// El borrador, la partida que se importa y el combate activo pueden ser distintos.
export function createPlayerAttributes(context, rules) {
  const {
    ARM, WEAPON_ATTRS, partyAuraKeys, offhandItem, equippedRelicDefs, traitAttribute,
    hasTalent, alive, echoRank, weapon32, power45, cap45, acR, talRank,
    cjAdaptBonus, evRank, evStrikeRank, wisdomFree
  } = rules;

  function equipmentBonus(p, i) {
    const armorAttrs = isArmorBroken(p) ? undefined : ARM[p.gear?.armor ?? 1]?.attrs;
    const pieces = [WEAPON_ATTRS[p.weapon], armorAttrs, offhandItem(p).attrs,
      ...equippedAccessories(p).map(item => item.attrs)];
    const total = pieces.reduce((sum, attrs) =>
      sum + (Number.isInteger(attrs?.[i]) ? Math.max(0, attrs[i]) : 0), 0);
    return total + relicAttributeBonus(equippedRelicDefs(p), i);
  }

  function auraValue(source, p, i) {
    const key = partyAuraKeys[i];
    if (source.cls !== 'barbaro' || !source.talents?.includes(key)) return 0;
    const own = source === p || (source.id ? source.id === p.id : source.attrs === p.attrs);
    return source.talents.includes(key + '3') ? (own ? 4 : 3) : source.talents.includes(key + '2') ? (own ? 3 : 2) : 1;
  }

  function partyAura(p, i, base = false) {
    const game = context.loading || context.state;
    const creating = !p.id && context.draft.some(d => d === p || d.attrs === p.attrs);
    if (!creating && (!p.id || !game?.party?.some(a => a.id === p.id))) return 0;
    const team = creating ? context.draft : game.party;
    return team.reduce((sum, a) => {
      const active = creating || base || game.phase !== 'battle' || (alive(a) && !a.auraSpent);
      return sum + (active ? auraValue(a, p, i) : 0);
    }, 0);
  }

  // El presupuesto de equipo excluye las bonificaciones temporales y las de la propia arma.
  function strengthTotal(p) {
    return Math.max(0, (p.attrs?.[0] || 0) + bookAttributeBonus(p, 0) + traitAttribute(p, 0) +
      partyAura(p, 0, !!context.loading) + cjAdaptBonus(p, 0) + relicAttributeBonus(equippedRelicDefs(p), 0));
  }

  function synergy(p, i) {
    const key = p.cls === 'barbaro' && i === 9 ? 'baPower' :
      p.cls === 'encantador' && i === 3 ? 'enGenius' : null;
    if (!key || !hasTalent(p, key)) return 0;
    return Math.floor(effectiveAttr(p, i === 9 ? 0 : 2) / (hasTalent(p, key + '2') ? 2 : 3));
  }

  function channel40(p) {
    const n = weapon32(p, 'enChannel');
    return (context.loading || context.state)?.phase === 'battle' && n ? n + 2 : 0;
  }

  function armorBonus(p, i) {
    if ((context.loading || context.state)?.phase !== 'battle') return 0;
    const armor = p.armor32;
    return (i === 0 && p.suit37 ? 5 : 0) + ([1, 4, 6].includes(i) ? p.master37 || 0 : 0) +
      (armor && armorAttribute[armor.k] === i ? scale41(armor.n) : 0);
  }

  function enchanterCunning(p) {
    if (p.cls !== 'encantador') return 0;
    let bonus = echoRank(p, 'enOver');
    const rank = echoRank(p, 'enRes');
    const game = context.loading || context.state;
    if (rank && p.id && game?.phase === 'battle') {
      for (const q of game.party) {
        const count = Number(q.weapon32?.owner === p.id) + Number(q.armor32?.owner === p.id);
        bonus += rank === 1 ? Math.min(count, 1) : count + Number(rank >= 3 && count === 2);
      }
    }
    return bonus;
  }

  function forgeBonus(p, i) {
    if (!p.forge45 || !power45(p) || p.forge45 < cap45(p)) return 0;
    const needed = ({9:1,1:2,6:2,4:3,5:3})[i];
    return needed && echoRank(p, 'enPerfect') >= needed ? 2 : 0;
  }

  function linkedMastery(p, value) {
    const { echo, state } = context;
    if (p.cls === 'mistico' || echo?.p === p) {
      const talents = echo?.p === p ? echo.old.talents : p.talents;
      return value + (talents?.includes('echoBond2') ? 3 : 0);
    }
    if (!p.id || state?.phase !== 'battle') return value;
    for (const m of state.party) {
      if (m.copyAlly !== p.id || !alive(m) || (m.cls !== 'mistico' && echo?.p !== m)) continue;
      const talents = echo?.p === m ? echo.old.talents : m.talents;
      if (talents?.includes('echoBond')) value += effectiveAttr(m, 8) + Number(talents.includes('echoBond2'));
    }
    return value;
  }

  function incenseSpirit(p) {
    const game=context.loading||context.state;
    const team=p.id&&game?.party?.some(a=>a.id===p.id)?game.party:
      context.draft?.some(a=>a===p||a.attrs===p.attrs)?context.draft:[p];
    return Math.max(0,...team.filter(a=>game?.phase!=='battle'||!a.id||alive(a))
      .map(a=>{const item=offhandItem(a===p||a.id&&a.id===p.id?p:a);return item.effect==='partySpirit'?item.power:0;}));
  }

  function effectiveAttr(p, i) {
    const { state, echo } = context;
    let value = forgeBonus(p, i) + (i === 3 ? enchanterCunning(p) : 0) +
      (i === 5 ? channel40(p) + incenseSpirit(p) : 0) + armorBonus(p, i) + (p.attrs?.[i] || 0) +
      equipmentBonus(p, i) + partyAura(p, i) + synergy(p, i);
    if(i===9&&p.cls==='barbaro')value+=p.baFrenzyState?.dexterity||0;
    if (i === 3 && state?.phase === 'battle') value += p.baOrch || 0;
    if (i === 7 && acR(p, 'acLuck')) value += p.level || 1;
    if (i === 5) value += 2 * talRank(p, 'devotion');
    if (i === 4) value += 2 * talRank(p, 'radFortitude');
    value += cjAdaptBonus(p, i);
    if (i === 1) value += evRank(p, 'evLead') + evStrikeRank(p);
    if (i === 8) value = linkedMastery(p, value);

    if (i === 6 && (p.cls === 'mistico' || echo?.p === p) && echoRank(p, 'ecoKnow')) {
      const original = echo?.p === p ? { ...p, ...echo.old } : p;
      value += Math.floor(Math.max(0, wisdomFree(original)) / (4 - echoRank(original, 'ecoKnow')));
    }
    if (state?.phase === 'battle' && p.id && [1, 4, 6].includes(i) && echoRank(p, 'ecoLegacy')) {
      value += 2 * state.party.filter(a => a.id !== p.id && !alive(a)).length;
    }
    if (i === 6) value += (p.ecoSeen?.length || 0) * echoRank(p, 'ecoVar');
    if (i === 7 && echoRank(p, 'ecoSpeed') === 2 && p.copyEnemy) value += p.copyEnemy.luck ?? (state.stage + 1);
    if (i === 1 && echoRank(p, 'ecoSpeed')) value += p.copyEnemy?.agility || 0;
    return value + bookAttributeBonus(p, i) + traitAttribute(p, i);
  }

  const wisdom = p => 1 + effectiveAttr(p, 2);
  return { effectiveAttr, equipmentBonus, strengthTotal, wisdom, synergy, auraValue, partyAura, channel40, scale41 };
}
