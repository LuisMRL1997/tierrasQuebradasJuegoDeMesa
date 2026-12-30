begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(17);

select ok(not has_table_privilege('anon','private.tq_room_registries','SELECT'), 'anon no lee registro');
select ok(not has_table_privilege('authenticated','private.tq_room_registries','SELECT'), 'usuarios no leen registro');
select ok(not has_table_privilege('service_role','private.tq_room_registries','UPDATE'), 'backend escribe solo via RPC');
select ok(not has_function_privilege('anon','public.tq_load_room_registry(text)','EXECUTE'), 'anon no carga registro');
select ok(not has_function_privilege('authenticated','public.tq_load_room_registry(text)','EXECUTE'), 'usuario no carga registro');
select ok(not has_function_privilege('authenticated','public.tq_commit_room_registry(text,bigint,jsonb)','EXECUTE'), 'usuario no confirma registro');
select ok(not has_function_privilege('anon','public.tq_commit_room_registry(text,bigint,jsonb)','EXECUTE'), 'anon no confirma registro');
select ok(has_function_privilege('service_role','public.tq_commit_room_registry(text,bigint,jsonb)','EXECUTE'), 'backend puede confirmar');

set local role service_role;
select is(public.tq_load_room_registry('pgtap-10-5c'),
  '{"revision":0,"checkpoint":null}'::jsonb, 'registro nuevo tiene revisión cero');
select ok(public.tq_commit_room_registry('pgtap-10-5c',0,
  '{"schemaVersion":1,"rulesVersion":"v1","state":{"receipts":[1]},"stateHash":"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"}'::jsonb),
  'creación confirma checkpoint completo');
select ok(not public.tq_commit_room_registry('pgtap-10-5c',0,
  '{"schemaVersion":1,"rulesVersion":"v1","state":{"receipts":[9]},"stateHash":"bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb"}'::jsonb),
  'un escritor obsoleto no reemplaza el registro');
select is(public.tq_load_room_registry('pgtap-10-5c')->'checkpoint'->'state'->'receipts',
  '[1]'::jsonb, 'recibo anterior sigue durable');
select ok(public.tq_commit_room_registry('pgtap-10-5c',1,
  '{"schemaVersion":1,"rulesVersion":"v1","state":{"receipts":[1,2]},"stateHash":"bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb"}'::jsonb),
  'revisión vigente confirma estado y recibos');
select is(public.tq_load_room_registry('pgtap-10-5c'),
  '{"revision":2,"checkpoint":{"schemaVersion":1,"rulesVersion":"v1","state":{"receipts":[1,2]},"stateHash":"bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb"}}'::jsonb,
  'estado y recibos se recuperan juntos con revisión nueva');

select ok(not public.tq_commit_room_registry('pgtap-10-5c',1,
  '{"schemaVersion":1,"rulesVersion":"v1","state":{"receipts":[9]},"stateHash":"cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc"}'::jsonb),
  'actualización con revisión anterior no modifica la fila');
select throws_ok(
  $$select public.tq_commit_room_registry('pgtap-10-5c',2,'{}'::jsonb)$$,
  '23514', null, 'el registro rechaza una forma inválida');
select is(public.tq_load_room_registry('pgtap-10-5c')->'revision','2'::jsonb,
  'fallo transaccional conserva la revisión anterior');

reset role;
select * from finish();
rollback;
