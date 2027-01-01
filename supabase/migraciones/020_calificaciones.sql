-- Calificaciones reales de los locales.
-- El cliente califica de 1 a 5 estrellas cuando su pedido ya fue entregado, desde el
-- seguimiento en la tienda. Solo con el código largo del pedido (GH- y 10 letras o números),
-- una sola vez por pedido y hasta 7 días después. Si el pedido trae platos de varios
-- locales, la calificación cuenta para cada uno.
-- La tienda solo ve el promedio de cada local y cuando ya tiene 5 calificaciones o más.
-- Nadie lee ni escribe la tabla directo, salvo un administrador que la puede leer.

create table if not exists public.calificaciones (
  pedido_id uuid not null references public.pedidos(id) on delete cascade,
  restaurante_id text not null references public.restaurantes(id) on delete cascade,
  estrellas smallint not null check (estrellas between 1 and 5),
  creado_en timestamptz not null default now(),
  primary key (pedido_id, restaurante_id)
);
create index if not exists calificaciones_restaurante on public.calificaciones (restaurante_id);
alter table public.calificaciones enable row level security;
drop policy if exists "calificaciones admin lee" on public.calificaciones;
create policy "calificaciones admin lee" on public.calificaciones
  for select to authenticated using (public.es_admin());
revoke all on public.calificaciones from anon, authenticated;
grant select on public.calificaciones to authenticated;

create or replace function public.calificar_pedido(p_codigo text, p_estrellas int)
returns int
language plpgsql
security definer
set search_path to 'pg_catalog', 'public'
as $$
declare p public.pedidos%rowtype; n int;
begin
  if p_estrellas is null or p_estrellas not between 1 and 5 then raise exception 'Elige de 1 a 5 estrellas.'; end if;
  select * into p from public.pedidos
   where codigo = upper(trim(p_codigo)) and upper(trim(p_codigo)) ~ '^GH-[A-Z0-9]{10}$'
   order by creado_en desc limit 1;
  if not found or p.estado <> 'entregado' then raise exception 'Solo se califica un pedido entregado.'; end if;
  if coalesce(p.actualizado, p.creado_en) < now() - interval '7 days' then raise exception 'Este pedido ya no se puede calificar.'; end if;
  if exists (select from public.calificaciones where pedido_id = p.id) then raise exception 'Este pedido ya fue calificado.'; end if;
  insert into public.calificaciones (pedido_id, restaurante_id, estrellas)
  select distinct p.id, r.id, p_estrellas
    from jsonb_array_elements(case when jsonb_typeof(p.items) = 'array' then p.items else '[]'::jsonb end) e
    join public.restaurantes r on r.id = e->>'restaurante_id';
  get diagnostics n = row_count;
  if n = 0 then raise exception 'Este pedido no tiene locales para calificar.'; end if;
  return n;
end $$;
revoke all on function public.calificar_pedido(text, int) from public;
grant execute on function public.calificar_pedido(text, int) to anon, authenticated;

create or replace function public.promedios_calificaciones()
returns table (restaurante_id text, promedio numeric, total int)
language sql
stable
security definer
set search_path to 'pg_catalog', 'public'
as $$
  select c.restaurante_id, round(avg(c.estrellas)::numeric, 1), count(*)::int
    from public.calificaciones c
   group by c.restaurante_id
  having count(*) >= 5
$$;
revoke all on function public.promedios_calificaciones() from public;
grant execute on function public.promedios_calificaciones() to anon, authenticated;
