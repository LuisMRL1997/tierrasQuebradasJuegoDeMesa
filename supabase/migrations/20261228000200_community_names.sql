-- Fase 10.7A — Separación de nombres comunitarios autorizados.
-- Los clientes no escriben directamente en esta tabla: se sincroniza desde
-- public.character_preferences mediante triggers y exige haber completado el test.

create table public.community_character_names (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null unique references auth.users(id) on delete cascade,
  class_id text not null references public.game_classes(id),
  character_name text not null
    check (
      char_length(btrim(character_name)) between 1 and 40
      and character_name !~ '[[:cntrl:]]'
    ),
  source_quiz_result_id uuid references public.quiz_results(id) on delete set null,
  consent_granted boolean not null default true,
  consented_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.community_character_names is
  'Registro aislado de nombres aportados voluntariamente. owner_user_id y source_quiz_result_id nunca se conceden a clientes.';

create index idx_community_character_names_class_active
  on public.community_character_names (class_id)
  where consent_granted = true;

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

-- Sincronización automática desde preferencias de personaje.
-- Retirar el consentimiento o borrar las preferencias elimina de inmediato la fila pública.
create or replace function private.sync_community_character_name()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  latest_public_quiz_id uuid;
  has_completed_quiz boolean;
begin
  if tg_op = 'DELETE' then
    delete from public.community_character_names
    where owner_user_id = old.user_id;
    return old;
  end if;

  if not new.share_name_consent then
    delete from public.community_character_names
    where owner_user_id = new.user_id;
    return new;
  end if;

  select exists (
    select 1
    from public.quiz_results qr
    where qr.user_id = new.user_id
  ) into has_completed_quiz;

  if not has_completed_quiz then
    raise exception 'Debes completar el test de personalidad antes de compartir un nombre comunitario.'
      using errcode = '23514';
  end if;

  -- Solo enlaza un resultado si el usuario marcó ese resultado como community_name_only.
  select qr.id
  into latest_public_quiz_id
  from public.quiz_results qr
  where qr.user_id = new.user_id
    and qr.visibility = 'community_name_only'
  order by qr.completed_at desc, qr.created_at desc
  limit 1;

  insert into public.community_character_names (
    owner_user_id,
    class_id,
    character_name,
    source_quiz_result_id,
    consent_granted,
    consented_at,
    updated_at
  )
  values (
    new.user_id,
    new.preferred_class_id,
    pg_catalog.btrim(new.preferred_character_name),
    latest_public_quiz_id,
    true,
    pg_catalog.now(),
    pg_catalog.now()
  )
  on conflict (owner_user_id) do update
  set
    class_id = excluded.class_id,
    character_name = excluded.character_name,
    source_quiz_result_id = excluded.source_quiz_result_id,
    consent_granted = true,
    updated_at = pg_catalog.now();

  return new;
end;
$$;

revoke all on function private.sync_community_character_name() from public, anon, authenticated;

create trigger trg_character_preferences_sync_community
  after insert or update or delete on public.character_preferences
  for each row execute function private.sync_community_character_name();

-- Si un resultado del test vuelve a ser privado, elimina la referencia interna.
create or replace function private.unlink_private_quiz_result()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.visibility = 'private' and old.visibility is distinct from 'private' then
    update public.community_character_names
    set source_quiz_result_id = null
    where source_quiz_result_id = new.id;
  end if;
  return new;
end;
$$;

revoke all on function private.unlink_private_quiz_result() from public, anon, authenticated;

create trigger trg_quiz_results_unlink_private
  after update of visibility on public.quiz_results
  for each row execute function private.unlink_private_quiz_result();
