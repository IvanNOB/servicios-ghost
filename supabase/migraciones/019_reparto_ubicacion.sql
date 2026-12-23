-- Ubicación del repartidor durante todo el turno.
-- Antes la última posición se borraba a los 90 segundos sin señal y al entregar.
-- Ahora se conserva mientras el repartidor está en turno y la central la ve con su
-- hora ("hace 4 min"). Se borra al salir del turno o cuando vence su acceso.
-- Cambia solo esas líneas de ghost_dispatch.desk y ghost_dispatch.mobile; si alguna
-- ya no coincide, falla sin tocar nada.
do $$
declare d text; m text; antes text;
begin
  d := pg_get_functiondef('ghost_dispatch.desk(text,jsonb)'::regprocedure);
  antes := d;
  d := replace(d, $a$where gps is not null and (gps_at<=now()-interval '90 seconds' or valid_until<=now());$a$,
                  $a$where gps is not null and valid_until<=now();$a$);
  d := replace(d, $a$'punto',case when a.available and a.valid_until>now() and a.last_seen>now()-interval '75 seconds' and a.gps_at>now()-interval '90 seconds' then a.gps end)$a$,
                  $a$'punto',case when a.available and a.valid_until>now() and a.gps is not null then a.gps||jsonb_build_object('hora',a.gps_at) end)$a$);
  if d = antes or position('90 seconds' in d) > 0 then raise exception 'ghost_dispatch.desk no coincide con lo esperado'; end if;
  execute d;

  m := pg_get_functiondef('ghost_dispatch.mobile(text,text,jsonb)'::regprocedure);
  antes := m;
  m := replace(m, $a$update ghost_dispatch.riders set last_seen=now(),gps=case when gps_at>now()-interval '90 seconds' then gps end where id=r.id;$a$,
                  $a$update ghost_dispatch.riders set last_seen=now() where id=r.id;$a$);
  m := replace(m, $a$   update ghost_dispatch.riders set gps=null,gps_at=null where id=r.id;
 else raise exception$a$, $a$ else raise exception$a$);
  if m = antes or position('90 seconds' in m) > 0 or position('gps=null,gps_at=null where id=r.id;
 else' in m) > 0 then raise exception 'ghost_dispatch.mobile no coincide con lo esperado'; end if;
  execute m;
end $$;
