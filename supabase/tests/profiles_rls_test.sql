-- Pruebas pgTAP de aislamiento RLS, privilegios, consentimiento y longitudes para `supabase test db`.
-- NOTA: No se ejecutaron en este entorno por ausencia de PostgreSQL/Supabase CLI local.

begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(36);

-- Usuarios de prueba en auth.users (dispara private.handle_new_user).
insert into auth.users (id, email, raw_user_meta_data)
values
  ('11111111-1111-1111-1111-111111111111', 'alba@example.invalid', '{"display_name":"Alba"}'::jsonb),
  ('22222222-2222-2222-2222-222222222222', 'bram@example.invalid', '{"display_name":"Bram"}'::jsonb);

-- 1. Trigger de perfil automático.
select is(
  (select display_name from public.profiles where id = '11111111-1111-1111-1111-111111111111'),
  'Alba',
  'trigger crea perfil inicial al registrar usuario'
);

-- 2. Privilegios de tabla y columna.
select ok(
  not has_table_privilege('anon', 'public.profiles', 'select,insert,update,delete'),
  'anon no tiene privilegios sobre profiles'
);
select ok(
  not has_table_privilege('anon', 'public.quiz_results', 'select,insert,update,delete'),
  'anon no tiene privilegios sobre quiz_results'
);
select ok(
  not has_table_privilege('anon', 'public.character_preferences', 'select,insert,update,delete'),
  'anon no tiene privilegios sobre character_preferences'
);
select ok(
  not has_column_privilege('authenticated', 'public.character_preferences', 'user_id', 'update'),
  'authenticated no puede actualizar user_id en character_preferences'
);
select ok(
  not has_table_privilege('authenticated', 'public.community_character_names', 'insert,update,delete'),
  'authenticated no escribe directamente en community_character_names'
);
select ok(
  not has_column_privilege('anon', 'public.community_character_names', 'owner_user_id', 'select'),
  'anon no puede leer owner_user_id en community_character_names'
);
select ok(
  not has_column_privilege('authenticated', 'public.community_character_names', 'owner_user_id', 'select'),
  'authenticated no puede leer owner_user_id en community_character_names'
);

-- 3. Usuario A: longitud real/espacios, resultados privados y autorizados, preferencias independientes.
set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}';

select throws_ok(
  $$update public.profiles set display_name = repeat(' ', 40) || 'A' where id = '11111111-1111-1111-1111-111111111111'$$,
  '23514',
  null,
  'profiles rechaza nombres inflados con espacios más allá del límite'
);

select throws_ok(
  $$update public.profiles set display_name = '  Alba  ' where id = '11111111-1111-1111-1111-111111111111'$$,
  '23514',
  null,
  'profiles exige nombres sin espacios exteriores'
);

select lives_ok(
  $$insert into public.quiz_results (user_id, class_id, character_name, quiz_version, visibility)
    values ('11111111-1111-1111-1111-111111111111', 'aruspice', 'Lira', 'v1', 'private')$$,
  'usuario A guarda un resultado privado del test'
);

select throws_ok(
  $$insert into public.quiz_results (user_id, class_id, character_name, quiz_version)
    values ('22222222-2222-2222-2222-222222222222', 'barbaro', 'Intruso', 'v1')$$,
  '42501',
  null,
  'usuario A no puede insertar resultados a nombre de usuario B'
);

select throws_ok(
  $$insert into public.quiz_results (user_id, class_id, character_name, quiz_version)
    values ('11111111-1111-1111-1111-111111111111', 'aruspice', 'Lira' || repeat(' ', 37), 'v1')$$,
  '23514',
  null,
  'quiz_results rechaza nombres inflados con espacios'
);

-- Preferencias: inserción y actualización repetida SIN necesitar UPDATE sobre user_id.
select lives_ok(
  $$insert into public.character_preferences (user_id, preferred_class_id, preferred_character_name, share_name_consent)
    values ('11111111-1111-1111-1111-111111111111', 'barbaro', 'Kora', true)$$,
  'usuario A inserta preferencias independientes'
);

select lives_ok(
  $$update public.character_preferences
    set preferred_class_id = 'arcanista', preferred_character_name = 'Vesper'
    where user_id = '11111111-1111-1111-1111-111111111111'$$,
  'usuario A actualiza preferencias repetidamente sin tocar user_id'
);

select throws_ok(
  $$update public.character_preferences
    set user_id = '22222222-2222-2222-2222-222222222222'
    where user_id = '11111111-1111-1111-1111-111111111111'$$,
  '42501',
  null,
  'usuario A no puede transferir la propiedad de sus preferencias'
);

-- 4. Anon verifica que ni el test privado ni las preferencias se publican automáticamente.
set local role anon;
reset request.jwt.claims;

select is(
  (select count(*) from public.community_name_pool),
  0::bigint,
  'preferencias y test privado no publican ningún nombre en community_name_pool'
);

-- 5. Usuario A autoriza explícitamente su resultado del test.
set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}';

select lives_ok(
  $$update public.quiz_results
    set visibility = 'community_name_only'
    where character_name = 'Lira' and user_id = '11111111-1111-1111-1111-111111111111'$$,
  'usuario A autoriza compartir su resultado del test'
);

-- 6. Anon lee exclusivamente el nombre/clase del test autorizado (NO la preferencia Vesper/arcanista).
set local role anon;
reset request.jwt.claims;

select results_eq(
  $$select class_id, character_name from public.community_name_pool order by character_name$$,
  $$values ('aruspice'::text, 'Lira'::text)$$,
  'community_name_pool expone solo el resultado autorizado del test'
);

select throws_ok(
  $$select owner_user_id from public.community_character_names$$,
  '42501',
  null,
  'anon recibe error de privilegio si intenta leer owner_user_id'
);

-- 7. Usuario B queda aislado de datos privados de usuario A.
set local role authenticated;
set local request.jwt.claims = '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}';

select is(
  (select count(*) from public.profiles where id = '11111111-1111-1111-1111-111111111111'),
  0::bigint,
  'usuario B no puede leer el perfil de usuario A'
);
select is(
  (select count(*) from public.quiz_results where user_id = '11111111-1111-1111-1111-111111111111'),
  0::bigint,
  'usuario B no puede leer resultados del test de usuario A'
);
select is(
  (select count(*) from public.character_preferences where user_id = '11111111-1111-1111-1111-111111111111'),
  0::bigint,
  'usuario B no puede leer preferencias de usuario A'
);

-- 8. Retirar consentimiento global retira la aportación, incluso sin preferencias.
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}';

select lives_ok(
  $$select * from public.withdraw_community_names()$$,
  'usuario A puede retirar el consentimiento global'
);

set local role anon;
reset request.jwt.claims;

select is(
  (select count(*) from public.community_name_pool),
  0::bigint,
  'retirar consentimiento retira el resultado de community_name_pool'
);

-- 9. Volver a autorizar y eliminar el resultado también lo retira.
set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}';

select lives_ok(
  $$update public.quiz_results
    set visibility = 'community_name_only'
    where character_name = 'Lira' and user_id = '11111111-1111-1111-1111-111111111111'$$,
  'usuario A puede volver a autorizar su resultado'
);
select lives_ok(
  $$delete from public.quiz_results where character_name = 'Lira' and user_id = '11111111-1111-1111-1111-111111111111'$$,
  'usuario A puede eliminar su resultado del test'
);

set local role anon;
reset request.jwt.claims;

select is(
  (select count(*) from public.community_name_pool),
  0::bigint,
  'eliminar el resultado autorizado retira el nombre de community_name_pool'
);

-- Retirada sin preferencias y verificación de privilegios de la RPC.
set local role authenticated;
set local request.jwt.claims = '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}';
select lives_ok(
  $$insert into public.quiz_results (user_id, class_id, character_name, quiz_version, visibility)
    values ('22222222-2222-2222-2222-222222222222', 'barbaro', 'Bram', 'v1', 'community_name_only')$$,
  'usuario B comparte un resultado sin haber guardado preferencias'
);
select lives_ok(
  $$select * from public.withdraw_community_names()$$,
  'la retirada funciona sin fila de preferencias'
);
select is(
  (select count(*) from public.quiz_results where visibility = 'community_name_only'),
  0::bigint,
  'todos los resultados propios quedan privados'
);
select ok(
  not has_column_privilege('authenticated', 'public.quiz_results', 'id', 'insert')
  and not has_column_privilege('authenticated', 'public.quiz_results', 'user_id', 'update'),
  'id y propietario no son editables por el cliente'
);
set local role anon;
reset request.jwt.claims;
select is((select count(*) from public.community_name_pool), 0::bigint, 'retirada sin preferencias vacía el catálogo');
select throws_ok(
  $$select * from public.withdraw_community_names()$$,
  '42501', null, 'anon no puede ejecutar la retirada de consentimiento'
);

-- 10. Escrituras directas desde anon siguen bloqueadas.
select throws_ok(
  $$insert into public.profiles (id, display_name) values ('33333333-3333-3333-3333-333333333333', 'Anon')$$,
  '42501',
  null,
  'anon no puede insertar en profiles'
);

select throws_ok(
  $$delete from public.community_character_names$$,
  '42501',
  null,
  'anon no puede borrar community_character_names'
);

select * from finish();
rollback;
