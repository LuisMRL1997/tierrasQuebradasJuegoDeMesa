import { abilities as aruspiceAbilities } from './classes/aruspice/abilities.mjs';
import { abilities as conjuradorAbilities } from './classes/conjurador/abilities.mjs';
import { abilities as evocadorAbilities } from './classes/evocador/abilities.mjs';
import { abilities as arcanistaAbilities } from './classes/arcanista/abilities.mjs';
import { abilities as barbaroAbilities } from './classes/barbaro/abilities.mjs';
import { abilities as encantadorAbilities } from './classes/encantador/abilities.mjs';
import { abilities as misticoAbilities } from './classes/mistico/abilities.mjs';
import { commonAbilities } from './common-abilities.mjs';

export const S = {
  gold: commonAbilities.gold,
  heal: aruspiceAbilities.heal,
  boost: aruspiceAbilities.boost,
  bomb: conjuradorAbilities.bomb,
  beetle: conjuradorAbilities.beetle,
  normal: conjuradorAbilities.normal,
  viridian: evocadorAbilities.viridian,
  barrier: evocadorAbilities.barrier,
  liberate: evocadorAbilities.liberate,
  laser: arcanistaAbilities.laser,
  teleport: arcanistaAbilities.teleport,
  chrono: arcanistaAbilities.chrono,
  strike: barbaroAbilities.strike,
  cry: barbaroAbilities.cry,
  charge: barbaroAbilities.charge,
  pulse: encantadorAbilities.pulse,
  jet: encantadorAbilities.jet,
  echo: misticoAbilities.echo,
  link: misticoAbilities.link,
  echoGuard: misticoAbilities.echoGuard,
  hit: commonAbilities.hit,
  move: commonAbilities.move
};
