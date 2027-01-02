// Enemigos propios de la región: estadísticas de nivel 1 y técnicas declarativas.
export const FOE_SKILLS = Object.freeze({
  lowBlow: { name: 'Golpe bajo', cooldown: 3, damage: 1, effect: 'root' },
  slash: { name: 'Navajazo', cooldown: 2, damage: 0, effect: 'bleed' },
  crowbar: { name: 'Palancazo', cooldown: 3, damage: 1, effect: 'wear' },
  deathRoll: { name: 'Giro mortal', cooldown: 3, damage: 2, effect: 'root' },
  crushingJaws: { name: 'Mandíbula trituradora', cooldown: 2, damage: 1, effect: 'wear' },
  pointBlank: { name: 'Disparo a quemarropa', cooldown: 3, damage: 2, effect: null },
  caneStrike: { name: 'Bastonazo', cooldown: 2, damage: 1, effect: 'wear' },
  bribedMedic: { name: 'Matasanos a sueldo', cooldown: 4, damage: 0, effect: 'heal' }
});

const foe = entry => Object.freeze({
  armor: 0, armorDur: 0, range: 1, mobility: 2, agility: 2, actions: 1, skills: [], venomous: false, tactic: 'default', ...entry
});

export const REGION_FOES = Object.freeze({
  serpent: foe({ tactic: 'venom', name: 'Serpiente', hp: 3, dmg: 1, venomous: true, agility: 3 }),
  rat: foe({ tactic: 'pack', name: 'Rata', hp: 3, dmg: 1, agility: 4 }),
  ratPrince: foe({ tactic: 'packLeader', name: 'Príncipe Rata', boss: true, hp: 5, dmg: 3, armor: 1, armorDur: 3, agility: 3, actions: 2 }),
  sewerCrocodile: foe({ tactic: 'territorial', name: 'Cocodrilo de las alcantarillas', boss: true, hp: 22, dmg: 3, armor: 1, armorDur: 3, actions: 2, skills: ['deathRoll', 'crushingJaws'] }),
  thug: foe({ tactic: 'gang', name: 'Malandro', hp: 7, dmg: 2, skills: ['lowBlow'] }),
  knifer: foe({ tactic: 'opportunist', name: 'Navajero', hp: 5, dmg: 2, mobility: 3, agility: 4, skills: ['slash'] }),
  burglar: foe({ tactic: 'skirmisher', name: 'Ladrón', hp: 6, dmg: 2, range: 3, agility: 3 }),
  bruiser: foe({ tactic: 'breaker', name: 'Matón con palanca', hp: 9, dmg: 2, armor: 1, armorDur: 2, skills: ['crowbar'] }),
  mobster: foe({ tactic: 'gangLeader', name: 'Mafioso', boss: true, hp: 24, dmg: 3, range: 3, armor: 1, armorDur: 4, actions: 2, agility: 3, skills: ['pointBlank', 'caneStrike', 'bribedMedic'] })
});

export const isRegionBoss = unit => REGION_FOES[unit?.foeKind]?.boss === true;
