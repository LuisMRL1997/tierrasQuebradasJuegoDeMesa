import test from 'node:test';
import assert from 'node:assert/strict';
import {createServerSecurity,normalizeIP,requestUrl,securityFromEnv} from '../../server/server-security.mjs';

const key='a'.repeat(43);
const config={mode:'private',allowedOrigins:['https://game.example'],trustedProxies:['127.0.0.1'],accessKey:key};
const req=(headers={},remoteAddress='127.0.0.1')=>({headers,socket:{remoteAddress}});
test('perfiles explícitos: origen exacto, TLS, IP de proxy y clave válidos',()=>{
  for(const options of [
    {...config,accessKey:'short'},{...config,allowedOrigins:['http://game.example']},
    {...config,allowedOrigins:['https://game.example/path']},{...config,trustedProxies:[]},
    {...config,trustedProxies:['*']},{mode:'other'},{mode:'lan',accessKey:key},
    {allowedOrigins:['*']},{allowedOrigins:['null']}
  ])assert.throws(()=>createServerSecurity(options));
  const local=createServerSecurity();
  assert.throws(()=>local.validateHost('0.0.0.0'));
  local.validateHost('127.0.0.1');
  const lan=createServerSecurity({mode:'lan'});
  lan.validateHost('192.168.1.5');
  assert.throws(()=>lan.validateHost('8.8.8.8'));
  assert.throws(()=>lan.validateHost('0.0.0.0'));
  assert.equal(securityFromEnv({}).mode,'local');
  createServerSecurity(securityFromEnv({TQ_SERVER_MODE:'local',TQ_TRUSTED_PROXIES:'',TQ_SERVER_ACCESS_KEY:''}));
});

test('solo el proxy explícito entrega HTTPS e IP válida sin cadenas ambiguas',()=>{
  const secure=createServerSecurity(config);
  const headers={'x-forwarded-proto':'https','x-forwarded-for':'203.0.113.8'};
  assert.equal(secure.clientIP(req(headers,'::ffff:127.0.0.1')),'203.0.113.8');
  assert.equal(normalizeIP('2001:0db8:0:0:0:0:0:1'),'2001:db8::1');
  assert.equal(normalizeIP('::ffff:cb00:7108'),'203.0.113.8');
  assert.throws(()=>secure.clientIP(req(headers,'192.0.2.1')),{code:'HTTPS_REQUIRED'});
  assert.throws(()=>secure.clientIP(req({...headers,'x-forwarded-proto':'http'})),{code:'HTTPS_REQUIRED'});
  assert.throws(()=>secure.clientIP(req({...headers,'x-forwarded-for':'203.0.113.8, 127.0.0.1'})),{code:'INVALID_PROXY'});
  assert.equal(createServerSecurity().clientIP(req(headers)),'127.0.0.1');
});

test('clave de entrada solo para emitir invitados y no como identidad',()=>{
  const secure=createServerSecurity(config);
  secure.authorizeGuest({accessKey:key});
  for(const value of [{},{accessKey:'b'.repeat(43)}])
    assert.throws(()=>secure.authorizeGuest(value),{code:'ACCESS_DENIED'});
  assert.throws(()=>secure.authorizeGuest({accessKey:key,subject:'host'}),{code:'INVALID_REQUEST'});
  createServerSecurity().authorizeGuest({});
});

test('rutas HTTP origin-form y rechazo de cuerpos en lectura',()=>{
  const input=(url,headers={},method='GET')=>({url,headers,method});
  assert.equal(requestUrl(input('/health')).pathname,'/health');
  for(const url of ['//example.test/health','http://example.test/health','/x/../health','/x/%2e%2e/health','/\\health','/health#x','/'+ 'x'.repeat(2048)])
    assert.throws(()=>requestUrl(input(url)),{code:'INVALID_REQUEST'});
  assert.throws(()=>requestUrl(input('/health',{'content-length':'1'})),{code:'UNEXPECTED_BODY'});
  assert.throws(()=>requestUrl(input('/health',{'transfer-encoding':'chunked'})),{code:'UNEXPECTED_BODY'});
});
