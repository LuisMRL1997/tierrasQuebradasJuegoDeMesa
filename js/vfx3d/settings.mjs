// Preferencia visual por dispositivo; nunca forma parte de la partida guardada.
import { QUALITY } from './runtime.mjs';

export const QUALITY_KEY = 'tq:vfx-quality';

export function readQuality(storage) {
  try {
    const value = storage?.getItem(QUALITY_KEY);
    return Object.hasOwn(QUALITY, value) ? value : 'medium';
  } catch {
    return 'medium';
  }
}

export function writeQuality(storage, value) {
  if (!Object.hasOwn(QUALITY, value)) return false;
  try {
    storage.setItem(QUALITY_KEY, value);
    return true;
  } catch {
    return false;
  }
}
