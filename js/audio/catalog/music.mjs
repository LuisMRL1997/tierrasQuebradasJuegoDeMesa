// Pistas y asociaciones musicales. Aún no hay banda sonora: añade «files» a una pista para que suene.
const track = (volume = 0.8) => ({ channel: 'music', volume, limit: 2, files: [] });

const CLASSES = ['arcanista', 'barbaro', 'aruspice', 'conjurador', 'evocador', 'encantador', 'mistico'];

// Especializaciones elementales del Zahorí, con las claves de sus talentos.
export const MUSIC_ELEMENTS = Object.freeze(['fire', 'water', 'air', 'earth', 'wild', 'frost', 'electric', 'normality', 'distortion']);
const FAMILY_NAMES = [...CLASSES, ...MUSIC_ELEMENTS.map(element => `conjurador.${element}`)];
const family = name => ({ exploration: `music.class.${name}.exploration`, combat: `music.class.${name}.combat` });

export const MUSIC_TRACKS = Object.fromEntries([
  'menu', 'creator', 'exploration.default', 'exploration.cazal', 'exploration.interior', 'safe',
  'combat.default', 'combat.boss', 'narrative', 'victory', 'defeat',
  ...FAMILY_NAMES.flatMap(name => [`class.${name}.exploration`, `class.${name}.combat`])
].map(name => [`music.${name}`, track()]));

export const MUSIC_MAP = Object.freeze({
  menu: 'music.menu',
  creator: 'music.creator',
  safe: 'music.safe',
  narrative: 'music.narrative',
  victory: 'music.victory',
  defeat: 'music.defeat',
  exploration: {
    default: 'music.exploration.default',
    'alveric-office': 'music.safe',
    'cazal-streets': 'music.exploration.cazal',
    'cazal-warehouse': 'music.exploration.interior',
    'cazal-sewers': 'music.exploration.interior',
    'cazal-mafia-house': 'music.exploration.interior'
  },
  combat: { default: 'music.combat.default', boss: 'music.combat.boss' },
  // Familias por clase; una especialización puede añadirse como «clase:especialización».
  families: Object.fromEntries(CLASSES.map(cls => [cls, family(cls)])),
  specializations: Object.fromEntries(MUSIC_ELEMENTS.map(element =>
    [`conjurador:${element}`, family(`conjurador.${element}`)]))
});

// De mayor a menor prioridad.
export const MUSIC_PRIORITY = Object.freeze(['outcome', 'narrative', 'boss', 'class', 'combat', 'ambient', 'screen']);
