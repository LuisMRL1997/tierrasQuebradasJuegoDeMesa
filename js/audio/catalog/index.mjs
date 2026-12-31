// Catálogo completo: añadir o sustituir un sonido no requiere tocar el motor.
import { AMBIENCE_SOUNDS } from './ambience.mjs';
import { COMBAT_SOUNDS } from './combat.mjs';
import { EXPLORATION_SOUNDS } from './exploration.mjs';
import { MAGIC_SOUNDS } from './magic.mjs';
import { MUSIC_TRACKS } from './music.mjs';
import { UI_SOUNDS } from './ui.mjs';

export const SOUND_CATALOG = Object.freeze({
  ...MUSIC_TRACKS, ...AMBIENCE_SOUNDS, ...EXPLORATION_SOUNDS, ...COMBAT_SOUNDS, ...MAGIC_SOUNDS, ...UI_SOUNDS
});
