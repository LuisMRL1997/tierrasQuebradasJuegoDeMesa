-- 9E.2: las identidades obtenidas con un código de sala quedan limitadas a ella (scope).
-- Aplicar antes de desplegar el servidor que las emite.
-- Solo cambia la implementación privada: las envolturas públicas de 10.6C
-- siguen exigiendo lease en los stores render-.
create or replace function private.tq_commit_guest_registry(p_store_id text,p_expected_revision bigint,p_checkpoint jsonb)
returns boolean language plpgsql security definer set search_path = ''
as $$
begin
  if p_store_id is null or p_store_id !~ '^[A-Za-z0-9_-]{1,80}$'
    or p_expected_revision is null or p_expected_revision < 0
    or p_expected_revision >= 9007199254740991 or p_checkpoint is null
    or jsonb_typeof(p_checkpoint) <> 'array' then
    raise exception 'Commit de invitados inválido' using errcode = '22023';
  end if;
  -- Validación defensiva: no se acepta material de credencial en claro.
  if exists (
    select 1 from pg_catalog.jsonb_array_elements(p_checkpoint) as entry(value)
    where jsonb_typeof(value) <> 'object'
      or not (value ?& array['hash','subject','expiresAt'])
      or (value - array['hash','subject','expiresAt','scope']) <> '{}'::jsonb
      or (value ? 'scope' and (jsonb_typeof(value->'scope') <> 'string'
        or value->>'scope' !~ '^[A-Za-z0-9_-]{1,128}$'))
      or jsonb_typeof(value->'hash') <> 'string'
      or value->>'hash' !~ '^[0-9a-f]{64}$'
      or jsonb_typeof(value->'subject') <> 'string'
      or value->>'subject' !~ '^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
      or jsonb_typeof(value->'expiresAt') <> 'number'
      or value->>'expiresAt' !~ '^[1-9][0-9]{0,15}$'
  ) then
    raise exception 'Registro de invitados inválido' using errcode = '22023';
  end if;
  if p_expected_revision=0 then
    insert into private.tq_guest_registries(store_id,revision,checkpoint)
      values(p_store_id,1,p_checkpoint) on conflict(store_id) do nothing;
  else
    update private.tq_guest_registries set revision=p_expected_revision+1,
      checkpoint=p_checkpoint,updated_at=pg_catalog.now()
      where store_id=p_store_id and revision=p_expected_revision;
  end if;
  return found;
end;
$$;
