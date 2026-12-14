-- Ghost Chat se habilita en cada carta con un aliado asignado.
begin;
create or replace function public.ghost_chat_disponible(p_restaurante text)
returns boolean language sql stable security definer set search_path=pg_catalog,public as $$
 select exists (
   select 1 from public.restaurantes r
   left join public.ghost_chat_pilotos p on p.restaurante_id=r.id
   where r.id=p_restaurante and coalesce(p.activo and p.invitados,true)
     and exists (select 1 from public.perfiles f where f.restaurante_id=r.id and f.rol='aliado')
 )
$$;
revoke all on function public.ghost_chat_disponible(text) from public,anon,authenticated;
grant execute on function public.ghost_chat_disponible(text) to anon,authenticated;

create or replace function public.ghost_chat_reservar_invitado_en(p_origen text,p_restaurante text)
returns boolean language plpgsql security definer set search_path=pg_catalog,public as $$
begin
 if p_origen is null or p_origen !~ '^[0-9a-f]{64}$' or not public.ghost_chat_disponible(p_restaurante)
 then return false; end if;
 perform pg_advisory_xact_lock(hashtextextended('ghostchat:altas',0));
 delete from public.ghost_chat_altas where creado_en<now()-interval '1 day';
 if (select count(*) from public.ghost_chat_altas)>=500 or
    (select count(*) from public.ghost_chat_altas where origen=p_origen and creado_en>now()-interval '15 minutes')>=8
 then return false; end if;
 insert into public.ghost_chat_altas(origen) values(p_origen);
 return true;
end $$;
revoke all on function public.ghost_chat_reservar_invitado_en(text,text) from public,anon,authenticated;
grant execute on function public.ghost_chat_reservar_invitado_en(text,text) to service_role;

create or replace function public.ghost_chat_reservar_invitado(p_origen text)
returns boolean language sql security definer set search_path=pg_catalog,public as $$
 select public.ghost_chat_reservar_invitado_en(p_origen,'atemporal')
$$;

create or replace function public.ghost_chat_acceder_invitado(p_restaurante text)
returns boolean language plpgsql security definer set search_path=pg_catalog,public as $$
declare v_user uuid:=auth.uid(); v_vence timestamptz;
begin
 if v_user is null or not public.ghost_chat_disponible(p_restaurante)
   or exists(select 1 from public.perfiles p where p.user_id=v_user)
 then return false; end if;
 -- La marca histórica identifica sesiones emitidas por Ghost Chat.
 select u.created_at+interval '30 days' into v_vence from auth.users u
   where u.id=v_user and u.raw_app_meta_data->>'ghost_chat_guest'='atemporal';
 if v_vence is null or v_vence<=now() then return false; end if;
 insert into public.ghost_chat_pilotos(restaurante_id,activo,invitados)
   values(p_restaurante,true,true) on conflict(restaurante_id) do nothing;
 insert into public.ghost_chat_accesos(restaurante_id,user_id,lado,nombre,vence_en,invitado)
   values(p_restaurante,v_user,'cliente','Cliente #'||upper(left(v_user::text,6)),v_vence,true)
   on conflict(restaurante_id,user_id) do nothing;
 return public.ghost_chat_lado(p_restaurante) is not distinct from 'cliente';
end $$;
revoke all on function public.ghost_chat_acceder_invitado(text) from public,anon,authenticated;
grant execute on function public.ghost_chat_acceder_invitado(text) to authenticated;

create or replace function public.ghost_chat_lado(p_restaurante text)
returns text language sql stable security definer set search_path=pg_catalog,public as $$
 select case when public.ghost_chat_disponible(p_restaurante) and exists (
   select 1 from public.perfiles f where f.user_id=auth.uid() and f.rol='aliado' and f.restaurante_id=p_restaurante
 ) then 'restaurante' else (
   select a.lado from public.ghost_chat_accesos a join public.ghost_chat_pilotos p using(restaurante_id)
   where p.activo and a.restaurante_id=p_restaurante and a.user_id=auth.uid()
     and (a.vence_en is null or a.vence_en>now())
     and (not a.invitado or public.ghost_chat_disponible(p_restaurante))
     and ((a.lado='restaurante' and not a.solo_chat and exists(select 1 from public.perfiles f where f.user_id=auth.uid() and f.rol='aliado' and f.restaurante_id=p_restaurante))
       or (a.lado='restaurante' and a.solo_chat and a.vence_en>now() and not exists(select 1 from public.perfiles f where f.user_id=auth.uid()))
       or (a.lado='cliente' and not exists(select 1 from public.perfiles f where f.user_id=auth.uid())))
 ) end
$$;

create or replace function public.ghost_chat_participante(p_conversacion uuid)
returns boolean language sql stable security definer set search_path=pg_catalog,public as $$
 select exists (
   select 1 from public.ghost_chat_conversaciones c where c.id=p_conversacion and (
     (public.ghost_chat_lado(c.restaurante_id)='cliente' and c.cliente_id=auth.uid()) or
     (public.ghost_chat_lado(c.restaurante_id)='restaurante' and (
       case when exists (
         select 1 from public.ghost_chat_accesos a where a.restaurante_id=c.restaurante_id and a.user_id=c.cliente_id and a.invitado
       ) then exists (
         select 1 from public.perfiles f where f.user_id=auth.uid() and f.rol='aliado' and f.restaurante_id=c.restaurante_id
       ) and exists (
         select 1 from public.ghost_chat_mensajes m where m.conversacion_id=c.id
       ) else not (
         public.ghost_chat_disponible(c.restaurante_id) and exists (
           select 1 from public.perfiles f where f.user_id=auth.uid() and f.rol='aliado' and f.restaurante_id=c.restaurante_id
         )
       ) end
     ))
   )
 )
$$;

create or replace function public.ghost_chat_latido(p_restaurante text)
returns boolean language plpgsql security definer set search_path=pg_catalog,public as $$
declare v_lado text:=public.ghost_chat_lado(p_restaurante);
        v_publico boolean:=public.ghost_chat_disponible(p_restaurante);
        v_invitado boolean;
begin
 if v_lado is null then raise exception 'Chat no autorizado' using errcode='42501'; end if;
 if v_lado='restaurante' then
   if v_publico then
     insert into public.ghost_chat_pilotos(restaurante_id,activo,invitados)
       values(p_restaurante,true,true) on conflict(restaurante_id) do nothing;
   end if;
   insert into public.ghost_chat_presencia(restaurante_id,user_id) values(p_restaurante,auth.uid())
   on conflict(restaurante_id,user_id) do update set visto_en=now();
 end if;
 v_invitado:=exists(select 1 from public.ghost_chat_accesos a
   where a.restaurante_id=p_restaurante and a.user_id=auth.uid() and a.invitado);
 return exists (
   select 1 from public.ghost_chat_presencia h
   left join public.ghost_chat_accesos a using(restaurante_id,user_id)
   left join public.perfiles f on f.user_id=h.user_id and f.rol='aliado' and f.restaurante_id=h.restaurante_id
   where h.restaurante_id=p_restaurante and h.visto_en>now()-interval '75 seconds' and (
     (f.user_id is not null and (v_invitado or (not v_publico and a.lado='restaurante' and (a.vence_en is null or a.vence_en>now()))))
     or (not v_invitado and a.lado='restaurante' and a.solo_chat and a.vence_en>now()
       and not exists(select 1 from public.perfiles pf where pf.user_id=h.user_id))
   )
 );
end $$;
notify pgrst,'reload schema';
commit;
