// Pistas y asociaciones musicales. Aún no hay banda sonora: añade «files» a una pista para que suene.
const track = (volume = 0.8) => ({ channel: 'music', volume, limit: 2, files: [] });

const CLASSES = ['arcanista', 'barbaro', 'aruspice', 'conjurador', 'evocador', 'encantador', 'mistico'];

export const MUSIC_TRACKS = Object.fromEntries([
  'menu', 'creator', 'exploration.default', 'exploration.cazal', 'exploration.interior', 'safe',
  'combat.default', 'combat.boss', 'narrative', 'victory', 'defeat',
  ...CLASSES.flatMap(cls => [`class.${cls}.exploration`, `class.${cls}.combat`])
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
    'cazal-warehouse': 'music.exploration.interior'
  },
  combat: { default: 'music.combat.default', boss: 'music.combat.boss' },
  // Familias por clase; una especialización puede añadirse como «clase:especialización».
  families: Object.fromEntries(CLASSES.map(cls => [cls,
    { exploration: `music.class.${cls}.exploration`, combat: `music.class.${cls}.combat` }]))
});

// De mayor a menor prioridad.
export const MUSIC_PRIORITY = Object.freeze(['outcome', 'narrative', 'boss', 'class', 'combat', 'ambient', 'screen']);
