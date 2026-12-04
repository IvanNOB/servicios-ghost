-- Activate canonical catalog validation; dynamic menus use explicit structured choices.
create or replace function public.ghost_validar_menu_catalogo(p_menu jsonb,p_linea jsonb,p_tipo text,p_pack numeric default 0,p_pack_label text default '')
returns boolean language plpgsql stable security invoker set search_path=pg_catalog,public as $$
declare
  grupos jsonb; selecciones jsonb; g jsonb; sel jsonb; vals jsonb; op jsonb;
  idx integer; n integer; p numeric; precio numeric; oblig boolean; visible boolean;
  resumen text[]:=array[]::text[]; elegidos jsonb:='{}'::jsonb; etiqueta text;
  orden_vals jsonb;
begin
  if p_menu->'activo' is distinct from 'true'::jsonb or
     (coalesce(p_menu->>'fecha','')<>'' and p_menu->>'fecha'<>to_char(now() at time zone 'America/Bogota','YYYY-MM-DD')) then return false; end if;
  grupos:=coalesce(p_menu->'grupos','[]'::jsonb);
  selecciones:=p_linea->'menu_selecciones';
  if jsonb_typeof(grupos) is distinct from 'array' or jsonb_typeof(selecciones) is distinct from 'array' or jsonb_array_length(grupos)>30 then return false; end if;
  if exists(select 1 from jsonb_array_elements(selecciones) x where coalesce(x->>'indice','') !~ '^[0-9]{1,2}$' or jsonb_typeof(x->'valores') is distinct from 'array') then return false; end if;
  if exists(select 1 from jsonb_array_elements(selecciones) x group by (x->>'indice')::int having count(*)>1) then return false; end if;
  if exists(select 1 from jsonb_array_elements(selecciones) x where (x->>'indice')::int>=jsonb_array_length(grupos)) then return false; end if;
  for sel in select value from jsonb_array_elements(selecciones) loop
    g:=grupos->((sel->>'indice')::int);
    if jsonb_array_length(sel->'valores')>0 then elegidos:=elegidos||jsonb_build_object(g->>'nombre',sel#>>'{valores,0}'); end if;
  end loop;
  precio:=coalesce((p_menu->>'precio')::numeric,0);
  for idx in 0..jsonb_array_length(grupos)-1 loop
    g:=grupos->idx;
    visible:=not (coalesce(g#>>'{mostrarSi,grupo}','')<>'' and coalesce(g#>>'{mostrarSi,valor}','')<>'')
      or coalesce(elegidos->>(g#>>'{mostrarSi,grupo}')=g#>>'{mostrarSi,valor}',false);
    select x into sel from jsonb_array_elements(selecciones) x where (x->>'indice')::int=idx;
    if not visible then if sel is not null then return false; end if; continue; end if;
    if sel is null or sel->>'grupo' is distinct from g->>'nombre' then return false; end if;
    vals:=sel->'valores'; n:=jsonb_array_length(vals);
    oblig:=coalesce(g->'obligatorio'='true'::jsonb,false) or exists(select 1 from jsonb_array_elements(coalesce(g->'opciones','[]')) x where coalesce((x->>'precio')::numeric,0)>0);
    if (oblig and n=0) or (g->>'tipo' is distinct from 'multiple' and n>1) then return false; end if;
    if n=0 then resumen:=array_append(resumen,'Sin '||lower(coalesce(g->>'nombre',''))); continue; end if;
    select coalesce(jsonb_agg(o->'n' order by ord),'[]'::jsonb) into orden_vals from jsonb_array_elements(coalesce(g->'opciones','[]')) with ordinality v(o,ord) where vals ? (o->>'n') and coalesce(o->>'agotado','false')<>'true';
    if orden_vals is distinct from vals then return false; end if;
    for op in select x from jsonb_array_elements(g->'opciones') x where vals ? (x->>'n') loop
      p:=coalesce((op->>'precio')::numeric,0);
      if p>0 then precio:=p; end if;
    end loop;
    resumen:=array_append(resumen,(select string_agg(value,', ' order by ord) from jsonb_array_elements_text(vals) with ordinality v(value,ord)));
  end loop;
  etiqueta:=coalesce(nullif(p_menu->>'titulo',''),case when p_tipo='desayuno' then 'Desayuno del día' else 'Almuerzo del día' end)||
    case when cardinality(resumen)>0 then ' ('||array_to_string(resumen,' · ')||')' else '' end||p_pack_label;
  return coalesce(p_linea->>'plato'=etiqueta and (p_linea->>'precio_unit')::numeric=precio+p_pack
    and coalesce(p_linea->'precio_por_confirmar','false')=to_jsonb(precio<=0),false);
exception when invalid_text_representation or numeric_value_out_of_range then return false;
end $$;
revoke execute on function public.ghost_validar_menu_catalogo(jsonb,jsonb,text,numeric,text) from public,anon,authenticated;

create or replace function public.ghost_verificar_catalogo_checkout()
returns trigger language plpgsql security invoker set search_path=pg_catalog,public as $$
declare l jsonb; r record; menu jsonb; tipo text; pack jsonb; pack_precio numeric; pack_label text;
begin
  if coalesce(new.cliente->>'pago','') not in ('Efectivo','Transferencia') or
     coalesce(new.cliente->>'modo','') not in ('personal','regalo') or
     coalesce(trim(new.cliente->>'nombre'),'')='' then raise exception 'Datos de pago o entrega inválidos' using errcode='22023'; end if;
  if exists(select 1 from jsonb_object_keys(new.cliente) k where k not in ('nombre','telefono','direccion','barrio','pago','notas','entrega','domicilio','ubicacion','modo','destinatario')) then
    raise exception 'Campos de cliente no permitidos' using errcode='22023';
  end if;
  if new.cliente->>'modo'='regalo' and (coalesce(trim(new.cliente#>>'{destinatario,nombre}'),'')='' or coalesce(new.cliente#>>'{destinatario,telefono}','') !~ '^3[0-9]{9}$') then raise exception 'Datos del destinatario inválidos' using errcode='22023'; end if;
  for l in select value from jsonb_array_elements(new.items) loop
    if l->>'plato_id' ~ '^(almuerzo|desayuno)-[a-z0-9]+$' and not exists(select 1 from public.restaurantes rr cross join lateral jsonb_array_elements(rr.carta) s cross join lateral jsonb_array_elements(s->'items') i where rr.id=l->>'restaurante_id' and i->>'id'=l->>'plato_id') then
      tipo:=split_part(l->>'plato_id','-',1);
      select nombre,carta,almuerzo,desayuno into r from public.restaurantes where id=l->>'restaurante_id';
      if not found or l->>'restaurante' is distinct from r.nombre then raise exception 'Establecimiento no disponible' using errcode='22023'; end if;
      menu:=case when tipo='almuerzo' then r.almuerzo else r.desayuno end;
      pack_precio:=0; pack_label:='';
      if l?'empaque' and l->'empaque'<>'null'::jsonb then
        select i into pack from jsonb_array_elements(r.carta) s cross join lateral jsonb_array_elements(s->'items') i where i->>'id'=l#>>'{empaque,id}' limit 1;
        if pack is null then raise exception 'Empaque no disponible' using errcode='22023'; end if;
        pack_precio:=(pack->>'p')::numeric; pack_label:=' + Empaque: '||(pack->>'n');
      end if;
      if public.ghost_validar_menu_catalogo(menu,l,tipo,pack_precio,pack_label) is distinct from true then raise exception 'Menú actualizado. Vuelve a seleccionar tus opciones.' using errcode='22023'; end if;
    elsif public.ghost_validar_linea_catalogo(l) is distinct from true then
      raise exception 'El producto, opciones o precio cambió. Actualiza la carta.' using errcode='22023';
    end if;
  end loop;
  return new;
end $$;
revoke execute on function public.ghost_verificar_catalogo_checkout() from public,anon,authenticated;
drop trigger if exists ghost_verificar_catalogo_checkout on public.pedidos;
create trigger ghost_verificar_catalogo_checkout before insert on public.pedidos for each row execute function public.ghost_verificar_catalogo_checkout();
notify pgrst,'reload schema';