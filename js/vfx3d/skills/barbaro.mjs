// Bárbaro: sigue docs/classes/barbaro-art.md (Aura cobriza de presión y polvo, sin fuego ni órbitas).
import { composed, specific } from '../define.mjs';

const aura = 'aura';
const physical = parts => ({ body: 'attack_melee', ...parts });

export const barbaro = {
  strike: composed(aura, physical({ cast: 'aura@chest', impact: 'contundente onda' })),
  cry: composed(aura, { cast: 'onda@ground aura@head' }),
  charge: specific(aura, physical({ cast: 'polvo@ground', impact: 'onda polvo@ground contundente' })),
  roar: composed(aura, { cast: 'aura@head onda@ground' }),
  rage: specific(aura, physical({ cast: 'aura@chest', impact: 'contundente onda' })),
  sniper: composed(aura, { body: 'attack_ranged', cast: 'recurso@weapon_muzzle', travel: 'disparo@weapon_muzzle', impact: 'critico' }),
  bladeStorm: composed(aura, physical({ cast: 'tornado@ground', impact: 'corte polvo@ground' })),
  stampede: composed(aura, { cast: 'onda@ground polvo@ground', impact: 'polvo@ground' }),
  adrenaline: composed(aura, { cast: 'aura@chest potenciacion@ground' }),
  disarm: composed(aura, physical({ impact: 'corte debilitamiento' })),
  guardAura: composed(aura, { cast: 'aura@chest', impact: 'escudo' }),
  baHymn: composed(aura, { cast: 'aura@head', impact: 'recurso' }),
  baExecute: composed(aura, physical({ cast: 'aura@weapon_tip', impact: 'corte critico' })),
  baProvoke: composed(aura, { cast: 'aura@head', impact: 'onda debilitamiento' }),
  focusShot: composed(aura, { body: 'attack_ranged', travel: 'disparo@weapon_muzzle', impact: 'punetazo' }),
  heavyShot: composed(aura, { body: 'attack_ranged', cast: 'aura@weapon_muzzle', travel: 'flecha@weapon_muzzle', impact: 'contundente onda' }),
  berserk: composed(aura, { cast: 'aura@chest polvo@ground onda@ground' }),
  baShock: composed(aura, { cast: 'aura@head', travel: 'proyectil@head', impact: 'onda' }),
  baClamor: specific(aura, { cast: 'aura@head', travel: 'proyectil@head', impact: 'onda polvo@ground' }),
  baRage: specific(aura, { cast: 'aura@chest aura@hand_r' }),
  baFrenzyCombat: specific(aura, { cast: 'aura@hand_r aura@hand_l potenciacion@weapon_tip' }),
  baFrenzyWar: specific(aura, { cast: 'aura@chest onda@ground aura@head' }),
  baFrenzyChallenge: specific(aura, { cast: 'aura@chest escudo@chest' }),
  baFury: composed(aura, { cast: 'aura@head onda@ground', impact: 'onda polvo@ground' }),
  separate: composed(aura, { travel: 'arrojadiza@hand_r', impact: 'punetazo' }),
  knockdown: composed(aura, physical({ impact: 'contundente polvo@ground' })),
  lowKick: composed(aura, physical({ impact: 'punetazo polvo@ground' })),
  shout: composed(aura, { cast: 'aura@head', travel: 'proyectil@head', impact: 'onda' }),
  maneuver: composed(aura, { body: 'attack_ranged', travel: 'rebote@hand_r', impact: 'corte' }),
  prepare: composed(aura, { cast: 'escudo@chest esquiva@chest' }),
  intervene: composed(aura, { cast: 'polvo@ground', impact: 'escudo' }),
  headhunter: composed(aura, { body: 'attack_ranged', cast: 'aura@hand_r', travel: 'arrojadiza@hand_r', impact: 'corte critico' }),
  pummel: composed(aura, physical({ impact: 'punetazo debilitamiento' }))
};
