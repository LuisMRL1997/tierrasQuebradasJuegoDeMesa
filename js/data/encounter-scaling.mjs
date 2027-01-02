// Escalado declarativo. «extra» son los niveles por encima de 1 (media del grupo);
// «allies», los personajes además del primero. Cada «every» indica cada cuántos suma 1.
export const SCALING_PROFILES = Object.freeze({
  fixed: {},
  swarm: { hpPerLevel: { gain: 1, every: 2 }, damagePerLevel: { gain: 1, every: 4 } },
  urban: { hpPerLevel: { gain: 2, every: 1 }, damagePerLevel: { gain: 1, every: 3 } },
  boss: {
    hpPerLevel: { gain: 4, every: 1 }, damagePerLevel: { gain: 1, every: 3 },
    hpPerAlly: 0.7, damagePerAlly: { gain: 1, every: 2 }, armorPerAlly: { gain: 1, every: 2 },
    extraActionAt: 3
  }
});

// groups: enemigos por personaje (swarm) o composición fija más un refuerzo por aliado (urban).
export const ENCOUNTERS = Object.freeze({
  sewerSnakes: { profile: 'swarm', perHero: { serpent: 3 }, xp: 18, coinsPerFoe: 1 },
  dumpRats: { profile: 'swarm', perHero: { rat: 5 }, xp: 12, coinsPerFoe: 1, loot: 'ratRelics' },
  alleyThugs: { profile: 'urban', base: ['thug', 'knifer'], reinforcements: ['burglar', 'thug', 'knifer'], xp: 25, coinsPerFoe: 5 },
  alleyBurglars: { profile: 'urban', base: ['burglar', 'knifer'], reinforcements: ['thug', 'burglar', 'bruiser'], xp: 22, coinsPerFoe: 5 },
  alleyBruisers: { profile: 'urban', base: ['bruiser', 'thug'], reinforcements: ['knifer', 'burglar', 'thug'], xp: 32, coinsPerFoe: 6 },
  sewerCrocodile: { profile: 'boss', base: ['sewerCrocodile'], xp: 85, coinsPerHero: 12, loot: 'crocodileHide' },
  mobsterBoss: { profile: 'boss', base: ['mobster'], xp: 100, coinsPerHero: 18, loot: 'mobsterLedger' },
  caveRatsTunnel: { profile: 'fixed', base: ['rat', 'rat'], perExtraHero: { rat: 1 }, xp: 10, coinsPerFoe: 1 },
  caveRatsFork: { profile: 'fixed', base: ['rat', 'rat', 'rat'], perExtraHero: { rat: 1 }, xp: 12, coinsPerFoe: 1 },
  caveRatsRoots: { profile: 'fixed', base: ['rat', 'rat', 'rat', 'rat'], perExtraHero: { rat: 1 }, xp: 15, coinsPerFoe: 1 },
  ratPrince: { profile: 'fixed', base: ['ratPrince', 'rat', 'rat'], perExtraHero: { rat: 1 }, xp: 75, coinsPerHero: 12, loot: 'ratPrince' },
  collectorRats: { profile: 'fixed', base: ['rat', 'rat', 'rat'], perExtraHero: { rat: 1 }, xp: 13, coinsPerFoe: 1 },
  sluiceSnakes: { profile: 'swarm', base: ['serpent', 'serpent'], perExtraHero: { serpent: 1 }, xp: 19, coinsPerFoe: 1 },
  mafiaWatch: { profile: 'urban', base: ['thug', 'burglar'], reinforcements: ['knifer', 'burglar', 'thug'], xp: 29, coinsPerFoe: 5 },
  mafiaCollectors: { profile: 'urban', base: ['bruiser', 'burglar', 'knifer'], reinforcements: ['thug', 'burglar', 'bruiser'], xp: 46, coinsPerFoe: 6 }
});
