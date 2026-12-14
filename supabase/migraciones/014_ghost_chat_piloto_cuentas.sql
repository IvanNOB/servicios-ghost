-- Acceso exclusivo y temporal al chat; no crea ni modifica perfiles de administración.
begin;
alter table public.ghost_chat_accesos add column if not exists solo_chat boolean not null default false;
alter table public.ghost_chat_accesos add column if not exists vence_en timestamptz;
create or replace function public.ghost_chat_lado(p_restaurante text)
returns text language sql stable security definer set search_path=pg_catalog,public as $$
 select a.lado
 from public.ghost_chat_accesos a join public.ghost_chat_pilotos p using(restaurante_id)
 where auth.uid() is not null and a.user_id=auth.uid() and a.restaurante_id=p_restaurante and p.activo
 and (a.vence_en is null or a.vence_en>now())
 and ((a.lado='restaurante' and not a.solo_chat and exists(select 1 from public.perfiles f where f.user_id=auth.uid() and f.rol='aliado' and f.restaurante_id=p_restaurante))
   or (a.lado='restaurante' and a.solo_chat and a.vence_en>now() and not exists(select 1 from public.perfiles f where f.user_id=auth.uid()))
   or (a.lado='cliente' and not exists(select 1 from public.perfiles f where f.user_id=auth.uid())))
$$;
create or replace function public.ghost_chat_latido(p_restaurante text)
returns boolean language plpgsql security definer set search_path=pg_catalog,public as $$
declare v_lado text:=public.ghost_chat_lado(p_restaurante);
begin
 if v_lado is null then raise exception 'Piloto no autorizado' using errcode='42501'; end if;
 if v_lado='restaurante' then
 insert into public.ghost_chat_presencia(restaurante_id,user_id) values(p_restaurante,auth.uid()) on conflict(restaurante_id,user_id) do update set visto_en=now();
 end if;
 return exists(select 1 from public.ghost_chat_presencia h join public.ghost_chat_accesos a using(restaurante_id,user_id) where h.restaurante_id=p_restaurante and a.lado='restaurante' and h.visto_en>now()-interval '75 seconds'
 and (a.vence_en is null or a.vence_en>now())
 and ((not a.solo_chat and exists(select 1 from public.perfiles f where f.user_id=h.user_id and f.rol='aliado' and f.restaurante_id=h.restaurante_id))
 or (a.solo_chat and a.vence_en>now() and not exists(select 1 from public.perfiles f where f.user_id=h.user_id))));
end $$;
revoke all on function public.ghost_chat_lado(text),public.ghost_chat_latido(text) from public,anon,authenticated;
grant execute on function public.ghost_chat_lado(text),public.ghost_chat_latido(text) to authenticated;
notify pgrst,'reload schema';
commit;
