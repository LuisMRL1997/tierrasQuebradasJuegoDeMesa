// Preferencias de volumen propias de cada navegador; nunca forman parte de la partida.
export const AUDIO_KEY = 'tq:audio';
export const CHANNELS = Object.freeze(['general', 'music', 'ambience', 'sfx', 'ui']);
export const DEFAULTS = Object.freeze({
  general: 0.8, music: 0.6, ambience: 0.5, sfx: 0.8, ui: 0.5, muted: false, musicMode: 'contextual'
});

export function normalizeSettings(raw) {
  const input = raw && typeof raw === 'object' ? raw : {};
  const settings = { muted: input.muted === true, musicMode: input.musicMode === 'class' ? 'class' : DEFAULTS.musicMode };
  for (const channel of CHANNELS) {
    const value = input[channel];
    settings[channel] = Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : DEFAULTS[channel];
  }
  return settings;
}

export function readSettings(storage) {
  try {
    return normalizeSettings(JSON.parse(storage().getItem(AUDIO_KEY)));
  } catch {
    return normalizeSettings(null);
  }
}

export function writeSettings(storage, settings) {
  try {
    storage().setItem(AUDIO_KEY, JSON.stringify(normalizeSettings(settings)));
    return true;
  } catch {
    return false;
  }
}
