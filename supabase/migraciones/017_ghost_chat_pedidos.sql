-- Pedidos dentro del hilo. Solo el servicio de pedidos escribe la parte estructurada.
-- Los mensajes de texto, aunque imiten un resumen, no tienen acciones.
alter table public.ghost_chat_mensajes add column if not exists pedido jsonb;
create index if not exists ghost_chat_ultimo_pedido
  on public.ghost_chat_mensajes(conversacion_id,id desc) where pedido is not null;

create schema if not exists ghost_chat_interno;
revoke all on schema ghost_chat_interno from public,anon,authenticated;
grant usage on schema ghost_chat_interno to authenticated;

-- El checkout público solo permite recoger en Atemporal. En chat el propio aliado
-- puede ofrecer recogida. La excepción requiere la propuesta exacta del hilo.
do $migration$
declare
  ddl text := pg_get_functiondef('public.ghost_validar_nuevo_pedido()'::regprocedure);
  regla text := $old$if exists(select 1 from jsonb_array_elements(new.items) i where i->>'restaurante_id'<>'atemporal') then raise exception 'Recogida no disponible'$old$;
  nueva text := $new$if exists(select 1 from jsonb_array_elements(new.items) i where i->>'restaurante_id'<>'atemporal')
      and not exists (
        select 1 from public.ghost_chat_mensajes m
        join public.ghost_chat_conversaciones c on c.id=m.conversacion_id
        where m.id=nullif(current_setting('ghost.resumen_recogida',true),'')::bigint
          and c.cliente_id=auth.uid() and m.lado='restaurante'
          and m.pedido->>'estado'='propuesto' and m.pedido#>>'{entrega,entrega}'='recoger'
          and m.pedido->'items'=new.items
      ) then raise exception 'Recogida no disponible'$new$;
begin
  if strpos(ddl,regla)>0 then execute replace(ddl,regla,nueva);
  elsif strpos(ddl,nueva)=0 then raise exception 'Revisar reglas actuales de recogida';
  end if;
end $migration$;

create or replace function ghost_chat_interno.pedido(
  p_conversacion uuid,p_accion text,p_anterior bigint,p_datos jsonb
) returns jsonb language plpgsql security definer
set search_path=pg_catalog,pg_temp as $body$
declare
  c public.ghost_chat_conversaciones%rowtype;
  r public.restaurantes%rowtype;
  ultimo public.ghost_chat_mensajes%rowtype;
  lado text; doc jsonb; estado text; texto text; mid bigint;
  items jsonb:='[]'; fotos jsonb:='{}'; envio jsonb; cli jsonb; codigo text;
  linea jsonb; canon jsonb; menu jsonb; tipo text; base jsonb;
  cantidad int; precio bigint; subtotal bigint:=0; tarifa int;
  cfg jsonb; h jsonb; desde int; hasta int; minutos int;
  local_ts timestamp:=now() at time zone 'America/Bogota';
  dias text[]:=array['dom','lun','mar','mie','jue','vie','sab'];
  dia int:=extract(dow from local_ts)::int; hoy jsonb; ayer jsonb; abierto boolean;
  alfabeto text:='23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  aleatorio bytea; pendiente boolean:=false; info text;
begin
  if auth.uid() is null or not public.ghost_chat_participante(p_conversacion) then
    raise exception 'Conversación no autorizada' using errcode='42501';
  end if;
  select * into strict c from public.ghost_chat_conversaciones where id=p_conversacion;
  lado:=public.ghost_chat_lado(c.restaurante_id);
  if not public.ghost_chat_disponible(c.restaurante_id)
     or not exists(select 1 from public.ghost_chat_accesos a where a.restaurante_id=c.restaurante_id
        and a.user_id=c.cliente_id and a.lado='cliente' and a.invitado and (a.vence_en is null or a.vence_en>now()))
     or (lado='restaurante' and not exists(select 1 from public.perfiles f where f.user_id=auth.uid() and f.rol='aliado' and f.restaurante_id=c.restaurante_id))
     or (lado='cliente' and c.cliente_id<>auth.uid()) or lado is null
  then raise exception 'Pedidos no disponibles en este chat' using errcode='42501'; end if;
  if p_accion is null or p_accion not in ('carta','solicitar','proponer','cambios','confirmar')
     or (p_accion='proponer' and lado<>'restaurante')
     or (p_accion in ('solicitar','cambios','confirmar') and lado<>'cliente')
  then raise exception 'Acción no autorizada' using errcode='42501'; end if;
  if p_datos is null or jsonb_typeof(p_datos)<>'object' or octet_length(p_datos::text)>120000 then
    raise exception 'Datos del pedido no válidos' using errcode='22023'; end if;

  if p_accion<>'carta' then
    -- Mismo orden de bloqueo que ghost_chat_enviar. Releer después de esperar.
    perform pg_advisory_xact_lock(hashtextextended('ghostchat:user:'||auth.uid()::text,0));
    perform 1 from public.ghost_chat_conversaciones where id=c.id for update;
    select * into ultimo from public.ghost_chat_mensajes where conversacion_id=c.id
      and pedido is not null order by id desc limit 1;
    estado:=ultimo.pedido->>'estado';
    if p_accion='confirmar' and estado='confirmado' and (ultimo.pedido->>'anterior')::bigint=p_anterior then
      return jsonb_build_object('codigo',ultimo.pedido->>'codigo','id',ultimo.id);
    end if;
    if coalesce(ultimo.id,0) is distinct from p_anterior
       or (p_accion in ('cambios','confirmar') and estado is distinct from 'propuesto') then
      raise exception 'El pedido cambió. Revisa el último resumen del chat.' using errcode='22023'; end if;
  end if;

  if p_accion='cambios' then
    info:=btrim(coalesce(p_datos->>'texto',''));
    if length(info) not between 1 and 500 then raise exception 'Indica qué quieres cambiar.' using errcode='22023'; end if;
    doc:=ultimo.pedido||jsonb_build_object('estado','cambios','cambios',info);
    texto:='Cambios solicitados: '||info;
  else
    select * into r from public.restaurantes where id=c.restaurante_id and visible is not false for share;
    if not found then raise exception 'Establecimiento no disponible.' using errcode='22023'; end if;
    abierto:=coalesce(r.abierto,false);
    if exists(select 1 from unnest(dias) d where jsonb_typeof(r.horario->d)='object') then
      hoy:=r.horario->dias[dia+1]; ayer:=r.horario->dias[(dia+6)%7+1];
      abierto:=abierto and (coalesce(
        local_ts::time >= (hoy->>'abre')::time and
        ((hoy->>'cierra')::time <= (hoy->>'abre')::time or local_ts::time < (hoy->>'cierra')::time),false)
        or coalesce((ayer->>'cierra')::time <= (ayer->>'abre')::time and local_ts::time < (ayer->>'cierra')::time,false));
    end if;
    select valor into cfg from public.ajustes where clave='domicilios' for share;
    minutos:=extract(hour from local_ts)::int*60+extract(minute from local_ts)::int;
    for h in select value from jsonb_array_elements(coalesce(cfg->'horarios','[]')) loop
      if coalesce(h->>'desde','') !~ '^([01]?[0-9]|2[0-3]):[0-5][0-9]$' or
         coalesce(h->>'hasta','') !~ '^([01]?[0-9]|2[0-3]):[0-5][0-9]$' then continue; end if;
      desde:=extract(epoch from (h->>'desde')::time)/60;
      hasta:=extract(epoch from (h->>'hasta')::time)/60;
      if (hasta>=desde and minutos between desde and hasta) or (hasta<desde and (minutos>=desde or minutos<=hasta)) then
        tarifa:=coalesce((h->>'p')::int,0); exit;
      end if;
    end loop;
    if p_accion='carta' then
      return jsonb_build_object('id',r.id,'nombre',r.nombre,'abierto',abierto,'carta',r.carta,
        'almuerzo',r.almuerzo,'desayuno',r.desayuno,'fecha',local_ts::date,'tarifa',tarifa,
        'barrios',coalesce(cfg->'barrios','[]'),'empaques',r.promo->'empaques');
    end if;
    if not abierto or public.ghost_tienda_en_mantenimiento() then
      raise exception 'El establecimiento está cerrado en este momento.' using errcode='22023'; end if;
    if p_accion='confirmar' then
      -- Solo contacto. Los productos, el modo de entrega, el pago y el precio
      -- proceden de la propuesta firmada por el aliado, nunca de la confirmación.
      doc:=ultimo.pedido;
      envio:=doc->'entrega';
      if char_length(btrim(coalesce(p_datos->>'nombre',''))) not between 1 and 90
        or coalesce(p_datos->>'telefono','') !~ '^3[0-9]{9}$'
        then raise exception 'Revisa tu nombre y celular de 10 dígitos.' using errcode='22023'; end if;
      cli:=envio||jsonb_build_object('nombre',btrim(p_datos->>'nombre'),'telefono',p_datos->>'telefono','modo','personal');
      if envio->>'entrega'='recoger' then perform set_config('ghost.resumen_recogida',ultimo.id::text,true); end if;
      aleatorio:=uuid_send(gen_random_uuid());
      select 'GH-'||string_agg(substr(alfabeto,(get_byte(aleatorio,k)&31)+1,1),'' order by k)
        into codigo from unnest(array[0,1,2,3,4,5,7,9,10,11]) k;
      perform public.ghost_registrar_pedido(codigo,cli,doc->'items',(doc->>'subtotal')::int,
        encode(sha256(convert_to(c.id::text||':'||ultimo.id::text,'UTF8')),'hex'));
      perform set_config('ghost.resumen_recogida','',true);
      doc:=doc||jsonb_build_object('estado','confirmado','codigo',codigo,'anterior',ultimo.id);
      texto:='Pedido confirmado · '||codigo;
    else
      if jsonb_typeof(p_datos->'items') is distinct from 'array' or jsonb_array_length(p_datos->'items') not between 1 and 100 then
        raise exception 'Agrega entre 1 y 100 productos.' using errcode='22023'; end if;
      for linea in select value from jsonb_array_elements(p_datos->'items') loop
        if coalesce(linea->>'cantidad','') !~ '^[1-9][0-9]?$' or coalesce(linea->>'precio_unit','') !~ '^[0-9]{1,9}$'
         or coalesce(linea->>'plato','')='' or coalesce(linea->>'plato_id','')=''
         or length(coalesce(linea->>'nota',''))>350 or length(linea->>'plato')>1500
        then raise exception 'Revisa productos, cantidades y notas.' using errcode='22023'; end if;
        cantidad:=(linea->>'cantidad')::int; precio:=(linea->>'precio_unit')::bigint;
        canon:=jsonb_build_object('restaurante',r.nombre,'restaurante_id',r.id,'plato_id',linea->>'plato_id',
          'plato',linea->>'plato','cantidad',cantidad,'precio_unit',precio,'subtotal',precio*cantidad,
          'precio_por_confirmar',precio=0,'nota',btrim(coalesce(linea->>'nota','')));
        select i into base from jsonb_array_elements(r.carta) s cross join lateral jsonb_array_elements(s->'items') i
          where i->>'id'=split_part(canon->>'plato_id','--',1) limit 1;
        if base is null and canon->>'plato_id' ~ '^(almuerzo|desayuno)-[a-z0-9]+$' then
          tipo:=split_part(canon->>'plato_id','-',1);
          menu:=case when tipo='almuerzo' then r.almuerzo else r.desayuno end;
          canon:=canon||jsonb_build_object('menu_selecciones',linea->'menu_selecciones');
          if public.ghost_validar_menu_catalogo(menu,canon,tipo) is distinct from true then
            raise exception 'Cambió el menú del día. Vuelve a elegir las opciones.' using errcode='22023'; end if;
        else
          if public.ghost_validar_linea_catalogo(canon) is distinct from true then
            raise exception 'Producto agotado o modificado. Retíralo y revisa la carta.' using errcode='22023'; end if;
          if length(base->>'foto') between 1 and 700 then fotos:=fotos||jsonb_build_object(base->>'id',base->>'foto'); end if;
        end if;
        items:=items||jsonb_build_array(canon); subtotal:=subtotal+precio*cantidad; pendiente:=pendiente or precio=0;
      end loop;
      if subtotal>2147483647 then raise exception 'El pedido supera el límite.' using errcode='22023'; end if;
      doc:=jsonb_build_object('estado','solicitado','items',items,'subtotal',subtotal,'fotos',fotos,'pendiente',pendiente);
      texto:='Solicitud de pedido · '||jsonb_array_length(items)||' producto(s)';
      if p_accion='proponer' then
        envio:=p_datos->'entrega';
        if coalesce(envio->>'pago','') not in ('Efectivo','Transferencia') or
           coalesce(envio->>'entrega','') not in ('recoger','domicilio') or
           length(coalesce(envio->>'notas',''))>500 or length(coalesce(envio->>'barrio',''))>100
          then raise exception 'Revisa la entrega y el pago.' using errcode='22023'; end if;
        if envio->>'entrega'='recoger' then
          tarifa:=0;
          envio:=envio||jsonb_build_object('direccion','Para recoger en el establecimiento','barrio','');
        else
          if length(btrim(coalesce(envio->>'direccion',''))) not between 3 and 220 then
            raise exception 'Indica la dirección de entrega.' using errcode='22023'; end if;
          if tarifa is null then
            select coalesce((b->>'p')::int,0) into tarifa from jsonb_array_elements(coalesce(cfg->'barrios','[]')) b
              where b->>'n'=envio->>'barrio' limit 1;
          end if;
        end if;
        if (envio->'domicilio') is distinct from coalesce(to_jsonb(tarifa),'null'::jsonb) then
          raise exception 'Cambió la tarifa de domicilio. Vuelve a abrir el pedido.' using errcode='22023'; end if;
        envio:=jsonb_build_object('direccion',btrim(envio->>'direccion'),'barrio',coalesce(envio->>'barrio',''),
          'domicilio',tarifa,'entrega',envio->>'entrega','pago',envio->>'pago','notas',btrim(coalesce(envio->>'notas','')));
        doc:=doc||jsonb_build_object('estado','propuesto','entrega',envio);
        texto:='Resumen del pedido · Revisa y confirma';
      end if;
    end if;
  end if;
  mid:=public.ghost_chat_enviar(c.id,texto,null,gen_random_uuid());
  update public.ghost_chat_mensajes set pedido=doc where id=mid;
  return jsonb_build_object('id',mid,'codigo',codigo);
end $body$;
revoke all on function ghost_chat_interno.pedido(uuid,text,bigint,jsonb) from public,anon,authenticated;
grant execute on function ghost_chat_interno.pedido(uuid,text,bigint,jsonb) to authenticated;
create or replace function public.ghost_chat_pedido(p_conversacion uuid,p_accion text,p_anterior bigint,p_datos jsonb)
returns jsonb language sql security invoker set search_path=pg_catalog,pg_temp
as $$select ghost_chat_interno.pedido(p_conversacion,p_accion,p_anterior,p_datos)$$;
revoke all on function public.ghost_chat_pedido(uuid,text,bigint,jsonb) from public,anon,authenticated;
grant execute on function public.ghost_chat_pedido(uuid,text,bigint,jsonb) to authenticated;
notify pgrst,'reload schema';
