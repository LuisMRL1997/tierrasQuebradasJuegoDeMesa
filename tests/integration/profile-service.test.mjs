import test from 'node:test';
import assert from 'node:assert/strict';
import { createSupabaseProfileAdapter } from '../../js/accounts/supabase-profile-adapter.mjs';
import { ProfileService } from '../../js/accounts/profile-service.mjs';

const TEST_CONFIG = {
  url: 'https://demo-project.supabase.co',
  publishableKey: 'sb_publishable_fake_only_for_tests'
};

function createJsonResponse(body, status = 200) {
  return new Response(body === null ? null : JSON.stringify(body), {
    status,
    headers: body === null ? {} : { 'content-type': 'application/json' }
  });
}

// Simula Auth + PostgREST + RLS en memoria sin red ni proyecto Supabase real.
function createFakeSupabaseFetch() {
  const users = new Map();
  const tokens = new Map();
  const profiles = new Map();
  const quizResults = new Map();
  const preferences = new Map();
  const communityNames = new Map();
  const calls = [];
  let seq = 1;

  const nextUuid = () => {
    const suffix = String(seq++).padStart(12, '0');
    return `00000000-0000-0000-0000-${suffix}`;
  };

  function resolveCaller(headers) {
    const auth = headers?.Authorization || headers?.authorization;
    if (!auth) {
      return null;
    }
    const match = /^Bearer (.+)$/.exec(auth);
    return match ? tokens.get(match[1]) ?? null : null;
  }

  function syncCommunity(userId) {
    const pref = preferences.get(userId);
    if (!pref || !pref.share_name_consent) {
      communityNames.delete(userId);
      return { ok: true };
    }
    const userQuizzes = [...quizResults.values()].filter(q => q.user_id === userId);
    if (userQuizzes.length === 0) {
      return { ok: false, message: 'Debes completar el test antes de compartir un nombre.' };
    }
    const latestPublic = userQuizzes
      .filter(q => q.visibility === 'community_name_only')
      .sort((a, b) => b.completed_at.localeCompare(a.completed_at))[0];
    const existing = communityNames.get(userId);
    communityNames.set(userId, {
      id: existing?.id ?? nextUuid(),
      owner_user_id: userId,
      class_id: pref.preferred_class_id,
      character_name: pref.preferred_character_name,
      source_quiz_result_id: latestPublic?.id ?? null,
      consent_granted: true
    });
    return { ok: true };
  }

  const fetchMock = async (rawUrl, init = {}) => {
    calls.push({ url: rawUrl, method: init.method || 'GET', headers: { ...(init.headers || {}) } });
    if (init.headers?.apikey !== TEST_CONFIG.publishableKey) {
      return createJsonResponse({ message: 'Invalid API key' }, 401);
    }

    const url = new URL(rawUrl);
    const method = init.method || 'GET';
    const body = init.body ? JSON.parse(init.body) : null;
    const callerId = resolveCaller(init.headers);

    if (url.pathname === '/auth/v1/signup' && method === 'POST') {
      const id = nextUuid();
      const user = { id, email: body.email };
      users.set(body.email, { ...user, password: body.password });
      profiles.set(id, {
        id,
        display_name: body.data?.display_name || 'Expedicionario',
        created_at: '2026-12-28T10:00:00.000Z',
        updated_at: '2026-12-28T10:00:00.000Z'
      });
      if (body.email.startsWith('confirm+')) {
        return createJsonResponse({ user }, 200);
      }
      const accessToken = `jwt-${id}`;
      tokens.set(accessToken, id);
      return createJsonResponse({ access_token: accessToken, expires_at: 1999999999, user }, 200);
    }

    if (url.pathname === '/auth/v1/token' && method === 'POST') {
      const user = users.get(body.email);
      if (!user || user.password !== body.password) {
        return createJsonResponse({ error_description: 'Credenciales inválidas.' }, 400);
      }
      const accessToken = `jwt-${user.id}`;
      tokens.set(accessToken, user.id);
      return createJsonResponse({
        access_token: accessToken,
        expires_at: 1999999999,
        user: { id: user.id, email: user.email }
      }, 200);
    }

    if (url.pathname === '/auth/v1/logout' && method === 'POST') {
      const auth = init.headers?.Authorization;
      if (auth?.startsWith('Bearer ')) {
        tokens.delete(auth.slice(7));
      }
      return createJsonResponse(null, 204);
    }

    if (url.pathname === '/rest/v1/community_name_pool' && method === 'GET') {
      const classFilter = url.searchParams.get('class_id');
      const requiredClass = classFilter?.startsWith('eq.') ? classFilter.slice(3) : null;
      const rows = [...communityNames.values()]
        .filter(row => row.consent_granted && (!requiredClass || row.class_id === requiredClass))
        // Incluye campos extra a propósito para probar que el adaptador los descarta.
        .map(row => ({
          id: row.id,
          class_id: row.class_id,
          character_name: row.character_name,
          owner_user_id: row.owner_user_id,
          email: 'should-be-stripped@example.invalid'
        }));
      return createJsonResponse(rows, 200);
    }

    if (!callerId) {
      return createJsonResponse({ message: 'Unauthorized' }, 401);
    }

    if (url.pathname === '/rest/v1/profiles') {
      if (method === 'GET') {
        const requestedId = url.searchParams.get('id')?.replace(/^eq\./, '');
        const row = requestedId === callerId ? profiles.get(callerId) : null;
        return createJsonResponse(row ? [row] : [], 200);
      }
      if (method === 'PATCH') {
        const requestedId = url.searchParams.get('id')?.replace(/^eq\./, '');
        if (requestedId !== callerId) {
          return createJsonResponse([], 200);
        }
        const updated = { ...profiles.get(callerId), display_name: body.display_name, updated_at: '2026-12-28T11:00:00.000Z' };
        profiles.set(callerId, updated);
        return createJsonResponse([updated], 200);
      }
    }

    if (url.pathname === '/rest/v1/quiz_results') {
      if (method === 'GET') {
        const rows = [...quizResults.values()]
          .filter(q => q.user_id === callerId)
          .sort((a, b) => b.completed_at.localeCompare(a.completed_at));
        return createJsonResponse(rows, 200);
      }
      if (method === 'POST') {
        if (body.user_id !== callerId) {
          return createJsonResponse({ code: '42501', message: 'RLS violation' }, 403);
        }
        const row = {
          id: nextUuid(),
          ...body,
          completed_at: body.completed_at || '2026-12-28T10:30:00.000Z',
          created_at: '2026-12-28T10:30:00.000Z',
          updated_at: '2026-12-28T10:30:00.000Z'
        };
        quizResults.set(row.id, row);
        return createJsonResponse([row], 201);
      }
      if (method === 'PATCH') {
        const targetId = url.searchParams.get('id')?.replace(/^eq\./, '');
        const existing = quizResults.get(targetId);
        if (!existing || existing.user_id !== callerId) {
          return createJsonResponse([], 200);
        }
        const updated = { ...existing, visibility: body.visibility, updated_at: '2026-12-28T12:00:00.000Z' };
        quizResults.set(targetId, updated);
        if (updated.visibility === 'private') {
          const entry = communityNames.get(callerId);
          if (entry && entry.source_quiz_result_id === targetId) {
            entry.source_quiz_result_id = null;
          }
        }
        return createJsonResponse([updated], 200);
      }
    }

    if (url.pathname === '/rest/v1/character_preferences') {
      if (method === 'GET') {
        const requestedId = url.searchParams.get('user_id')?.replace(/^eq\./, '');
        const row = requestedId === callerId ? preferences.get(callerId) : null;
        return createJsonResponse(row ? [row] : [], 200);
      }
      if (method === 'POST') {
        if (body.user_id !== callerId) {
          return createJsonResponse({ code: '42501', message: 'RLS violation' }, 403);
        }
        const row = {
          user_id: callerId,
          preferred_class_id: body.preferred_class_id,
          preferred_character_name: body.preferred_character_name,
          share_name_consent: body.share_name_consent,
          share_consent_updated_at: body.share_name_consent ? '2026-12-28T10:40:00.000Z' : null,
          created_at: '2026-12-28T10:40:00.000Z',
          updated_at: '2026-12-28T10:40:00.000Z'
        };
        const previous = preferences.get(callerId);
        preferences.set(callerId, row);
        const synced = syncCommunity(callerId);
        if (!synced.ok) {
          if (previous) {
            preferences.set(callerId, previous);
          } else {
            preferences.delete(callerId);
          }
          return createJsonResponse({ code: '23514', message: synced.message }, 400);
        }
        return createJsonResponse([row], 201);
      }
      if (method === 'PATCH') {
        const requestedId = url.searchParams.get('user_id')?.replace(/^eq\./, '');
        if (requestedId !== callerId || !preferences.has(callerId)) {
          return createJsonResponse([], 200);
        }
        const updated = {
          ...preferences.get(callerId),
          share_name_consent: body.share_name_consent,
          share_consent_updated_at: '2026-12-28T12:15:00.000Z',
          updated_at: '2026-12-28T12:15:00.000Z'
        };
        preferences.set(callerId, updated);
        syncCommunity(callerId);
        return createJsonResponse([updated], 200);
      }
    }

    return createJsonResponse({ message: 'Not found' }, 404);
  };

  return { fetchMock, calls, communityNames };
}

test('modo deshabilitado mantiene operativo el juego sin Supabase', async () => {
  const service = new ProfileService();
  assert.equal(service.isAvailable(), false);
  assert.equal(service.getState().mode, 'disabled');
  assert.deepEqual(await service.listCommunityNames(), { ok: true, value: [] });
  assert.deepEqual(service.getCharacterCreationSuggestion(), {
    suggestedClassId: null,
    suggestedCharacterName: null,
    source: 'none',
    quizClassId: null,
    quizCharacterName: null,
    overridable: true
  });
  const signIn = await service.signIn({ email: 'a@example.invalid', password: 'password123' });
  assert.equal(signIn.ok, false);
  assert.equal(signIn.error, 'NOT_CONFIGURED');
});

test('flujo completo: registro, test, sugerencia editable, consentimiento comunitario y retirada', async () => {
  const fake = createFakeSupabaseFetch();
  const service = new ProfileService({
    adapter: createSupabaseProfileAdapter({ config: TEST_CONFIG, fetch: fake.fetchMock })
  });

  // Consulta pública sin sesión: solo apikey, sin Authorization Bearer.
  const emptyPool = await service.listCommunityNames();
  assert.deepEqual(emptyPool, { ok: true, value: [] });
  assert.equal(fake.calls[0].headers.Authorization, undefined);

  // Registro con sesión inmediata.
  const signUp = await service.signUp({
    email: 'alba@example.invalid',
    password: 'password123',
    displayName: 'Alba'
  });
  assert.equal(signUp.ok, true);
  assert.equal(service.getState().mode, 'authenticated');
  assert.equal(service.getState().profile.displayName, 'Alba');

  // Rechaza compartir nombre comunitario antes de completar el test.
  const prematureShare = await service.saveCharacterPreferences({
    preferredClassId: 'aruspice',
    preferredCharacterName: 'Lira',
    shareNameConsent: true
  });
  assert.equal(prematureShare.ok, false);
  assert.equal(prematureShare.error, '23514');

  // Guardar resultado del test (privado por defecto).
  const savedQuiz = await service.saveQuizResult({
    classId: 'aruspice',
    characterName: 'Lira',
    quizVersion: 'v1'
  });
  assert.equal(savedQuiz.ok, true);
  assert.equal(savedQuiz.value.visibility, 'private');

  // El creador recibe la sugerencia del test sin quedar obligado.
  assert.deepEqual(service.getCharacterCreationSuggestion(), {
    suggestedClassId: 'aruspice',
    suggestedCharacterName: 'Lira',
    source: 'quiz_result',
    quizClassId: 'aruspice',
    quizCharacterName: 'Lira',
    overridable: true
  });

  // El usuario decide otra clase preferida y da consentimiento voluntario.
  const privacy = await service.updateQuizResultPrivacy(savedQuiz.value.id, 'community_name_only');
  assert.equal(privacy.ok, true);
  const prefs = await service.saveCharacterPreferences({
    preferredClassId: 'barbaro',
    preferredCharacterName: 'Kora',
    shareNameConsent: true
  });
  assert.equal(prefs.ok, true);
  assert.equal(service.getCharacterCreationSuggestion().suggestedClassId, 'barbaro');
  assert.equal(service.getCharacterCreationSuggestion().quizClassId, 'aruspice');

  // Consulta pública tras cerrar sesión: solo nombres autorizados y sin datos privados.
  await service.signOut();
  assert.equal(service.getState().mode, 'guest');

  const publicPool = await service.listCommunityNames({ classId: 'barbaro' });
  assert.equal(publicPool.ok, true);
  assert.equal(publicPool.value.length, 1);
  assert.equal(publicPool.value[0].classId, 'barbaro');
  assert.equal(publicPool.value[0].characterName, 'Kora');
  assert.equal(Object.hasOwn(publicPool.value[0], 'owner_user_id'), false);
  assert.equal(Object.hasOwn(publicPool.value[0], 'email'), false);

  // Otro usuario no puede ver los datos privados de Alba.
  const second = new ProfileService({
    adapter: createSupabaseProfileAdapter({ config: TEST_CONFIG, fetch: fake.fetchMock })
  });
  await second.signUp({
    email: 'bram@example.invalid',
    password: 'password123',
    displayName: 'Bram'
  });
  assert.equal(second.getState().profile.displayName, 'Bram');
  assert.equal(second.getState().latestQuizResult, null);
  assert.equal(second.getState().preferences, null);

  // Alba vuelve a iniciar sesión, cambia privacidad de test y retira consentimiento.
  await service.signIn({ email: 'alba@example.invalid', password: 'password123' });
  assert.equal(service.getState().latestQuizResult.classId, 'aruspice');
  await service.updateQuizResultPrivacy(savedQuiz.value.id, 'private');
  const firstEntry = [...fake.communityNames.values()][0];
  assert.equal(firstEntry.source_quiz_result_id, null);

  const withdrawn = await service.withdrawNameSharingConsent();
  assert.equal(withdrawn.ok, true);
  assert.equal(withdrawn.value.shareNameConsent, false);

  const afterWithdraw = await service.listCommunityNames();
  assert.deepEqual(afterWithdraw, { ok: true, value: [] });
});

test('errores de red y confirmación de correo se reportan explícitamente', async () => {
  const fake = createFakeSupabaseFetch();
  const confirmService = new ProfileService({
    adapter: createSupabaseProfileAdapter({ config: TEST_CONFIG, fetch: fake.fetchMock })
  });
  const pending = await confirmService.signUp({
    email: 'confirm+alba@example.invalid',
    password: 'password123',
    displayName: 'Alba'
  });
  assert.equal(pending.ok, true);
  assert.equal(pending.value.requiresEmailConfirmation, true);
  assert.equal(confirmService.getState().mode, 'guest');

  const failingService = new ProfileService({
    adapter: createSupabaseProfileAdapter({
      config: TEST_CONFIG,
      fetch: async () => {
        throw new Error('offline');
      }
    })
  });
  const offline = await failingService.listCommunityNames();
  assert.equal(offline.ok, false);
  assert.equal(offline.error, 'NETWORK_ERROR');
  assert.equal(failingService.getState().error.error, 'NETWORK_ERROR');
});
