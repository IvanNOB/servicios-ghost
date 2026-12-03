-- Prioridad 1, fase compatible con la tienda actual.
-- No elimina pedidos ni modifica el catálogo. La validación de combos/menús
-- requiere un contrato de datos nuevo; no se bloquean aquí.
begin;
-- La RPC existente es el único canal público de creación de pedidos.
revoke insert on public.pedidos from public, anon, authenticated;
-- Reducir datos expuestos en seguimiento público sin cambiar su firma.
create or replace function public.estado_pedido(p_codigo text)
returns table(codigo text, estado text, creado_en timestamptz, actualizado timestamptz, total int, incidencia text, items jsonb)
language sql stable security definer set search_path = pg_catalog, public
as $$
 select p.codigo,p.estado,p.creado_en,p.actualizado,p.total,
        null::text,
        case when jsonb_typeof(p.items)='array' then coalesce((
         select jsonb_agg(jsonb_build_object('plato',e->>'plato','cantidad',e->'cantidad','restaurante',e->>'restaurante'))
         from jsonb_array_elements(p.items) e
        ),'[]'::jsonb) else '[]'::jsonb end
 from public.pedidos p where p.codigo=upper(trim(p_codigo))
 and length(trim(p_codigo))>=6 order by p.creado_en desc limit 1
$$;
revoke all on function public.estado_pedido(text) from public;
grant execute on function public.estado_pedido(text) to anon,authenticated;
-- Bloquear campos de identidad e idempotencia que el aliado no necesita editar.
create or replace function public.proteger_pedido_aliado()
returns trigger language plpgsql security definer set search_path=pg_catalog,public as $$
begin
 if auth.uid() is not null and not public.es_admin() then
  if new.items is distinct from old.items or new.cliente is distinct from old.cliente
    or new.total is distinct from old.total or new.codigo is distinct from old.codigo
    or new.id is distinct from old.id or new.creado_en is distinct from old.creado_en
    or new.ghost_huella is distinct from old.ghost_huella
  then raise exception 'Solo puedes cambiar el estado del pedido.' using errcode='42501'; end if;
 end if;
 return new;
end $$;
revoke all on function public.proteger_pedido_aliado() from public,anon,authenticated;
-- Protección parcial: los productos normales con identificador exacto y sin
-- empaque deben tener el precio vigente en el catálogo; los personalizados
-- se mantienen compatibles hasta que se implemente su validación completa.
create or replace function public.ghost_guardia_pedido()
returns trigger language plpgsql security definer set search_path=pg_catalog,public as $$
declare linea jsonb; precio text; encontrados integer;
begin
 if public.ghost_tienda_en_mantenimiento() then raise exception 'Tienda en mantenimiento' using errcode='42501'; end if;
 if new.cliente is null or new.items is null or jsonb_typeof(new.cliente)<>'object' or jsonb_typeof(new.items)<>'array'
 or octet_length(new.cliente::text)>65536 or octet_length(new.items::text)>262144
 then raise exception 'Datos del pedido inválidos o demasiado grandes' using errcode='22023'; end if;
 for linea in select value from jsonb_array_elements(new.items) loop
  if not (linea ? 'empaque') or linea->'empaque'='null'::jsonb then
   select count(*), min(i->>'p') into encontrados,precio
   from public.restaurantes r
   cross join lateral jsonb_array_elements(r.carta) s
   cross join lateral jsonb_array_elements(coalesce(s->'items','[]'::jsonb)) i
   where r.id=linea->>'restaurante_id' and i->>'id'=linea->>'plato_id';
   if encontrados=1 and precio ~ '^[0-9]+$' and precio::numeric is distinct from (linea->>'precio_unit')::numeric
   then raise exception 'El precio cambió. Actualiza la carta antes de pedir.' using errcode='22023'; end if;
  end if;
 end loop;
 return new;
end $$;
revoke all on function public.ghost_guardia_pedido() from public,anon,authenticated;
commit;
