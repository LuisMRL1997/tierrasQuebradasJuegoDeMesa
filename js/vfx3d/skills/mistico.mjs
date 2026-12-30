// Místico (Eco): rosa y magenta, vínculos y duplicados. Las técnicas prestadas usan su propio efecto.
import { composed } from '../define.mjs';

const echo = 'eco';

export const mistico = {
  echo: composed(echo, { cast: 'eco@chest', travel: 'proyectil@hand_r', impact: 'eco' }),
  echoWave: composed(echo, { cast: 'eco@chest anillos@hand_r', travel: 'proyectil@hand_r', impact: 'onda eco' }),
  echoGuard: composed(echo, { cast: 'eco@chest escudo@chest' }),
  mirror: composed(echo, { travel: 'vinculo@hand_r', impact: 'eco potenciacion' }),
  link: composed(echo, { travel: 'vinculo@hand_r', impact: 'anillos luz' }),
  imitate: composed(echo, { cast: 'eco@chest', travel: 'vinculo@hand_r', impact: 'eco transformacion' }),
  echoBlow: composed(echo, { body: 'attack_melee', impact: 'corte eco' }),
  echoCast: composed(echo, { travel: 'proyectil@hand_r', impact: 'eco chispas' })
};
