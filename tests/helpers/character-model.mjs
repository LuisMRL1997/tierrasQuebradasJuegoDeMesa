// Modelo de personaje real, sin DOM ni evaluación de código fuente.
import * as catalogs from '../../js/data/catalogs.mjs';
import {TALENT_GROUPS} from '../../js/data/talents.mjs';
import {createCharacterRuleDefinitions} from '../../js/data/character-rule-definitions.mjs';
import {createClassSystems} from '../../js/systems/combat-class-composition.mjs';
import {createCharacterLearning} from '../../js/systems/character-learning.mjs';
import {createCharacterTalents} from '../../js/systems/character-talents.mjs';
import {createCharacterEquipment} from '../../js/systems/character-equipment.mjs';
import {createPlayerAttributes} from '../../js/systems/player-attributes.mjs';
import {markCount} from '../../js/systems/combat-status.mjs';
import {createPlayerStats, isAreaSkill} from '../../js/systems/player-stats.mjs';
import {createBoardQueries} from '../../js/systems/combat-geometry.mjs';
import * as relics from '../../js/systems/relics.mjs';
import {traitAttribute} from '../../js/systems/traits.mjs';
import {createTalentViews} from '../../js/ui/talents.mjs';

export function characterModel() {
  const data = structuredClone({...catalogs});
  const c = {
    ...data, TALENT_GROUPS: structuredClone(TALENT_GROUPS),
    state: null, draft: [], auraLoading: null, ecoCtx: null, acRawVision: 0,
    markCount,
    get loading(){return this.auraLoading},
    get echo(){return this.ecoCtx},
    get rawVision(){return this.acRawVision}
  };
  Object.assign(c, createCharacterRuleDefinitions(c.TAL,c.TALENT_GROUPS));
  Object.assign(c, createBoardQueries(()=>c.state));
  const systems=createClassSystems(c);
  const owners={
    rulesBaryon:['specs','freeElement','specLimit','needsTempest'],
    distortionBaryon:['distOpposed','distCount','distMoveCut'],
    tempestBaryon:['stormRank'],
    echoBorrowing:['echoRank','adapted','ecoRestore'],
    echoImitation:['ready29'],
    enchanterDevices:['weapon32'],
    enchanterGear:['gear38'],
    enchanterProjectiles:['robot35','isShot33'],
    enchanterMastery:['power45','cap45'],
    radianceMastery:['talRank'],
    techniquesEther:['evRank'],
    masteryEther:['evStrikeRank'],
    rulesArcane:['acR'],
    masteryArcane:['acFade'],
    earthBaryon:['earthGuard'],
    ritesEther:['zone31'],
    barbarianCombatTalents:['combatRank'],
    auraRules:['auraContext']
  };
  for(const [owner,names] of Object.entries(owners)){
    for(const name of names){
      if(typeof systems[owner][name]!=='function')throw new Error('Dependencia desconocida: '+name);
      c[name]=systems[owner][name];
    }
  }
  Object.assign(c, createCharacterLearning(c), createCharacterTalents(c,systems), createCharacterEquipment(c));
  c.equippedRelicDefs=p=>relics.equippedRelicDefs(p,c.state?.relicInventory);
  c.traitAttribute=(p,i)=>traitAttribute(p,i,c.state?.party,c.state?.traits);
  c.hasRelic=(p,k)=>relics.hasRelic(p,k,c.state?.relicInventory);
  c.relicCap=p=>relics.relicCapacity(p,{traitAttribute:c.traitAttribute,partyAura:c.partyAura});
  c.isArea58=(p,k)=>isAreaSkill(c.areas58,p,k,c);
  Object.assign(c,createPlayerAttributes(c,c));
  Object.assign(c,createPlayerStats(c,c));
  Object.assign(c,createTalentViews(c));
  return c;
}
