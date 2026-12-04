-- Reduce elevated functions where row-level policies already enforce ownership.
alter function public.es_admin() security invoker;
alter function public.es_admin() set search_path=pg_catalog,public;
alter function public.mi_restaurante() security invoker;
alter function public.mi_restaurante() set search_path=pg_catalog,public;
alter function public.mi_perfil() security invoker;
alter function public.mi_perfil() set search_path=pg_catalog,public;
alter function public.ghost_tienda_en_mantenimiento() security invoker;
alter function public.ghost_tienda_en_mantenimiento() set search_path=pg_catalog,public;
-- Public media remains readable. Restrict paths and metadata at the RLS boundary.
drop policy if exists "ghost medios permitidos insert" on storage.objects;
create policy "ghost medios permitidos insert" on storage.objects as restrictive for insert to authenticated
with check (bucket_id<>'fotos' or (
  lower(name) ~ '\.(jpe?g|png|webp|mp4|webm)$'
  and (metadata->>'mimetype' is null or metadata->>'mimetype' in ('image/jpeg','image/png','image/webp','video/mp4','video/webm'))
  and (metadata->>'size' is null or case when metadata->>'size' ~ '^[0-9]+$' then (metadata->>'size')::numeric between 1 and 20971520 else false end)
));
drop policy if exists "ghost medios permitidos update" on storage.objects;
create policy "ghost medios permitidos update" on storage.objects as restrictive for update to authenticated
using (true) with check (bucket_id<>'fotos' or (
  lower(name) ~ '\.(jpe?g|png|webp|mp4|webm)$'
  and (metadata->>'mimetype' is null or metadata->>'mimetype' in ('image/jpeg','image/png','image/webp','video/mp4','video/webm'))
  and (metadata->>'size' is null or case when metadata->>'size' ~ '^[0-9]+$' then (metadata->>'size')::numeric between 1 and 20971520 else false end)
));
alter policy "editar fotos admin" on storage.objects with check (
  bucket_id='fotos' and (public.es_admin() or ((storage.foldername(name))[1]='aliados' and (storage.foldername(name))[2]=public.mi_restaurante()))
);
-- Check coordinates and new high-entropy tracking codes before sending an order to integrations.
create or replace function public.ghost_validar_datos_entrega()
returns trigger language plpgsql security invoker set search_path=pg_catalog,public as $$
declare u jsonb; d jsonb; k text;
begin
  if coalesce(new.codigo,'') !~ '^GH-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{10}$' then
    raise exception 'Actualiza la página para generar un código seguro de pedido.' using errcode='22023';
  end if;
  foreach k in array array['nombre','telefono','direccion','barrio','pago','notas','entrega','modo'] loop
    if new.cliente?k and jsonb_typeof(new.cliente->k) is distinct from 'string' then raise exception 'Datos de entrega inválidos' using errcode='22023'; end if;
  end loop;
  u:=new.cliente->'ubicacion';
  if u is not null and u<>'null'::jsonb then
    if jsonb_typeof(u) is distinct from 'object' or jsonb_typeof(u->'lat') is distinct from 'number' or jsonb_typeof(u->'lng') is distinct from 'number' then raise exception 'Ubicación inválida' using errcode='22023'; end if;
    if abs((u->>'lat')::numeric)>90 or abs((u->>'lng')::numeric)>180 then raise exception 'Ubicación inválida' using errcode='22023'; end if;
    if exists(select 1 from jsonb_object_keys(u) x where x not in ('lat','lng','precision')) then raise exception 'Ubicación inválida' using errcode='22023'; end if;
    if u?'precision' and (jsonb_typeof(u->'precision') is distinct from 'number' or (u->>'precision')::numeric<0) then raise exception 'Ubicación inválida' using errcode='22023'; end if;
  end if;
  d:=new.cliente->'destinatario';
  if d is not null and d<>'null'::jsonb then
    if jsonb_typeof(d) is distinct from 'object' then raise exception 'Destinatario inválido' using errcode='22023'; end if;
    if exists(select 1 from jsonb_each(d) e where e.key not in ('nombre','telefono','referencia','mensaje') or jsonb_typeof(e.value) is distinct from 'string') then raise exception 'Destinatario inválido' using errcode='22023'; end if;
  end if;
  return new;
end $$;
revoke execute on function public.ghost_validar_datos_entrega() from public,anon,authenticated;
drop trigger if exists ghost_validar_datos_entrega on public.pedidos;
create trigger ghost_validar_datos_entrega before insert on public.pedidos for each row execute function public.ghost_validar_datos_entrega();
notify pgrst,'reload schema';