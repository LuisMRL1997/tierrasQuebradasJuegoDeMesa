// Acciones comunes, armas y respaldos por tipo de ataque para lo que no tiene identidad propia.
import { composed, effect } from '../define.mjs';

const generic = (palette, parts) => effect('generic', palette, parts);
const thrown = travel => composed('acero', { body: 'attack_ranged', travel: `${travel}@hand_r`, impact: 'punetazo' });

export const universal = {
  hit: generic('acero', { impact: 'corte' }),
  move: composed('neutro', { impact: 'polvo@ground' }),
  gel: composed('hielo', { travel: 'piedra@hand_r', impact: 'esquirlas prision' }),
  rest: composed('naturaleza', { cast: 'luz@chest recurso@chest' }),
  collectStones: composed('tierra', { cast: 'escombros@ground polvo@ground' }),
  throwKnife: thrown('arrojadiza'),
  throwStone: thrown('piedra'),
  throwShuriken: thrown('disco'),
  throwDisc: thrown('disco'),
  throwTomahawk: thrown('arrojadiza')
};

// Respaldos según el arma o la anatomía, sin pretender ser animaciones de habilidad.
export const fallbacks = {
  'weapon:blade': generic('acero', { impact: 'corte' }),
  'weapon:heavy-blade': generic('acero', { impact: 'corte_pesado polvo@ground' }),
  'weapon:spear': generic('acero', { impact: 'estocada' }),
  'weapon:blunt': generic('acero', { impact: 'contundente polvo@ground' }),
  'weapon:unarmed': generic('acero', { impact: 'punetazo' }),
  'weapon:bow': generic('acero', { travel: 'flecha@weapon_muzzle', impact: 'punetazo' }),
  'weapon:gun': generic('propulsion', { cast: 'chispas@weapon_muzzle', travel: 'disparo@weapon_muzzle', impact: 'punetazo' }),
  'weapon:magic': generic('neutro', { travel: 'proyectil@weapon_muzzle', impact: 'chispas' }),
  'creature:claw': generic('sangre', { impact: 'zarpazo' }),
  'creature:bite': generic('sangre', { impact: 'mordisco' }),
  'creature:shot': generic('veneno', { travel: 'proyectil@head', impact: 'salpicadura' }),
  'generic:damage': generic('neutro', { impact: 'punetazo' }),
  'generic:block': generic('acero', { impact: 'bloqueo' }),
  'generic:heal': generic('sagrado', { impact: 'curacion' }),
  'generic:cast': generic('neutro', { cast: 'anillos@hand_r' }),
  'generic:death': generic('neutro', { impact: 'disolucion polvo@ground' }),
  'generic:summon': generic('neutro', { impact: 'invocacion@ground' }),
  'generic:vanish': generic('neutro', { impact: 'disolucion' }),
  'generic:transform': generic('neutro', { impact: 'transformacion' }),
  'generic:teleport': generic('neutro', { impact: 'portal' })
};
