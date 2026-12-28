import test from 'node:test';
import assert from 'node:assert/strict';
import { C } from '../../js/data/class-catalog.mjs';
import {
  DEFAULT_CLASS_IDS,
  isValidClassId,
  validateCharacterPreferencesInput,
  validateCommunityNameEntry,
  validateProfileInput,
  validateQuizResultInput
} from '../../js/accounts/profile-validation.mjs';
import {
  buildCharacterCreationSuggestion,
  fromCommunityNameRow
} from '../../js/accounts/profile-contracts.mjs';

const SAMPLE_UUID = '11111111-2222-3333-4444-555555555555';

test('DEFAULT_CLASS_IDS reutiliza los identificadores del motor y no los nombres de presentación', () => {
  assert.deepEqual(DEFAULT_CLASS_IDS, Object.keys(C));
  for (const classId of Object.keys(C)) {
    assert.equal(isValidClassId(classId), true);
  }
  // Los nombres visibles pueden cambiar y no deben usarse como IDs.
  assert.equal(isValidClassId('Teurgo'), false);
  assert.equal(isValidClassId('Zahorí'), false);
  assert.equal(isValidClassId('Hechicero'), false);
  assert.equal(isValidClassId('clase_inexistente'), false);
});

test('validateProfileInput valida y recorta el nombre visible', () => {
  assert.deepEqual(validateProfileInput({ displayName: '  Alba  ' }), {
    ok: true,
    value: { displayName: 'Alba' }
  });
  assert.equal(validateProfileInput({ displayName: '   ' }).ok, false);
  assert.equal(validateProfileInput({ displayName: 'A'.repeat(41) }).ok, false);
  assert.equal(validateProfileInput({ displayName: 'Alba\nSalto' }).ok, false);
});

test('validateQuizResultInput exige clase válida, nombre, versión y privacidad permitida', () => {
  const valid = validateQuizResultInput({
    classId: 'aruspice',
    characterName: '  Lira  ',
    quizVersion: 'v1',
    completedAt: '2026-12-28T10:00:00.000Z'
  });
  assert.equal(valid.ok, true);
  assert.equal(valid.value.visibility, 'private');
  assert.equal(valid.value.characterName, 'Lira');

  assert.equal(validateQuizResultInput({
    classId: 'Teurgo',
    characterName: 'Lira',
    quizVersion: 'v1'
  }).error, 'UNKNOWN_CLASS_ID');

  assert.equal(validateQuizResultInput({
    classId: 'barbaro',
    characterName: 'Kora',
    quizVersion: 'v1',
    visibility: 'public_all'
  }).error, 'INVALID_PRIVACY_MODE');

  assert.equal(validateQuizResultInput({
    classId: 'barbaro',
    characterName: 'Kora',
    quizVersion: 'v1',
    completedAt: 'not-a-date'
  }).error, 'INVALID_DATE');
});

test('validateCharacterPreferencesInput exige nombre y clase al consentir y permite retirar consentimiento', () => {
  const withoutConsent = validateCharacterPreferencesInput({
    preferredClassId: null,
    preferredCharacterName: null,
    shareNameConsent: false
  });
  assert.equal(withoutConsent.ok, true);

  const missingData = validateCharacterPreferencesInput({
    preferredClassId: 'arcanista',
    preferredCharacterName: null,
    shareNameConsent: true
  });
  assert.equal(missingData.ok, false);
  assert.equal(missingData.error, 'CONSENT_REQUIRES_NAME_AND_CLASS');

  const withConsent = validateCharacterPreferencesInput({
    preferredClassId: 'arcanista',
    preferredCharacterName: '  Vesper ',
    shareNameConsent: true
  });
  assert.equal(withConsent.ok, true);
  assert.equal(withConsent.value.preferredCharacterName, 'Vesper');
});

test('validateCommunityNameEntry y fromCommunityNameRow eliminan campos privados', () => {
  const raw = {
    id: SAMPLE_UUID,
    class_id: 'evocador',
    character_name: 'Selene',
    owner_user_id: 'secret-user-id',
    email: 'selene@example.invalid',
    quiz_version: 'v1'
  };
  const mapped = fromCommunityNameRow(raw);
  assert.deepEqual(mapped, {
    id: SAMPLE_UUID,
    classId: 'evocador',
    characterName: 'Selene'
  });
  assert.equal(Object.hasOwn(mapped, 'owner_user_id'), false);
  assert.equal(Object.hasOwn(mapped, 'email'), false);

  const invalid = validateCommunityNameEntry({
    id: 'not-a-uuid',
    classId: 'evocador',
    characterName: 'Selene'
  });
  assert.equal(invalid.ok, false);
});

test('buildCharacterCreationSuggestion prioriza preferencias, no obliga la clase y tolera clases retiradas', () => {
  const fromQuiz = buildCharacterCreationSuggestion({
    latestQuizResult: { classId: 'mistico', characterName: 'Orfeo' },
    preferences: null
  });
  assert.deepEqual(fromQuiz, {
    suggestedClassId: 'mistico',
    suggestedCharacterName: 'Orfeo',
    source: 'quiz_result',
    quizClassId: 'mistico',
    quizCharacterName: 'Orfeo',
    overridable: true
  });

  const overridden = buildCharacterCreationSuggestion({
    latestQuizResult: { classId: 'mistico', characterName: 'Orfeo' },
    preferences: { preferredClassId: 'barbaro', preferredCharacterName: 'Torin' }
  });
  assert.deepEqual(overridden, {
    suggestedClassId: 'barbaro',
    suggestedCharacterName: 'Torin',
    source: 'preferences',
    quizClassId: 'mistico',
    quizCharacterName: 'Orfeo',
    overridable: true
  });

  const partialPref = buildCharacterCreationSuggestion({
    latestQuizResult: { classId: 'mistico', characterName: 'Orfeo' },
    preferences: { preferredClassId: 'conjurador', preferredCharacterName: null }
  });
  assert.equal(partialPref.suggestedClassId, 'conjurador');
  assert.equal(partialPref.suggestedCharacterName, 'Orfeo');
  assert.equal(partialPref.overridable, true);

  const retiredClass = buildCharacterCreationSuggestion({
    latestQuizResult: { classId: 'clase_retirada', characterName: 'Eco Viejo' },
    preferences: null
  });
  assert.equal(retiredClass.suggestedClassId, null);
  assert.equal(retiredClass.quizClassId, null);
  assert.equal(retiredClass.suggestedCharacterName, 'Eco Viejo');
  assert.equal(retiredClass.overridable, true);
});
