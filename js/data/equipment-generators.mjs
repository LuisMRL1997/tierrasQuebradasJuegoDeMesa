import { ATTR } from './attributes.mjs';
import {
  BASE_SPELL_ADJUSTMENTS_093,
  COSTS_55,
  MARKS_54,
  MAX_GEAR_54,
  WEAPON_BALANCE_093
} from './equipment-progression.mjs';

// Formatea los atributos de un objeto secundario igual que la ficha del motor.
// Se usa solo al generar descripciones, nunca durante el combate.
function equipmentTextForAttrs(attrs) {
  return Object.entries(attrs || {})
    .filter(([i, n]) => Number(i) !== 0 && Number(i) !== 2 && n > 0)
    .map(([i, n]) => `+${n} ${ATTR[Number(i)]}`)
    .join(' · ');
}

// Construye el catálogo final de armas a partir de las definiciones base.
// Conserva el orden histórico de los bucles: 0.9.2 (Mk I/II), 0.9.3 (equilibrio
// y cuchilla de demolición), ampliación hasta grado 10 y extensión 0.9.5.
export function buildWeaponsCatalog(baseWeapons, baseRequirements, baseWeaponAttrs) {
  const WEAP = baseWeapons.map(row => row.slice());
  const WREQ = baseRequirements.slice();
  const WEAPON_ATTRS = Object.fromEntries(
    Object.entries(baseWeaponAttrs).map(([id, attrs]) => [id, { ...attrs }])
  );
  const WEAPON_FAMILY = WEAP.map((_, i) => i);
  const weaponFamily = i => WEAPON_FAMILY[i] ?? i;

  // 0.9.2 · Familias Mk I y Mk II.
  const baseWeapons092 = WEAP.length;
  for (let i = 0; i < baseWeapons092; i++) {
    const base = WREQ[i];
    if (base > (WEAP[i][3] === 2 ? 1 : 0)) continue;
    for (let tier = 1; tier <= 2; tier++) {
      const w = WEAP[i];
      const j = WEAP.length;
      WEAP.push([
        w[0] + ' Mk ' + (tier === 1 ? 'I' : 'II'),
        w[1] + tier,
        w[2],
        w[3],
        w[4] + ' · Modelo industrial mejorado.'
      ]);
      WREQ.push(base + tier);
      WEAPON_FAMILY.push(i);
      if (WEAPON_ATTRS[i]) WEAPON_ATTRS[j] = { ...WEAPON_ATTRS[i] };
    }
  }

  // 0.9.3 · Equilibrio de daño y descripciones por familia.
  for (let i = 0; i < WEAP.length; i++) {
    const f = weaponFamily(i);
    const t = WEAP[i][0].endsWith('Mk II') ? 2 : WEAP[i][0].endsWith('Mk I') ? 1 : 0;
    const b = WEAPON_BALANCE_093[f];
    if (b) {
      WEAP[i][1] = b[0] + t;
      WEAP[i][4] = b[1];
    }
  }

  // 0.9.3 · Cuchilla de demolición: más daño básico, peor aporte mágico.
  for (let t = 0; t <= 2; t++) {
    const i = WEAP.length;
    WEAP.push([
      'Cuchilla de demolición' + (t ? ' Mk ' + (t === 1 ? 'I' : 'II') : ''),
      3 + t,
      1,
      1,
      '+1 daño básico frente al machete, pero −2 daño de arma en habilidades.'
    ]);
    WREQ.push(t);
    WEAPON_FAMILY.push(i - t);
  }
  const SPELL_ADJUSTMENT_093 = { ...BASE_SPELL_ADJUSTMENTS_093 };
  SPELL_ADJUSTMENT_093[WEAP.length - 3] = -2;

  // 0.9.4 · Ampliación de todas las familias hasta el grado 10.
  const families54 = [...new Set(WEAPON_FAMILY)];
  for (const family of families54) {
    const [name, damage, range, hands, description] = WEAP[family];
    const base = WREQ[family];
    const last = Math.max(...WREQ.filter((_, i) => weaponFamily(i) === family));
    for (let req = last + 1; req <= MAX_GEAR_54; req++) {
      const i = WEAP.length;
      const tier = req - base;
      WEAP.push([name + ' Mk ' + MARKS_54[tier], damage + tier, range, hands, description]);
      WREQ.push(req);
      WEAPON_FAMILY.push(family);
      if (WEAPON_ATTRS[family]) WEAPON_ATTRS[i] = { ...WEAPON_ATTRS[family] };
    }
  }

  // La migración 0.9.5 conserva los costes históricos solo para las piezas
  // que ya existían antes de ampliar el catálogo a los grados 11..21.
  const LEGACY_WEAPON_REQUIREMENTS_55 = WREQ.slice();

  // 0.9.5 · Grados 11..21 y remapeo final a la escala de costes.
  for (const family of families54) {
    const [name, damage, range, hands, description] = WEAP[family];
    for (let grade = 11; grade < COSTS_55.length; grade++) {
      const j = WEAP.length;
      const tier = grade - WREQ[family];
      WEAP.push([name + ' Mk ' + MARKS_54[tier], damage + tier, range, hands, description]);
      WREQ.push(grade);
      WEAPON_FAMILY.push(family);
      if (WEAPON_ATTRS[family]) WEAPON_ATTRS[j] = { ...WEAPON_ATTRS[family] };
    }
  }
  for (let i = 0; i < WREQ.length; i++) WREQ[i] = COSTS_55[WREQ[i]];

  return {
    WEAP,
    WREQ,
    WEAPON_ATTRS,
    WEAPON_FAMILY,
    SPELL_ADJUSTMENT_093,
    LEGACY_WEAPON_REQUIREMENTS_55
  };
}

// Construye el catálogo final de armaduras conservando los índices históricos.
export function buildArmorCatalog(baseArmor) {
  const ARM = baseArmor.map(a => ({
    ...a,
    ...(a.attrs ? { attrs: { ...a.attrs } } : {})
  }));
  const baseArmors092 = ARM.length;

  // 0.9.2 · Modelos Mk I y Mk II de las armaduras base.
  for (let i = 1; i < baseArmors092; i++) {
    for (let tier = ARM[i].req + 1; tier <= 2; tier++) {
      const a = ARM[i];
      ARM.push({
        ...a,
        name: a.name + ' Mk ' + (tier === 1 ? 'I' : 'II'),
        armor: a.armor ? a.armor + tier - a.req : 0,
        dur: a.dur + 2 * (tier - a.req),
        req: tier,
        price: Math.max(8, a.price) + 8 * (tier - a.req),
        attrs: a.attrs
          ? Object.fromEntries(Object.entries(a.attrs).map(([k, v]) => [k, v + tier - a.req]))
          : undefined
      });
    }
  }

  // Ajuste histórico de requisitos y durabilidad.
  for (const a of ARM) {
    if (a.name.startsWith('Chaleco reforzado')) a.req++;
    if (a.name.startsWith('Abrigo de exploración')) a.dur = Math.max(1, a.dur - 1);
  }

  // 0.9.4 · Ampliación de las armaduras base hasta el grado 10.
  for (const base of ARM.slice(1, baseArmors092)) {
    const models = ARM.filter(a => a === base || a.name.startsWith(base.name + ' Mk '));
    const last = models.reduce((a, b) => (a.req > b.req ? a : b));
    for (let req = last.req + 1; req <= MAX_GEAR_54; req++) {
      const extra = req - last.req;
      const tier = 2 + extra;
      const attrs = last.attrs
        ? Object.fromEntries(Object.entries(last.attrs).map(([k, v]) => [k, v + extra]))
        : undefined;
      ARM.push({
        ...last,
        name: base.name + ' Mk ' + MARKS_54[tier],
        req,
        price: last.price + 8 * extra,
        armor: last.armor ? last.armor + Math.floor(extra / 2) : 0,
        dur: last.dur + 2 * extra,
        attrs
      });
    }
  }

  // Instantánea previa a la ampliación 0.9.5, igual que en el motor histórico.
  const LEGACY_ARMOR_REQUIREMENTS_55 = ARM.map(a => a.req);

  // 0.9.5 · Grados 11..21 y remapeo final a la escala de costes.
  for (const base of ARM.slice(1, baseArmors092)) {
    const last = ARM.find(a => a.req === 10 && a.name.startsWith(base.name + ' Mk '));
    const start = MARKS_54.indexOf(last.name.split(' Mk ')[1]);
    for (let grade = 11; grade < COSTS_55.length; grade++) {
      const extra = grade - 10;
      const attrs = last.attrs
        ? Object.fromEntries(Object.entries(last.attrs).map(([k, v]) => [k, v + extra]))
        : undefined;
      ARM.push({
        ...last,
        name: base.name + ' Mk ' + MARKS_54[start + extra],
        req: grade,
        price: last.price + 8 * extra,
        armor: last.armor ? last.armor + Math.floor((extra + (start % 2)) / 2) : 0,
        dur: last.dur + 2 * extra,
        attrs
      });
    }
  }
  for (const a of ARM) a.req = COSTS_55[a.req];

  const ARMOR_BUCKETS_55 = new Map(
    COSTS_55.map(n => [n, ARM.flatMap((a, i) => (a.req === n ? [i] : []))])
  );
  return {
    ARM,
    ARMOR_BUCKETS_55,
    LEGACY_ARMOR_REQUIREMENTS_55
  };
}

// Construye el catálogo final de equipo secundario.
export function buildOffhandCatalog(baseOffhand) {
  const OFFHAND = {};
  for (const [key, item] of Object.entries(baseOffhand)) {
    OFFHAND[key] = {
      ...item,
      ...(item.attrs ? { attrs: { ...item.attrs } } : {})
    };
  }

  // 0.9.2 · Requisito base y bonificaciones de escudo y cuchillo auxiliar.
  for (const [k, v] of Object.entries(OFFHAND)) v.req = k === 'none' ? 0 : 1;
  OFFHAND.shield.block = 1;
  OFFHAND.knife.knifeBonus = 1;

  for (let tier = 1; tier <= 2; tier++) {
    const suffix = tier === 1 ? 'I' : 'II';
    OFFHAND['shield' + tier] = {
      name: 'Escudo antidisturbios Mk ' + suffix,
      req: 1 + tier,
      block: 1 + tier,
      desc: 'Bloquea ' + (1 + tier) + ' daño del primer golpe que atraviese la armadura cada ronda.'
    };
    OFFHAND['knife' + tier] = {
      name: 'Cuchillo auxiliar Mk ' + suffix,
      req: 1 + tier,
      knifeBonus: 1 + tier,
      desc: '+' + (1 + tier) + ' daño de ataques y habilidades.'
    };
    for (const k of ['focus', 'manual', 'cell']) {
      const a = OFFHAND[k];
      const i = Object.keys(a.attrs)[0];
      OFFHAND[k + tier] = {
        ...a,
        name: a.name + ' Mk ' + suffix,
        req: 1 + tier,
        attrs: { [i]: a.attrs[i] + tier },
        desc: '+' + (a.attrs[i] + tier) + ' ' + ATTR[i] + '.'
      };
    }
  }

  // 0.9.4 · Grados 3..20 de los cinco objetos secundarios.
  for (const key of ['shield', 'knife', 'focus', 'manual', 'cell']) {
    const original = OFFHAND[key];
    for (let req = 4; req <= 21; req++) {
      const tier = req - 1;
      const item = { name: original.name + ' Mk ' + MARKS_54[tier], req };
      if (key === 'shield') {
        item.block = req;
        item.desc = 'Bloquea ' + req + ' de daño del primer golpe que atraviese la armadura cada ronda.';
      } else if (key === 'knife') {
        item.knifeBonus = req;
        item.desc = '+' + req + ' daño de ataques y habilidades.';
      } else {
        const i = Object.keys(original.attrs)[0];
        item.attrs = { [i]: original.attrs[i] + tier };
        item.desc = equipmentTextForAttrs(item.attrs) + '.';
      }
      OFFHAND[key + tier] = item;
    }
  }

  // 0.9.5 · Instantánea de costes previos y remapeo final.
  const LEGACY_OFFHAND_REQUIREMENTS_55 = Object.fromEntries(
    Object.entries(OFFHAND)
      .filter(([, item]) => item.req <= 10)
      .map(([key, item]) => [key, item.req])
  );
  for (const item of Object.values(OFFHAND)) item.req = COSTS_55[item.req];

  return { OFFHAND, LEGACY_OFFHAND_REQUIREMENTS_55 };
}
