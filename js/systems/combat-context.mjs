// Proyección de dependencias de combate por sesión.
// Los nombres enumerados son los delegados estables de módulos ya compuestos.
// Las funciones que pueden ser reemplazadas y las propiedades mutables
// permanecen como accesores explícitos en el contexto de la sesión.
const classDependencies = {
  ritesEther: [
    'havens31', 'zone31', 'cast31', 'chosen31', 'descriptions31', 'isBone31', 'ossFree31',
    'skeleton31',
  ],
  waterBaryon: [
    'headsOf', 'headRange', 'waterBonus', 'waterRank',
  ],
  barbarianCombatTalents: [
    'challenged', 'battleHit', 'battleReward', 'chargeFocus', 'combatRank',
    'focusLimit', 'isShot', 'loadedShot', 'recoverBattleFV', 'shockWave',
    'shotBonus', 'shotChoice', 'shotCost', 'shotName', 'shotOptions', 'shotReach',
    'secondWind',
  ],
  echoImitation: [
    'maskOwner29', 'ready29', 'hidden29',
  ],
  radianceMastery: [
    'devotionRest', 'rawFlesh', 'addPain', 'applyRadiantBurnUnit', 'burnPenalty',
    'contrition', 'holyJudgment', 'masteryHeal', 'masteryRange', 'nearestEnemy',
    'painfulBonus', 'sacrificeBonus', 'talRank', 'masteryStart',
  ],
  echoMastery: [
    'freeEchoRest', 'ecoRecover', 'echoFocus',
  ],
  rulesArcane: [
    'acAdjacent', 'acN', 'acOnce', 'acR', 'acUse', 'acTarget',
  ],
  masteryArcane: [
    'acBlind', 'acFadeFinish', 'acRawMove', 'acVisionRange',
  ],
  controlArcane: [
    'acCopies', 'acShift', 'acSpawnCopies', 'acToward', 'slow27',
  ],
  projectilesArcane: [
    'acCount', 'acNum', 'acRecover', 'acStore',
  ],
  offenseArcane: [
    'acFV', 'destiny27',
  ],
  starsArcane: [
    'acStarCount', 'acStarRange', 'star58',
  ],
  distortionBaryon: [
    'distAuto', 'distBoss', 'distAdd', 'distId', 'distOpposed', 'distRank',
    'distDamageCut',
  ],
  necromancyEther: [
    'evCorpse', 'evMap', 'evSkeletons', 'evSpawn', 'evWallCells',
  ],
  resonanceEther: [
    'evDetonate', 'evRes', 'evOffense',
  ],
  techniquesEther: [
    'evOwner', 'evRank',
  ],
  protectionEther: [
    'evShieldSet', 'evArmorSet', 'evTick', 'evPreserve',
  ],
  spectralEther: [
    'freePath', 'grantPath', 'fearCut', 'spectralStrike',
  ],
  airBaryon: [
    'airRank', 'airTargets', 'airZone', 'airZoneTick', 'tailwindProc', 'enemyAirWeak',
  ],
  rulesBaryon: [
    'chaosCount', 'familiarOf', 'freeElement', 'needsTempest', 'specs',
  ],
  earthBaryon: [
    'earthRank',
  ],
  fireBaryon: [
    'fireCritical', 'fireRank',
  ],
  normalityBaryon: [
    'normBlocked', 'normDrain', 'normEnemy', 'normHealCut', 'normInitEnemy', 'normRank',
    'normSummon', 'normTrigger',
  ],
  familiarsBaryon: [
    'petAttack', 'petHas', 'petReset', 'petResonance', 'petSpend', 'stormPets',
    'stormSelectedPet', 'stormSpawn',
  ],
  auraRules: [
    'powerProgress', 'geniusFree', 'powerAttack', 'syncPartyAura', 'usesAura',
    'presenceHit',
  ],
  tempestBaryon: [
    'stormBreathCost', 'stormRank',
  ],
  frostBaryon: [
    'FROST_AMMO', 'FROST_AMMO_SKILLS', 'frostAmmoCount', 'frostAmmoOptions',
    'frostSelected', 'frostAmmoConsume', 'frostChillApply', 'frostConeEnemies',
    'frostShotPreview',
  ],
  electricBaryon: [
    'chainLightning', 'electricChainTargets', 'voltChargeCell',
  ],
  wildBaryon: [
    'wildAmmoOptions', 'wildBladeBase', 'wildPoisonAdd', 'wildBladePoisonAdd',
    'wildDartPoisonAdd', 'wildPoisonTypeCount', 'wildAllPoisonTotal', 'wildRank',
    'wildSelected', 'wildAmmoCount', 'wildAmmoName', 'wildArmorInit', 'wildConsume',
  ],
  echoBorrowing: [
    'adapted', 'echoRank', 'ecoSource', 'ecoBorrow', 'ecoEnemyKeys', 'ecoRestore',
  ],
  enchanterDevices: [
    'ammo32', 'enchantDesc32', 'launcher32', 'load32', 'route32', 'storeShot35',
    'trigger32', 'weapon32',
  ],
  enchanterProjectiles: [
    'ammo35', 'ammoReady33', 'base33', 'bonus35', 'cap35', 'center34', 'count35', 'desc33',
    'eligible35', 'enemyBudget33', 'explosive34', 'install35', 'isShot33', 'left34',
    'limit34', 'limit35', 'maxDur35', 'rate35', 'reach35', 'robot35', 'useAmmo33',
  ],
  enchanterGear: [
    'anchored38', 'bound38', 'claim38', 'explode38', 'free37', 'gear38', 'hook38',
    'length38', 'strip38',
  ],
  enchanterEnchantments: [
    'apply41', 'description40', 'detonate39', 'info39', 'left39', 'ownedDamage40',
    'radius39', 'rounds39', 'tier40', 'weaponHit40',
  ],
  barbarianTechniques: [
    'barbAmmo', 'barbChoice', 'barbImpact', 'bounceOptions', 'choosingBounce', 'comboFree',
    'comboReady', 'coneEnemies', 'counterAttack', 'earnIra', 'generateIra', 'reactiveIra',
    'consumeIra', 'activateFrenzy', 'furyRadius', 'iraRank', 'launchHead', 'refreshFury',
    'rushCell', 'separationLanding', 'takeCry',
    'interceptAttack', 'preparedCounter',
  ],
  enchanterMastery: [
    'bonus47', 'cap45', 'charge46', 'coat44', 'convert46', 'cover44', 'explain44',
    'flareInfo44', 'free44', 'ignite44', 'light44', 'lights44', 'power45', 'steel45',
    'stun44', 'guard44',
  ],
  barbarianMastery: [
    'duration26', 'freeShout', 'guard26', 'hymnRadius', 'isShout24', 'musicDamage',
    'radius26', 'rush26', 'spin25', 'stampRadius',
  ],
  radianceHerbal: [
    'activeHerbal', 'herbalLimit', 'lastFlower', 'territoryIntercept',
  ],
  radianceControl: [
    'igniteVines', 'pullVines',
  ],
  radianceTechniques: [
    'nonlethal', 'radiantAct',
  ],
  echoLinks: [
    'checkLinks', 'echoPulse28', 'ecoClear', 'endSelf28', 'establish', 'loseLink',
  ],
  echoReactions: [
    'resolveResonance', 'trackResonance',
  ],
};

const pipelineDependencies = {
  queryPipeline: [
    'zoneReach31', 'abilityRange', 'availableSkills', 'reachable', 'routes38', 'enemyMove',
    'enemyRange',
  ],
  actionPipelinePrevious: [
    'act31', 'use31', 'valid31', 'aimAct', 'aimValid', 'auraUse', 'baUseOld', 'oldAct25',
    'oldValid25', 'priorAction24', 'use32', 'use33', 'use37', 'use39', 'use44', 'use45',
    'valid32', 'valid38', 'valid44', 'priorValidRadiant',
  ],
  queryPipelinePrevious: [
    'pending31', 'aimPending23', 'oldPending25', 'pending32', 'reach38',
  ],
  skillTextPipelinePrevious: [
    'baDefOld', 'baDescOld', 'def32', 'def33', 'def37', 'def38', 'def39', 'def44', 'def45',
    'desc38', 'desc39', 'desc44', 'desc45', 'descOld33', 'oldDesc32', 'priorDefinition24',
    'desc07',
  ],
  relicCombat: [
    'damage',
  ],
  skillTextPipeline: [
    'skillDef', 'skillDescription',
  ],
  enemyStats: [
    'pick52',
  ],
};

export function createCombatContext(live, sources) {
  const context = Object.defineProperties({}, Object.getOwnPropertyDescriptors(live));
  function add(name, read) {
    if (Object.hasOwn(context, name)) {
      throw new Error('Dependencia de combate duplicada: ' + name);
    }
    Object.defineProperty(context, name, {
      enumerable: true, configurable: true, get: read
    });
  }

  // No leer los módulos todavía: algunos se construyen con este mismo contexto.
  for (const [owner, names] of Object.entries(classDependencies)) {
    for (const name of names) {
      add(name, () => sources.classSystems()[owner][name]);
    }
  }
  for (const [owner, names] of Object.entries(pipelineDependencies)) {
    for (const name of names) {
      add(name, () => sources[owner]()[name]);
    }
  }
  return context;
}
