// Validación pura de perfiles, resultados del test, preferencias y nombres comunitarios.
// Reutiliza los identificadores estables de clase del motor sin depender de nombres de presentación.
import { C } from '../data/class-catalog.mjs';

export const DEFAULT_CLASS_IDS = Object.freeze(Object.keys(C));
export const PRIVACY_MODES = Object.freeze(['private', 'community_name_only']);
export const MAX_DISPLAY_NAME_LENGTH = 40;
export const MAX_CHARACTER_NAME_LENGTH = 40;
export const MAX_QUIZ_VERSION_LENGTH = 32;

const CONTROL_CHAR_PATTERN = /[\u0000-\u001f\u007f]/;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isPlainRecord(value) {
  if (value === null || typeof value !== 'object') {
    return false;
  }
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function classIdSet(validClassIds) {
  const list = Array.isArray(validClassIds) ? validClassIds : DEFAULT_CLASS_IDS;
  return new Set(list.filter(id => typeof id === 'string' && id.length > 0));
}

export function isValidClassId(classId, validClassIds = DEFAULT_CLASS_IDS) {
  return typeof classId === 'string' && classIdSet(validClassIds).has(classId);
}

export function normalizeSafeText(value, maxLength, fieldLabel) {
  if (typeof value !== 'string') {
    return { ok: false, error: 'INVALID_TEXT', message: `${fieldLabel} debe ser texto.` };
  }
  const trimmed = value.trim();
  if (!trimmed) {
    return { ok: false, error: 'EMPTY_TEXT', message: `${fieldLabel} no puede estar vacío.` };
  }
  if (CONTROL_CHAR_PATTERN.test(trimmed)) {
    return { ok: false, error: 'INVALID_CHARACTERS', message: `${fieldLabel} contiene caracteres de control no permitidos.` };
  }
  if (trimmed.length > maxLength) {
    return { ok: false, error: 'TEXT_TOO_LONG', message: `${fieldLabel} supera el máximo de ${maxLength} caracteres.` };
  }
  return { ok: true, value: trimmed };
}

export function validateEmail(email) {
  if (typeof email !== 'string') {
    return { ok: false, error: 'INVALID_EMAIL', message: 'El correo electrónico debe ser texto.' };
  }
  const trimmed = email.trim().toLowerCase();
  if (!trimmed || trimmed.length > 254 || CONTROL_CHAR_PATTERN.test(trimmed) || !EMAIL_PATTERN.test(trimmed)) {
    return { ok: false, error: 'INVALID_EMAIL', message: 'Introduce un correo electrónico válido.' };
  }
  return { ok: true, value: trimmed };
}

export function validatePassword(password) {
  if (typeof password !== 'string' || password.length < 8 || password.length > 128) {
    return { ok: false, error: 'INVALID_PASSWORD', message: 'La contraseña debe tener entre 8 y 128 caracteres.' };
  }
  return { ok: true, value: password };
}

export function validateProfileInput(input) {
  if (!isPlainRecord(input)) {
    return { ok: false, error: 'INVALID_PROFILE', message: 'Los datos del perfil no son válidos.' };
  }
  const nameResult = normalizeSafeText(input.displayName, MAX_DISPLAY_NAME_LENGTH, 'El nombre visible');
  if (!nameResult.ok) {
    return nameResult;
  }
  return { ok: true, value: { displayName: nameResult.value } };
}

export function validatePrivacyMode(visibility) {
  if (typeof visibility !== 'string' || !PRIVACY_MODES.includes(visibility)) {
    return {
      ok: false,
      error: 'INVALID_PRIVACY_MODE',
      message: 'La configuración de privacidad debe ser "private" o "community_name_only".'
    };
  }
  return { ok: true, value: visibility };
}

export function validateQuizResultInput(input, validClassIds = DEFAULT_CLASS_IDS) {
  if (!isPlainRecord(input)) {
    return { ok: false, error: 'INVALID_QUIZ_RESULT', message: 'El resultado del test no es válido.' };
  }
  if (!isValidClassId(input.classId, validClassIds)) {
    return { ok: false, error: 'UNKNOWN_CLASS_ID', message: 'La clase obtenida no existe en el catálogo vigente.' };
  }
  const nameResult = normalizeSafeText(input.characterName, MAX_CHARACTER_NAME_LENGTH, 'El nombre del personaje');
  if (!nameResult.ok) {
    return nameResult;
  }
  const versionResult = normalizeSafeText(input.quizVersion, MAX_QUIZ_VERSION_LENGTH, 'La versión del test');
  if (!versionResult.ok) {
    return versionResult;
  }
  const visibility = input.visibility === undefined ? 'private' : input.visibility;
  const privacyResult = validatePrivacyMode(visibility);
  if (!privacyResult.ok) {
    return privacyResult;
  }
  let completedAt = null;
  if (input.completedAt !== undefined && input.completedAt !== null) {
    const parsed = new Date(input.completedAt);
    if (Number.isNaN(parsed.getTime())) {
      return { ok: false, error: 'INVALID_DATE', message: 'La fecha de realización del test no es válida.' };
    }
    completedAt = parsed.toISOString();
  }
  return {
    ok: true,
    value: {
      classId: input.classId,
      characterName: nameResult.value,
      quizVersion: versionResult.value,
      visibility: privacyResult.value,
      ...(completedAt ? { completedAt } : {})
    }
  };
}

export function validateCharacterPreferencesInput(input, validClassIds = DEFAULT_CLASS_IDS) {
  if (!isPlainRecord(input)) {
    return { ok: false, error: 'INVALID_PREFERENCES', message: 'Las preferencias de personaje no son válidas.' };
  }
  let preferredClassId = null;
  if (input.preferredClassId !== undefined && input.preferredClassId !== null && input.preferredClassId !== '') {
    if (!isValidClassId(input.preferredClassId, validClassIds)) {
      return { ok: false, error: 'UNKNOWN_CLASS_ID', message: 'La clase preferida no existe en el catálogo vigente.' };
    }
    preferredClassId = input.preferredClassId;
  }
  let preferredCharacterName = null;
  if (input.preferredCharacterName !== undefined && input.preferredCharacterName !== null && input.preferredCharacterName !== '') {
    const nameResult = normalizeSafeText(input.preferredCharacterName, MAX_CHARACTER_NAME_LENGTH, 'El nombre preferido');
    if (!nameResult.ok) {
      return nameResult;
    }
    preferredCharacterName = nameResult.value;
  }
  if (typeof input.shareNameConsent !== 'boolean') {
    return {
      ok: false,
      error: 'INVALID_CONSENT',
      message: 'El consentimiento para compartir el nombre debe ser booleano.'
    };
  }
  if (input.shareNameConsent && (!preferredClassId || !preferredCharacterName)) {
    return {
      ok: false,
      error: 'CONSENT_REQUIRES_NAME_AND_CLASS',
      message: 'Para compartir un nombre comunitario debes indicar clase y nombre preferidos.'
    };
  }
  return {
    ok: true,
    value: {
      preferredClassId,
      preferredCharacterName,
      shareNameConsent: input.shareNameConsent
    }
  };
}

// Filtra estrictamente cualquier dato privado si llegara en una respuesta externa.
export function validateCommunityNameEntry(input, validClassIds = DEFAULT_CLASS_IDS) {
  if (!isPlainRecord(input)) {
    return { ok: false, error: 'INVALID_COMMUNITY_NAME', message: 'Entrada de nombre comunitario inválida.' };
  }
  if (typeof input.id !== 'string' || !UUID_PATTERN.test(input.id)) {
    return { ok: false, error: 'INVALID_COMMUNITY_NAME_ID', message: 'Identificador de nombre comunitario inválido.' };
  }
  if (!isValidClassId(input.classId, validClassIds)) {
    return { ok: false, error: 'UNKNOWN_CLASS_ID', message: 'La clase del nombre comunitario no es válida.' };
  }
  const nameResult = normalizeSafeText(input.characterName, MAX_CHARACTER_NAME_LENGTH, 'El nombre comunitario');
  if (!nameResult.ok) {
    return nameResult;
  }
  return {
    ok: true,
    value: Object.freeze({
      id: input.id,
      classId: input.classId,
      characterName: nameResult.value
    })
  };
}
