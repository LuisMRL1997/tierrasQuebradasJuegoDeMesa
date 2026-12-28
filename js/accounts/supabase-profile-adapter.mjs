// Adaptador HTTP desacoplado para Supabase Auth y PostgREST sin dependencias externas.
// No expone claves privilegiadas ni escribe estado autoritativo de combate.
import {
  DEFAULT_CLASS_IDS,
  isValidClassId,
  normalizeSafeText,
  MAX_DISPLAY_NAME_LENGTH,
  validateCharacterPreferencesInput,
  validateEmail,
  validatePassword,
  validatePrivacyMode,
  validateProfileInput,
  validateQuizResultInput
} from './profile-validation.mjs';
import {
  fromCommunityNameRow,
  fromPreferencesRow,
  fromProfileRow,
  fromQuizResultRow,
  toPreferencesUpsert,
  toProfilePatch,
  toQuizResultInsert
} from './profile-contracts.mjs';
import { buildSupabasePublicHeaders, resolveSupabasePublicConfig } from './supabase-config.mjs';

const DEFAULT_TIMEOUT_MS = 12000;

function failure(error, message, status = null) {
  return { ok: false, error, message, status };
}

function sanitizeAuthUser(raw) {
  if (!raw || typeof raw !== 'object' || typeof raw.id !== 'string') {
    return null;
  }
  return Object.freeze({
    id: raw.id,
    email: typeof raw.email === 'string' ? raw.email : null
  });
}

function safeErrorMessage(data, fallback) {
  if (!data || typeof data !== 'object') {
    return fallback;
  }
  if (typeof data.msg === 'string' && data.msg.trim()) {
    return data.msg.trim();
  }
  if (typeof data.message === 'string' && data.message.trim()) {
    return data.message.trim();
  }
  if (typeof data.error_description === 'string' && data.error_description.trim()) {
    return data.error_description.trim();
  }
  return fallback;
}

export function createDisabledProfileAdapter(reason = 'NOT_CONFIGURED', message = 'Las cuentas de Supabase no están configuradas.') {
  const unavailable = async () => failure(reason, message, null);
  return Object.freeze({
    enabled: false,
    reason,
    getSession: () => null,
    signUp: unavailable,
    signInWithPassword: unavailable,
    signOut: async () => ({ ok: true, value: null }),
    getCurrentUser: unavailable,
    getProfile: unavailable,
    updateProfile: unavailable,
    saveQuizResult: unavailable,
    getLatestQuizResult: unavailable,
    listQuizResults: unavailable,
    updateQuizResultPrivacy: unavailable,
    getCharacterPreferences: unavailable,
    saveCharacterPreferences: unavailable,
    withdrawNameSharingConsent: unavailable,
    listAuthorizedCommunityNames: async () => ({ ok: true, value: [] })
  });
}

export function createSupabaseProfileAdapter({
  config,
  fetch: request = globalThis.fetch?.bind(globalThis),
  validClassIds = DEFAULT_CLASS_IDS,
  timeoutMs = DEFAULT_TIMEOUT_MS
}) {
  const resolved = resolveSupabasePublicConfig(config);
  if (!resolved.enabled) {
    return createDisabledProfileAdapter(resolved.reason, resolved.message);
  }
  if (typeof request !== 'function') {
    return createDisabledProfileAdapter('MISSING_FETCH', 'No hay implementación de fetch disponible.');
  }

  let session = null;

  function requireSession() {
    if (!session?.accessToken || !session?.user?.id) {
      return failure('UNAUTHENTICATED', 'Debes iniciar sesión para acceder a tus datos de cuenta.', 401);
    }
    return null;
  }

  async function send(path, { method = 'GET', body, auth = false, prefer = null } = {}) {
    const accessToken = auth ? session?.accessToken ?? null : null;
    if (auth && !accessToken) {
      return failure('UNAUTHENTICATED', 'Debes iniciar sesión para realizar esta operación.', 401);
    }
    const headers = buildSupabasePublicHeaders({
      publishableKey: resolved.publishableKey,
      accessToken,
      json: body !== undefined,
      prefer
    });
    const init = {
      method,
      headers,
      credentials: 'omit',
      cache: 'no-store',
      redirect: 'error',
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
      ...(typeof AbortSignal?.timeout === 'function' ? { signal: AbortSignal.timeout(timeoutMs) } : {})
    };
    let response;
    try {
      response = await request(`${resolved.url}${path}`, init);
    } catch {
      return failure('NETWORK_ERROR', 'No se pudo conectar con Supabase. Tus datos locales se conservan.', null);
    }
    let payload = null;
    if (response.status !== 204) {
      const contentType = response.headers?.get?.('content-type') || '';
      if (contentType.includes('application/json')) {
        try {
          payload = await response.json();
        } catch {
          return failure('INVALID_RESPONSE', 'Respuesta JSON inválida desde Supabase.', response.status);
        }
      }
    }
    if (!response.ok) {
      const fallback = `Error HTTP ${response.status} al comunicarse con Supabase.`;
      const code = response.status === 401 ? 'UNAUTHENTICATED'
        : response.status === 403 ? 'FORBIDDEN'
        : typeof payload?.code === 'string' ? payload.code
        : `HTTP_${response.status}`;
      return failure(code, safeErrorMessage(payload, fallback), response.status);
    }
    return { ok: true, value: payload, status: response.status };
  }

  function storeSessionFromAuthPayload(payload) {
    const user = sanitizeAuthUser(payload?.user);
    if (!user) {
      return null;
    }
    if (typeof payload?.access_token === 'string' && payload.access_token) {
      session = Object.freeze({
        accessToken: payload.access_token,
        expiresAt: typeof payload.expires_at === 'number' ? payload.expires_at : null,
        user
      });
    }
    return user;
  }

  return Object.freeze({
    enabled: true,
    reason: null,

    getSession() {
      return session ? Object.freeze({ user: session.user, expiresAt: session.expiresAt }) : null;
    },

    async signUp({ email, password, displayName } = {}) {
      const emailResult = validateEmail(email);
      if (!emailResult.ok) {
        return emailResult;
      }
      const passwordResult = validatePassword(password);
      if (!passwordResult.ok) {
        return passwordResult;
      }
      let safeDisplayName = 'Expedicionario';
      if (displayName !== undefined && displayName !== null && String(displayName).trim() !== '') {
        const nameResult = normalizeSafeText(displayName, MAX_DISPLAY_NAME_LENGTH, 'El nombre visible');
        if (!nameResult.ok) {
          return nameResult;
        }
        safeDisplayName = nameResult.value;
      }
      const result = await send('/auth/v1/signup', {
        method: 'POST',
        body: {
          email: emailResult.value,
          password: passwordResult.value,
          data: { display_name: safeDisplayName }
        }
      });
      if (!result.ok) {
        return result;
      }
      const user = storeSessionFromAuthPayload(result.value);
      return {
        ok: true,
        value: {
          user,
          requiresEmailConfirmation: !session
        }
      };
    },

    async signInWithPassword({ email, password } = {}) {
      const emailResult = validateEmail(email);
      if (!emailResult.ok) {
        return emailResult;
      }
      const passwordResult = validatePassword(password);
      if (!passwordResult.ok) {
        return passwordResult;
      }
      const result = await send('/auth/v1/token?grant_type=password', {
        method: 'POST',
        body: {
          email: emailResult.value,
          password: passwordResult.value
        }
      });
      if (!result.ok) {
        return result;
      }
      const user = storeSessionFromAuthPayload(result.value);
      if (!user || !session) {
        return failure('INVALID_SESSION', 'La respuesta de autenticación no incluyó una sesión válida.', result.status);
      }
      return { ok: true, value: { user } };
    },

    async signOut() {
      const hadToken = Boolean(session?.accessToken);
      const token = session?.accessToken;
      session = null;
      if (!hadToken) {
        return { ok: true, value: null };
      }
      const headers = buildSupabasePublicHeaders({
        publishableKey: resolved.publishableKey,
        accessToken: token
      });
      try {
        await request(`${resolved.url}/auth/v1/logout`, {
          method: 'POST',
          headers,
          credentials: 'omit',
          cache: 'no-store',
          redirect: 'error'
        });
      } catch {
        // La sesión local ya se descartó; devolvemos aviso explícito si el cierre remoto falló.
        return failure('LOGOUT_NETWORK_ERROR', 'Se cerró la sesión local, pero no se pudo confirmar el cierre en Supabase.');
      }
      return { ok: true, value: null };
    },

    async getCurrentUser() {
      const denied = requireSession();
      if (denied) {
        return denied;
      }
      const result = await send('/auth/v1/user', { auth: true });
      if (!result.ok) {
        return result;
      }
      const user = sanitizeAuthUser(result.value);
      if (!user) {
        return failure('INVALID_USER', 'No se pudo validar el usuario autenticado.', result.status);
      }
      return { ok: true, value: user };
    },

    async getProfile() {
      const denied = requireSession();
      if (denied) {
        return denied;
      }
      const id = encodeURIComponent(session.user.id);
      const result = await send(`/rest/v1/profiles?select=id,display_name,created_at,updated_at&id=eq.${id}&limit=1`, { auth: true });
      if (!result.ok) {
        return result;
      }
      const row = Array.isArray(result.value) ? result.value[0] : null;
      return { ok: true, value: fromProfileRow(row) };
    },

    async updateProfile(input) {
      const denied = requireSession();
      if (denied) {
        return denied;
      }
      const validated = validateProfileInput(input);
      if (!validated.ok) {
        return validated;
      }
      const id = encodeURIComponent(session.user.id);
      const result = await send(`/rest/v1/profiles?id=eq.${id}&select=id,display_name,created_at,updated_at`, {
        method: 'PATCH',
        auth: true,
        prefer: 'return=representation',
        body: toProfilePatch(validated.value)
      });
      if (!result.ok) {
        return result;
      }
      const row = Array.isArray(result.value) ? result.value[0] : null;
      return { ok: true, value: fromProfileRow(row) };
    },

    async saveQuizResult(input) {
      const denied = requireSession();
      if (denied) {
        return denied;
      }
      const validated = validateQuizResultInput(input, validClassIds);
      if (!validated.ok) {
        return validated;
      }
      const result = await send('/rest/v1/quiz_results?select=id,user_id,class_id,character_name,quiz_version,visibility,completed_at,created_at,updated_at', {
        method: 'POST',
        auth: true,
        prefer: 'return=representation',
        body: toQuizResultInsert(validated.value, session.user.id)
      });
      if (!result.ok) {
        return result;
      }
      const row = Array.isArray(result.value) ? result.value[0] : null;
      return { ok: true, value: fromQuizResultRow(row) };
    },

    async getLatestQuizResult() {
      const list = await this.listQuizResults({ limit: 1 });
      if (!list.ok) {
        return list;
      }
      return { ok: true, value: list.value[0] ?? null };
    },

    async listQuizResults({ limit = 20 } = {}) {
      const denied = requireSession();
      if (denied) {
        return denied;
      }
      const bounded = Number.isInteger(limit) ? Math.min(Math.max(limit, 1), 100) : 20;
      const result = await send(
        `/rest/v1/quiz_results?select=id,user_id,class_id,character_name,quiz_version,visibility,completed_at,created_at,updated_at&order=completed_at.desc,created_at.desc&limit=${bounded}`,
        { auth: true }
      );
      if (!result.ok) {
        return result;
      }
      const rows = Array.isArray(result.value) ? result.value : [];
      return { ok: true, value: rows.map(fromQuizResultRow).filter(Boolean) };
    },

    async updateQuizResultPrivacy(quizResultId, visibility) {
      const denied = requireSession();
      if (denied) {
        return denied;
      }
      if (typeof quizResultId !== 'string' || !quizResultId.trim()) {
        return failure('INVALID_QUIZ_RESULT_ID', 'Identificador de resultado inválido.');
      }
      const privacy = validatePrivacyMode(visibility);
      if (!privacy.ok) {
        return privacy;
      }
      const id = encodeURIComponent(quizResultId.trim());
      const result = await send(
        `/rest/v1/quiz_results?id=eq.${id}&select=id,user_id,class_id,character_name,quiz_version,visibility,completed_at,created_at,updated_at`,
        {
          method: 'PATCH',
          auth: true,
          prefer: 'return=representation',
          body: { visibility: privacy.value }
        }
      );
      if (!result.ok) {
        return result;
      }
      const row = Array.isArray(result.value) ? result.value[0] : null;
      return { ok: true, value: fromQuizResultRow(row) };
    },

    async getCharacterPreferences() {
      const denied = requireSession();
      if (denied) {
        return denied;
      }
      const id = encodeURIComponent(session.user.id);
      const result = await send(
        `/rest/v1/character_preferences?select=user_id,preferred_class_id,preferred_character_name,share_name_consent,share_consent_updated_at,created_at,updated_at&user_id=eq.${id}&limit=1`,
        { auth: true }
      );
      if (!result.ok) {
        return result;
      }
      const row = Array.isArray(result.value) ? result.value[0] : null;
      return { ok: true, value: fromPreferencesRow(row) };
    },

    async saveCharacterPreferences(input) {
      const denied = requireSession();
      if (denied) {
        return denied;
      }
      const validated = validateCharacterPreferencesInput(input, validClassIds);
      if (!validated.ok) {
        return validated;
      }
      const result = await send(
        '/rest/v1/character_preferences?on_conflict=user_id&select=user_id,preferred_class_id,preferred_character_name,share_name_consent,share_consent_updated_at,created_at,updated_at',
        {
          method: 'POST',
          auth: true,
          prefer: 'resolution=merge-duplicates,return=representation',
          body: toPreferencesUpsert(validated.value, session.user.id)
        }
      );
      if (!result.ok) {
        return result;
      }
      const row = Array.isArray(result.value) ? result.value[0] : null;
      return { ok: true, value: fromPreferencesRow(row) };
    },

    async withdrawNameSharingConsent() {
      const denied = requireSession();
      if (denied) {
        return denied;
      }
      const id = encodeURIComponent(session.user.id);
      const result = await send(
        `/rest/v1/character_preferences?user_id=eq.${id}&select=user_id,preferred_class_id,preferred_character_name,share_name_consent,share_consent_updated_at,created_at,updated_at`,
        {
          method: 'PATCH',
          auth: true,
          prefer: 'return=representation',
          body: { share_name_consent: false }
        }
      );
      if (!result.ok) {
        return result;
      }
      const row = Array.isArray(result.value) ? result.value[0] : null;
      return { ok: true, value: fromPreferencesRow(row) };
    },

    async listAuthorizedCommunityNames({ classId = null, limit = 50 } = {}) {
      const params = new URLSearchParams({ select: 'id,class_id,character_name' });
      if (classId !== null && classId !== undefined && classId !== '') {
        if (!isValidClassId(classId, validClassIds)) {
          return failure('UNKNOWN_CLASS_ID', 'La clase solicitada no existe en el catálogo vigente.');
        }
        params.set('class_id', `eq.${classId}`);
      }
      const bounded = Number.isInteger(limit) ? Math.min(Math.max(limit, 1), 200) : 50;
      params.set('limit', String(bounded));
      const result = await send(`/rest/v1/community_name_pool?${params.toString()}`, {
        auth: Boolean(session?.accessToken)
      });
      if (!result.ok) {
        return result;
      }
      const rows = Array.isArray(result.value) ? result.value : [];
      return {
        ok: true,
        value: rows.map(row => fromCommunityNameRow(row, validClassIds)).filter(Boolean)
      };
    }
  });
}
