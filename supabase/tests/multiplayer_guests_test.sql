begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(13);
select ok(not has_table_privilege('anon','private.tq_guest_registries','SELECT'),'anon no lee identidades');
select ok(not has_table_privilege('authenticated','private.tq_guest_registries','SELECT'),'usuario no lee identidades');
select ok(not has_table_privilege('service_role','private.tq_guest_registries','UPDATE'),'backend usa RPC');
select ok(not has_function_privilege('anon','public.tq_load_guest_registry(text)','EXECUTE'),'anon no restaura');
select ok(not has_function_privilege('authenticated','public.tq_commit_guest_registry(text,bigint,jsonb)','EXECUTE'),'usuario no escribe');
select ok(has_function_privilege('service_role','public.tq_commit_guest_registry(text,bigint,jsonb)','EXECUTE'),'backend confirma');
set local role service_role;
select is(public.tq_load_guest_registry('pgtap-10-5d'),'{"revision":0,"checkpoint":null}'::jsonb,'registro vacío');
select ok(public.tq_commit_guest_registry('pgtap-10-5d',0,
  '[{"hash":"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","subject":"12345678-1234-4123-8123-123456789abc","expiresAt":2000}]'::jsonb),'confirma identidad');
select ok(not public.tq_commit_guest_registry('pgtap-10-5d',0,'[]'::jsonb),'CAS impide sobreescritura');
select is(public.tq_load_guest_registry('pgtap-10-5d')->'checkpoint'->0->>'subject',
  '12345678-1234-4123-8123-123456789abc','recupera mismo sujeto');
select throws_ok($$ select public.tq_commit_guest_registry('pgtap-10-5d',1,'[{"token":"plaintext"}]'::jsonb) $$,
  '22023',null,'no registra tokens en claro');
select is(public.tq_load_guest_registry('pgtap-10-5d')->'revision','1'::jsonb,'fallo conserva revisión');
select ok(public.tq_commit_guest_registry('pgtap-10-5d',1,
  '[{"hash":"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","subject":"12345678-1234-4123-8123-123456789abc","expiresAt":2000,"scope":"sala-1"}]'::jsonb),'confirma identidad limitada a una sala');
reset role;
select * from finish();
rollback;
