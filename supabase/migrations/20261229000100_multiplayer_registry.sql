-- 10.5C. Checkpoints autoritativos privados, separados de los perfiles.
-- Un registro acotado por despliegue; estado y recibos se confirman juntos.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table private.tq_room_registries (
  store_id text primary key check (store_id ~ '^[A-Za-z0-9_-]{1,80}$'),
  revision bigint not null check (revision between 1 and 9007199254740991),
  checkpoint jsonb not null
    check (
      jsonb_typeof(checkpoint) = 'object'
      and (checkpoint -> 'schemaVersion') is not distinct from '1'::jsonb
      and jsonb_typeof(checkpoint -> 'state') is not distinct from 'object'
      and jsonb_typeof(checkpoint -> 'rulesVersion') is not distinct from 'string'
      and char_length(checkpoint ->> 'rulesVersion') between 1 and 128
      and jsonb_typeof(checkpoint -> 'stateHash') is not distinct from 'string'
      and (checkpoint ->> 'stateHash') ~ '^[0-9a-f]{64}$'
      and octet_length(checkpoint::text) <= 8388608
    ),
  updated_at timestamptz not null default now()
);

alter table private.tq_room_registries enable row level security;
revoke all on table private.tq_room_registries from public, anon, authenticated, service_role;

-- Las dos funciones RPC son el único acceso del backend vía Data API.
create function public.tq_load_room_registry(p_store_id text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  result jsonb;
begin
  if p_store_id is null or p_store_id !~ '^[A-Za-z0-9_-]{1,80}$' then
    raise exception 'Identificador de registro inválido' using errcode = '22023';
  end if;
  select pg_catalog.jsonb_build_object('revision', r.revision, 'checkpoint', r.checkpoint)
    into result
    from private.tq_room_registries r where r.store_id = p_store_id;
  return coalesce(result, '{"revision":0,"checkpoint":null}'::jsonb);
end;
$$;

create function public.tq_commit_room_registry(
  p_store_id text, p_expected_revision bigint, p_checkpoint jsonb
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_store_id is null or p_store_id !~ '^[A-Za-z0-9_-]{1,80}$'
    or p_expected_revision is null or p_expected_revision < 0
    or p_expected_revision >= 9007199254740991
    or p_checkpoint is null then
    raise exception 'Commit de registro inválido' using errcode = '22023';
  end if;

  if p_expected_revision = 0 then
    insert into private.tq_room_registries (store_id, revision, checkpoint)
      values (p_store_id, 1, p_checkpoint)
      on conflict (store_id) do nothing;
  else
    update private.tq_room_registries
      set revision = p_expected_revision + 1,
          checkpoint = p_checkpoint,
          updated_at = pg_catalog.now()
      where store_id = p_store_id and revision = p_expected_revision;
  end if;
  -- FOUND refleja exactamente si INSERT/UPDATE escribió una fila.
  return found;
end;
$$;

revoke all on function public.tq_load_room_registry(text) from public, anon, authenticated, service_role;
revoke all on function public.tq_commit_room_registry(text,bigint,jsonb) from public, anon, authenticated, service_role;
grant execute on function public.tq_load_room_registry(text) to service_role;
grant execute on function public.tq_commit_room_registry(text,bigint,jsonb) to service_role;
