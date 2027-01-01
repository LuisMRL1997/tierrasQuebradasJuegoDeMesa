// Las familias de clase sin grabación dejan paso a las pistas generales.
const track = (files = [], loop = true) => ({ channel: 'music', volume: 0.8, limit: 2, files, loop });

const CLASSES = ['arcanista', 'barbaro', 'aruspice', 'conjurador', 'evocador', 'encantador', 'mistico'];

// Especializaciones elementales del Zahorí, con las claves de sus talentos.
export const MUSIC_ELEMENTS = Object.freeze(['fire', 'water', 'air', 'earth', 'wild', 'frost', 'electric', 'normality', 'distortion']);
const FAMILY_NAMES = [...CLASSES, ...MUSIC_ELEMENTS.map(element => `conjurador.${element}`)];
const family = name => ({ exploration: `music.class.${name}.exploration`, combat: `music.class.${name}.combat` });

const baseTracks = [
  'menu', 'creator', 'exploration.default', 'exploration.cazal', 'exploration.interior',
  'exploration.sewers', 'exploration.mafia', 'safe', 'combat.default', 'combat.boss', 'narrative',
  'victory', 'defeat', 'combat.intense'
];
export const MUSIC_TRACKS = Object.fromEntries([
  ...baseTracks.map(name => [`music.${name}`, track(
    [`assets/audio/music/${name.replaceAll('.', '-')}.mp3`], name !== 'victory' && name !== 'defeat'
  )]),
  ...FAMILY_NAMES.flatMap(name => [`music.class.${name}.exploration`, `music.class.${name}.combat`]
    .map(id => [id, track()]))
]);

export const COMBAT_INTENSITY = 'music.combat.intense';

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
    'cazal-sewers': 'music.exploration.sewers',
    'cazal-mafia-house': 'music.exploration.mafia'
  },
  combat: { default: 'music.combat.default', boss: 'music.combat.boss' },
  // Familias por clase; una especialización puede añadirse como «clase:especialización».
  families: Object.fromEntries(CLASSES.map(cls => [cls, family(cls)])),
  specializations: Object.fromEntries(MUSIC_ELEMENTS.map(element =>
    [`conjurador:${element}`, family(`conjurador.${element}`)]))
});

// De mayor a menor prioridad.
export const MUSIC_PRIORITY = Object.freeze(['outcome', 'narrative', 'boss', 'class', 'combat', 'ambient', 'screen']);
