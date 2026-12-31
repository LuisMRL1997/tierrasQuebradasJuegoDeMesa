begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(23);
select ok(not has_table_privilege('service_role','private.tq_writer_leases','UPDATE'),'tabla privada');
select ok(not has_function_privilege('anon','public.tq_acquire_writer_lease(text,uuid)','EXECUTE'),'anon no adquiere lease');
select ok(not has_function_privilege('authenticated','public.tq_leased_commit_room_registry(text,bigint,jsonb,uuid)','EXECUTE'),'usuario no escribe');
select ok(not has_function_privilege('service_role','private.tq_commit_room_registry(text,bigint,jsonb)','EXECUTE'),'implementación no accesible directamente');
select ok(has_function_privilege('service_role','public.tq_leased_commit_guest_registry(text,bigint,jsonb,uuid)','EXECUTE'),'backend usa RPC protegida');

set local role service_role;
select ok(public.tq_acquire_writer_lease('render-pgtap','11111111-1111-4111-8111-111111111111'),'primer escritor');
select ok(not public.tq_acquire_writer_lease('render-pgtap','22222222-2222-4222-8222-222222222222'),'segundo proceso bloqueado');
select ok(not public.tq_renew_writer_lease('render-pgtap','22222222-2222-4222-8222-222222222222'),'otro no renueva');
select throws_ok($$ select public.tq_load_room_registry('render-pgtap') $$,'55000',null,'versión anterior no carga store reservado');
select throws_ok($$ select public.tq_commit_guest_registry('render-pgtap',0,'[]'::jsonb) $$,'55000',null,'versión anterior no escribe store reservado');
select throws_ok($$ select public.tq_leased_load_guest_registry('render-pgtap','22222222-2222-4222-8222-222222222222') $$,'55000',null,'otro no carga');
select ok(public.tq_leased_commit_room_registry('render-pgtap',0,
  '{"schemaVersion":1,"rulesVersion":"v1","state":{},"stateHash":"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"}'::jsonb,
  '11111111-1111-4111-8111-111111111111'),'confirma sala');
select ok(public.tq_leased_commit_guest_registry('render-pgtap',0,
  '[{"hash":"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","subject":"12345678-1234-4123-8123-123456789abc","expiresAt":2000,"scope":"sala-1"}]'::jsonb,
  '11111111-1111-4111-8111-111111111111'),'confirma invitados limitados a una sala');
select ok(not public.tq_leased_commit_guest_registry('render-pgtap',0,'[]'::jsonb,'11111111-1111-4111-8111-111111111111'),'CAS se conserva');
select ok(public.tq_renew_writer_lease('render-pgtap','11111111-1111-4111-8111-111111111111'),'propietario renueva');
reset role;

-- Simular expiración sin esperar un minuto.
update private.tq_writer_leases set expires_at=pg_catalog.clock_timestamp()-interval '1 second'
 where store_id='render-pgtap';
set local role service_role;
select ok(not public.tq_renew_writer_lease('render-pgtap','11111111-1111-4111-8111-111111111111'),'no resucita un lease vencido');
select throws_ok($$ select public.tq_leased_commit_guest_registry('render-pgtap',1,'[]'::jsonb,'11111111-1111-4111-8111-111111111111') $$,'55000',null,'escritura vencida rechazada');
select ok(public.tq_acquire_writer_lease('render-pgtap','22222222-2222-4222-8222-222222222222'),'otro restaura al vencer');
select is(public.tq_leased_load_room_registry('render-pgtap','22222222-2222-4222-8222-222222222222')->'revision','1'::jsonb,'sala durable intacta');
select is(public.tq_leased_load_guest_registry('render-pgtap','22222222-2222-4222-8222-222222222222')->'revision','1'::jsonb,'invitados durables intactos');
select ok(not public.tq_release_writer_lease('render-pgtap','11111111-1111-4111-8111-111111111111'),'viejo no libera nuevo');
select ok(public.tq_release_writer_lease('render-pgtap','22222222-2222-4222-8222-222222222222'),'liberación propia');
select ok(public.tq_acquire_writer_lease('render-pgtap','11111111-1111-4111-8111-111111111111'),'recuperación después de liberar');
reset role;
select * from finish();
rollback;
