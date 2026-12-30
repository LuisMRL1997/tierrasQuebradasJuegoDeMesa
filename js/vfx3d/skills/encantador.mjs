// Encantador (Aura externa): dispositivos, conductos de energía y propulsión.
import { composed, group } from '../define.mjs';

const tech = 'maquina';
const jet = 'propulsion';
const weaponShot = (travel, impact) => composed(tech, {
  body: 'attack_ranged', cast: 'recurso@weapon_muzzle', travel: `${travel}@weapon_muzzle`, impact
});
const deploy = impact => composed(tech, { cast: 'chispas@hand_r', impact });
const enchant = composed(tech, { cast: 'chispas@hand_r', travel: 'vinculo@hand_r', impact: 'potenciacion circulo@ground' });
const temper = composed(tech, { cast: 'chispas@hand_r', travel: 'vinculo@hand_r', impact: 'escudo circulo@ground' });

export const encantador = {
  pulse: weaponShot('proyectil', 'chispas'),
  enIntense: weaponShot('rayo', 'chispas onda'),
  enCharged: weaponShot('proyectil', 'explosion chispas'),
  jet: composed(jet, { cast: 'llamas@ground polvo@ground', impact: 'polvo@ground' }),
  turret: deploy('invocacion@ground reparacion'),
  overload: composed(tech, { cast: 'recurso@hand_r', impact: 'explosion chispas onda@ground' }),
  repair: composed(tech, { cast: 'reparacion@hand_r chispas@chest' }),
  enRepair: deploy('reparacion chispas'),
  enShoulder: deploy('reparacion chispas'),
  enSuper: composed(tech, { cast: 'recurso@weapon_tip potenciacion@weapon_tip' }),
  enSkate: composed(jet, { cast: 'chispas@ground llamas@ground' }),
  enGrenade: composed(tech, { travel: 'piedra@hand_r', impact: 'trampa@ground chispas' }),
  enContact: deploy('trampa@ground chispas@ground'),
  enProximity: deploy('trampa@ground anillos@ground'),
  ...group('enEdge enCrit enFocus enBlunt enDrive enChannel', enchant),
  ...group('enLife enWill enInsight enAdapt enSkill enLight', temper),
  enTime: composed(tech, { cast: 'distorsion@chest eco@chest', note: 'Los seis disparos usan el efecto de cada impacto.' }),
  enSuit: composed(tech, { cast: 'circulo@ground transformacion@chest tecnologico@chest' }),
  enMaster: composed(tech, { cast: 'chispas@hand_r', impact: 'potenciacion tecnologico' }),
  enEject: composed(jet, { cast: 'explosion@chest llamas@ground', impact: 'polvo@ground' }),
  enHarpoon: composed(tech, { travel: 'cadena@hand_r', impact: 'estocada chispas' }),
  enDismantle: composed(tech, { travel: 'proyectil@hand_r', impact: 'reparacion debilitamiento' }),
  enMissile: composed(jet, { travel: 'flecha@hand_r', impact: 'explosion llamas' }),
  enFlare: composed(jet, { travel: 'piedra@hand_r', impact: 'destello chispas' }),
  enHeavy: composed(tech, { travel: 'vinculo@hand_r', impact: 'debilitamiento cadenas' }),
  enImprove: composed(tech, { cast: 'chispas@weapon_tip potenciacion@weapon_tip' })
};
