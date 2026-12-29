-- Fase 10.7A — Separación de nombres comunitarios autorizados.
-- El catálogo se alimenta EXCLUSIVAMENTE de resultados del test en public.quiz_results
-- marcados expresamente con visibility = 'community_name_only'.
-- Cambiar public.character_preferences nunca publica un nombre ni una clase distinta.

create table public.community_character_names (
  id uuid primary key default gen_random_uuid(),
  source_quiz_result_id uuid not null unique references public.quiz_results(id) on delete cascade,
  owner_user_id uuid not null references auth.users(id) on delete cascade,
  class_id text not null references public.game_classes(id),
  character_name text not null
    check (
      char_length(character_name) between 1 and 40
      and char_length(btrim(character_name)) between 1 and 40
      and character_name = btrim(character_name)
      and character_name !~ '[[:cntrl:]]'
    ),
  consent_granted boolean not null default true,
  consented_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.community_character_names is
  'Registro aislado de nombres provenientes únicamente de quiz_results autorizados. owner_user_id y source_quiz_result_id nunca se conceden a clientes.';

create index idx_community_character_names_class_active
  on public.community_character_names (class_id)
  where consent_granted = true;

create index idx_community_character_names_owner
  on public.community_character_names (owner_user_id);

create trigger trg_community_character_names_updated_at
  before update on public.community_character_names
  for each row execute function private.set_updated_at();

alter table public.community_character_names enable row level security;
revoke all on table public.community_character_names from public, anon, authenticated;

-- Solo columnas no privadas son legibles por anon/authenticated.
grant select (id, class_id, character_name)
  on table public.community_character_names to anon, authenticated;

create policy "Anyone can read consented community character names"
  on public.community_character_names for select
  to anon, authenticated
  using (consent_granted = true);

-- Vista pública segura: security_invoker = true respeta RLS de la tabla base
-- y proyecta únicamente campos públicos (sin owner_user_id, email ni test completo).
create view public.community_name_pool
with (security_invoker = true) as
select
  id,
  class_id,
  character_name
from public.community_character_names;

comment on view public.community_name_pool is
  'Proyección pública de solo lectura para el futuro generador de nombres comunitarios.';

revoke all on table public.community_name_pool from public, anon, authenticated;
grant select on table public.community_name_pool to anon, authenticated;

-- Sincronización exclusiva desde public.quiz_results.
-- Pasar un resultado a 'private' o eliminarlo retira inmediatamente su aportación.
create or replace function private.sync_community_name_from_quiz()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then
    delete from public.community_character_names
    where source_quiz_result_id = old.id;
    return old;
  end if;

  if new.visibility <> 'community_name_only' then
    delete from public.community_character_names
    where source_quiz_result_id = new.id;
    return new;
  end if;

  insert into public.community_character_names (
    source_quiz_result_id,
    owner_user_id,
    class_id,
    character_name,
    consent_granted,
    consented_at,
    updated_at
  )
  values (
    new.id,
    new.user_id,
    new.class_id,
    pg_catalog.btrim(new.character_name),
    true,
    pg_catalog.now(),
    pg_catalog.now()
  )
  on conflict (source_quiz_result_id) do update
  set
    class_id = excluded.class_id,
    character_name = excluded.character_name,
    consent_granted = true,
    updated_at = pg_catalog.now();

  return new;
end;
$$;

revoke all on function private.sync_community_name_from_quiz() from public, anon, authenticated;

create trigger trg_quiz_results_sync_community
  after insert or update of visibility, class_id, character_name or delete on public.quiz_results
  for each row execute function private.sync_community_name_from_quiz();

-- Retirar el consentimiento global desde character_preferences (false explícito)
-- revoca los resultados autorizados del usuario. Activar share_name_consent o
-- modificar preferred_class_id / preferred_character_name NO publica nada.
create or replace function private.withdraw_community_on_preferences()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.share_name_consent = false then
    update public.quiz_results
    set visibility = 'private'
    where user_id = new.user_id
      and visibility = 'community_name_only';
  end if;
  return new;
end;
$$;

revoke all on function private.withdraw_community_on_preferences() from public, anon, authenticated;

create trigger trg_character_preferences_withdraw_community
  after insert or update of share_name_consent on public.character_preferences
  for each row execute function private.withdraw_community_on_preferences();

-- Una sola transacción, usando exclusivamente los permisos y la identidad del usuario.
create or replace function public.withdraw_community_names()
returns setof public.character_preferences
language plpgsql
security invoker
set search_path = ''
as $$
begin
  -- El mismo orden de bloqueo que el trigger de preferencias.
  return query update public.character_preferences
  set share_name_consent = false
  where user_id = (select auth.uid())
  returning *;

  update public.quiz_results
  set visibility = 'private'
  where user_id = (select auth.uid())
    and visibility = 'community_name_only';
end;
$$;
revoke all on function public.withdraw_community_names() from public, anon, authenticated;
grant execute on function public.withdraw_community_names() to authenticated;
