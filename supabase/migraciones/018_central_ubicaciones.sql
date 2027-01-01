-- Central de despacho en el navegador (servicioghost.es/central).
-- central_ubicaciones: punto de recogida de cada local (Google Maps o ubicado desde la central).
-- central_llave: llave con la que la central abre el mapa privado cifrado. La llave
-- se carga aparte, nunca en este archivo. Ambas tablas son solo para administradores.

create table if not exists public.central_ubicaciones (
  shop text primary key check (shop ~ '^[a-z0-9-]{1,60}$'),
  name text not null check (length(name) between 1 and 120),
  lat double precision not null check (lat > 1.29 and lat < 1.38),
  lng double precision not null check (lng > -74.89 and lng < -74.80),
  fuente text not null default 'central' check (fuente in ('google','central')),
  actualizado timestamptz not null default now()
);
alter table public.central_ubicaciones enable row level security;
drop policy if exists "central ubicaciones admin" on public.central_ubicaciones;
create policy "central ubicaciones admin" on public.central_ubicaciones
  for all to authenticated using (public.es_admin()) with check (public.es_admin());
revoke all on public.central_ubicaciones from anon;

create table if not exists public.central_llave (
  id smallint primary key default 1 check (id = 1),
  llave text not null check (llave ~ '^[0-9a-f]{64}$'),
  actualizado timestamptz not null default now()
);
alter table public.central_llave enable row level security;
drop policy if exists "central llave admin" on public.central_llave;
create policy "central llave admin" on public.central_llave
  for select to authenticated using (public.es_admin());
revoke all on public.central_llave from anon;
revoke insert, update, delete on public.central_llave from authenticated;

-- Locales con ficha en Google Maps (consultada el 23 de diciembre de 2026).
insert into public.central_ubicaciones(shop,name,lat,lng,fuente) values
  ('lucarnes','Piqueteadero Lucarnes',1.3324041,-74.8462896,'google'),
  ('tricarne','Tricarne',1.3341891,-74.8425531,'google'),
  ('delicias-de-wily','Las Delicias de Wily',1.3352892,-74.8470065,'google'),
  ('cakes-and-coffee','Cakes and Coffee',1.33371,-74.8422521,'google'),
  ('donatello','Donatello',1.3353966,-74.8427351,'google'),
  ('cr7-club','CR7 Club',1.3314754,-74.858703,'google'),
  ('kaitse-coffee','Kaitse Coffee',1.3323855,-74.8425211,'google'),
  ('doble-capricho','Doble Capricho Antojos y Más',1.333786,-74.8465499,'google'),
  ('establo','Establo',1.3355649,-74.8454217,'google'),
  ('barril-de-migue','El Barril de Migue',1.3352068,-74.842702,'google'),
  ('obleas-y-mas','Obleas & Más',1.3329113,-74.8410838,'google'),
  ('atemporal','Atemporal Coffee',1.3316911,-74.8573486,'google'),
  ('granizados-dbarrio','Granizados D’Barrio',1.3342344,-74.8390191,'google')
on conflict (shop) do nothing;
