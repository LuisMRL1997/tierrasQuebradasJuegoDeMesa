// Adaptador HTTP desacoplado para Supabase Auth y PostgREST sin dependencias externas.
// Garantiza aislamiento entre sesiones ante respuestas tardías, no persiste tokens
// ni contraseñas, y evita UPDATE sobre columnas de propiedad (user_id).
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
  toPreferencesInsert,
  toPreferencesPatch,
  toProfilePatch,
  toQuizResultInsert
} from './profile-contracts.mjs';
import { buildSupabasePublicHeaders, resolveSupabasePublicConfig } from './supabase-config.mjs';

const DEFAULT_TIMEOUT_MS = 12000;
const SENSITIVE_TEXT_PATTERN = /(sb_secret_[A-Za-z0-9_-]+|eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]*)/i;

function failure(error, message, status = null, extra = {}) {
  return { ok: false, error, message, status, ...extra };
}

function sanitizeAuthUser(raw) {
  if (!raw || typeof raw !== 'object' || typeof raw.id !== 'string' || !raw.id.trim()) {
    return null;
  }
  return Object.freeze({
    id: raw.id,
    email: typeof raw.email === 'string' ? raw.email : null
  });
}

function safeErrorMessage(data, fallback, secrets = []) {
  if (!data || typeof data !== 'object') {
    return fallback;
  }
  const candidates = [data.msg, data.message, data.error_description];
  const found = candidates.find(item => typeof item === 'string' && item.trim());
  if (!found) {
    return fallback;
  }
  const message = found.trim();
  if (SENSITIVE_TEXT_PATTERN.test(message)) {
    return fallback;
  }
  for (const secret of secrets) {
    if (typeof secret === 'string' && secret.length >= 4 && message.includes(secret)) {
      return fallback;
    }
  }
  return message;
}

function buildRequestSignal(timeoutMs, sessionSignal = null) {
  const signals = [];
  if (sessionSignal) {
    signals.push(sessionSignal);
  }
  if (typeof AbortSignal?.timeout === 'function') {
    signals.push(AbortSignal.timeout(timeoutMs));
  }
  if (signals.length === 0) {
    return undefined;
  }
  if (signals.length === 1) {
    return signals[0];
  }
  return typeof AbortSignal?.any === 'function' ? AbortSignal.any(signals) : signals[0];
}

function extractSignUpPayload(payload) {
  if (!payload || typeof payload !== 'object') {
    return { user: null, accessToken: null, expiresAt: null };
  }
  // GoTrue real devuelve el objeto usuario en la raíz cuando exige confirmación
  // de correo, o `{ access_token, user, ... }` cuando crea sesión inmediata.
  const rawUser = payload.user ?? (typeof payload.id === 'string' ? payload : null);
  const user = sanitizeAuthUser(rawUser);
  const accessToken = typeof payload.access_token === 'string' && payload.access_token.trim()
    ? payload.access_token
    : null;
  const expiresAt = typeof payload.expires_at === 'number' ? payload.expires_at : null;
  return { user, accessToken, expiresAt };
}

export function createDisabledProfileAdapter(reason = 'NOT_CONFIGURED', message = 'Las cuentas de Supabase no están configuradas.') {
  const unavailable = async () => failure(reason, message, null);
  return Object.freeze({
    enabled: false,
    reason,
    getSession: () => null,
    getSessionEpoch: () => 0,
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
    deleteQuizResult: unavailable,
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
  let sessionEpoch = 0;
  let sessionController = new AbortController();

  function rotateSessionEpoch(nextSession = null) {
    sessionEpoch += 1;
    const previousController = sessionController;
    sessionController = new AbortController();
    previousController.abort();
    session = nextSession;
    return sessionEpoch;
  }

  function snapshotSession() {
    if (!session?.accessToken || !session?.user?.id) {
      return null;
    }
    return {
      epoch: sessionEpoch,
      userId: session.user.id,
      accessToken: session.accessToken,
      signal: sessionController.signal
    };
  }

  function sessionChangedFailure() {
    return failure('SESSION_CHANGED', 'La sesión cambió antes de completar la solicitud.');
  }

  function requireSession() {
    const active = snapshotSession();
    if (!active) {
      return { denied: failure('UNAUTHENTICATED', 'Debes iniciar sesión para acceder a tus datos de cuenta.', 401) };
    }
    return { active };
  }

  async function send(path, { method = 'GET', body, authContext = null, signal = null, prefer = null, secrets = [] } = {}) {
    if (authContext && authContext.epoch !== sessionEpoch) {
      return sessionChangedFailure();
    }
    const headers = buildSupabasePublicHeaders({
      publishableKey: resolved.publishableKey,
      accessToken: authContext?.accessToken ?? null,
      json: body !== undefined,
      prefer
    });
    const combinedSignal = buildRequestSignal(timeoutMs, signal ?? authContext?.signal ?? null);
    const init = {
      method,
      headers,
      credentials: 'omit',
      cache: 'no-store',
      redirect: 'error',
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
      ...(combinedSignal ? { signal: combinedSignal } : {})
    };
    let response;
    try {
      response = await request(`${resolved.url}${path}`, init);
    } catch {
      if (authContext && authContext.epoch !== sessionEpoch) {
        return sessionChangedFailure();
      }
      return failure('NETWORK_ERROR', 'No se pudo conectar con Supabase. Tus datos locales se conservan.', null);
    }
    if (authContext && authContext.epoch !== sessionEpoch) {
      return sessionChangedFailure();
    }
    let payload = null;
    if (response.status !== 204) {
      const contentType = response.headers?.get?.('content-type') || '';
      if (contentType.includes('application/json')) {
        try {
          payload = await response.json();
        } catch {
          if (authContext && authContext.epoch !== sessionEpoch) {
            return sessionChangedFailure();
          }
          return failure('INVALID_RESPONSE', 'Respuesta JSON inválida desde Supabase.', response.status);
        }
      }
    }
    if (authContext && authContext.epoch !== sessionEpoch) {
      return sessionChangedFailure();
    }
    if (!response.ok) {
      const fallback = `Error HTTP ${response.status} al comunicarse con Supabase.`;
      const code = response.status === 401 ? 'UNAUTHENTICATED'
        : response.status === 403 ? 'FORBIDDEN'
        : typeof payload?.code === 'string' ? payload.code
        : `HTTP_${response.status}`;
      const redactList = authContext ? [authContext.accessToken, ...secrets] : secrets;
      return failure(code, safeErrorMessage(payload, fallback, redactList), response.status);
    }
    return { ok: true, value: payload, status: response.status };
  }

  return Object.freeze({
    enabled: true,
    reason: null,

    getSession() {
      return session ? Object.freeze({ user: session.user, expiresAt: session.expiresAt }) : null;
    },

    getSessionEpoch() {
      return sessionEpoch;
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
      // Cada intento de autenticación invalida cualquier sesión u operación previa al completarse.
      const requestEpoch = rotateSessionEpoch(null);
      const attemptSignal = sessionController.signal;
      const result = await send('/auth/v1/signup', {
        method: 'POST',
        signal: attemptSignal,
        secrets: [passwordResult.value],
        body: {
          email: emailResult.value,
          password: passwordResult.value,
          data: { display_name: safeDisplayName }
        }
      });
      if (requestEpoch !== sessionEpoch) {
        return sessionChangedFailure();
      }
      if (!result.ok) {
        return result;
      }
      const { user, accessToken, expiresAt } = extractSignUpPayload(result.value);
      if (!user) {
        return failure('INVALID_SIGNUP_RESPONSE', 'La respuesta de registro no incluyó un usuario válido.', result.status);
      }
      const hasSession = Boolean(accessToken);
      if (hasSession) {
        session = Object.freeze({ accessToken, expiresAt, user });
      }
      return {
        ok: true,
        value: {
          user,
          requiresEmailConfirmation: !hasSession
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
      const requestEpoch = rotateSessionEpoch(null);
      const attemptSignal = sessionController.signal;
      const result = await send('/auth/v1/token?grant_type=password', {
        method: 'POST',
        signal: attemptSignal,
        secrets: [passwordResult.value],
        body: {
          email: emailResult.value,
          password: passwordResult.value
        }
      });
      if (requestEpoch !== sessionEpoch) {
        return sessionChangedFailure();
      }
      if (!result.ok) {
        return result;
      }
      const { user, accessToken, expiresAt } = extractSignUpPayload(result.value);
      if (!user || !accessToken) {
        return failure('INVALID_SESSION', 'La respuesta de autenticación no incluyó una sesión válida.', result.status);
      }
      session = Object.freeze({ accessToken, expiresAt, user });
      return { ok: true, value: { user } };
    },

    async signOut() {
      const previous = snapshotSession();
      rotateSessionEpoch(null);
      if (!previous) {
        return { ok: true, value: null };
      }
      const headers = buildSupabasePublicHeaders({
        publishableKey: resolved.publishableKey,
        accessToken: previous.accessToken
      });
      const signal = buildRequestSignal(timeoutMs);
      let response;
      try {
        response = await request(`${resolved.url}/auth/v1/logout`, {
          method: 'POST',
          headers,
          credentials: 'omit',
          cache: 'no-store',
          redirect: 'error',
          ...(signal ? { signal } : {})
        });
      } catch {
        return failure(
          'LOGOUT_NETWORK_ERROR',
          'Se cerró la sesión local, pero no se pudo confirmar el cierre remoto en Supabase.',
          null,
          { localSignedOut: true }
        );
      }
      if (!response.ok) {
        let payload = null;
        if (response.status !== 204 && (response.headers?.get?.('content-type') || '').includes('application/json')) {
          try {
            payload = await response.json();
          } catch {
            payload = null;
          }
        }
        const code = response.status === 401 ? 'LOGOUT_UNAUTHORIZED'
          : response.status === 403 ? 'LOGOUT_FORBIDDEN'
          : `LOGOUT_HTTP_${response.status}`;
        const fallback = `Se cerró la sesión local, pero Supabase devolvió HTTP ${response.status} al cerrar la sesión remota.`;
        return failure(
          code,
          safeErrorMessage(payload, fallback, [previous.accessToken]),
          response.status,
          { localSignedOut: true }
        );
      }
      return { ok: true, value: null };
    },

    async getCurrentUser() {
      const { active, denied } = requireSession();
      if (denied) {
        return denied;
      }
      const result = await send('/auth/v1/user', { authContext: active });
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
      const { active, denied } = requireSession();
      if (denied) {
        return denied;
      }
      const id = encodeURIComponent(active.userId);
      const result = await send(
        `/rest/v1/profiles?select=id,display_name,created_at,updated_at&id=eq.${id}&limit=1`,
        { authContext: active }
      );
      if (!result.ok) {
        return result;
      }
      const row = Array.isArray(result.value) ? result.value[0] : null;
      return { ok: true, value: fromProfileRow(row) };
    },

    async updateProfile(input) {
      const { active, denied } = requireSession();
      if (denied) {
        return denied;
      }
      const validated = validateProfileInput(input);
      if (!validated.ok) {
        return validated;
      }
      const id = encodeURIComponent(active.userId);
      const result = await send(`/rest/v1/profiles?id=eq.${id}&select=id,display_name,created_at,updated_at`, {
        method: 'PATCH',
        authContext: active,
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
      const { active, denied } = requireSession();
      if (denied) {
        return denied;
      }
      const validated = validateQuizResultInput(input, validClassIds);
      if (!validated.ok) {
        return validated;
      }
      const result = await send(
        '/rest/v1/quiz_results?select=id,user_id,class_id,character_name,quiz_version,visibility,completed_at,created_at,updated_at',
        {
          method: 'POST',
          authContext: active,
          prefer: 'return=representation',
          body: toQuizResultInsert(validated.value, active.userId)
        }
      );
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
      const { active, denied } = requireSession();
      if (denied) {
        return denied;
      }
      const bounded = Number.isInteger(limit) ? Math.min(Math.max(limit, 1), 100) : 20;
      const result = await send(
        `/rest/v1/quiz_results?select=id,user_id,class_id,character_name,quiz_version,visibility,completed_at,created_at,updated_at&order=completed_at.desc,created_at.desc&limit=${bounded}`,
        { authContext: active }
      );
      if (!result.ok) {
        return result;
      }
      const rows = Array.isArray(result.value) ? result.value : [];
      return { ok: true, value: rows.map(fromQuizResultRow).filter(Boolean) };
    },

    async updateQuizResultPrivacy(quizResultId, visibility) {
      const { active, denied } = requireSession();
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
          authContext: active,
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

    async deleteQuizResult(quizResultId) {
      const { active, denied } = requireSession();
      if (denied) {
        return denied;
      }
      if (typeof quizResultId !== 'string' || !quizResultId.trim()) {
        return failure('INVALID_QUIZ_RESULT_ID', 'Identificador de resultado inválido.');
      }
      const id = encodeURIComponent(quizResultId.trim());
      const result = await send(`/rest/v1/quiz_results?id=eq.${id}`, {
        method: 'DELETE',
        authContext: active
      });
      if (!result.ok) {
        return result;
      }
      return { ok: true, value: { id: quizResultId.trim() } };
    },

    async getCharacterPreferences() {
      const { active, denied } = requireSession();
      if (denied) {
        return denied;
      }
      const id = encodeURIComponent(active.userId);
      const result = await send(
        `/rest/v1/character_preferences?select=user_id,preferred_class_id,preferred_character_name,share_name_consent,share_consent_updated_at,created_at,updated_at&user_id=eq.${id}&limit=1`,
        { authContext: active }
      );
      if (!result.ok) {
        return result;
      }
      const row = Array.isArray(result.value) ? result.value[0] : null;
      return { ok: true, value: fromPreferencesRow(row) };
    },

    // Evita `resolution=merge-duplicates` para no requerir permiso UPDATE sobre `user_id`
    // en PostgreSQL/PostgREST: primero intenta PATCH sin `user_id`, luego POST y un reintento
    // único si una inserción concurrente devuelve 409/23505.
    async saveCharacterPreferences(input) {
      const { active, denied } = requireSession();
      if (denied) {
        return denied;
      }
      const validated = validateCharacterPreferencesInput(input, validClassIds);
      if (!validated.ok) {
        return validated;
      }
      const id = encodeURIComponent(active.userId);
      const selectCols = 'user_id,preferred_class_id,preferred_character_name,share_name_consent,share_consent_updated_at,created_at,updated_at';
      const patchPreferences = () => send(
        `/rest/v1/character_preferences?user_id=eq.${id}&select=${selectCols}`,
        {
          method: 'PATCH',
          authContext: active,
          prefer: 'return=representation',
          body: toPreferencesPatch(validated.value)
        }
      );

      const patched = await patchPreferences();
      if (!patched.ok) {
        return patched;
      }
      if (Array.isArray(patched.value) && patched.value.length > 0) {
        return { ok: true, value: fromPreferencesRow(patched.value[0]) };
      }

      const inserted = await send(
        `/rest/v1/character_preferences?select=${selectCols}`,
        {
          method: 'POST',
          authContext: active,
          prefer: 'return=representation',
          body: toPreferencesInsert(validated.value, active.userId)
        }
      );
      if (inserted.ok) {
        const row = Array.isArray(inserted.value) ? inserted.value[0] : null;
        return { ok: true, value: fromPreferencesRow(row) };
      }
      if (inserted.status === 409 || inserted.error === '23505') {
        const retried = await patchPreferences();
        if (!retried.ok) {
          return retried;
        }
        const row = Array.isArray(retried.value) ? retried.value[0] : null;
        return { ok: true, value: fromPreferencesRow(row) };
      }
      return inserted;
    },

    async withdrawNameSharingConsent() {
      const { active, denied } = requireSession();
      if (denied) {
        return denied;
      }
      const id = encodeURIComponent(active.userId);
      // Retira directamente cualquier resultado compartido, incluso si no existen preferencias.
      const revokedQuizzes = await send(
        `/rest/v1/quiz_results?user_id=eq.${id}&visibility=eq.community_name_only`,
        {
          method: 'PATCH',
          authContext: active,
          body: { visibility: 'private' }
        }
      );
      if (!revokedQuizzes.ok) {
        return revokedQuizzes;
      }
      const result = await send(
        `/rest/v1/character_preferences?user_id=eq.${id}&select=user_id,preferred_class_id,preferred_character_name,share_name_consent,share_consent_updated_at,created_at,updated_at`,
        {
          method: 'PATCH',
          authContext: active,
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
      // Consulta exclusivamente pública: nunca depende de la sesión del usuario.
      const result = await send(`/rest/v1/community_name_pool?${params.toString()}`);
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
