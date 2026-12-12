-- Servicios Ghost: aplicar después de supabase/migraciones/003_mejoras.sql.
-- No borra pedidos ni cambia precios. Si hay códigos duplicados, aborta todo.
begin;
create unique index if not exists pedidos_codigo_unico on public.pedidos(codigo);
alter table public.pedidos add column if not exists ghost_huella text;
create or replace function public.ghost_tienda_en_mantenimiento()
returns boolean language sql stable security definer set search_path = pg_catalog, public
as $$ select coalesce((select valor #> '{mantenimiento,activo}' = 'true'::jsonb from public.ajustes where clave='vitrina'),false) $$;
revoke all on function public.ghost_tienda_en_mantenimiento() from public;
grant execute on function public.ghost_tienda_en_mantenimiento() to anon,authenticated;

-- La política restrictiva también protege frente a otras políticas permisivas.
drop policy if exists ghost_bloquear_pedidos_mantenimiento on public.pedidos;
create policy ghost_bloquear_pedidos_mantenimiento on public.pedidos as restrictive for insert to anon,authenticated
with check (not public.ghost_tienda_en_mantenimiento());
create or replace function public.ghost_guardia_pedido() returns trigger language plpgsql security definer set search_path=pg_catalog,public as $$
begin
  if public.ghost_tienda_en_mantenimiento() then raise exception 'Tienda en mantenimiento' using errcode='42501'; end if;
  return new;
end $$;
drop trigger if exists ghost_guardia_pedido on public.pedidos;
create trigger ghost_guardia_pedido before insert on public.pedidos for each row execute function public.ghost_guardia_pedido();

-- Solo administradores o el aliado propietario pueden editar restaurantes.
drop policy if exists ghost_limitar_edicion_restaurante on public.restaurantes;
create policy ghost_limitar_edicion_restaurante on public.restaurantes as restrictive for update to authenticated
using (public.es_admin() or id=public.mi_restaurante())
with check (public.es_admin() or id=public.mi_restaurante());

-- RPC idempotente: recupera únicamente el mismo envío; no revela datos del pedido.
create or replace function public.ghost_registrar_pedido(p_codigo text,p_cliente jsonb,p_items jsonb,p_total integer,p_huella text)
returns text language plpgsql security definer set search_path=pg_catalog,public as $$
declare existente public.pedidos%rowtype; suma numeric;
begin
  if p_codigo is null or p_codigo !~ '^GH-[A-Z0-9]{5,10}$' or p_huella is null or p_huella !~ '^[a-f0-9]{64}$'
     or p_cliente is null or jsonb_typeof(p_cliente) <> 'object' or p_items is null or jsonb_typeof(p_items) <> 'array'
     or p_total is null or p_total<0 then raise exception 'Pedido inválido' using errcode='22023'; end if;
  if jsonb_array_length(p_items)=0 or jsonb_array_length(p_items)>100 then raise exception 'Cantidad de líneas inválida' using errcode='22023'; end if;
  -- Serializa solicitudes concurrentes del mismo código.
  perform pg_advisory_xact_lock(hashtextextended(p_codigo,0));
  select * into existente from public.pedidos where codigo=p_codigo;
  if found then
    if existente.ghost_huella=p_huella and existente.cliente=p_cliente and existente.items=p_items and existente.total=p_total then return p_codigo; end if;
    raise exception 'Código existente con datos diferentes. Contacta a Servicios Ghost.' using errcode='23505';
  end if;
  if public.ghost_tienda_en_mantenimiento() then raise exception 'Tienda en mantenimiento' using errcode='42501'; end if;
  if exists(select 1 from jsonb_array_elements(p_items) x where
      coalesce(x->>'restaurante_id','')='' or coalesce(x->>'plato_id','')='' or
      coalesce(x->>'cantidad','') !~ '^[1-9][0-9]{0,3}$' or
      coalesce(x->>'precio_unit','') !~ '^[0-9]{1,10}$' or
      coalesce(x->>'subtotal','') !~ '^[0-9]{1,12}$')
  then raise exception 'Líneas inválidas' using errcode='22023'; end if;
  if exists(select 1 from jsonb_array_elements(p_items) x where (x->>'cantidad')::numeric*(x->>'precio_unit')::numeric<>(x->>'subtotal')::numeric)
  then raise exception 'Subtotal incorrecto' using errcode='22023'; end if;
  select sum((x->>'subtotal')::numeric) into suma from jsonb_array_elements(p_items) x;
  if suma<>p_total then raise exception 'Total incorrecto' using errcode='22023'; end if;
  insert into public.pedidos(codigo,estado,cliente,items,total,ghost_huella)
    values(p_codigo,'recibido',p_cliente,p_items,p_total,p_huella);
  return p_codigo;
end $$;
revoke all on function public.ghost_registrar_pedido(text,jsonb,jsonb,integer,text) from public;
grant execute on function public.ghost_registrar_pedido(text,jsonb,jsonb,integer,text) to anon,authenticated;

-- Reacciones: una por historia y dispositivo, sin datos de clientes.
create table if not exists public.ghost_reacciones_estado(
 restaurante_id text not null, estado_id text not null, dispositivo uuid not null,
 reaccion text not null check (reaccion in ('❤️','👍','🔥','👏','😍')),
 actualizado timestamptz not null default now(),
 primary key(restaurante_id,estado_id,dispositivo)
);
alter table public.ghost_reacciones_estado enable row level security;
revoke all on public.ghost_reacciones_estado from anon,authenticated;
create or replace function public.ghost_reaccion_estado(p_restaurante text,p_estado text,p_dispositivo uuid,p_reaccion text)
returns void language plpgsql security definer set search_path=pg_catalog,public as $$
begin
 if p_dispositivo is null or p_restaurante is null or p_estado is null or length(p_estado)>2200 or (p_reaccion is not null and p_reaccion not in ('❤️','👍','🔥','👏','😍')) then raise exception 'Reacción inválida' using errcode='22023'; end if;
 if public.ghost_tienda_en_mantenimiento() then return; end if;
 if not exists(select 1 from public.restaurantes r cross join lateral jsonb_array_elements(
 case when jsonb_typeof(r.promo->'estados')='array' then r.promo->'estados'
 when jsonb_typeof(r.promo->'estado')='object' then jsonb_build_array(r.promo->'estado') else '[]'::jsonb end) s
 where r.id=p_restaurante and r.visible is distinct from false and coalesce(s->>'id',(s->>'hasta')||'|'||(s->>'foto'))=p_estado
 and (s->>'hasta')::timestamptz>now() and coalesce(nullif(s->>'desde','')::timestamptz,now())<=now())
 then raise exception 'Historia no disponible' using errcode='22023'; end if;
 if p_reaccion is null then delete from public.ghost_reacciones_estado where restaurante_id=p_restaurante and estado_id=p_estado and dispositivo=p_dispositivo;
 else insert into public.ghost_reacciones_estado(restaurante_id,estado_id,dispositivo,reaccion) values(p_restaurante,p_estado,p_dispositivo,p_reaccion)
 on conflict(restaurante_id,estado_id,dispositivo) do update set reaccion=excluded.reaccion,actualizado=now(); end if;
end $$;
revoke all on function public.ghost_reaccion_estado(text,text,uuid,text) from public;
grant execute on function public.ghost_reaccion_estado(text,text,uuid,text) to anon,authenticated;
create or replace function public.ghost_resumen_reacciones(p_restaurante text)
returns table(estado_id text,reaccion text,cantidad bigint) language plpgsql stable security definer set search_path=pg_catalog,public as $$
begin
 if not (coalesce(public.es_admin(),false) or coalesce(public.mi_restaurante()=p_restaurante,false)) then raise exception 'Sin permiso' using errcode='42501'; end if;
 return query select e.estado_id,e.reaccion,count(*) from public.ghost_reacciones_estado e where e.restaurante_id=p_restaurante group by e.estado_id,e.reaccion;
end $$;
revoke all on function public.ghost_resumen_reacciones(text) from public, anon;
grant execute on function public.ghost_resumen_reacciones(text) to authenticated;
notify pgrst,'reload schema';
commit;
