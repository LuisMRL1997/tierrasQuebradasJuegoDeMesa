export const PLAYBACK_SPEEDS = [1, 1.5, 2];
export const PLAYBACK_SPEED_KEY = 'tq:combat-animation-speed';

export function playbackSpeed(value) {
  const speed = Number(value);
  return PLAYBACK_SPEEDS.includes(speed) ? speed : 1;
}

export function readPlaybackSpeed(storage) {
  try {
    return playbackSpeed(storage?.getItem(PLAYBACK_SPEED_KEY));
  } catch {
    return 1;
  }
}

export function writePlaybackSpeed(storage, speed) {
  try {
    storage?.setItem(PLAYBACK_SPEED_KEY, String(playbackSpeed(speed)));
  } catch {
    // El ajuste sigue disponible en esta vista, incluso sin almacenamiento.
  }
}

export function blocksPlaybackInput(events) {
  return events.some(event => event.moved || event.occupancy ||
    (Number.isFinite(event.from) && Number.isFinite(event.to) && (event.from > 0) !== (event.to > 0)));
}

export function playbackBeats(events) {
  const participants = event => event?.from !== undefined && !event.moved && event.sourceId && event.targetId
    ? new Set([event.sourceId, event.targetId]) : null;
  const beats = [];
  for (let index = 0; index < events.length; index++) {
    const event = events[index];
    const beat = [event];
    const first = participants(event);
    const second = participants(events[index + 1]);
    if (first && second && [...second].every(id => !first.has(id))) beat.push(events[++index]);
    beats.push(beat);
  }
  return beats;
}

function automaticActor(event) {
  return ['Enemigo', 'Familiar', 'Resolución'].includes(event?.side);
}

export function beatDuration(beat, standard) {
  return beat.every(automaticActor) && !beat.some(event => event.moved) ? 500 : standard;
}

// Presupuesto orientativo, no un plazo que obligue a ocultar pasos de una horda.
const SOLO_AUTOMATIC_BUDGET = 4000;
const SOLO_AUTOMATIC_MIN = 180;

export function soloBeatDurations(beats) {
  const automatic = beats.map(beat => beat.every(automaticActor));
  const durations = beats.map(beat => beatDuration(beat, 1100));
  const total = durations.reduce((sum, duration, index) => sum + (automatic[index] ? duration : 0), 0);
  const factor = total > SOLO_AUTOMATIC_BUDGET ? SOLO_AUTOMATIC_BUDGET / total : 1;
  return durations.map((duration, index) => automatic[index]
    ? Math.max(SOLO_AUTOMATIC_MIN, duration * factor) : duration);
}
