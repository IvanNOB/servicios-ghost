-- Ghost: server-side checkout and tenant hardening (2026-12-04).
-- No historical orders are modified. All checks run before a new order is inserted.
create or replace function public.ghost_validar_nuevo_pedido()
returns trigger language plpgsql security invoker
set search_path=pg_catalog,public as $$
declare
  linea jsonb; base jsonb; pack jsonb; cfg jsonb; rest record;
  pack_id text; base_id text; precio numeric; importe numeric; pack_precio numeric;
  d jsonb; h jsonb; mins int; desde int; hasta int; tarifa numeric; telefono text;
begin
  if jsonb_typeof(new.cliente) is distinct from 'object' or jsonb_typeof(new.items) is distinct from 'array' then
    raise exception 'Datos de pedido inválidos' using errcode='22023';
  end if;
  if jsonb_array_length(new.items) not between 1 and 100 then raise exception 'Cantidad de líneas inválida' using errcode='22023'; end if;
  for linea in select value from jsonb_array_elements(new.items) loop
    if coalesce(linea->>'cantidad','') !~ '^[1-9][0-9]?$' or coalesce(linea->>'precio_unit','') !~ '^[0-9]{1,10}$' then
      raise exception 'Cantidad o precio inválido' using errcode='22023';
    end if;
    select r.id,r.carta,r.promo,r.almuerzo,r.desayuno into rest from public.restaurantes r where r.id=linea->>'restaurante_id';
    if not found then raise exception 'Establecimiento no disponible' using errcode='22023'; end if;
    base_id:=split_part(linea->>'plato_id','--',1);
    select i into base from jsonb_array_elements(rest.carta) s cross join lateral jsonb_array_elements(s->'items') i where i->>'id'=base_id limit 1;
    importe:=(linea->>'precio_unit')::numeric;
    pack_precio:=0;
    if linea ? 'empaque' and linea->'empaque'<>'null'::jsonb then
      cfg:=rest.promo->'empaques';
      pack_id:=linea#>>'{empaque,id}';
      if rest.id<>'atemporal' or cfg->'activo' is distinct from 'true'::jsonb or not coalesce(cfg->'ids' ? pack_id,false)
        or coalesce(cfg->'ids' ? base_id,false)
        or (case when coalesce(cfg->'porProducto' ? base_id,false) then not coalesce((cfg->'porProducto'->base_id) ? pack_id,false)
                 when jsonb_typeof(cfg->'productos')='array' then not coalesce(cfg->'productos' ? base_id,false)
                 else false end)
      then raise exception 'Empaque no permitido' using errcode='22023'; end if;
      select i into pack from jsonb_array_elements(rest.carta) s cross join lateral jsonb_array_elements(s->'items') i where i->>'id'=pack_id limit 1;
      if pack is null or pack->'agotado'='true'::jsonb or coalesce(pack->>'p','') !~ '^[0-9]+$' then raise exception 'Empaque no disponible' using errcode='22023'; end if;
      pack_precio:=(pack->>'p')::numeric;
      if coalesce(linea#>>'{empaque,precio_unit}','')<>pack_precio::text or coalesce(linea#>>'{empaque,cantidad}','')<>linea->>'cantidad' then raise exception 'Precio de empaque inválido' using errcode='22023'; end if;
    end if;
    if base is not null then
      if base->'agotado'='true'::jsonb or coalesce(base->>'p','') !~ '^[0-9]+$' then raise exception 'Producto no disponible' using errcode='22023'; end if;
      precio:=(base->>'p')::numeric+pack_precio;
      if (linea->>'plato_id'=base_id and importe<>precio) or importe<precio then
        raise exception 'El precio cambió. Actualiza la carta antes de pedir.' using errcode='22023';
      end if;
    elsif linea->>'plato_id' ~ '^almuerzo-[a-z0-9]+$' and jsonb_typeof(rest.almuerzo)='object' then
      null; -- menú dinámico: validación detallada pendiente de selección estructurada
    elsif linea->>'plato_id' ~ '^desayuno-[a-z0-9]+$' and jsonb_typeof(rest.desayuno)='object' then
      null;
    else
      raise exception 'Producto no disponible. Actualiza la carta.' using errcode='22023';
    end if;
  end loop;
  select valor into d from public.ajustes where clave='domicilios';
  if new.cliente->>'entrega'='recoger' then
    if exists(select 1 from jsonb_array_elements(new.items) i where i->>'restaurante_id'<>'atemporal') then raise exception 'Recogida no disponible' using errcode='22023'; end if;
    tarifa:=0;
  else
    mins:=extract(hour from now() at time zone 'America/Bogota')::int*60+extract(minute from now() at time zone 'America/Bogota')::int;
    for h in select value from jsonb_array_elements(case when jsonb_typeof(d->'horarios')='array' then d->'horarios' else '[]'::jsonb end) loop
      if coalesce(h->>'desde','') !~ '^([01]?[0-9]|2[0-3]):[0-5][0-9]$' or coalesce(h->>'hasta','') !~ '^([01]?[0-9]|2[0-3]):[0-5][0-9]$' then continue; end if;
      desde:=split_part(h->>'desde',':',1)::int*60+split_part(h->>'desde',':',2)::int;
      hasta:=split_part(h->>'hasta',':',1)::int*60+split_part(h->>'hasta',':',2)::int;
      if (hasta>=desde and mins between desde and hasta) or (hasta<desde and (mins>=desde or mins<=hasta)) then tarifa:=coalesce((h->>'p')::numeric,0); exit; end if;
    end loop;
    if tarifa is null then
      select coalesce((b->>'p')::numeric,0) into tarifa from jsonb_array_elements(case when jsonb_typeof(d->'barrios')='array' then d->'barrios' else '[]'::jsonb end) b where b->>'n'=new.cliente->>'barrio' limit 1;
    end if;
  end if;
  if new.cliente->'domicilio' is distinct from coalesce(to_jsonb(tarifa),'null'::jsonb) then
    raise exception 'La tarifa de domicilio cambió. Actualiza el pedido.' using errcode='22023';
  end if;
  telefono:=regexp_replace(coalesce(new.cliente->>'telefono',''),'[^0-9]','','g');
  if telefono !~ '^3[0-9]{9}$' then raise exception 'Celular inválido' using errcode='22023'; end if;
  perform pg_advisory_xact_lock(hashtextextended('ghost:telefono:'||telefono,0));
  if (select count(*) from public.pedidos p where p.creado_en>now()-interval '10 minutes' and p.cliente->>'telefono'=telefono)>=10 then
    raise exception 'Demasiados pedidos recientes. Intenta más tarde.' using errcode='22023';
  end if;
  return new;
end $$;
revoke execute on function public.ghost_validar_nuevo_pedido() from public,anon,authenticated;
drop trigger if exists ghost_validar_nuevo_pedido on public.pedidos;
create trigger ghost_validar_nuevo_pedido before insert on public.pedidos for each row execute function public.ghost_validar_nuevo_pedido();
-- Mixed orders remain visible to central admin, not to individual partners.
alter policy "ver pedidos aliado" on public.pedidos using (
 public.mi_restaurante() is not null and jsonb_array_length(items)>0 and
 not exists(select 1 from jsonb_array_elements(items) i where i->>'restaurante_id' is distinct from public.mi_restaurante()));
alter policy "actualizar pedidos aliado" on public.pedidos using (
 public.mi_restaurante() is not null and jsonb_array_length(items)>0 and
 not exists(select 1 from jsonb_array_elements(items) i where i->>'restaurante_id' is distinct from public.mi_restaurante()))
 with check (public.mi_restaurante() is not null and jsonb_array_length(items)>0 and
 not exists(select 1 from jsonb_array_elements(items) i where i->>'restaurante_id' is distinct from public.mi_restaurante()));
notify pgrst,'reload schema';