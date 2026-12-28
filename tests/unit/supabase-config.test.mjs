import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSupabasePublicHeaders,
  isPrivilegedSupabaseKey,
  normalizeSupabaseUrl,
  resolveSupabasePublicConfig
} from '../../js/accounts/supabase-config.mjs';

function fakeJwt(role) {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const payload = Buffer.from(JSON.stringify({ role, iss: 'test' })).toString('base64url');
  return `${header}.${payload}.signature`;
}

test('resolveSupabasePublicConfig devuelve disabled cuando no hay configuración', () => {
  assert.deepEqual(resolveSupabasePublicConfig(null), { enabled: false, reason: 'NOT_CONFIGURED' });
  assert.deepEqual(resolveSupabasePublicConfig({}), { enabled: false, reason: 'NOT_CONFIGURED' });
});

test('normalizeSupabaseUrl acepta https y loopback local y rechaza configuraciones inseguras', () => {
  assert.deepEqual(
    normalizeSupabaseUrl('https://example-project.supabase.co/'),
    { ok: true, value: 'https://example-project.supabase.co' }
  );
  assert.deepEqual(
    normalizeSupabaseUrl('http://127.0.0.1:54321'),
    { ok: true, value: 'http://127.0.0.1:54321' }
  );
  assert.equal(normalizeSupabaseUrl('http://example-project.supabase.co').ok, false);
  assert.equal(normalizeSupabaseUrl('https://user:pass@example-project.supabase.co').ok, false);
  assert.equal(normalizeSupabaseUrl('https://example-project.supabase.co/rest/v1').ok, false);
  assert.equal(normalizeSupabaseUrl('https://example-project.supabase.co?foo=bar').ok, false);
  assert.equal(normalizeSupabaseUrl('https://example-project.supabase.co#hash').ok, false);
});

test('rechaza claves privilegiadas sb_secret y JWT service_role en el cliente', () => {
  assert.equal(isPrivilegedSupabaseKey('sb_secret_fake_test_key'), true);
  assert.equal(isPrivilegedSupabaseKey(fakeJwt('service_role')), true);
  assert.equal(isPrivilegedSupabaseKey('sb_publishable_fake_test_key'), false);
  assert.equal(isPrivilegedSupabaseKey(fakeJwt('anon')), false);

  const rejectedSecret = resolveSupabasePublicConfig({
    url: 'https://example-project.supabase.co',
    publishableKey: 'sb_secret_fake_test_key'
  });
  assert.equal(rejectedSecret.enabled, false);
  assert.equal(rejectedSecret.reason, 'FORBIDDEN_SECRET_KEY');

  const rejectedJwt = resolveSupabasePublicConfig({
    url: 'https://example-project.supabase.co',
    publishableKey: fakeJwt('service_role')
  });
  assert.equal(rejectedJwt.enabled, false);
  assert.equal(rejectedJwt.reason, 'FORBIDDEN_SECRET_KEY');

  const rejectedExtraField = resolveSupabasePublicConfig({
    url: 'https://example-project.supabase.co',
    publishableKey: 'sb_publishable_fake_test_key',
    serviceRoleKey: 'anything'
  });
  assert.equal(rejectedExtraField.enabled, false);
  assert.equal(rejectedExtraField.reason, 'FORBIDDEN_SECRET_KEY');
});

test('buildSupabasePublicHeaders separa apikey y Authorization Bearer', () => {
  assert.deepEqual(
    buildSupabasePublicHeaders({ publishableKey: 'sb_publishable_demo' }),
    { apikey: 'sb_publishable_demo' }
  );
  assert.deepEqual(
    buildSupabasePublicHeaders({
      publishableKey: 'sb_publishable_demo',
      accessToken: 'user-jwt',
      json: true,
      prefer: 'return=representation'
    }),
    {
      apikey: 'sb_publishable_demo',
      Authorization: 'Bearer user-jwt',
      'Content-Type': 'application/json',
      Prefer: 'return=representation'
    }
  );
});

test('solo se admiten claves públicas reconocibles, incluso al construir encabezados', () => {
  const url = 'https://demo.supabase.co';
  for (const key of ['arbitrary-token', fakeJwt('authenticated'), 'sb_secret_test']) {
    assert.equal(resolveSupabasePublicConfig({url,publishableKey:key}).enabled,false);
    assert.throws(() => buildSupabasePublicHeaders({publishableKey:key}), TypeError);
  }
  assert.equal(resolveSupabasePublicConfig({url,publishableKey:fakeJwt('anon')}).enabled,true);
  assert.equal(resolveSupabasePublicConfig({secretKey:'secret'}).reason,'FORBIDDEN_SECRET_KEY');
});
