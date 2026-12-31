// Reúne los metadatos declarados junto a cada catálogo.
import { skillMetadata as arcanistaSkills } from './classes/arcanista/abilities.mjs';
import { talents as arcanistaCatalog, talentMetadata as arcanistaTalents } from './classes/arcanista/talents.mjs';
import { skillMetadata as aruspiceSkills } from './classes/aruspice/abilities.mjs';
import { talents as aruspiceCatalog, talentMetadata as aruspiceTalents } from './classes/aruspice/talents.mjs';
import { skillMetadata as barbaroSkills } from './classes/barbaro/abilities.mjs';
import { talents as barbaroCatalog, talentMetadata as barbaroTalents } from './classes/barbaro/talents.mjs';
import { skillMetadata as conjuradorSkills } from './classes/conjurador/abilities.mjs';
import { talents as conjuradorCatalog, talentMetadata as conjuradorTalents } from './classes/conjurador/talents.mjs';
import { skillMetadata as encantadorSkills } from './classes/encantador/abilities.mjs';
import { talents as encantadorCatalog, talentMetadata as encantadorTalents } from './classes/encantador/talents.mjs';
import { skillMetadata as evocadorSkills } from './classes/evocador/abilities.mjs';
import { talents as evocadorCatalog, talentMetadata as evocadorTalents } from './classes/evocador/talents.mjs';
import { skillMetadata as misticoSkills } from './classes/mistico/abilities.mjs';
import { talents as misticoCatalog, talentMetadata as misticoTalents } from './classes/mistico/talents.mjs';
import { skillMetadata as commonSkills } from './common-abilities.mjs';

export const PROGRESSION_METADATA = Object.freeze({
  skills: {
    ...commonSkills,
    ...arcanistaSkills,
    ...aruspiceSkills,
    ...barbaroSkills,
    ...conjuradorSkills,
    ...encantadorSkills,
    ...evocadorSkills,
    ...misticoSkills
  },
  talents: {
    ...arcanistaTalents,
    ...aruspiceTalents,
    ...barbaroTalents,
    ...conjuradorTalents,
    ...encantadorTalents,
    ...evocadorTalents,
    ...misticoTalents
  }
});

// Talentos de cada clase, para consultar el repertorio completo.
export const CLASS_TALENTS = Object.freeze({
  arcanista: Object.keys(arcanistaCatalog),
  aruspice: Object.keys(aruspiceCatalog),
  barbaro: Object.keys(barbaroCatalog),
  conjurador: Object.keys(conjuradorCatalog),
  encantador: Object.keys(encantadorCatalog),
  evocador: Object.keys(evocadorCatalog),
  mistico: Object.keys(misticoCatalog)
});
