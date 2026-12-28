// Validación y construcción de encabezados públicos para Supabase.
// Nunca acepta claves privilegiadas (sb_secret_* ni JWT service_role) en cliente.

const LOOPBACK_HOSTS = new Set(['127.0.0.1', 'localhost', '[::1]']);
const FORBIDDEN_SECRET_FIELDS = [
  'secretKey',
  'serviceRoleKey',
  'secret',
  'privateKey',
  'SUPABASE_SECRET_KEY',
  'SUPABASE_SECRET_KEYS',
  'SUPABASE_SERVICE_ROLE_KEY'
];

function decodeJwtRole(token) {
  if (typeof token !== 'string') {
    return null;
  }
  const parts = token.split('.');
  if (parts.length !== 3) {
    return null;
  }
  try {
    const base64 = parts[1].replaceAll('-', '+').replaceAll('_', '/');
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=');
    const decoded = typeof atob === 'function'
      ? atob(padded)
      : Buffer.from(padded, 'base64').toString('utf8');
    const payload = JSON.parse(decoded);
    return typeof payload?.role === 'string' ? payload.role : null;
  } catch {
    return null;
  }
}

export function isPrivilegedSupabaseKey(key) {
  if (typeof key !== 'string') {
    return false;
  }
  const trimmed = key.trim();
  if (trimmed.toLowerCase().startsWith('sb_secret_')) {
    return true;
  }
  return decodeJwtRole(trimmed) === 'service_role';
}

export function normalizeSupabaseUrl(rawUrl) {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) {
    return { ok: false, error: 'INVALID_SUPABASE_URL', message: 'La URL de Supabase está vacía.' };
  }
  let parsed;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return { ok: false, error: 'INVALID_SUPABASE_URL', message: 'La URL de Supabase no es válida.' };
  }
  const isLoopback = LOOPBACK_HOSTS.has(parsed.hostname);
  const protocolOk = parsed.protocol === 'https:' || (parsed.protocol === 'http:' && isLoopback);
  if (!protocolOk || parsed.username || parsed.password || parsed.search || parsed.hash) {
    return {
      ok: false,
      error: 'INVALID_SUPABASE_URL',
      message: 'Usa HTTPS (o HTTP solo en loopback) sin credenciales, parámetros ni fragmentos.'
    };
  }
  if (parsed.pathname !== '/' && parsed.pathname !== '') {
    return {
      ok: false,
      error: 'INVALID_SUPABASE_URL',
      message: 'Introduce solo el origen del proyecto Supabase sin ruta adicional.'
    };
  }
  return { ok: true, value: parsed.origin };
}

export function resolveSupabasePublicConfig(input) {
  if (!input) {
    return Object.freeze({ enabled: false, reason: 'NOT_CONFIGURED' });
  }
  for (const field of FORBIDDEN_SECRET_FIELDS) {
    if (Object.hasOwn(input, field) && input[field]) {
      return Object.freeze({
        enabled: false,
        reason: 'FORBIDDEN_SECRET_KEY',
        message: 'No se permiten claves privilegiadas en la configuración pública del cliente.'
      });
    }
  }
  if (typeof input.url !== 'string' && typeof input.publishableKey !== 'string') {
    return Object.freeze({ enabled: false, reason: 'NOT_CONFIGURED' });
  }
  const urlResult = normalizeSupabaseUrl(input.url);
  if (!urlResult.ok) {
    return Object.freeze({
      enabled: false,
      reason: urlResult.error,
      message: urlResult.message
    });
  }
  const key = typeof input.publishableKey === 'string' ? input.publishableKey.trim() : '';
  if (!key) {
    return Object.freeze({
      enabled: false,
      reason: 'MISSING_PUBLISHABLE_KEY',
      message: 'Falta la clave publishable pública de Supabase.'
    });
  }
  if (isPrivilegedSupabaseKey(key)) {
    return Object.freeze({
      enabled: false,
      reason: 'FORBIDDEN_SECRET_KEY',
      message: 'Se rechazó una clave privilegiada (secret/service_role) en la configuración del cliente.'
    });
  }
  if (!isPublicKey(key)) {
    return Object.freeze({ enabled: false, reason: 'INVALID_PUBLISHABLE_KEY',
      message: 'Usa una clave publishable o una clave anon heredada.' });
  }
  return Object.freeze({
    enabled: true,
    url: urlResult.value,
    publishableKey: key
  });
}

function isPublicKey(key) {
  return typeof key === 'string' && (/^sb_publishable_[A-Za-z0-9_-]+$/.test(key) ||
    (/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(key) && decodeJwtRole(key) === 'anon'));
}

// Las claves publishable actuales (sb_publishable_...) se envían en `apikey`,
// nunca en `Authorization: Bearer`, que se reserva para el JWT del usuario.
export function buildSupabasePublicHeaders({ publishableKey, accessToken = null, json = false, prefer = null }) {
  if (!isPublicKey(publishableKey)) throw new TypeError('Clave pública de Supabase inválida.');
  const headers = { apikey: publishableKey };
  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }
  if (json) {
    headers['Content-Type'] = 'application/json';
  }
  if (prefer) {
    headers.Prefer = prefer;
  }
  return headers;
}
