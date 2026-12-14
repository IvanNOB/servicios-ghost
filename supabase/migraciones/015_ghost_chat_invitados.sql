-- Acceso público de Ghost Chat exclusivamente en Atemporal Coffee.
begin;
alter table public.ghost_chat_pilotos add column if not exists invitados boolean not null default false;
alter table public.ghost_chat_accesos add column if not exists invitado boolean not null default false;

create table if not exists public.ghost_chat_altas (
  origen text not null,
  creado_en timestamptz not null default clock_timestamp()
);
alter table public.ghost_chat_altas enable row level security;
revoke all on public.ghost_chat_altas from public,anon,authenticated;

create or replace function public.ghost_chat_reservar_invitado(p_origen text)
returns boolean language plpgsql security definer set search_path=pg_catalog,public as $$
begin
 if p_origen is null or p_origen !~ '^[0-9a-f]{64}$' or not exists (
   select 1 from public.ghost_chat_pilotos where restaurante_id='atemporal' and activo and invitados
 ) then return false; end if;
 perform pg_advisory_xact_lock(hashtextextended('ghostchat:altas',0));
 delete from public.ghost_chat_altas where creado_en<now()-interval '1 day';
 if (select count(*) from public.ghost_chat_altas)>=500 or
    (select count(*) from public.ghost_chat_altas where origen=p_origen and creado_en>now()-interval '15 minutes')>=8
 then return false; end if;
 insert into public.ghost_chat_altas(origen) values(p_origen);
 return true;
end $$;
revoke all on function public.ghost_chat_reservar_invitado(text) from public,anon,authenticated;
grant execute on function public.ghost_chat_reservar_invitado(text) to service_role;

create or replace function public.ghost_chat_lado(p_restaurante text)
returns text language sql stable security definer set search_path=pg_catalog,public as $$
 select case when p.invitados and p.restaurante_id='atemporal' and exists (
   select 1 from public.perfiles f where f.user_id=auth.uid() and f.rol='aliado' and f.restaurante_id=p.restaurante_id
 ) then 'restaurante' else (
   select a.lado from public.ghost_chat_accesos a
   where a.restaurante_id=p.restaurante_id and a.user_id=auth.uid()
     and (a.vence_en is null or a.vence_en>now()) and (not a.invitado or p.invitados)
     and ((a.lado='restaurante' and not a.solo_chat and exists(select 1 from public.perfiles f where f.user_id=auth.uid() and f.rol='aliado' and f.restaurante_id=p.restaurante_id))
       or (a.lado='restaurante' and a.solo_chat and a.vence_en>now() and not exists(select 1 from public.perfiles f where f.user_id=auth.uid()))
       or (a.lado='cliente' and not exists(select 1 from public.perfiles f where f.user_id=auth.uid())))
 ) end
 from public.ghost_chat_pilotos p where auth.uid() is not null and p.restaurante_id=p_restaurante and p.activo
$$;

create or replace function public.ghost_chat_participante(p_conversacion uuid)
returns boolean language sql stable security definer set search_path=pg_catalog,public as $$
 select exists (
   select 1 from public.ghost_chat_conversaciones c where c.id=p_conversacion and (
     (public.ghost_chat_lado(c.restaurante_id)='cliente' and c.cliente_id=auth.uid()) or
     (public.ghost_chat_lado(c.restaurante_id)='restaurante' and (
       c.restaurante_id<>'atemporal' or (
         case when exists (
           select 1 from public.ghost_chat_accesos a where a.restaurante_id=c.restaurante_id and a.user_id=c.cliente_id and a.invitado
         ) then exists (
           select 1 from public.perfiles f where f.user_id=auth.uid() and f.rol='aliado' and f.restaurante_id=c.restaurante_id
         ) and exists (
           select 1 from public.ghost_chat_mensajes m where m.conversacion_id=c.id
         ) else not exists (
           select 1 from public.perfiles f join public.ghost_chat_pilotos p on p.restaurante_id=f.restaurante_id
           where f.user_id=auth.uid() and f.rol='aliado' and f.restaurante_id=c.restaurante_id and p.invitados
         ) end
       )
     ))
   )
 )
$$;

create or replace function public.ghost_chat_latido(p_restaurante text)
returns boolean language plpgsql security definer set search_path=pg_catalog,public as $$
declare v_lado text:=public.ghost_chat_lado(p_restaurante); v_invitado boolean;
begin
 if v_lado is null then raise exception 'Chat no autorizado' using errcode='42501'; end if;
 if v_lado='restaurante' then
   insert into public.ghost_chat_presencia(restaurante_id,user_id) values(p_restaurante,auth.uid())
   on conflict(restaurante_id,user_id) do update set visto_en=now();
 end if;
 select coalesce(a.invitado,false) into v_invitado from public.ghost_chat_accesos a
   where a.restaurante_id=p_restaurante and a.user_id=auth.uid();
 return exists (
   select 1 from public.ghost_chat_presencia h
   left join public.ghost_chat_accesos a using(restaurante_id,user_id)
   left join public.perfiles f on f.user_id=h.user_id and f.rol='aliado' and f.restaurante_id=h.restaurante_id
   where h.restaurante_id=p_restaurante and h.visto_en>now()-interval '75 seconds' and (
     (f.user_id is not null and (v_invitado or (not exists(select 1 from public.ghost_chat_pilotos p where p.restaurante_id=p_restaurante and p.invitados) and a.lado='restaurante' and (a.vence_en is null or a.vence_en>now()))))
     or (not coalesce(v_invitado,false) and a.lado='restaurante' and a.solo_chat and a.vence_en>now()
       and not exists(select 1 from public.perfiles pf where pf.user_id=h.user_id))
   )
 );
end $$;

-- Una sesión emitida para el chat solo puede acceder a su bucket privado.
create policy ghost_chat_invitado_storage on storage.objects as restrictive for all to authenticated
 using (coalesce(auth.jwt()->'app_metadata'->>'ghost_chat_guest','')<>'atemporal' or bucket_id='ghost-chat')
 with check (coalesce(auth.jwt()->'app_metadata'->>'ghost_chat_guest','')<>'atemporal' or bucket_id='ghost-chat');
create policy ghost_chat_invitado_pedidos on public.pedidos as restrictive for all to authenticated
 using (coalesce(auth.jwt()->'app_metadata'->>'ghost_chat_guest','')<>'atemporal')
 with check (coalesce(auth.jwt()->'app_metadata'->>'ghost_chat_guest','')<>'atemporal');
notify pgrst,'reload schema';
commit;
