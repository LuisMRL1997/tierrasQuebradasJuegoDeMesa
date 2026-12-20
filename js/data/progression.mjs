export const BOOKS = {
  "strength": {
    "name": "Manual de Fuerza",
    "attribute": 0,
    "icon": "📕",
    "desc": "+1 Fuerza permanente."
  },
  "agility": {
    "name": "Manual de Agilidad",
    "attribute": 1,
    "icon": "📕",
    "desc": "+1 Agilidad permanente."
  },
  "intellect": {
    "name": "Manual de Intelecto",
    "attribute": 2,
    "icon": "📕",
    "desc": "+1 Intelecto y 1 punto de habilidad permanente."
  },
  "cunning": {
    "name": "Manual de Astucia",
    "attribute": 3,
    "icon": "📕",
    "desc": "+1 Astucia permanente."
  },
  "endurance": {
    "name": "Manual de Aguante",
    "attribute": 4,
    "icon": "📕",
    "desc": "+1 Aguante permanente."
  },
  "spirit": {
    "name": "Manual de Espíritu",
    "attribute": 5,
    "icon": "📕",
    "desc": "+1 Espíritu permanente."
  },
  "versatility": {
    "name": "Manual de Versatilidad",
    "attribute": 6,
    "icon": "📕",
    "desc": "+1 Versatilidad permanente."
  },
  "luck": {
    "name": "Manual de Suerte",
    "attribute": 7,
    "icon": "📕",
    "desc": "+1 Suerte permanente."
  },
  "mastery": {
    "name": "Manual de Maestría",
    "attribute": 8,
    "icon": "📕",
    "desc": "+1 Maestría permanente."
  },
  "dexterity": {
    "name": "Manual de Destreza",
    "attribute": 9,
    "icon": "📕",
    "desc": "+1 Destreza permanente."
  },
  "talent": {
    "name": "Libro de Talentos",
    "talent": true,
    "icon": "📘",
    "desc": "+1 punto de talento para gastar libremente."
  }
};

export const TRAITS = {
  "constitution": {
    "name": "Constitución",
    "attrs": {
      "0": 1,
      "4": 1
    }
  },
  "dynamism": {
    "name": "Dinamismo",
    "attrs": {
      "1": 1,
      "6": 1
    }
  },
  "illumination": {
    "name": "Iluminación",
    "attrs": {
      "2": 1,
      "5": 1
    }
  },
  "ingenuity": {
    "name": "Ingenio",
    "attrs": {
      "3": 1,
      "7": 1
    }
  },
  "mastery": {
    "name": "Dominio",
    "attrs": {
      "8": 2
    }
  },
  "discipline": {
    "name": "Disciplina",
    "attrs": {
      "0": 1,
      "9": 1
    }
  },
  "acrobatics": {
    "name": "Acrobacia",
    "attrs": {
      "1": 1,
      "9": 1
    }
  },
  "survival": {
    "name": "Supervivencia",
    "attrs": {
      "4": 1,
      "6": 1
    }
  },
  "concentration": {
    "name": "Concentración",
    "attrs": {
      "5": 1,
      "8": 1
    }
  },
  "erudition": {
    "name": "Erudición",
    "attrs": {
      "2": 1,
      "3": 1
    }
  },
  "precision": {
    "name": "Precisión",
    "attrs": {
      "7": 1,
      "9": 1
    }
  },
  "determination": {
    "name": "Determinación",
    "attrs": {
      "4": 1,
      "5": 1
    }
  },
  "intuition": {
    "name": "Intuición",
    "attrs": {
      "6": 1,
      "7": 1
    }
  },
  "perfectionism": {
    "name": "Perfeccionismo",
    "attrs": {
      "8": 1,
      "9": 1
    }
  },
  "strategy": {
    "name": "Estrategia",
    "attrs": {
      "2": 1,
      "6": 1
    }
  },
  "tenacity": {
    "name": "Tenacidad",
    "attrs": {
      "0": 1,
      "5": 1
    }
  },
  "instinct": {
    "name": "Instinto",
    "attrs": {
      "1": 1,
      "7": 1
    }
  },
  "awakening": {
    "name": "Despertar",
    "attrs": {
      "3": 1,
      "8": 1
    }
  },
  "versatility": {
    "name": "Polivalencia",
    "attrs": {
      "6": 2
    }
  },
  "training": {
    "name": "Entrenamiento",
    "attrs": {
      "9": 2
    }
  }
};

export const REWARD_CHANCES = Object.freeze({
  "relic": 50,
  "attributeBook": 40,
  "talentBook": 10
});
