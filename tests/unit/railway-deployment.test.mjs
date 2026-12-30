import test from 'node:test';
import assert from 'node:assert/strict';
import {serverConfigFromEnv} from '../../server/server-operation-config.mjs';
import {createServerSecurity} from '../../server/server-security.mjs';
import {readFileSync} from 'node:fs';

const hostname='tq-beta.up.railway.app';
const env={
  TQ_SERVER_MODE:'railway',TQ_RAILWAY_ISOLATED_EDGE:'1',RAILWAY_PUBLIC_DOMAIN:hostname,
  RAILWAY_PROJECT_ID:'project',RAILWAY_ENVIRONMENT_ID:'environment',RAILWAY_ENVIRONMENT_NAME:'production',
  RAILWAY_SERVICE_ID:'service',RAILWAY_DEPLOYMENT_ID:'deployment',RAILWAY_GIT_BRANCH:'main',
  RAILWAY_GIT_COMMIT_SHA:'a'.repeat(40),
  PORT:'8080',TQ_SERVER_HOST:'0.0.0.0',TQ_ALLOWED_ORIGINS:'https://game.example',
  TQ_ROOM_PERSISTENCE:'supabase',TQ_ROOM_STORE_ID:'render-railway-main-beta',
  SUPABASE_URL:'https://example.invalid',SUPABASE_SECRET_KEY:'sb_secret_test_not_real',
  TQ_SERVER_ACCESS_KEY:'a'.repeat(43)
};

test('Railway publica main con build inmutable y las RPC del lease existente',()=>{
  const config=serverConfigFromEnv(env);
  assert.equal(config.mode,'railway');
  assert.equal(config.railwayDomain,hostname);
  assert.equal(config.port,8080);
  assert.equal(config.roomPersistence.rulesVersion,env.RAILWAY_GIT_COMMIT_SHA);
  assert.equal(config.roomPersistence.leased,true);
  assert.equal(config.roomPersistence.repository,config.roomPersistence.guestRepository);
  assert.equal(typeof config.roomPersistence.repository.acquireLease,'function');
});

test('Railway rechaza configuración incompatible, TCP público y otros perfiles',()=>{
  for (const patch of [
    {TQ_RAILWAY_ISOLATED_EDGE:''},{RAILWAY_PROJECT_ID:''},{RAILWAY_SERVICE_ID:''},
    {RAILWAY_DEPLOYMENT_ID:''},{RAILWAY_ENVIRONMENT_ID:''},{RAILWAY_ENVIRONMENT_NAME:'preview'},
    {RAILWAY_GIT_BRANCH:'develop'},{RAILWAY_GIT_BRANCH:'feature'},{RAILWAY_GIT_BRANCH:''},{RAILWAY_GIT_COMMIT_SHA:'x'},{TQ_ROOM_RULES_VERSION:'other'},
    {RAILWAY_PUBLIC_DOMAIN:'example.com'},{RAILWAY_PUBLIC_DOMAIN:'https://tq-beta.up.railway.app'},
    {RAILWAY_TCP_PROXY_DOMAIN:'proxy.example'},{RAILWAY_TCP_PROXY_PORT:'1234'},
    {RAILWAY_TCP_APPLICATION_PORT:'8080'},{TQ_ROOM_STORE_ID:'render-tq-beta'},
    {TQ_ROOM_STORE_ID:'default'},{TQ_ROOM_PERSISTENCE:'memory'},{PORT:''},
    {TQ_SERVER_PORT:'9999'},{TQ_SERVER_HOST:'127.0.0.1'},{SUPABASE_URL:'http://example.invalid'},
    {TQ_TRUSTED_PROXIES:'127.0.0.1'},{TQ_SERVER_ACCESS_KEY:''},
    {TQ_ALLOWED_ORIGINS:'http://localhost:8000'},{TQ_SERVER_MODE:'local'},
    {TQ_RENDER_FREE_EDGE:'1'},{RENDER:'true'}
  ]) {
    assert.throws(()=>serverConfigFromEnv({...env,...patch}),JSON.stringify(patch));
  }
});

test('Railway no confía en IPs reenviadas y solo exceptúa healthcheck interno sin datos',()=>{
  const security=createServerSecurity(serverConfigFromEnv(env));
  const req=(headers,url='/api/v1/guests',method='POST')=>({
    headers,url,method,socket:{remoteAddress:'10.0.0.1'}
  });
  const tls={host:hostname,'x-forwarded-proto':'https'};
  for (const ip of ['203.0.113.1','203.0.113.2, 8.8.8.8',undefined]) {
    assert.equal(security.clientIP(req({...tls,'x-forwarded-for':ip,'x-real-ip':ip})),'railway-edge');
  }
  assert.equal(security.clientIP(req({...tls,host:'internal','x-forwarded-host':hostname})),'railway-edge');
  for (const headers of [{host:hostname},{...tls,'x-forwarded-proto':'http'},
    {...tls,host:'unknown.example'},{...tls,'x-forwarded-host':'unknown.example'},{...tls,host:'healthcheck.railway.app'}]) {
    assert.throws(()=>security.clientIP(req(headers)));
  }
  const health={host:'healthcheck.railway.app'};
  assert.equal(security.clientIP(req(health,'/health/ready','GET')),'railway-edge');
  assert.throws(()=>security.clientIP(req(health,'/health/ready?extra=1','GET')));
  assert.throws(()=>security.clientIP(req(health,'/health/ready','POST')));
  assert.throws(()=>createServerSecurity({mode:'railway',allowedOrigins:['https://game.example'],
    accessKey:env.TQ_SERVER_ACCESS_KEY}));
});

test('configuración Railway usa Docker Node 22 sin instalar dependencias ni ejecutar SQL',()=>{
  const config=JSON.parse(readFileSync(new URL('../../railway.json',import.meta.url),'utf8'));
  assert.equal(config.build.builder,'DOCKERFILE');
  assert.equal(config.build.dockerfilePath,'Dockerfile.railway');
  assert.equal(config.deploy.healthcheckPath,'/health/ready');
  assert.equal(config.deploy.restartPolicyType,'NEVER');
  assert.equal(config.deploy.numReplicas,1);
  assert.equal(config.deploy.overlapSeconds,0);
  assert.equal(config.deploy.drainingSeconds,30);
  assert.equal(config.deploy.preDeployCommand,undefined);
  const docker=readFileSync(new URL('../../Dockerfile.railway',import.meta.url),'utf8');
  assert.match(docker,/FROM node:22-bookworm-slim/);
  assert.match(docker,/USER node/);
  assert.match(docker,/CMD \["node", "server\/start\.mjs"\]/);
  assert.doesNotMatch(docker,/ARG|ENV .*SECRET|npm install/);
});
