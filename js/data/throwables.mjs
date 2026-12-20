export const THROW_ITEMS = {
  "knife": {
    "skill": "throwKnife",
    "name": "Cuchillo",
    "bonus": 2,
    "range": 1
  },
  "stone": {
    "skill": "throwStone",
    "name": "Piedra",
    "bonus": 0,
    "range": 0
  },
  "shuriken": {
    "skill": "throwShuriken",
    "name": "Shuriken",
    "bonus": 4,
    "range": 2
  },
  "disc": {
    "skill": "throwDisc",
    "name": "Disco cortante",
    "bonus": 6,
    "range": 3
  },
  "tomahawk": {
    "skill": "throwTomahawk",
    "name": "Tomahawk",
    "bonus": 8,
    "range": 1
  }
};

export const AMMO_BAGS = {
  "knife": {
    "name": "Bolsa de cuchillos",
    "counts": [
      5,
      10,
      15,
      20,
      25
    ],
    "prices": [
      5,
      8,
      12,
      16
    ]
  },
  "shuriken": {
    "name": "Bolsa de shurikens",
    "counts": [
      0,
      3,
      6,
      9,
      12
    ],
    "prices": [
      10,
      15,
      20,
      25
    ]
  },
  "disc": {
    "name": "Estuche de discos cortantes",
    "counts": [
      0,
      1,
      2,
      3,
      4,
      5
    ],
    "prices": [
      15,
      22,
      30,
      40,
      50
    ]
  },
  "stone": {
    "name": "Bolsa de piedras",
    "counts": [
      0,
      7
    ],
    "prices": [
      5
    ]
  }
};

export const THROW_SKILLS = Object.fromEntries(
  Object.entries(THROW_ITEMS).map(([key, item]) => [item.skill, key])
);
