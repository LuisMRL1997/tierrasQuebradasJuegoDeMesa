import test from 'node:test';
import assert from 'node:assert/strict';
import {serverConfigFromEnv} from '../../server/server-operation-config.mjs';
import {createServerSecurity} from '../../server/server-security.mjs';
import {createSupabaseRoomRepository} from '../../server/supabase-room-repository.mjs';
import {createWriterLease} from '../../server/writer-lease.mjs';

const env={TQ_SERVER_MODE:'render',TQ_RENDER_FREE_EDGE:'1',RENDER:'true',
  RENDER_SERVICE_TYPE:'web',RENDER_CPU_COUNT:'0.1',IS_PULL_REQUEST:'false',
  RENDER_EXTERNAL_URL:'https://test.onrender.com',RENDER_EXTERNAL_HOSTNAME:'test.onrender.com',
  RENDER_INSTANCE_ID:'instance-test',RENDER_SERVICE_ID:'service-test',RENDER_GIT_COMMIT:'a'.repeat(40),
  PORT:'10000',TQ_SERVER_HOST:'0.0.0.0',TQ_ALLOWED_ORIGINS:'https://game.example',
  TQ_ROOM_PERSISTENCE:'supabase',TQ_ROOM_STORE_ID:'render-test',
  SUPABASE_URL:'https://example.invalid',SUPABASE_SECRET_KEY:'sb_secret_test_not_real',
  TQ_SERVER_ACCESS_KEY:'a'.repeat(43)};

test('perfil Render gratuito explícito, solo commit inmutable y registro protegido',()=>{
  const config=serverConfigFromEnv(env);
  assert.equal(config.mode,'render');
  assert.equal(config.port,10000);
  assert.equal(config.host,'0.0.0.0');
  assert.equal(config.roomPersistence.rulesVersion,env.RENDER_GIT_COMMIT);
  assert.equal(typeof config.roomPersistence.repository.acquireLease,'function');
  for(const patch of [{TQ_RENDER_FREE_EDGE:''},{RENDER:''},{RENDER_CPU_COUNT:'0.5'},
    {IS_PULL_REQUEST:'true'},{PORT:''},{TQ_SERVER_PORT:'9999'},{TQ_SERVER_HOST:'127.0.0.1'},
    {RENDER_EXTERNAL_URL:'http://test.onrender.com'},{RENDER_EXTERNAL_URL:'https://other.invalid'},
    {RENDER_GIT_COMMIT:'x'},{TQ_ROOM_RULES_VERSION:'another-build'},
    {TQ_ROOM_STORE_ID:'default'},{TQ_ROOM_PERSISTENCE:'memory'},{TQ_TRUSTED_PROXIES:'127.0.0.1'},
    {TQ_SERVER_ACCESS_KEY:''},{TQ_ALLOWED_ORIGINS:'http://localhost:8000'}]){
    assert.throws(()=>serverConfigFromEnv({...env,...patch}),JSON.stringify(patch));
  }
  assert.throws(()=>serverConfigFromEnv({...env,TQ_SERVER_MODE:'local'}));
});

test('la política de edge no confía en ninguna cabecera de cliente ni habilita otro perfil',()=>{
  const config=serverConfigFromEnv(env);
  const security=createServerSecurity(config);
  for(const headers of [{},{'x-forwarded-for':'203.0.113.1','x-forwarded-proto':'http'},
    {'x-forwarded-for':'spoof, 8.8.8.8','x-forwarded-proto':'https'}]){
    assert.equal(security.clientIP({socket:{remoteAddress:'10.0.0.1'},headers}),'render-edge');
  }
  assert.throws(()=>security.authorizeGuest({}));
  security.authorizeGuest({accessKey:env.TQ_SERVER_ACCESS_KEY});
  assert.throws(()=>createServerSecurity({mode:'render',allowedOrigins:['https://game.example'],
    accessKey:env.TQ_SERVER_ACCESS_KEY}));
});

test('RPC arrendadas usan un único propietario privado para salas e invitados',async()=>{
  const calls=[];
  const repository=createSupabaseRoomRepository({url:env.SUPABASE_URL,secretKey:env.SUPABASE_SECRET_KEY,
    storeId:'render-test',leased:true,fetch:async(url,options)=>{
      const name=url.split('/').at(-1);
      const body=JSON.parse(options.body);
      calls.push({name,body});
      return new Response(JSON.stringify(name.includes('load')?{revision:0,checkpoint:null}:true),{status:200});
    }});
  await repository.acquireLease();
  await repository.load();
  await repository.loadGuests();
  await repository.commit(0,{data:'test'});
  await repository.commitGuests(0,[]);
  await repository.renewLease();
  await repository.releaseLease();
  assert.deepEqual(calls.map(call=>call.name),['tq_acquire_writer_lease','tq_leased_load_room_registry',
    'tq_leased_load_guest_registry','tq_leased_commit_room_registry','tq_leased_commit_guest_registry',
    'tq_renew_writer_lease','tq_release_writer_lease']);
  assert.ok(calls.every(call=>call.body.p_owner===calls[0].body.p_owner&&call.body.p_store_id==='render-test'));
  assert.match(calls[0].body.p_owner,/^[a-f0-9-]{36}$/);
  assert.throws(()=>createSupabaseRoomRepository({url:env.SUPABASE_URL,secretKey:env.SUPABASE_SECRET_KEY,
    storeId:'render-test'}));
});

test('lease usa reloj monotónico conservador y permanece bloqueado tras perderse',async()=>{
  let now=0, renew=true, failures=0, releases=0;
  const repo={acquireLease:async()=>true,renewLease:async()=>renew,releaseLease:async()=>{releases++;return true;}};
  const lease=createWriterLease({repository:repo,clock:()=>now,onUnavailable:()=>failures++});
  await lease.initialize();
  assert.equal(lease.ready(),true);
  now=16000;
  await lease.refresh();
  assert.equal(lease.ready(),true);
  renew=false;
  await lease.refresh();
  assert.equal(lease.ready(),false);
  renew=true;
  await lease.refresh();
  assert.equal(lease.ready(),false);
  assert.equal(failures,1);
  await lease.close();
  assert.equal(releases,1);
});

test('el plazo local se cuenta desde envío aun si la respuesta fue lenta',async()=>{
  let now=0;
  const repo={acquireLease:async()=>{now=49000;return true;},renewLease:async()=>true,
    releaseLease:async()=>true};
  const lease=createWriterLease({repository:repo,clock:()=>now});
  await lease.initialize();
  assert.equal(lease.ready(),true);
  now=50000;
  assert.equal(lease.ready(),false);
  await lease.close();
});

test('un salto del reloj de pared tras suspensión invalida el lease aunque el monotónico no avance',async()=>{
  let wall=1000;
  const repo={acquireLease:async()=>true,renewLease:async()=>true,releaseLease:async()=>true};
  const lease=createWriterLease({repository:repo,clock:()=>0,wallClock:()=>wall});
  await lease.initialize();
  wall+=60000;
  assert.equal(lease.ready(),false);
  await lease.close();
});
