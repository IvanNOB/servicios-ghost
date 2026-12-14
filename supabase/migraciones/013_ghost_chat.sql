-- Ghost Chat: piloto privado. No modifica pedidos, perfiles ni cartas.
begin;
create table if not exists public.ghost_chat_pilotos (
  restaurante_id text primary key references public.restaurantes(id) on delete cascade,
  activo boolean not null default false
);
create table if not exists public.ghost_chat_accesos (
  restaurante_id text not null references public.ghost_chat_pilotos(restaurante_id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  lado text not null check (lado in ('cliente','restaurante')),
  nombre text not null check (char_length(btrim(nombre)) between 1 and 80),
  primary key(restaurante_id,user_id)
);
create table if not exists public.ghost_chat_conversaciones (
  id uuid primary key default gen_random_uuid(),
  restaurante_id text not null references public.ghost_chat_pilotos(restaurante_id),
  cliente_id uuid not null references auth.users(id),
  nombre text not null,
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now(),
  cliente_leido bigint not null default 0,
  restaurante_leido bigint not null default 0,
  unique(restaurante_id,cliente_id)
);
create table if not exists public.ghost_chat_mensajes (
  id bigint generated always as identity primary key,
  conversacion_id uuid not null references public.ghost_chat_conversaciones(id) on delete cascade,
  remitente uuid not null references auth.users(id),
  lado text not null check (lado in ('cliente','restaurante')),
  texto text not null default '' check (char_length(texto)<=2000),
  foto text unique,
  creado_en timestamptz not null default now(),
  clave uuid not null,
  unique(remitente,clave),
  check (char_length(btrim(texto))>0 or foto is not null)
);
create index if not exists ghost_chat_mensajes_conv_id on public.ghost_chat_mensajes(conversacion_id,id desc);
create index if not exists ghost_chat_conversaciones_rest on public.ghost_chat_conversaciones(restaurante_id,actualizado_en desc);
create index if not exists ghost_chat_mensajes_remitente on public.ghost_chat_mensajes(remitente,creado_en desc);
create table if not exists public.ghost_chat_presencia (
  restaurante_id text not null references public.ghost_chat_pilotos(restaurante_id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  visto_en timestamptz not null default now(),
  primary key(restaurante_id,user_id)
);
-- Reservas limitadas para que el servidor valide y almacene fotografías.
create table if not exists public.ghost_chat_cargas (
  ruta text primary key,
  conversacion_id uuid not null references public.ghost_chat_conversaciones(id) on delete cascade,
  usuario_id uuid not null references auth.users(id) on delete cascade,
  clave uuid not null,
  creado_en timestamptz not null default now(),
  unique(usuario_id,clave)
);
create index if not exists ghost_chat_cargas_usuario on public.ghost_chat_cargas(usuario_id,creado_en desc);
alter table public.ghost_chat_cargas enable row level security;
revoke all on public.ghost_chat_cargas from public,anon,authenticated;
-- No se exponen las listas de cuentas ni se concede escritura directa a clientes.
alter table public.ghost_chat_pilotos enable row level security;
alter table public.ghost_chat_accesos enable row level security;
alter table public.ghost_chat_conversaciones enable row level security;
alter table public.ghost_chat_mensajes enable row level security;
alter table public.ghost_chat_presencia enable row level security;
revoke all on public.ghost_chat_pilotos,public.ghost_chat_accesos,public.ghost_chat_conversaciones,public.ghost_chat_mensajes,public.ghost_chat_presencia from public,anon,authenticated;
grant select on public.ghost_chat_conversaciones,public.ghost_chat_mensajes to authenticated;

-- Identidad y acceso derivados de auth.uid(), jamás de parámetros del navegador.
create or replace function public.ghost_chat_lado(p_restaurante text)
returns text language sql stable security definer set search_path=pg_catalog,public as $$
 select a.lado
 from public.ghost_chat_accesos a join public.ghost_chat_pilotos p using(restaurante_id)
 where a.user_id=auth.uid() and a.restaurante_id=p_restaurante and p.activo
 and ((a.lado='restaurante' and exists(select 1 from public.perfiles f where f.user_id=auth.uid() and f.rol='aliado' and f.restaurante_id=p_restaurante))
   or (a.lado='cliente' and not exists(select 1 from public.perfiles f where f.user_id=auth.uid())))
$$;
create or replace function public.ghost_chat_participante(p_conversacion uuid)
returns boolean language sql stable security definer set search_path=pg_catalog,public as $$
 select exists(select 1 from public.ghost_chat_conversaciones c where c.id=p_conversacion
  and (public.ghost_chat_lado(c.restaurante_id)='restaurante'
    or (public.ghost_chat_lado(c.restaurante_id)='cliente' and c.cliente_id=auth.uid())))
$$;
drop policy if exists ghost_chat_ver_conversacion on public.ghost_chat_conversaciones;
create policy ghost_chat_ver_conversacion on public.ghost_chat_conversaciones for select to authenticated using (public.ghost_chat_participante(id));
drop policy if exists ghost_chat_ver_mensaje on public.ghost_chat_mensajes;
create policy ghost_chat_ver_mensaje on public.ghost_chat_mensajes for select to authenticated using (public.ghost_chat_participante(conversacion_id));

create or replace function public.ghost_chat_abrir(p_restaurante text)
returns uuid language plpgsql security definer set search_path=pg_catalog,public as $$
declare v_id uuid; v_nombre text;
begin
 if public.ghost_chat_lado(p_restaurante) is distinct from 'cliente' then raise exception 'Acceso al piloto no autorizado' using errcode='42501'; end if;
 select nombre into v_nombre from public.ghost_chat_accesos where restaurante_id=p_restaurante and user_id=auth.uid();
 insert into public.ghost_chat_conversaciones(restaurante_id,cliente_id,nombre) values(p_restaurante,auth.uid(),v_nombre)
 on conflict(restaurante_id,cliente_id) do update set nombre=excluded.nombre returning id into v_id;
 return v_id;
end $$;

-- Reservar una ruta vinculada al remitente y al mensaje; solo el servidor carga el archivo.
create or replace function public.ghost_chat_reservar_foto(p_conversacion uuid,p_clave uuid)
returns text language plpgsql security definer set search_path=pg_catalog,public as $$
declare v_ruta text; v_anterior text;
begin
 if not public.ghost_chat_participante(p_conversacion) or p_clave is null then raise exception 'Adjunto no autorizado' using errcode='42501'; end if;
 v_ruta:=p_conversacion::text||'/'||auth.uid()::text||'/'||p_clave::text||'.jpg';
 perform pg_advisory_xact_lock(hashtextextended('ghostchat:foto:'||auth.uid()::text,0));
 select ruta into v_anterior from public.ghost_chat_cargas where usuario_id=auth.uid() and clave=p_clave;
 if found then
   if v_anterior<>v_ruta then raise exception 'Clave de adjunto inválida' using errcode='22023'; end if;
   return v_ruta;
 end if;
 if (select count(*) from public.ghost_chat_cargas where usuario_id=auth.uid() and creado_en>now()-interval '1 minute')>=5
   or (select count(*) from public.ghost_chat_cargas where usuario_id=auth.uid() and creado_en>now()-interval '1 day')>=30 then
   raise exception 'Límite de fotografías alcanzado' using errcode='22023';
 end if;
 insert into public.ghost_chat_cargas(ruta,conversacion_id,usuario_id,clave) values(v_ruta,p_conversacion,auth.uid(),p_clave);
 return v_ruta;
end $$;

-- Bucket privado: sin lectura anónima, sin enlaces públicos, sin sobrescritura.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('ghost-chat','ghost-chat',false,5242880,array['image/jpeg','image/png','image/webp'])
on conflict(id) do update set public=false,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;

create or replace function public.ghost_chat_puede_foto(p_path text,p_subir boolean)
returns boolean language sql stable security definer set search_path=pg_catalog,public as $$
 select coalesce(p_path ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}/[0-9a-f-]{36}[.](jpg|png|webp)$' and exists(
 select 1 from public.ghost_chat_conversaciones c
 where c.id::text=split_part(p_path,'/',1) and public.ghost_chat_participante(c.id)
 and (split_part(p_path,'/',2)=auth.uid()::text
   or (not p_subir and exists(select 1 from public.ghost_chat_mensajes m where m.conversacion_id=c.id and m.foto=p_path)))
 ),false)
$$;
-- Las cargas directas se retiran; solo la función Edge con service-role puede subir.
drop policy if exists ghost_chat_foto_insert on storage.objects;
drop policy if exists ghost_chat_foto_select on storage.objects;
create policy ghost_chat_foto_select on storage.objects for select to authenticated using (
 bucket_id='ghost-chat' and public.ghost_chat_puede_foto(name,false)
);
-- Evitar que se borre una imagen al mismo tiempo que se registra su mensaje.
-- La limpieza de huérfanos queda a cargo de mantenimiento con privilegios.
drop policy if exists ghost_chat_foto_delete on storage.objects;
-- Restricciones incluso si existen otras políticas permisivas de storage.
drop policy if exists ghost_chat_foto_guardia_insert on storage.objects;
create policy ghost_chat_foto_guardia_insert on storage.objects as restrictive for insert to anon,authenticated with check (bucket_id<>'ghost-chat');
drop policy if exists ghost_chat_foto_guardia_select on storage.objects;
create policy ghost_chat_foto_guardia_select on storage.objects as restrictive for select to anon,authenticated using (bucket_id<>'ghost-chat' or (auth.uid() is not null and public.ghost_chat_puede_foto(name,false)));
drop policy if exists ghost_chat_foto_guardia_update on storage.objects;
create policy ghost_chat_foto_guardia_update on storage.objects as restrictive for update to anon,authenticated using(bucket_id<>'ghost-chat') with check(bucket_id<>'ghost-chat');
drop policy if exists ghost_chat_foto_guardia_delete on storage.objects;
create policy ghost_chat_foto_guardia_delete on storage.objects as restrictive for delete to anon,authenticated using(bucket_id<>'ghost-chat');

create or replace function public.ghost_chat_enviar(p_conversacion uuid,p_texto text,p_foto text,p_clave uuid)
returns bigint language plpgsql security definer set search_path=pg_catalog,public as $$
declare v_rest text; v_lado text; v_id bigint; v_texto text:=btrim(coalesce(p_texto,'')); v_meta jsonb;
begin
 if not public.ghost_chat_participante(p_conversacion) then raise exception 'Conversación no autorizada' using errcode='42501'; end if;
 if p_clave is null or char_length(v_texto)>2000 or (v_texto='' and p_foto is null) then raise exception 'Mensaje inválido' using errcode='22023'; end if;
 perform pg_advisory_xact_lock(hashtextextended('ghostchat:user:'||auth.uid()::text,0));
 select id into v_id from public.ghost_chat_mensajes where remitente=auth.uid() and clave=p_clave and conversacion_id=p_conversacion and texto=v_texto and foto is not distinct from p_foto;
 if found then return v_id; end if;
 if (select count(*) from public.ghost_chat_mensajes where remitente=auth.uid() and creado_en>now()-interval '1 minute')>=20 then raise exception 'Demasiados mensajes. Intenta en un minuto.' using errcode='22023'; end if;
 -- Serializar envío/lectura por conversación para evitar saltos en el cursor.
 select restaurante_id into v_rest from public.ghost_chat_conversaciones where id=p_conversacion for update;
 v_lado:=public.ghost_chat_lado(v_rest);
 if p_foto is not null then
   if p_foto<>p_conversacion::text||'/'||auth.uid()::text||'/'||p_clave::text||'.jpg'
     or not public.ghost_chat_puede_foto(p_foto,true)
     or not exists(select 1 from public.ghost_chat_cargas where ruta=p_foto and conversacion_id=p_conversacion and usuario_id=auth.uid() and clave=p_clave)
   then raise exception 'Adjunto no autorizado' using errcode='42501'; end if;
   select metadata into v_meta from storage.objects where bucket_id='ghost-chat' and name=p_foto;
   if not found or coalesce(v_meta->>'mimetype','')<>'image/jpeg' or coalesce(v_meta->>'size','') !~ '^[0-9]+$' then raise exception 'Adjunto inválido' using errcode='22023'; end if;
   if (v_meta->>'size')::numeric not between 1 and 5242880 then raise exception 'Adjunto demasiado grande' using errcode='22023'; end if;
 end if;
 insert into public.ghost_chat_mensajes(conversacion_id,remitente,lado,texto,foto,clave)
 values(p_conversacion,auth.uid(),v_lado,v_texto,p_foto,p_clave) returning id into v_id;
 update public.ghost_chat_conversaciones set actualizado_en=clock_timestamp() where id=p_conversacion;
 return v_id;
end $$;

create or replace function public.ghost_chat_leer(p_conversacion uuid,p_hasta bigint)
returns void language plpgsql security definer set search_path=pg_catalog,public as $$
declare v_lado text; v_hasta bigint;
begin
 if not public.ghost_chat_participante(p_conversacion) then raise exception 'Conversación no autorizada' using errcode='42501'; end if;
 select public.ghost_chat_lado(restaurante_id) into v_lado from public.ghost_chat_conversaciones where id=p_conversacion for update;
 select max(id) into v_hasta from public.ghost_chat_mensajes where conversacion_id=p_conversacion and id<=p_hasta and lado<>v_lado;
 if v_hasta is null then return; end if;
 if v_lado='cliente' then update public.ghost_chat_conversaciones set cliente_leido=greatest(cliente_leido,v_hasta) where id=p_conversacion and cliente_leido<v_hasta;
 else update public.ghost_chat_conversaciones set restaurante_leido=greatest(restaurante_leido,v_hasta) where id=p_conversacion and restaurante_leido<v_hasta;
 end if;
end $$;

create or replace function public.ghost_chat_bandeja(p_restaurante text)
returns table(id uuid,nombre text,actualizado_en timestamptz,ultimo text,ultimo_lado text,ultimo_en timestamptz,sin_leer bigint,cliente_leido bigint,restaurante_leido bigint)
language sql stable security definer set search_path=pg_catalog,public as $$
 select c.id,c.nombre,c.actualizado_en,case when m.foto is not null and m.texto='' then 'Fotografía' else m.texto end,m.lado,m.creado_en,
 (select count(*) from public.ghost_chat_mensajes n where n.conversacion_id=c.id and n.lado<>public.ghost_chat_lado(p_restaurante) and n.id>case when public.ghost_chat_lado(p_restaurante)='cliente' then c.cliente_leido else c.restaurante_leido end),
 c.cliente_leido,c.restaurante_leido
 from public.ghost_chat_conversaciones c
 left join lateral(select * from public.ghost_chat_mensajes n where n.conversacion_id=c.id order by n.id desc limit 1)m on true
 where c.restaurante_id=p_restaurante and public.ghost_chat_participante(c.id)
 order by c.actualizado_en desc
$$;
create or replace function public.ghost_chat_latido(p_restaurante text)
returns boolean language plpgsql security definer set search_path=pg_catalog,public as $$
declare v_lado text:=public.ghost_chat_lado(p_restaurante);
begin
 if v_lado is null then raise exception 'Piloto no autorizado' using errcode='42501'; end if;
 if v_lado='restaurante' then
 insert into public.ghost_chat_presencia(restaurante_id,user_id) values(p_restaurante,auth.uid()) on conflict(restaurante_id,user_id) do update set visto_en=now();
 end if;
 return exists(select 1 from public.ghost_chat_presencia h join public.ghost_chat_accesos a using(restaurante_id,user_id) join public.perfiles f on f.user_id=h.user_id and f.rol='aliado' and f.restaurante_id=h.restaurante_id where h.restaurante_id=p_restaurante and a.lado='restaurante' and h.visto_en>now()-interval '75 seconds');
end $$;

-- Supervisión: solo cifras técnicas, no cuerpos, nombres ni adjuntos.
create or replace function public.ghost_chat_supervision()
returns table(restaurante_id text,activo boolean,conversaciones bigint,mensajes bigint)
language sql stable security definer set search_path=pg_catalog,public as $$
 select p.restaurante_id,p.activo,(select count(*) from public.ghost_chat_conversaciones c where c.restaurante_id=p.restaurante_id),
 (select count(*) from public.ghost_chat_mensajes m join public.ghost_chat_conversaciones c on c.id=m.conversacion_id where c.restaurante_id=p.restaurante_id)
 from public.ghost_chat_pilotos p where exists(select 1 from public.perfiles f where f.user_id=auth.uid() and f.rol='admin')
$$;
-- Todas las funciones tienen permisos explícitos.
revoke all on function public.ghost_chat_lado(text),public.ghost_chat_participante(uuid),public.ghost_chat_abrir(text),public.ghost_chat_puede_foto(text,boolean),public.ghost_chat_reservar_foto(uuid,uuid),public.ghost_chat_enviar(uuid,text,text,uuid),public.ghost_chat_leer(uuid,bigint),public.ghost_chat_bandeja(text),public.ghost_chat_latido(text),public.ghost_chat_supervision() from public,anon,authenticated;
grant execute on function public.ghost_chat_lado(text),public.ghost_chat_participante(uuid),public.ghost_chat_abrir(text),public.ghost_chat_puede_foto(text,boolean),public.ghost_chat_reservar_foto(uuid,uuid),public.ghost_chat_enviar(uuid,text,text,uuid),public.ghost_chat_leer(uuid,bigint),public.ghost_chat_bandeja(text),public.ghost_chat_latido(text),public.ghost_chat_supervision() to authenticated;
-- Las políticas restrictivas de storage pueden ser evaluadas para anon.
grant execute on function public.ghost_chat_puede_foto(text,boolean) to anon;

-- Realtime hereda las políticas SELECT de RLS. No se publica la lista de accesos.
do $$
begin
 if not exists(select 1 from pg_publication where pubname='supabase_realtime') then raise exception 'Falta publicación supabase_realtime'; end if;
 if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='ghost_chat_mensajes') then alter publication supabase_realtime add table public.ghost_chat_mensajes; end if;
 if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='ghost_chat_conversaciones') then alter publication supabase_realtime add table public.ghost_chat_conversaciones; end if;
end $$;
-- Nunca activar automáticamente ni conceder acceso a cuentas reales.
insert into public.ghost_chat_pilotos(restaurante_id,activo)
select id,false from public.restaurantes where id='atemporal' on conflict(restaurante_id) do nothing;
notify pgrst,'reload schema';
commit;
