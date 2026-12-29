-- Fase 10.7A — Perfiles privados, resultados del test y preferencias de personaje.
-- Referencia: https://supabase.com/docs/guides/auth/managing-user-data
--             https://supabase.com/docs/guides/database/postgres/row-level-security

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

-- Funciones internas de mantenimiento (no expuestas vía Data API).
create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := pg_catalog.now();
  return new;
end;
$$;

revoke all on function private.set_updated_at() from public, anon, authenticated;

-- Catálogo estable de identificadores de clase del motor.
-- No almacena nombres de presentación porque pueden cambiar sin romper referencias.
create table public.game_classes (
  id text primary key check (id ~ '^[a-z][a-z0-9_]{1,31}$'),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

comment on table public.game_classes is
  'Identificadores estables de clase compatibles con js/data/class-catalog.mjs; sin nombres de presentación.';

insert into public.game_classes (id) values
  ('aruspice'),
  ('conjurador'),
  ('evocador'),
  ('arcanista'),
  ('barbaro'),
  ('encantador'),
  ('mistico')
on conflict (id) do nothing;

alter table public.game_classes enable row level security;
revoke all on table public.game_classes from public, anon, authenticated;
grant select on table public.game_classes to anon, authenticated;

create policy "Anyone can read game class ids"
  on public.game_classes for select
  to anon, authenticated
  using (true);

-- Perfil privado de Tierras Quebradas. No duplica email ni credenciales de auth.users.
-- Se valida longitud real (sin espacios de relleno) y se exige valor recortado.
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Expedicionario'
    check (
      char_length(display_name) between 1 and 40
      and char_length(btrim(display_name)) between 1 and 40
      and display_name = btrim(display_name)
      and display_name !~ '[[:cntrl:]]'
    ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.profiles is
  'Perfil privado por usuario autenticado. Nunca almacena correos ni estado autoritativo de combate.';

create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function private.set_updated_at();

alter table public.profiles enable row level security;
revoke all on table public.profiles from public, anon, authenticated;
grant select on table public.profiles to authenticated;
grant update (display_name) on table public.profiles to authenticated;

create policy "Users can view their own profile"
  on public.profiles for select
  to authenticated
  using ((select auth.uid()) = id);

create policy "Users can update their own profile"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- Creación automática del perfil al registrarse en Supabase Auth.
-- raw_user_meta_data solo se usa para un nombre visible opcional y saneado;
-- nunca para roles, permisos ni autorización.
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  candidate text;
begin
  candidate := pg_catalog.btrim(
    pg_catalog.regexp_replace(
      coalesce(new.raw_user_meta_data ->> 'display_name', ''),
      '[[:cntrl:]]',
      '',
      'g'
    )
  );
  if pg_catalog.char_length(candidate) = 0 then
    candidate := 'Expedicionario';
  else
    candidate := pg_catalog.btrim(pg_catalog.left(candidate, 40));
    if pg_catalog.char_length(candidate) = 0 then
      candidate := 'Expedicionario';
    end if;
  end if;

  insert into public.profiles (id, display_name)
  values (new.id, candidate)
  on conflict (id) do nothing;

  return new;
end;
$$;

revoke all on function private.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- Cubre cuentas creadas antes de aplicar la primera migración.
insert into public.profiles (id)
select id from auth.users on conflict (id) do nothing;

-- Resultados del test de personalidad asociados a la cuenta.
-- `visibility` es la única autorización explícita para publicar el nombre y la clase
-- obtenidos en ese resultado dentro del catálogo comunitario.
create table public.quiz_results (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  class_id text not null references public.game_classes(id),
  character_name text not null
    check (
      char_length(character_name) between 1 and 40
      and char_length(btrim(character_name)) between 1 and 40
      and character_name = btrim(character_name)
      and character_name !~ '[[:cntrl:]]'
    ),
  quiz_version text not null
    check (
      char_length(quiz_version) between 1 and 32
      and char_length(btrim(quiz_version)) between 1 and 32
      and quiz_version = btrim(quiz_version)
      and quiz_version !~ '[[:cntrl:]]'
    ),
  visibility text not null default 'private'
    check (visibility in ('private', 'community_name_only')),
  completed_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.quiz_results is
  'Historial privado de resultados del test de personalidad. No obliga a jugar la clase obtenida.';

create index idx_quiz_results_user_completed
  on public.quiz_results (user_id, completed_at desc, created_at desc);

create index idx_quiz_results_class_id
  on public.quiz_results (class_id);

create or replace function private.protect_quiz_result_owner()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.user_id is distinct from old.user_id then
    raise exception 'El propietario de un resultado del test no puede modificarse.'
      using errcode = '42501';
  end if;
  new.updated_at := pg_catalog.now();
  return new;
end;
$$;

revoke all on function private.protect_quiz_result_owner() from public, anon, authenticated;

create trigger trg_quiz_results_updated_at
  before update on public.quiz_results
  for each row execute function private.protect_quiz_result_owner();

alter table public.quiz_results enable row level security;
revoke all on table public.quiz_results from public, anon, authenticated;
grant select, delete on table public.quiz_results to authenticated;
grant insert (user_id, class_id, character_name, quiz_version, visibility, completed_at)
  on table public.quiz_results to authenticated;
grant update (visibility)
  on table public.quiz_results to authenticated;

create policy "Users can view their own quiz results"
  on public.quiz_results for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can insert their own quiz results"
  on public.quiz_results for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can update privacy of their own quiz results"
  on public.quiz_results for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users can delete their own quiz results"
  on public.quiz_results for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- Preferencias de personaje (editables e independientes del test y del catálogo público).
-- Cambiar preferred_class_id o preferred_character_name NUNCA publica nombres comunitarios.
-- Guardar share_name_consent = false sí revoca resultados previamente compartidos.
create table public.character_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  preferred_class_id text references public.game_classes(id),
  preferred_character_name text
    check (
      preferred_character_name is null
      or (
        char_length(preferred_character_name) between 1 and 40
        and char_length(btrim(preferred_character_name)) between 1 and 40
        and preferred_character_name = btrim(preferred_character_name)
        and preferred_character_name !~ '[[:cntrl:]]'
      )
    ),
  share_name_consent boolean not null default false,
  share_consent_updated_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.character_preferences is
  'Preferencias privadas para proponer clase y nombre en el creador. No publican nombres en el catálogo comunitario.';

create index idx_character_preferences_class_id
  on public.character_preferences (preferred_class_id)
  where preferred_class_id is not null;

create or replace function private.maintain_character_preferences()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := pg_catalog.now();
  if tg_op = 'INSERT' then
    if new.share_name_consent then
      new.share_consent_updated_at := pg_catalog.now();
    end if;
  else
    if new.user_id is distinct from old.user_id then
      raise exception 'El propietario de las preferencias no puede modificarse.'
        using errcode = '42501';
    end if;
    if new.share_name_consent is distinct from old.share_name_consent then
      new.share_consent_updated_at := pg_catalog.now();
    end if;
  end if;
  return new;
end;
$$;

revoke all on function private.maintain_character_preferences() from public, anon, authenticated;

create trigger trg_character_preferences_maintain
  before insert or update on public.character_preferences
  for each row execute function private.maintain_character_preferences();

alter table public.character_preferences enable row level security;
revoke all on table public.character_preferences from public, anon, authenticated;
grant select, delete on table public.character_preferences to authenticated;
grant insert (user_id, preferred_class_id, preferred_character_name, share_name_consent)
  on table public.character_preferences to authenticated;
-- user_id NO recibe permiso UPDATE: el cliente actualiza vía PATCH sin user_id en el cuerpo
-- (con respaldo POST si la fila aún no existe), manteniendo el propietario inmutable.
grant update (preferred_class_id, preferred_character_name, share_name_consent)
  on table public.character_preferences to authenticated;

create policy "Users can view their own character preferences"
  on public.character_preferences for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can insert their own character preferences"
  on public.character_preferences for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can update their own character preferences"
  on public.character_preferences for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users can delete their own character preferences"
  on public.character_preferences for delete
  to authenticated
  using ((select auth.uid()) = user_id);
