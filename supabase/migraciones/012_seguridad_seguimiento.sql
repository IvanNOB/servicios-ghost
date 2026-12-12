-- Limit abuse of anonymous order creation and minimize legacy tracking disclosure.
create or replace function public.ghost_limite_global_pedidos()
returns trigger language plpgsql security invoker set search_path=pg_catalog,public as $$
begin
 if coalesce(new.cliente->>'telefono','') !~ '^3[0-9]{9}$' then raise exception 'Celular inválido' using errcode='22023'; end if;
 perform pg_advisory_xact_lock(hashtextextended('ghost:checkout:global',0));
 if (select count(*) from public.pedidos p where p.creado_en>now()-interval '1 minute')>=30 then
  raise exception 'Muchos pedidos en este momento. Intenta nuevamente en un minuto.' using errcode='22023';
 end if;
 return new;
end $$;
revoke execute on function public.ghost_limite_global_pedidos() from public,anon,authenticated;
drop trigger if exists ghost_limite_global_pedidos on public.pedidos;
create trigger ghost_limite_global_pedidos before insert on public.pedidos for each row execute function public.ghost_limite_global_pedidos();
create or replace function public.estado_pedido(p_codigo text)
returns table(codigo text,estado text,creado_en timestamptz,actualizado timestamptz,total int,incidencia text,items jsonb)
language sql stable security definer set search_path=pg_catalog,public as $$
 select p.codigo,p.estado,p.creado_en,p.actualizado,
 case when length(p.codigo)=13 then p.total else null::int end,null::text,
 case when length(p.codigo)=13 and jsonb_typeof(p.items)='array' then coalesce((
 select jsonb_agg(jsonb_build_object('plato',e->>'plato','cantidad',e->'cantidad','restaurante',e->>'restaurante'))
 from jsonb_array_elements(p.items) e),'[]'::jsonb) else '[]'::jsonb end
 from public.pedidos p where p.codigo=upper(trim(p_codigo))
 and upper(trim(p_codigo))~'^GH-[A-Z0-9]{5,10}$' order by p.creado_en desc limit 1
$$;
revoke execute on function public.estado_pedido(text) from public;
grant execute on function public.estado_pedido(text) to anon,authenticated;
notify pgrst,'reload schema';