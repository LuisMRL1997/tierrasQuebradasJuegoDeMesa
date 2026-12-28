-- Pruebas pgTAP de aislamiento RLS y privilegios para Supabase CLI (`supabase test db`).
-- NOTA: No se ejecutaron en la fase 10.7A por no existir proyecto Supabase ni CLI/psql local.

begin;
select plan(20);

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

-- 2. Privilegios de escritura bloqueados para anon y en tabla comunitaria.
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

-- 3. Usuario A crea resultado de test y activa consentimiento voluntario.
set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}';

select lives_ok(
  $$insert into public.quiz_results (user_id, class_id, character_name, quiz_version, visibility)
    values ('11111111-1111-1111-1111-111111111111', 'aruspice', 'Lira', 'v1', 'community_name_only')$$,
  'usuario A guarda su propio resultado del test'
);

select throws_ok(
  $$insert into public.quiz_results (user_id, class_id, character_name, quiz_version)
    values ('22222222-2222-2222-2222-222222222222', 'barbaro', 'Intruso', 'v1')$$,
  '42501',
  null,
  'usuario A no puede insertar resultados a nombre de usuario B'
);

select lives_ok(
  $$insert into public.character_preferences (user_id, preferred_class_id, preferred_character_name, share_name_consent)
    values ('11111111-1111-1111-1111-111111111111', 'aruspice', 'Lira', true)$$,
  'usuario A guarda preferencias y otorga consentimiento tras completar test'
);

-- 4. Usuario B queda aislado de datos privados de A y no puede compartir sin test.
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
select throws_ok(
  $$insert into public.character_preferences (user_id, preferred_class_id, preferred_character_name, share_name_consent)
    values ('22222222-2222-2222-2222-222222222222', 'barbaro', 'Kora', true)$$,
  '23514',
  null,
  'usuario B no puede compartir nombre comunitario sin completar el test'
);

-- 5. Anon puede consultar únicamente nombres autorizados en la vista pública.
set local role anon;
reset request.jwt.claims;

select results_eq(
  $$select class_id, character_name from public.community_name_pool order by character_name$$,
  $$values ('aruspice'::text, 'Lira'::text)$$,
  'anon lee solo el nombre autorizado en community_name_pool'
);

select throws_ok(
  $$select owner_user_id from public.community_character_names$$,
  '42501',
  null,
  'anon recibe error de privilegio si intenta leer owner_user_id'
);

-- 6. Retirar consentimiento elimina el nombre del catálogo público.
set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}';

select lives_ok(
  $$update public.character_preferences
    set share_name_consent = false
    where user_id = '11111111-1111-1111-1111-111111111111'$$,
  'usuario A puede retirar su consentimiento'
);

set local role anon;
reset request.jwt.claims;

select is(
  (select count(*) from public.community_name_pool),
  0::bigint,
  'al retirar consentimiento el nombre desaparece de community_name_pool'
);

-- 7. Escritura directa en tablas privadas desde anon falla.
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
