// Contratos y proyecciones puras entre filas SQL/PostgREST (snake_case)
// y el modelo desacoplado de dominio/UI (camelCase).
import { DEFAULT_CLASS_IDS, isValidClassId, validateCommunityNameEntry } from './profile-validation.mjs';

export function fromProfileRow(row) {
  if (!row || typeof row !== 'object') {
    return null;
  }
  return Object.freeze({
    id: row.id,
    displayName: row.display_name,
    createdAt: row.created_at ?? null,
    updatedAt: row.updated_at ?? null
  });
}

export function toProfilePatch(input) {
  return { display_name: input.displayName };
}

export function fromQuizResultRow(row) {
  if (!row || typeof row !== 'object') {
    return null;
  }
  return Object.freeze({
    id: row.id,
    userId: row.user_id,
    classId: row.class_id,
    characterName: row.character_name,
    quizVersion: row.quiz_version,
    visibility: row.visibility,
    completedAt: row.completed_at ?? null,
    createdAt: row.created_at ?? null,
    updatedAt: row.updated_at ?? null
  });
}

export function toQuizResultInsert(input, userId) {
  const payload = {
    user_id: userId,
    class_id: input.classId,
    character_name: input.characterName,
    quiz_version: input.quizVersion,
    visibility: input.visibility
  };
  if (input.completedAt) {
    payload.completed_at = input.completedAt;
  }
  return payload;
}

export function fromPreferencesRow(row) {
  if (!row || typeof row !== 'object') {
    return null;
  }
  return Object.freeze({
    userId: row.user_id,
    preferredClassId: row.preferred_class_id ?? null,
    preferredCharacterName: row.preferred_character_name ?? null,
    shareNameConsent: Boolean(row.share_name_consent),
    shareConsentUpdatedAt: row.share_consent_updated_at ?? null,
    createdAt: row.created_at ?? null,
    updatedAt: row.updated_at ?? null
  });
}

export function toPreferencesInsert(input, userId) {
  return {
    user_id: userId,
    preferred_class_id: input.preferredClassId,
    preferred_character_name: input.preferredCharacterName,
    share_name_consent: input.shareNameConsent
  };
}

export function toPreferencesPatch(input) {
  return {
    preferred_class_id: input.preferredClassId,
    preferred_character_name: input.preferredCharacterName,
    share_name_consent: input.shareNameConsent
  };
}

// Descarta deliberadamente cualquier columna adicional (owner_user_id, email, etc.).
export function fromCommunityNameRow(row, validClassIds = DEFAULT_CLASS_IDS) {
  if (!row || typeof row !== 'object') {
    return null;
  }
  const result = validateCommunityNameEntry(
    {
      id: row.id,
      classId: row.class_id,
      characterName: row.character_name
    },
    validClassIds
  );
  return result.ok ? result.value : null;
}

// Proyección pura para el futuro creador de personajes.
// El resultado del test siempre es una sugerencia editable (overridable: true).
export function buildCharacterCreationSuggestion(
  { latestQuizResult = null, preferences = null } = {},
  validClassIds = DEFAULT_CLASS_IDS
) {
  const prefClass = isValidClassId(preferences?.preferredClassId, validClassIds)
    ? preferences.preferredClassId
    : null;
  const quizClass = isValidClassId(latestQuizResult?.classId, validClassIds)
    ? latestQuizResult.classId
    : null;

  const prefName = typeof preferences?.preferredCharacterName === 'string' && preferences.preferredCharacterName.trim()
    ? preferences.preferredCharacterName.trim()
    : null;
  const quizName = typeof latestQuizResult?.characterName === 'string' && latestQuizResult.characterName.trim()
    ? latestQuizResult.characterName.trim()
    : null;

  const suggestedClassId = prefClass ?? quizClass;
  const suggestedCharacterName = prefName ?? quizName;

  let source = 'none';
  if (prefClass || prefName) {
    source = 'preferences';
  } else if (quizClass || quizName) {
    source = 'quiz_result';
  }

  return Object.freeze({
    suggestedClassId,
    suggestedCharacterName,
    source,
    quizClassId: quizClass,
    quizCharacterName: quizName,
    overridable: true
  });
}
