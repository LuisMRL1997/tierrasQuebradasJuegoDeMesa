// Hechicero (Éter): docs/classes/hechicero-art.md pide esmeralda, cristal verde, anillos y cadenas cristalinas.
import { composed, specific } from '../define.mjs';

const ether = 'eter';
const bolt = impact => composed(ether, { cast: 'anillos@hand_r', travel: 'proyectil@hand_r', impact });
const ward = cast => composed(ether, { cast: `${cast} anillos@ground`, impact: 'escudo' });
const curse = impact => composed(ether, { travel: 'cadena@hand_r', impact });

export const hechicero = {
  viridian: bolt('esquirlas'),
  barrier: composed(ether, { cast: 'anillos@hand_r', impact: 'esquirlas' }),
  liberate: ward('luz@hand_r'),
  ward: ward('destello@chest'),
  dominate: curse('cadenas corrupcion'),
  evAegis: ward('escudo@chest'),
  evHaven: composed(ether, { cast: 'anillos@hand_r', impact: 'circulo@ground luz@ground' }),
  evBurst: composed(ether, { impact: 'explosion esquirlas onda@ground' }),
  evWither: curse('debilitamiento almas'),
  evBone: composed(ether, { cast: 'almas@hand_r', impact: 'escudo esquirlas' }),
  evGrowth: curse('esquirlas anillos'),
  evSleep: ward('prision@chest'),
  evDivine: ward('destello@chest escudo@chest'),
  evFinal: composed(ether, { cast: 'almas@chest disolucion@chest', impact: 'escudo destello' }),
  evshield: ward('esquirlas@hand_r'),
  evwall: composed(ether, { cast: 'anillos@hand_r', impact: 'esquirlas circulo@ground' }),
  evpreserve: ward('almas@hand_r'),
  evanchor: ward('cadenas@ground'),
  evcrystal: bolt('esquirlas'),
  evlance: composed(ether, { travel: 'flecha@hand_r', impact: 'prision esquirlas' }),
  evpath: composed(ether, { cast: 'almas@hand_r', impact: 'eco almas' }),
  evchill: curse('debilitamiento'),
  evmist: bolt('almas debilitamiento'),
  evprison: specific(ether, { cast: 'anillos@hand_r', travel: 'proyectil@hand_r', impact: 'prision anillos' }),
  evbind: specific(ether, { cast: 'anillos@hand_r', travel: 'cadena@hand_r', impact: 'cadenas' }),
  evraise: composed(ether, { cast: 'circulo@ground almas@hand_r', impact: 'invocacion@ground almas' }),
  evmortify: curse('corrupcion anillos'),
  evshock: bolt('anillos'),
  evimpact: bolt('onda explosion'),
  evguard: composed(ether, { body: 'attack_melee', impact: 'contundente escudo' }),
  evwave: specific(ether, { cast: 'onda@ground anillos@chest', impact: 'anillos destello' }),
  evrupture: curse('almas debilitamiento'),
  evtear: curse('corte almas'),
  evrain: composed(ether, { cast: 'anillos@head', travel: 'descenso', impact: 'esquirlas onda@ground' }),
  evrevive: composed(ether, { cast: 'circulo@ground destello@chest', impact: 'destello almas curacion' }),
  evpossess: curse('almas cadenas transformacion'),
  evShockWave: specific(ether, { cast: 'anillos@hand_r', travel: 'proyectil@hand_r', impact: 'onda anillos destello' }),
  evEnergyDischarge: specific(ether, { cast: 'anillos@chest', travel: 'rayo@hand_r', impact: 'onda anillos destello' })
};
