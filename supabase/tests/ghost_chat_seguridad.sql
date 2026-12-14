\set ON_ERROR_STOP on
begin;
create function pg_temp.check_true(ok boolean,description text) returns void language plpgsql as $$
begin if ok is distinct from true then raise exception 'FALLÓ: %',description; end if; end $$;
select pg_temp.check_true((select activo=false from public.ghost_chat_pilotos where restaurante_id='atemporal'),'piloto desactivado por defecto');
select pg_temp.check_true((select public=false and file_size_limit=5242880 from storage.buckets where id='ghost-chat'),'bucket privado y límite');
insert into public.ghost_chat_pilotos values ('fenix-prueba',true);
insert into public.ghost_chat_accesos values
 ('atemporal','10000000-0000-0000-0000-000000000001','cliente','Cliente A'),
 ('atemporal','10000000-0000-0000-0000-000000000002','cliente','Cliente B'),
 ('atemporal','10000000-0000-0000-0000-000000000003','restaurante','Aliado A'),
 ('fenix-prueba','10000000-0000-0000-0000-000000000001','cliente','Cliente A'),
 ('fenix-prueba','10000000-0000-0000-0000-000000000004','restaurante','Aliado B'),
 ('atemporal','10000000-0000-0000-0000-000000000004','restaurante','Aliado de otro local');
set local role authenticated;
select set_config('request.jwt.claim.sub','10000000-0000-0000-0000-000000000001',true);
select pg_temp.check_true(public.ghost_chat_lado('atemporal') is null,'desactivación efectiva');
do $$ begin
 perform public.ghost_chat_abrir('atemporal');
 raise exception 'Se abrió piloto desactivado';
exception when insufficient_privilege then null; end $$;
reset role;
update public.ghost_chat_pilotos set activo=true where restaurante_id='atemporal';
set local role authenticated;
select set_config('request.jwt.claim.sub','10000000-0000-0000-0000-000000000001',true);
select public.ghost_chat_abrir('atemporal') as chat_a \gset
select public.ghost_chat_abrir('fenix-prueba') as chat_f \gset
select pg_temp.check_true(public.ghost_chat_abrir('atemporal')=:'chat_a'::uuid,'conversación idempotente');
select public.ghost_chat_enviar(:'chat_a','Hola <script>texto literal</script>',null,'20000000-0000-0000-0000-000000000001') as msg_a \gset
select pg_temp.check_true(public.ghost_chat_enviar(:'chat_a','Hola <script>texto literal</script>',null,'20000000-0000-0000-0000-000000000001')=:'msg_a'::bigint,'reenvío no duplica');
select public.ghost_chat_enviar(:'chat_f','Hola Fénix',null,'20000000-0000-0000-0000-000000000002');
select set_config('ghost.test.chat_a',:'chat_a',true);
select set_config('ghost.test.chat_f',:'chat_f',true);
do $$ begin
 insert into public.ghost_chat_mensajes(conversacion_id,remitente,lado,texto,clave)
 values(current_setting('ghost.test.chat_a')::uuid,auth.uid(),'restaurante','fraude',gen_random_uuid());
 raise exception 'Se permitió escritura directa';
exception when insufficient_privilege then null; end $$;
select set_config('request.jwt.claim.sub','10000000-0000-0000-0000-000000000002',true);
select public.ghost_chat_abrir('atemporal') as chat_b \gset
select pg_temp.check_true((select count(*) from public.ghost_chat_conversaciones)=1,'cliente solo ve su conversación');
select pg_temp.check_true((select count(*) from public.ghost_chat_mensajes)=0,'cliente B no ve mensajes de A');
do $$ begin
 perform public.ghost_chat_enviar(current_setting('ghost.test.chat_a')::uuid,'intento ajeno',null,gen_random_uuid());
 raise exception 'Cliente pudo escribir en otra conversación';
exception when insufficient_privilege then null; end $$;
select set_config('request.jwt.claim.sub','10000000-0000-0000-0000-000000000004',true);
select pg_temp.check_true(public.ghost_chat_lado('atemporal') is null,'un acceso no puede suplantar el perfil de aliado');
select pg_temp.check_true((select count(*) from public.ghost_chat_conversaciones)=1,'Fénix solo ve su local');
select pg_temp.check_true((select count(*) from public.ghost_chat_mensajes where conversacion_id=:'chat_a')=0,'Fénix no ve mensajes de Atemporal');
do $$ begin
 perform public.ghost_chat_leer(current_setting('ghost.test.chat_a')::uuid,999999);
 raise exception 'Aliado ajeno pudo marcar lectura';
exception when insufficient_privilege then null; end $$;
select set_config('request.jwt.claim.sub','10000000-0000-0000-0000-000000000003',true);
select pg_temp.check_true((select count(*) from public.ghost_chat_conversaciones)=2,'Atemporal ve sus dos clientes');
select pg_temp.check_true((select sin_leer from public.ghost_chat_bandeja('atemporal') where id=:'chat_a')=1,'mensaje pendiente del aliado');
select public.ghost_chat_leer(:'chat_a',:'msg_a');
select pg_temp.check_true((select sin_leer from public.ghost_chat_bandeja('atemporal') where id=:'chat_a')=0,'confirmación de lectura');
select public.ghost_chat_enviar(:'chat_a','Respuesta humana',null,'20000000-0000-0000-0000-000000000003') as respuesta \gset
select pg_temp.check_true(public.ghost_chat_latido('atemporal'),'presencia de aliado');
select public.ghost_chat_reservar_foto(:'chat_a','20000000-0000-0000-0000-000000000004') as foto \gset
select pg_temp.check_true(public.ghost_chat_reservar_foto(:'chat_a','20000000-0000-0000-0000-000000000004')=:'foto','reserva idempotente');
select set_config('ghost.test.foto',:'foto',true);
do $$ begin
 insert into storage.objects(bucket_id,name,metadata) values('ghost-chat',current_setting('ghost.test.foto'),'{"mimetype":"image/jpeg","size":1234}');
 raise exception 'Se permitió cargar un adjunto sin pasar por el servidor';
exception when insufficient_privilege then null; end $$;
reset role;
-- Simular la escritura del servidor privilegiado DESPUÉS de validar bytes.
insert into storage.objects(bucket_id,name,metadata) values ('ghost-chat',:'foto','{"mimetype":"image/jpeg","size":1234}');
set local role authenticated;
select set_config('request.jwt.claim.sub','10000000-0000-0000-0000-000000000003',true);
select pg_temp.check_true(public.ghost_chat_puede_foto(:'foto',true),'aliado tiene permiso sobre su ruta');
select public.ghost_chat_enviar(:'chat_a','',:'foto','20000000-0000-0000-0000-000000000004');
delete from storage.objects where name=:'foto';
select pg_temp.check_true((select count(*) from storage.objects where name=:'foto')=1,'el aliado no puede borrar fotos publicadas');
select set_config('request.jwt.claim.sub','10000000-0000-0000-0000-000000000001',true);
select pg_temp.check_true((select count(*) from storage.objects where name=:'foto')=1,'cliente participante lee foto publicada');
select pg_temp.check_true(not public.ghost_chat_puede_foto(:'foto',true),'cliente no suplanta carga de aliado');
select pg_temp.check_true(public.ghost_chat_latido('atemporal'),'cliente observa presencia reciente');
select pg_temp.check_true((select restaurante_leido from public.ghost_chat_conversaciones where id=:'chat_a')=:'msg_a'::bigint,'cliente ve recibo de lectura');
select set_config('request.jwt.claim.sub','10000000-0000-0000-0000-000000000002',true);
select pg_temp.check_true((select count(*) from storage.objects where name=:'foto')=0,'cliente ajeno no puede leer foto');
select set_config('request.jwt.claim.sub','10000000-0000-0000-0000-000000000004',true);
select pg_temp.check_true((select count(*) from storage.objects where name=:'foto')=0,'restaurante ajeno no puede leer foto');
select set_config('request.jwt.claim.sub','10000000-0000-0000-0000-000000000005',true);
select pg_temp.check_true((select count(*) from public.ghost_chat_mensajes)=0,'admin no lee contenido privado');
select pg_temp.check_true((select count(*) from public.ghost_chat_supervision())=2,'admin solo recibe métricas');
select pg_temp.check_true((select count(*) from storage.objects where name=:'foto')=0,'admin no lee adjuntos');
select set_config('request.jwt.claim.sub','10000000-0000-0000-0000-000000000006',true);
select pg_temp.check_true(public.ghost_chat_lado('atemporal') is null,'cuenta normal no entra en el piloto');
select pg_temp.check_true((select count(*) from public.ghost_chat_mensajes)=0,'cuenta normal no lee');
reset role;
set local role anon;
select set_config('request.jwt.claim.sub','',true);
select pg_temp.check_true((select count(*) from storage.objects where name=:'foto')=0,'anónimo no lee fotos');
do $$ begin
 perform public.ghost_chat_abrir('atemporal');
 raise exception 'Anónimo abrió chat';
exception when insufficient_privilege then null; end $$;
reset role;
update public.ghost_chat_pilotos set activo=false where restaurante_id='atemporal';
set local role authenticated;
select set_config('request.jwt.claim.sub','10000000-0000-0000-0000-000000000001',true);
select pg_temp.check_true((select count(*) from public.ghost_chat_mensajes where conversacion_id=:'chat_a')=0,'apagado retira acceso al historial');
reset role;
rollback;
\echo Pruebas de aislamiento, roles, lectura e imágenes superadas.
