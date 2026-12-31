// Teurgo (Radiancia): luz sagrada dorada, vida vegetal verde y Pecado carmesí.
import { composed, specific } from '../define.mjs';

const holy = 'sagrado';
const nature = 'naturaleza';
const sin = 'pecado';

export const teurgo = {
  gold: composed(holy, { body: 'attack_melee', impact: 'corte destello' }),
  heal: composed(holy, { travel: 'vinculo@hand_r', impact: 'curacion luz' }),
  boost: composed(holy, { travel: 'vinculo@hand_r', impact: 'potenciacion bendicion' }),
  lily: composed(nature, { impact: 'curacion enredaderas@ground' }),
  blood: composed(sin, { travel: 'proyectil@hand_r', impact: 'salpicadura' }),
  tiger: composed(nature, { cast: 'transformacion@chest potenciacion@ground' }),
  spiral: composed(holy, { travel: 'proyectil@hand_r', impact: 'transformacion destello' }),
  calm: composed(holy, { impact: 'bendicion debilitamiento' }),
  herbal: composed(nature, { cast: 'luz@hand_r', impact: 'enredaderas@ground' }),
  lash: composed(sin, { travel: 'cadena@hand_r', impact: 'corte' }),
  wounds: composed(sin, { impact: 'salpicadura explosion' }),
  bear: composed(nature, { cast: 'transformacion@chest escudo@chest' }),
  agony: composed(sin, { impact: 'corrupcion anillos' }),
  fury: composed(sin, { impact: 'corrupcion aura' }),
  scratch: composed(sin, { body: 'attack_melee', impact: 'zarpazo salpicadura' }),
  rejuvenate: composed(nature, { impact: 'curacion transformacion' }),
  expiation: composed(holy, { cast: 'destello@head', impact: 'destello onda@ground' }),
  penance: composed(holy, { impact: 'destello curacion' }),
  thorns: composed(nature, { impact: 'enredaderas@ground escudo' }),
  seed: composed(nature, { travel: 'piedra@hand_r', impact: 'luz anillos' }),
  flower: composed(nature, { cast: 'luz@chest', impact: 'enredaderas@ground curacion onda@ground' }),
  bird: composed(nature, {
    cast: 'transformacion@chest', impact: 'disolucion',
    note: 'El motor mueve al héroe al instante; la forma de cuervo no tiene vuelo propio.'
  }),
  vine: composed(nature, { travel: 'cadena@hand_r', impact: 'enredaderas@ground' }),
  bindVines: composed(nature, { travel: 'cadena@hand_r', impact: 'enredaderas@ground enredaderas@chest' }),
  tearFlesh: composed(sin, { body: 'attack_melee', impact: 'zarpazo salpicadura' }),
  bloodPrice: composed(sin, { cast: 'salpicadura@chest aura@chest' }),
  corona: composed(holy, { cast: 'destello@chest onda@ground', impact: 'destello curacion' }),
  bloodcorrupt: composed(sin, { cast: 'corrupcion@chest onda@ground', impact: 'salpicadura corrupcion' }),
  wolf: composed(nature, { cast: 'transformacion@chest potenciacion@ground escudo@chest' }),
  relicDrain: composed(holy, { travel: 'drenaje@hand_r', impact: 'corrupcion' }),
  radTransfusion: composed(sin, { cast: 'salpicadura@chest recurso@chest' }),
  radPrayer: composed(holy, { cast: 'destello@chest recurso@chest' }),
  radConsecration: specific(holy, { cast: 'destello@chest onda@ground', impact: 'destello curacion' }),
  radGrass: specific(nature, { cast: 'luz@hand_r', impact: 'enredaderas@ground circulo@ground' }),
  radDrainingSeeds: composed(sin, { body: 'attack_melee', impact: 'corrupcion enredaderas@ground' }),
  radTempt: composed(sin, { travel: 'vinculo@hand_r', impact: 'corrupcion' })
};
