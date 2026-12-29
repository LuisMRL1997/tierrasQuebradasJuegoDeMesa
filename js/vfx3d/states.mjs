// Estados persistentes leídos del personaje real; ningún temporizador visual decide su fin.
import { pendingBurn } from '../systems/combat-periodic.mjs';

const active = value => (value && typeof value === 'object'
  ? Object.keys(value).length > 0
  : Number(value) > 0 || value === true);
const any = (unit, keys) => keys.some(key => active(unit[key]));
const total = map => Object.values(map ?? {}).reduce(
  (sum, value) => sum + (typeof value === 'number' ? value : value?.count ?? value?.n ?? 1), 0
);

const state = (id, label, component, palette, detect, anchor = 'chest') =>
  Object.freeze({ id, label, component, palette, anchor, detect });

export const UNIT_STATES = Object.freeze([
  state('burn', 'Quemadura', 'llamas', 'fuego', unit => pendingBurn(unit) > 0 || any(unit, ['briarFire']), 'ground'),
  state('freeze', 'Congelación', 'esquirlas', 'hielo',
    unit => any(unit, ['frostChill', 'evFrozenTurn']), 'ground'),
  state('poison', 'Envenenamiento', 'chispas', 'veneno',
    unit => any(unit, ['wildPoison', 'wildBladePoison', 'wildDartPoison', 'wildNeuro', 'wildParasite', 'venom63'])),
  state('bleed', 'Sangrado y arañazos', 'debilitamiento', 'sangre',
    unit => any(unit, ['bleedTurns', 'bleed61', 'claws', 'greatClaws'])),
  state('stun', 'Aturdimiento', 'estrellas', 'acero', unit => any(unit, ['stun', 'stunned', 'stunned62', 'sleep31']), 'head'),
  state('root', 'Inmovilización', 'enredaderas', 'naturaleza',
    unit => any(unit, ['root', 'bindingVines', 'evBind']), 'ground'),
  state('prison', 'Prisión', 'prision', 'eter', unit => any(unit, ['evPrison', 'evLance', 'prison62']), 'ground'),
  state('shield', 'Protección', 'escudo', 'firmamento',
    unit => any(unit, ['shield', 'evShield', 'evArmor', 'divine31', 'final31'])),
  state('spectral', 'Senda espectral', 'almas', 'eter', unit => any(unit, ['evPath'])),
  state('empower', 'Potenciación', 'potenciacion', 'sagrado',
    unit => any(unit, ['empower', 'super32', 'baFuryBoost', 'ecoNext', 'baFrenzyState']), 'ground'),
  state('corrupt', 'Corrupción', 'corrupcion', 'deformidad',
    unit => any(unit, ['corrupt', 'evMortify', 'mort62', 'wither31'])),
  state('levitate', 'Propulsión', 'levitacion', 'propulsion', unit => any(unit, ['rollers32']), 'ground'),
  state('transform', 'Transformación', 'anillos', 'naturaleza',
    unit => any(unit, ['tiger', 'bear', 'wolf', 'acSheep', 'radDeerMove']), 'ground'),
  state('resonance', 'Resonancia', 'anillos', 'eter', unit => total(unit.evRes) > 0),
  state('tachions', 'Taquiones', 'estrellas', 'firmamento', unit => unit.acTachions > 0),
  state('ira', 'Ira', 'aura', 'aura', unit => unit.baIraPoints > 0, 'ground')
]);

export const STATE_INTENSITY = Object.freeze({
  resonance: unit => total(unit.evRes),
  tachions: unit => unit.acTachions,
  ira: unit => unit.baIraPoints
});

export function unitStates(unit) {
  if (!unit || unit.hp <= 0) return [];
  return UNIT_STATES.filter(entry => entry.detect(unit)).map(entry => ({
    id: entry.id,
    level: Math.min(8, Math.max(1, Math.ceil(STATE_INTENSITY[entry.id]?.(unit) ?? 1)))
  }));
}
