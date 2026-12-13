-- Servicios Ghost: sabores del vaso D'Barrio (carta de la semana).
-- Reemplaza la lista de sabores de ghost_validar_linea_catalogo. Es la misma
-- función de 009 con los sabores nuevos; se puede volver a ejecutar.
-- Aplicar DESPUÉS de 012 y junto con publicar el cambio de la tienda.
-- Canonical option, addition and packaging pricing; no client-supplied prices are authoritative.
create or replace function public.ghost_slug_catalogo(p_texto text)
returns text language sql immutable security invoker set search_path=pg_catalog,public
as $$select coalesce(nullif(trim(both '-' from regexp_replace(regexp_replace(normalize(lower(coalesce(p_texto,'')),NFD),U&'[\0300-\036f]','','g'),'[^a-z0-9]+','-','g')),''),'x')$$;
revoke execute on function public.ghost_slug_catalogo(text) from public,anon,authenticated;

create or replace function public.ghost_validar_linea_catalogo(p_linea jsonb)
returns boolean language plpgsql stable security invoker set search_path=pg_catalog,public as $$
declare
  r record; b jsonb; seccion jsonb; cfg jsonb; grupos jsonb; adicionales jsonb; gomas jsonb; pack jsonb;
  base_id text; producto_id text; objetivo text; nombre_base text; nombre_final text;
  precio_base numeric; precio_pack numeric:=0; precio_gomas numeric; importe numeric;
  pack_id text; etiqueta_pack text:=''; ok boolean;
begin
  producto_id:=p_linea->>'plato_id';
  if producto_id is null or length(producto_id)>1200 then return false; end if;
  select id,nombre,carta,promo into r from public.restaurantes where id=p_linea->>'restaurante_id';
  if not found then return false; end if;
  base_id:=split_part(producto_id,'--',1);
  select i,s into b,seccion from jsonb_array_elements(r.carta) s cross join lateral jsonb_array_elements(s->'items') i where i->>'id'=base_id limit 1;
  if b is null or coalesce(b->>'agotado','false')='true' or coalesce(b->>'p','') !~ '^[0-9]+$' or coalesce(p_linea->>'precio_unit','') !~ '^[0-9]+$' then return false; end if;
  precio_base:=(b->>'p')::numeric;
  importe:=(p_linea->>'precio_unit')::numeric;
  nombre_base:=b->>'n';
  if p_linea->>'restaurante' is distinct from r.nombre then return false; end if;
  cfg:=r.promo->'empaques';
  if p_linea?'empaque' and p_linea->'empaque'<>'null'::jsonb then
    pack_id:=p_linea#>>'{empaque,id}';
    select i into pack from jsonb_array_elements(r.carta) s cross join lateral jsonb_array_elements(s->'items') i where i->>'id'=pack_id limit 1;
    if pack is null or pack->'agotado'='true'::jsonb or coalesce(pack->>'p','') !~ '^[0-9]+$' or p_linea#>>'{empaque,nombre}' is distinct from pack->>'n' then return false; end if;
    precio_pack:=(pack->>'p')::numeric;
    etiqueta_pack:=' + Empaque: '||(pack->>'n');
  end if;
  grupos:=case when jsonb_typeof(b->'opciones')='array' then b->'opciones' else '[]'::jsonb end;
  if r.id='granizados-dbarrio' and base_id~'^gd-(8|12|16|fruta)$' and seccion->>'sec'='Granizados' and jsonb_array_length(grupos)=1 and grupos#>>'{0,nombre}'='Empaque' and jsonb_array_length(grupos#>'{0,opciones}')=2 then
    grupos:=grupos||jsonb_build_array(jsonb_build_object('nombre','Sabor','opciones',(
      select jsonb_agg(jsonb_build_object('n',n)) from (
      select unnest(array['Sabor por confirmar','Ahy Mango – Tequila','Terros de Barrio – Vodka','Beso Negro','Frutos Rojos – Tequila','Smirnoff de Lulo','Cremoso – Ron Viejo de Caldas','Flow de Barrio – Aguardiente Amarillo','Fresa Maracuyá sin licor','Mango Biche sin licor','Mora Azul sin licor','Ahy Mango – Tequila (por confirmar)','Terros de Barrio – Vodka (por confirmar)','Beso Negro (por confirmar)','Frutos Rojos – Tequila (por confirmar)','Smirnoff de Lulo (por confirmar)','Cremoso – Ron Viejo de Caldas (por confirmar)','Flow de Barrio – Aguardiente Amarillo (por confirmar)','Fresa Maracuyá sin licor (por confirmar)','Mango Biche sin licor (por confirmar)','Mora Azul sin licor (por confirmar)']) n) sabores)));
  end if;
  if producto_id=base_id then
    return jsonb_array_length(grupos)=0 and importe=precio_base+precio_pack and
      p_linea->>'plato'=nombre_base||etiqueta_pack and
      coalesce(p_linea->'precio_por_confirmar','false'::jsonb)=to_jsonb(precio_base<=0);
  end if;
  if jsonb_array_length(grupos)>12 then return false; end if;
  objetivo:=substring(producto_id from length(base_id)+3);
  if objetivo is null or objetivo='' then return false; end if;
  adicionales:=case when jsonb_typeof(seccion->'adiciones')='array' then seccion->'adiciones' else '[]'::jsonb end;
  if r.id='atemporal' and cfg->'activo'='true'::jsonb and not coalesce(cfg->'ids' ? base_id,false)
   and (coalesce(cfg->'porProducto' ? base_id,false) or jsonb_typeof(cfg->'productos') is distinct from 'array' or coalesce(cfg->'productos' ? base_id,false)) then
    adicionales:=adicionales||coalesce((select jsonb_agg(jsonb_build_object('n','Empaque: '||(i->>'n'),'precio',i->'p','es_empaque',true) order by s_ord,i_ord)
      from jsonb_array_elements(r.carta) with ordinality ss(s,s_ord)
      cross join lateral jsonb_array_elements(s->'items') with ordinality ii(i,i_ord)
      where coalesce(cfg->'ids' ? (i->>'id'),false) and
      (not coalesce(cfg->'porProducto' ? base_id,false) or coalesce((cfg->'porProducto'->base_id) ? (i->>'id'),false))
      and coalesce(i->>'agotado','false')<>'true' and i->>'p' ~ '^[0-9]+$'),'[]'::jsonb);
  end if;
  if jsonb_array_length(adicionales)>100 then return false; end if;
  if r.id='granizados-dbarrio' then
    select i into gomas from jsonb_array_elements(r.carta) s cross join lateral jsonb_array_elements(s->'items') i where i->>'id'='gd-gomas' limit 1;
    if gomas is not null and coalesce(gomas->>'agotado','false')<>'true' and gomas->>'p' ~ '^[0-9]+$' then precio_gomas:=(gomas->>'p')::numeric; end if;
  end if;
  with recursive
  elecciones(pos, nombres, extra) as (
    select 0, array[]::text[], 0::numeric
    union all
    select e.pos+1, case when op.n is null then e.nombres else array_append(e.nombres,op.n) end,
      e.extra+op.precio
    from elecciones e
    cross join lateral (
      select o->>'n' n,case when coalesce(o->>'precio','') ~ '^[0-9]+$' then (o->>'precio')::numeric else 0::numeric end precio
      from jsonb_array_elements(case when jsonb_typeof(grupos->e.pos->'opciones')='array' then grupos->e.pos->'opciones' else '[]'::jsonb end) o
      where coalesce(o->>'agotado','false')<>'true' and coalesce(o->>'n','')<>''
      union all select null::text,0::numeric where r.id='granizados-dbarrio' and grupos->e.pos->>'nombre'='Sabor'
    ) op
    where e.pos<jsonb_array_length(grupos)
      and (op.n is null or public.ghost_slug_catalogo(array_to_string(array_append(e.nombres,op.n),', '))=objetivo
        or starts_with(objetivo,public.ghost_slug_catalogo(array_to_string(array_append(e.nombres,op.n),', '))||'-'))
  ),
  extras(nombres, adiciones, extra, ult, empaque_usado) as (
    select nombres,array[]::text[],extra,0::bigint,false from elecciones where pos=jsonb_array_length(grupos)
    union all
    select ex.nombres,array_append(ex.adiciones,a->>'n'),
      ex.extra+case when coalesce(a->>'precio','')~'^[0-9]+$' then (a->>'precio')::numeric else 0::numeric end,
      ord,ex.empaque_usado or coalesce(a->'es_empaque'='true'::jsonb,false)
    from extras ex cross join lateral jsonb_array_elements(adicionales) with ordinality ar(a,ord)
    where ord>ex.ult and coalesce(a->>'agotado','false')<>'true' and coalesce(a->>'n','')<>'' and
      not (pack_id is not null and coalesce(a->'es_empaque'='true'::jsonb,false))
      and (public.ghost_slug_catalogo(array_to_string(ex.nombres,', ')||' mas '||array_to_string(array_append(ex.adiciones,a->>'n'),' '))=objetivo
       or starts_with(objetivo,public.ghost_slug_catalogo(array_to_string(ex.nombres,', ')||' mas '||array_to_string(array_append(ex.adiciones,a->>'n'),' '))||'-'))
  ),
  mezcla as (
    select array[]::text[] nombres,0::numeric extra
    union all
    select array(select n from unnest(array['Gusanos','Ositos','Aros','Sandías']) with ordinality g(n,ord) where (m & (1<<(ord::int-1)))<>0 order by ord),precio_gomas
    from generate_series(1,15) m where precio_gomas is not null
  )
  select exists (
    select 1 from extras ex cross join mezcla me
    where public.ghost_slug_catalogo(array_to_string(ex.nombres,', ')||
      case when cardinality(ex.adiciones)>0 then ' mas '||array_to_string(ex.adiciones,' ') else '' end||
      case when cardinality(me.nombres)>0 then ' gomitas '||array_to_string(me.nombres,' ') else '' end)=objetivo
    and importe=precio_base+ex.extra+me.extra+precio_pack
    and p_linea->>'plato'=nombre_base||
      case when cardinality(ex.nombres)>0 then ' ('||array_to_string(ex.nombres,', ')||')' else '' end||
      case when cardinality(ex.adiciones)>0 then ' + '||array_to_string(ex.adiciones,' + ') else '' end||
      case when cardinality(me.nombres)>0 then ' + porción de gomitas ('||array_to_string(me.nombres,', ')||', según disponibilidad)' else '' end||etiqueta_pack
    and coalesce(p_linea->'precio_por_confirmar','false'::jsonb)=to_jsonb(precio_base+ex.extra+me.extra<=0)
  ) into ok;
  return coalesce(ok,false);
end $$;
revoke execute on function public.ghost_validar_linea_catalogo(jsonb) from public,anon,authenticated;