-- =====================================================================
-- Servicios Ghost — ¿Qué migraciones están aplicadas?
-- ---------------------------------------------------------------------
-- Solo LEE: no cambia nada. Supabase → SQL Editor → pega esto → Run.
-- Muestra cada migración con lo que le falta. Si una fila dice
-- "FALTA", ejecuta ese archivo de supabase/migraciones/ (en orden).
-- =====================================================================
with esperado(migracion, tipo, nombre) as (values
  ('001_setup',                  'tabla',   'restaurantes'),
  ('002_pedidos',                'tabla',   'pedidos'),
  ('003_mejoras',                'tabla',   'perfiles'),
  ('003_mejoras',                'tabla',   'ajustes'),
  ('003_mejoras',                'funcion', 'es_admin'),
  ('003_mejoras',                'funcion', 'mi_restaurante'),
  ('003_mejoras',                'funcion', 'mis_ventas'),
  ('003_mejoras',                'trigger', 'proteger_campos_admin'),
  ('004_pedidos_aliados',        'trigger', 'proteger_pedido_aliado'),
  ('005_visitas',                'tabla',   'visitas'),
  ('005_visitas',                'funcion', 'registrar_visita'),
  ('006_map (opcional)',         'tabla',   'integracion_map'),
  ('006_map (opcional)',         'trigger', 'pedido_nuevo_a_map'),
  ('007_estabilidad',            'funcion', 'ghost_registrar_pedido'),
  ('007_estabilidad',            'trigger', 'ghost_guardia_pedido'),
  ('007_estabilidad',            'tabla',   'ghost_reacciones_estado'),
  ('008_seguridad_pedidos',      'trigger', 'ghost_validar_nuevo_pedido'),
  ('009_seguridad_catalogo',     'funcion', 'ghost_validar_linea_catalogo'),
  ('010_seguridad_checkout',     'funcion', 'ghost_validar_menu_catalogo'),
  ('010_seguridad_checkout',     'trigger', 'ghost_verificar_catalogo_checkout'),
  ('011_seguridad_roles_medios', 'trigger', 'ghost_validar_datos_entrega'),
  ('012_seguridad_seguimiento',  'trigger', 'ghost_limite_global_pedidos'),
  ('013_ghost_chat',             'tabla',   'ghost_chat_conversaciones'),
  ('013_ghost_chat',             'tabla',   'ghost_chat_mensajes'),
  ('013_ghost_chat',             'tabla',   'ghost_chat_accesos'),
  ('013_ghost_chat',             'funcion', 'ghost_chat_enviar'),
  ('013_ghost_chat',             'funcion', 'ghost_chat_participante'),
  ('013_ghost_chat',             'tabla',   'ghost_chat_cargas'),
  ('013_ghost_chat',             'funcion', 'ghost_chat_reservar_foto'),
  ('014_ghost_chat_piloto_cuentas','funcion','ghost_chat_lado'),
  ('015_ghost_chat_invitados', 'funcion', 'ghost_chat_reservar_invitado'),
  ('016_ghost_chat_restaurantes','funcion','ghost_chat_disponible'),
  ('016_ghost_chat_restaurantes','funcion','ghost_chat_acceder_invitado'),
  ('017_ghost_chat_pedidos','funcion','ghost_chat_pedido'),
  ('018_central_ubicaciones','tabla','central_ubicaciones'),
  ('018_central_ubicaciones','tabla','central_llave'),
  ('019_reparto_ubicacion','funcion','sg_despacho'),
  ('020_calificaciones','tabla','calificaciones')
),
revisado as (
  select e.*,
    case e.tipo
      when 'tabla'   then exists (select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace
                                  where n.nspname = 'public' and c.relname = e.nombre and c.relkind = 'r')
      when 'funcion' then exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
                                  where n.nspname = 'public' and p.proname = e.nombre)
      when 'trigger' then exists (select 1 from pg_trigger t where t.tgname = e.nombre and not t.tgisinternal)
    end as existe
  from esperado e
)
select migracion,
       case when bool_and(existe) then 'OK' else 'FALTA' end as estado,
       coalesce(string_agg(tipo || ' ' || nombre, ', ') filter (where not existe), '') as falta
from revisado
group by migracion
order by migracion;
