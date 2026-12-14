-- Aislado en una subtransacción. No persisten usuarios, mensajes, pedidos ni eventos.
do $test$
declare
  uid uuid:=gen_random_uuid(); aliado uuid:=gen_random_uuid(); tercero uuid:=gen_random_uuid();
  tienda text:='test-chat-'||left(gen_random_uuid()::text,8); hilo uuid;
  seleccion jsonb:='{"items":[{"plato_id":"torta--grande-mas-fresa","plato":"Torta (Grande) + Fresa","cantidad":2,"precio_unit":8500,"nota":"Sin hielo"}],"entrega":{"pago":"Efectivo","entrega":"recoger","domicilio":0}}';
  contacto jsonb:='{"nombre":"Prueba temporal","telefono":"3000000000","items":[],"total":1}';
  a bigint; b bigint; res jsonb; reintento jsonb; rechazado boolean;
begin
  insert into auth.users(id) values(uid),(aliado),(tercero);
  insert into public.restaurantes(id,nombre,cat,abierto,visible,carta)
    values(tienda,'Prueba temporal','Prueba',true,true,
    '[{"sec":"Dulces","adiciones":[{"n":"Fresa","precio":500}],"items":[{"id":"torta","n":"Torta","p":7000,"opciones":[{"nombre":"Tamaño","opciones":[{"n":"Grande","precio":1000}]}]}]}]');
  insert into public.perfiles(user_id,rol,restaurante_id) values(aliado,'aliado',tienda);
  insert into public.ghost_chat_pilotos(restaurante_id,activo,invitados) values(tienda,true,true);
  insert into public.ghost_chat_accesos(restaurante_id,user_id,lado,nombre,invitado,vence_en)
    values(tienda,uid,'cliente','Invitado',true,now()+interval '1 hour');
  perform set_config('request.jwt.claim.sub',uid::text,true);
  hilo:=public.ghost_chat_abrir(tienda);
  if public.ghost_chat_pedido(hilo,'carta',0,'{}')->>'id' is distinct from tienda then raise exception 'Carta incorrecta'; end if;
  begin
    perform public.ghost_chat_pedido(hilo,'proponer',0,seleccion);
    raise exception 'Propuesta del cliente aceptada';
  exception when insufficient_privilege then null;end;
  a:=(public.ghost_chat_pedido(hilo,'solicitar',0,seleccion)->>'id')::bigint;
  perform set_config('request.jwt.claim.sub',tercero::text,true);
  begin
    perform public.ghost_chat_pedido(hilo,'carta',a,'{}');
    raise exception 'Acceso de tercero';
  exception when insufficient_privilege then null;end;
  perform set_config('request.jwt.claim.sub',aliado::text,true);
  begin
    perform public.ghost_chat_pedido(hilo,'proponer',a,jsonb_set(seleccion,'{items,0,precio_unit}','10'));
    raise exception 'Precio erróneo aceptado';
  exception when invalid_parameter_value then null;end;
  b:=(public.ghost_chat_pedido(hilo,'proponer',a,seleccion)->>'id')::bigint;
  begin
    perform public.ghost_chat_pedido(hilo,'confirmar',b,contacto);
    raise exception 'El aliado confirmó';
  exception when insufficient_privilege then null;end;
  perform set_config('request.jwt.claim.sub',uid::text,true);
  a:=(public.ghost_chat_pedido(hilo,'cambios',b,'{"texto":"Cambiar a transferencia"}')->>'id')::bigint;
  begin
    perform public.ghost_chat_pedido(hilo,'confirmar',b,contacto);
    raise exception 'Se aceptó un resumen antiguo';
  exception when invalid_parameter_value then null;end;
  perform set_config('request.jwt.claim.sub',aliado::text,true);
  b:=(public.ghost_chat_pedido(hilo,'proponer',a,jsonb_set(seleccion,'{entrega,pago}','"Transferencia"'))->>'id')::bigint;
  perform set_config('request.jwt.claim.sub',uid::text,true);
  res:=public.ghost_chat_pedido(hilo,'confirmar',b,contacto);
  reintento:=public.ghost_chat_pedido(hilo,'confirmar',b,contacto);
  if res is distinct from reintento or (select count(*) from public.pedidos where items#>>'{0,restaurante_id}'=tienda)<>1
   or not exists (select 1 from public.pedidos where codigo=res->>'codigo' and estado='recibido' and total=17000
        and cliente->>'pago'='Transferencia' and cliente->>'entrega'='recoger' and items#>>'{0,nota}'='Sin hielo')
  then raise exception 'El registro en pedidos no coincide'; end if;
  raise exception 'Revertir prueba' using errcode='ZX017';
exception when sqlstate 'ZX017' then null;
end $test$;
