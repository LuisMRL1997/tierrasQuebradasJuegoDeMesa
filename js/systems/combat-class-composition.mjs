// Composición por sesión de los sistemas de clase. No consulta el estado al crearlos.
import * as auraCombat from './aura-combat.mjs';
import * as radianceCombat from './radiance-combat.mjs';
import * as baryonCombat from './baryon-combat.mjs';
import * as etherCombat from './ether-combat.mjs';
import * as arcaneCombat from './arcane-combat.mjs';
import * as echoCombat from './echo-combat.mjs';

export function createClassSystems(context, random = () => Math.random()) {
  return {
    auraRules: auraCombat.createAuraRules(context),
    barbarianTechniques: auraCombat.createBarbarianTechniques(context),
    barbarianCombatTalents: auraCombat.createBarbarianCombatTalents(context),
    barbarianMastery: auraCombat.createBarbarianMastery(context),
    enchanterDevices: auraCombat.createEnchanterDevices(context),
    enchanterProjectiles: auraCombat.createEnchanterProjectiles(context),
    enchanterGear: auraCombat.createEnchanterGear(context),
    enchanterEnchantments: auraCombat.createEnchanterEnchantments(context),
    enchanterMastery: auraCombat.createEnchanterMastery(context),
    radianceTechniques: radianceCombat.createRadianceTechniques(context),
    radianceMastery: radianceCombat.createRadianceMastery(context, random),
    radianceHerbal: radianceCombat.createRadianceHerbal(context),
    radianceControl: radianceCombat.createRadianceControl(context),
    rulesBaryon: baryonCombat.createBaryonRules(context, random),
    fireBaryon: baryonCombat.createBaryonFire(context),
    airBaryon: baryonCombat.createBaryonAir(context),
    waterBaryon: baryonCombat.createBaryonWater(context),
    earthBaryon: baryonCombat.createBaryonEarth(context),
    familiarsBaryon: baryonCombat.createBaryonFamiliars(context),
    wildBaryon: baryonCombat.createBaryonWild(context, random),
    normalityBaryon: baryonCombat.createBaryonNormality(context),
    distortionBaryon: baryonCombat.createBaryonDistortion(context),
    tempestBaryon: baryonCombat.createBaryonTempest(context),
    frostBaryon: baryonCombat.createBaryonFrost(context),
    electricBaryon: baryonCombat.createBaryonElectric(context),
    techniquesEther: etherCombat.createEtherTechniques(context),
    necromancyEther: etherCombat.createEtherNecromancy(context),
    protectionEther: etherCombat.createEtherProtection(context),
    resonanceEther: etherCombat.createEtherResonance(context),
    spectralEther: etherCombat.createEtherSpectral(context),
    masteryEther: etherCombat.createEtherMastery(context),
    ritesEther: etherCombat.createEtherRites(context),
    rulesArcane: arcaneCombat.createArcaneRules(context),
    projectilesArcane: arcaneCombat.createArcaneProjectiles(context),
    offenseArcane: arcaneCombat.createArcaneOffense(context),
    controlArcane: arcaneCombat.createArcaneControl(context),
    techniquesArcane: arcaneCombat.createArcaneTechniques(context),
    turnsArcane: arcaneCombat.createArcaneTurns(context),
    masteryArcane: arcaneCombat.createArcaneMastery(context),
    starsArcane: arcaneCombat.createArcaneStars(context),
    echoBorrowing: echoCombat.createEchoBorrowing(context),
    echoLinks: echoCombat.createEchoLinks(context),
    echoMastery: echoCombat.createEchoMastery(context),
    echoImitation: echoCombat.createEchoImitation(context),
    echoReactions: echoCombat.createEchoReactions(context),
    echoActions: echoCombat.createEchoActions(context),
    echoTurns: echoCombat.createEchoTurns(context),
  };
}
