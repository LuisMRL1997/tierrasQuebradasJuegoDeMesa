// Las huellas históricas cubren el catálogo sin las piezas únicas añadidas al final.
import { ARM, CROCODILE_CUIRASS_ID } from '../../js/data/armor.mjs';
import { SERPENT_DAGGER_ID, WEAP, WEAPON_FAMILY, WREQ } from '../../js/data/weapons.mjs';

export const historicWeapons = WEAP.slice(0, SERPENT_DAGGER_ID);
export const historicRequirements = WREQ.slice(0, SERPENT_DAGGER_ID);
export const historicFamilies = WEAPON_FAMILY.slice(0, SERPENT_DAGGER_ID);
export const historicArmor = ARM.slice(0, CROCODILE_CUIRASS_ID);
