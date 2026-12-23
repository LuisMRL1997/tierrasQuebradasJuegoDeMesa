import {createSkillDefinitionLayers} from './skill-definition-layers.mjs';

// Las dos cadenas se construyen una vez de dentro hacia fuera, en orden histórico.
// Las capas de clase que todavía consultan sus predecesores reciben la misma función.
export function createSkillTextPipeline(context, systems) {
  const {
    airBaryon,
    barbarianMastery,
    barbarianTechniques,
    distortionBaryon,
    earthBaryon,
    echoBorrowing,
    enchanterDevices,
    enchanterEnchantments,
    enchanterGear,
    enchanterMastery,
    enchanterProjectiles,
    familiarsBaryon,
    fireBaryon,
    masteryArcane,
    normalityBaryon,
    radianceTechniques,
    rulesArcane,
    rulesBaryon,
    techniquesEther,
    tempestBaryon,
    waterBaryon,
    wildBaryon,
  }=systems;
  const common=createSkillDefinitionLayers(context);
  const previous={};
  const capture=(name,handler)=>delegate=>{
    previous[name]=delegate;
    return handler;
  };
  const compose=(base,layers)=>layers.reduce((delegate,layer)=>layer(delegate),base);
  return {
    skillDef:compose(common.base,[
      common.rangeAndForms,
      rulesBaryon.prevSkillDefCJLayer,
      fireBaryon.fireDefLayer,
      airBaryon.airOldDefLayer,
      waterBaryon.waterDefLayer,
      earthBaryon.earthDefLayer,
      common.personalDefinition,
      familiarsBaryon.oldDef094Layer,
      common.rankCost,
      common.ammunitionDefinition,
      wildBaryon.wildDefLayer,
      normalityBaryon.normDefLayer,
      distortionBaryon.distDefLayer,
      tempestBaryon.stormDefLayer,
      techniquesEther.evDefLayer,
      rulesArcane.definitionLayer,
      masteryArcane.definitionLayer,
      common.movementBonus,
      echoBorrowing.skillDefinitionLayer,
      common.basicDamageDescription,
      capture('baDefOld', barbarianTechniques.defineBarbarian),
      capture('priorDefinition24', barbarianMastery.defineHymn),
      capture('def32', enchanterDevices.defineDevices),
      capture('def33', enchanterProjectiles.definePulse),
      capture('def37', enchanterGear.defineMastery),
      capture('def38', enchanterGear.defineGear),
      capture('def39', enchanterEnchantments.defineMissile),
      capture('def44', enchanterMastery.defineCoating),
      capture('def45', enchanterMastery.defineForge),
      common.scalingDefinition,
      common.movementRestriction,
    ]),
    skillDescription:compose(radianceTechniques.skillDescription,[
      capture('desc07', radianceTechniques.describeRadiance),
      rulesBaryon.prevDescCJLayer,
      fireBaryon.fireDescLayer,
      airBaryon.airOldDescLayer,
      waterBaryon.waterDescLayer,
      earthBaryon.earthDescLayer,
      common.personalDescription,
      common.weaponDescription,
      common.ammunitionDescription,
      wildBaryon.wildDescriptionLayer,
      normalityBaryon.normDescLayer,
      distortionBaryon.distDescLayer,
      techniquesEther.evDescLayer,
      techniquesEther.ev108DescLayer,
      rulesArcane.descriptionLayer,
      common.travelDescription,
      capture('baDescOld', barbarianTechniques.describeBarbarian),
      capture('oldDesc32', enchanterDevices.describeDevices),
      capture('descOld33', enchanterProjectiles.describePulse),
      capture('desc38', enchanterGear.describeGear),
      capture('desc39', enchanterEnchantments.describeMissile),
      capture('desc44', enchanterMastery.describeCoating),
      capture('desc45', enchanterMastery.describeForge),
      common.scalingDescription,
    ]),
    previous
  };
}
