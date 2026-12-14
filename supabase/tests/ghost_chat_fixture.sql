-- Ejecutar SOLO en un PostgreSQL vacío y desechable. No en producción.
create role anon nologin;
create role authenticated nologin;
create schema auth;
create schema storage;
create table auth.users(id uuid primary key);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
grant usage on schema auth,storage,public to anon,authenticated;
grant execute on function auth.uid() to anon,authenticated;
create table public.restaurantes(id text primary key,nombre text not null);
create table public.perfiles(user_id uuid primary key references auth.users(id),rol text not null,restaurante_id text);
create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text not null,name text not null,metadata jsonb,unique(bucket_id,name));
alter table storage.objects enable row level security;
grant select,insert,update,delete on storage.objects to anon,authenticated;
-- Simular una política permisiva antigua, para comprobar las guardias restrictivas.
create policy legacy on storage.objects for all to anon,authenticated using(true) with check(true);
create publication supabase_realtime;
insert into public.restaurantes values ('atemporal','Atemporal FICTICIO'),('fenix-prueba','Fénix FICTICIO');
insert into auth.users values
 ('10000000-0000-0000-0000-000000000001'),('10000000-0000-0000-0000-000000000002'),
 ('10000000-0000-0000-0000-000000000003'),('10000000-0000-0000-0000-000000000004'),
 ('10000000-0000-0000-0000-000000000005'),('10000000-0000-0000-0000-000000000006');
insert into public.perfiles values
 ('10000000-0000-0000-0000-000000000003','aliado','atemporal'),
 ('10000000-0000-0000-0000-000000000004','aliado','fenix-prueba'),
 ('10000000-0000-0000-0000-000000000005','admin',null);
