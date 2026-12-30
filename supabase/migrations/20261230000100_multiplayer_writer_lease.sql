-- 10.6C: escritor exclusivo por store reservado render-.
-- Render puede solapar procesos en un despliegue. Cada operación de
-- almacenamiento protegida comprueba el propietario en la misma transacción
-- y mantiene el bloqueo de la fila de lease hasta el commit de PostgreSQL.
-- Los registros previos (no render-) conservan su contrato 10.5C/10.5D.

create table private.tq_writer_leases (
  store_id text primary key check (store_id ~ '^render-[A-Za-z0-9_-]{1,73}$'),
  owner_id uuid not null,
  expires_at timestamptz not null
);
alter table private.tq_writer_leases enable row level security;
revoke all on table private.tq_writer_leases from public, anon, authenticated, service_role;

create function private.tq_validate_writer(p_store_id text,p_owner uuid)
returns void language plpgsql set search_path = ''
as $$
begin
  if p_store_id is null or p_store_id !~ '^render-[A-Za-z0-9_-]{1,73}$' or p_owner is null then
    raise exception 'Lease inválido' using errcode = '22023';
  end if;
end;
$$;

-- Comprobar la hora DESPUÉS de tomar el bloqueo, no al empezar la transacción.
-- Una adquisición/renovación competidora debe esperar a un commit en curso.
create function private.tq_writer_holds_lock(p_store_id text,p_owner uuid)
returns boolean language plpgsql set search_path = ''
as $$
declare current_owner uuid; expiry timestamptz;
begin
  perform private.tq_validate_writer(p_store_id,p_owner);
  select l.owner_id,l.expires_at into current_owner,expiry
    from private.tq_writer_leases l where l.store_id=p_store_id for update;
  return coalesce(found and current_owner=p_owner and expiry>pg_catalog.clock_timestamp(),false);
end;
$$;

create function private.tq_require_writer(p_store_id text,p_owner uuid)
returns void language plpgsql set search_path = ''
as $$
begin
  if not private.tq_writer_holds_lock(p_store_id,p_owner) then
    raise exception 'Escritor no autorizado' using errcode = '55000';
  end if;
end;
$$;

create function public.tq_acquire_writer_lease(p_store_id text,p_owner uuid)
returns boolean language plpgsql security definer set search_path = ''
as $$
declare current_owner uuid; expiry timestamptz;
begin
  perform private.tq_validate_writer(p_store_id,p_owner);
  insert into private.tq_writer_leases(store_id,owner_id,expires_at)
    values(p_store_id,p_owner,pg_catalog.clock_timestamp()) on conflict(store_id) do nothing;
  select l.owner_id,l.expires_at into current_owner,expiry
    from private.tq_writer_leases l where l.store_id=p_store_id for update;
  if not found or (current_owner<>p_owner and expiry>pg_catalog.clock_timestamp()) then
    return false;
  end if;
  update private.tq_writer_leases set owner_id=p_owner,
    expires_at=pg_catalog.clock_timestamp()+interval '60 seconds'
    where store_id=p_store_id;
  return found;
end;
$$;

create function public.tq_renew_writer_lease(p_store_id text,p_owner uuid)
returns boolean language plpgsql security definer set search_path = ''
as $$
begin
  if not private.tq_writer_holds_lock(p_store_id,p_owner) then
    return false;
  end if;
  update private.tq_writer_leases set expires_at=pg_catalog.clock_timestamp()+interval '60 seconds'
    where store_id=p_store_id and owner_id=p_owner;
  return found;
end;
$$;

create function public.tq_release_writer_lease(p_store_id text,p_owner uuid)
returns boolean language plpgsql security definer set search_path = ''
as $$
begin
  perform private.tq_validate_writer(p_store_id,p_owner);
  -- Un release tardío del propietario anterior no interfiere con el nuevo.
  update private.tq_writer_leases set expires_at=pg_catalog.clock_timestamp()
    where store_id=p_store_id and owner_id=p_owner;
  return found;
end;
$$;

-- Mover las implementaciones originales al esquema no expuesto. Las
-- envolturas conservan exactamente CAS, validaciones y formato originales.
-- Los clientes antiguos también quedan impedidos de usar un store render-.
create function private.tq_require_legacy_store(p_store_id text)
returns void language plpgsql set search_path = ''
as $$
begin
  if p_store_id like 'render-%' then
    raise exception 'Registro protegido requiere lease' using errcode = '55000';
  end if;
end;
$$;

alter function public.tq_load_room_registry(text) set schema private;
revoke all on function private.tq_load_room_registry(text) from public, anon, authenticated, service_role;

create function public.tq_load_room_registry(p_store_id text)
returns jsonb language plpgsql security definer set search_path = ''
as $$
begin
  perform private.tq_require_legacy_store(p_store_id);
  return private.tq_load_room_registry(p_store_id);
end;
$$;

create function public.tq_leased_load_room_registry(p_store_id text,p_owner uuid)
returns jsonb language plpgsql security definer set search_path = ''
as $$
begin
  perform private.tq_require_writer(p_store_id,p_owner);
  return private.tq_load_room_registry(p_store_id);
end;
$$;

revoke all on function public.tq_load_room_registry(text) from public, anon, authenticated, service_role;
grant execute on function public.tq_load_room_registry(text) to service_role;
revoke all on function public.tq_leased_load_room_registry(text,uuid) from public, anon, authenticated, service_role;
grant execute on function public.tq_leased_load_room_registry(text,uuid) to service_role;

alter function public.tq_commit_room_registry(text,bigint,jsonb) set schema private;
revoke all on function private.tq_commit_room_registry(text,bigint,jsonb) from public, anon, authenticated, service_role;

create function public.tq_commit_room_registry(p_store_id text,p_expected_revision bigint,p_checkpoint jsonb)
returns boolean language plpgsql security definer set search_path = ''
as $$
begin
  perform private.tq_require_legacy_store(p_store_id);
  return private.tq_commit_room_registry(p_store_id,p_expected_revision,p_checkpoint);
end;
$$;

create function public.tq_leased_commit_room_registry(p_store_id text,p_expected_revision bigint,p_checkpoint jsonb,p_owner uuid)
returns boolean language plpgsql security definer set search_path = ''
as $$
begin
  perform private.tq_require_writer(p_store_id,p_owner);
  return private.tq_commit_room_registry(p_store_id,p_expected_revision,p_checkpoint);
end;
$$;

revoke all on function public.tq_commit_room_registry(text,bigint,jsonb) from public, anon, authenticated, service_role;
grant execute on function public.tq_commit_room_registry(text,bigint,jsonb) to service_role;
revoke all on function public.tq_leased_commit_room_registry(text,bigint,jsonb,uuid) from public, anon, authenticated, service_role;
grant execute on function public.tq_leased_commit_room_registry(text,bigint,jsonb,uuid) to service_role;

alter function public.tq_load_guest_registry(text) set schema private;
revoke all on function private.tq_load_guest_registry(text) from public, anon, authenticated, service_role;

create function public.tq_load_guest_registry(p_store_id text)
returns jsonb language plpgsql security definer set search_path = ''
as $$
begin
  perform private.tq_require_legacy_store(p_store_id);
  return private.tq_load_guest_registry(p_store_id);
end;
$$;

create function public.tq_leased_load_guest_registry(p_store_id text,p_owner uuid)
returns jsonb language plpgsql security definer set search_path = ''
as $$
begin
  perform private.tq_require_writer(p_store_id,p_owner);
  return private.tq_load_guest_registry(p_store_id);
end;
$$;

revoke all on function public.tq_load_guest_registry(text) from public, anon, authenticated, service_role;
grant execute on function public.tq_load_guest_registry(text) to service_role;
revoke all on function public.tq_leased_load_guest_registry(text,uuid) from public, anon, authenticated, service_role;
grant execute on function public.tq_leased_load_guest_registry(text,uuid) to service_role;

alter function public.tq_commit_guest_registry(text,bigint,jsonb) set schema private;
revoke all on function private.tq_commit_guest_registry(text,bigint,jsonb) from public, anon, authenticated, service_role;

create function public.tq_commit_guest_registry(p_store_id text,p_expected_revision bigint,p_checkpoint jsonb)
returns boolean language plpgsql security definer set search_path = ''
as $$
begin
  perform private.tq_require_legacy_store(p_store_id);
  return private.tq_commit_guest_registry(p_store_id,p_expected_revision,p_checkpoint);
end;
$$;

create function public.tq_leased_commit_guest_registry(p_store_id text,p_expected_revision bigint,p_checkpoint jsonb,p_owner uuid)
returns boolean language plpgsql security definer set search_path = ''
as $$
begin
  perform private.tq_require_writer(p_store_id,p_owner);
  return private.tq_commit_guest_registry(p_store_id,p_expected_revision,p_checkpoint);
end;
$$;

revoke all on function public.tq_commit_guest_registry(text,bigint,jsonb) from public, anon, authenticated, service_role;
grant execute on function public.tq_commit_guest_registry(text,bigint,jsonb) to service_role;
revoke all on function public.tq_leased_commit_guest_registry(text,bigint,jsonb,uuid) from public, anon, authenticated, service_role;
grant execute on function public.tq_leased_commit_guest_registry(text,bigint,jsonb,uuid) to service_role;

revoke all on function private.tq_validate_writer(text,uuid) from public, anon, authenticated, service_role;

revoke all on function private.tq_writer_holds_lock(text,uuid) from public, anon, authenticated, service_role;

revoke all on function private.tq_require_writer(text,uuid) from public, anon, authenticated, service_role;

revoke all on function private.tq_require_legacy_store(text) from public, anon, authenticated, service_role;

revoke all on function public.tq_acquire_writer_lease(text,uuid) from public, anon, authenticated, service_role;
grant execute on function public.tq_acquire_writer_lease(text,uuid) to service_role;

revoke all on function public.tq_renew_writer_lease(text,uuid) from public, anon, authenticated, service_role;
grant execute on function public.tq_renew_writer_lease(text,uuid) to service_role;

revoke all on function public.tq_release_writer_lease(text,uuid) from public, anon, authenticated, service_role;
grant execute on function public.tq_release_writer_lease(text,uuid) to service_role;
