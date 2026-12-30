import test from 'node:test';
import assert from 'node:assert/strict';
import {createSupabaseRoomRepository} from '../../server/supabase-room-repository.mjs';
import {roomPersistenceFromEnv} from '../../server/room-persistence-config.mjs';

const secret='sb_secret_test_not_a_real_key';
const url='https://example.invalid';
const checkpoint={schemaVersion:1,rulesVersion:'v1',state:{},stateHash:'a'.repeat(64)};
const json=value=>new Response(JSON.stringify(value),{status:200});

test('RPC privado usa apikey y nunca envía la clave como bearer nuevo',async()=>{
  const calls=[];
  const repository=createSupabaseRoomRepository({url,secretKey:secret,storeId:'test',fetch:async(path,options)=>{
    calls.push({path,options});
    return json(calls.length===1?{revision:0,checkpoint:null}:true);
  }});
  assert.deepEqual(await repository.load(),{revision:0,checkpoint:null});
  assert.equal(await repository.commit(0,checkpoint),true);
  assert.equal(calls[0].path,url+'/rest/v1/rpc/tq_load_room_registry');
  assert.equal(calls[1].path,url+'/rest/v1/rpc/tq_commit_room_registry');
  assert.equal(calls[1].options.headers.apikey,secret);
  assert.equal(calls[1].options.headers.Authorization,undefined);
  assert.equal(calls[1].options.redirect,'error');
  assert.deepEqual(JSON.parse(calls[1].options.body),{
    p_store_id:'test',p_expected_revision:0,p_checkpoint:checkpoint
  });
});

test('repositorio distingue conflicto de error HTTP sin filtrar claves',async()=>{
  let result=json(false);
  const repository=createSupabaseRoomRepository({url,secretKey:secret,fetch:async()=>result});
  assert.equal(await repository.commit(2,checkpoint),false);
  result=new Response(secret,{status:500});
  await assert.rejects(repository.commit(2,checkpoint),error=>!String(error).includes(secret));
  result=json({revision:-1,checkpoint:null});
  await assert.rejects(repository.load());
  result=json('true');
  await assert.rejects(repository.commit(2,checkpoint));
});

test('validación de claves, orígenes y modo de persistencia explícito',()=>{
  assert.equal(roomPersistenceFromEnv({}),undefined);
  assert.throws(()=>roomPersistenceFromEnv({TQ_ROOM_PERSISTENCE:'supabse'}));
  assert.throws(()=>roomPersistenceFromEnv({TQ_ROOM_PERSISTENCE:'supabase'}));
  assert.throws(()=>createSupabaseRoomRepository({url,secretKey:'sb_publishable_fake'}));
  assert.throws(()=>createSupabaseRoomRepository({url:'http://example.invalid',secretKey:secret}));
  assert.throws(()=>createSupabaseRoomRepository({url:url+'/other',secretKey:secret}));
  assert.throws(()=>createSupabaseRoomRepository({url,secretKey:secret,storeId:'bad/store'}));
  assert.ok(roomPersistenceFromEnv({
    TQ_ROOM_PERSISTENCE:'supabase',TQ_ROOM_RULES_VERSION:'immutable-test',
    SUPABASE_URL:url,SUPABASE_SECRET_KEY:secret
  }).repository);
});

test('JWT service_role local explícito y límite de tamaño previo a la petición',async()=>{
  const jwt='fake.'+Buffer.from(JSON.stringify({role:'service_role'})).toString('base64url')+'.fake';
  let calls=0;
  const repository=createSupabaseRoomRepository({url:'http://127.0.0.1:54321',serviceRoleKey:jwt,
    fetch:async(_,options)=>{
      calls++;
      assert.equal(options.headers.Authorization,'Bearer '+jwt);
      return json({revision:0,checkpoint:null});
    }
  });
  await repository.load();
  await assert.rejects(repository.commit(0,{data:'x'.repeat(8*1024*1024)}));
  assert.equal(calls,1);
});
