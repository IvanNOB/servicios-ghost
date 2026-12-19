  // Líneas del carrito listas para guardar (precio del momento, congelado).
  function lineasDelCarrito(atemporal) {
    var items = [];
    groupedCart().forEach(function (g) {
      g.items.forEach(function (x) {
        items.push({
          restaurante_id: g.rest.id,
          restaurante: g.rest.nombre,
          plato_id: x.item.id,
          menu_selecciones: x.item._almuerzo ? x.item._seleccionesMenu : undefined,
          plato: x.item.n+(x.empaque?" + "+x.empaque.n:""),
          precio_unit: x.item.p+(x.empaque?.precio||0),
          precio_por_confirmar: !(x.item.p>0),
          empaque: x.empaque?{id:x.empaque.id,nombre:x.empaque.n.replace(/^Empaque: /,""),precio_unit:x.empaque.precio,cantidad:x.qty}:undefined,
          cantidad: x.qty,
          subtotal: (x.item.p+(x.empaque?.precio||0)) * x.qty,
          nota: notaDe(cartKey(g.rest.id, x.item.id), atemporal) || undefined,
          tarjeta: atemporal ? undefined : (function (l) { return l.length ? l : undefined; })(tarjetasDe(cartKey(g.rest.id, x.item.id))),
        });
      });
    });
    return items;
  }

  // Guarda en el teléfono: datos del cliente, último pedido y su código.
  function recordarPedido(datos, codigo, atemporal) {
    var previo = leerLS(LS_CLIENTE, {});
    escribirLS(LS_CLIENTE, { nombre: datos.nombre, telefono: datos.telefono,
      direccion: datos.recoger || datos.modo === "regalo" ? previo.direccion || "" : datos.direccion,
      barrio: datos.recoger || datos.modo === "regalo" ? previo.barrio || "" : datos.barrio, pago: datos.pago });
    var lineas = [];
    for (var key in cart) {
      var p = parseKey(key);
      if (atemporal && p.restId !== "atemporal") continue;
      var arm = almuerzosArmados[p.itemId];
      if (arm && arm.item && arm.item._almuerzo) continue; // el almuerzo cambia cada día
      lineas.push({ restId: p.restId, itemId: p.itemId, qty: cart[key], armado: arm ? arm.item : null, empaque: p.restId === "atemporal" ? null : empaquesCart[key] || null });
    }
    if (lineas.length) escribirLS(LS_ULTIMO, { fecha: new Date().toISOString(), lineas: lineas });
    var mis = leerLS(LS_MIS_PEDIDOS, []).filter(function (x) { return x.codigo !== codigo; });
    mis.unshift({ codigo: codigo, fecha: new Date().toISOString(), total: totalPesos() });
    escribirLS(LS_MIS_PEDIDOS, mis.slice(0, 5));
  }

  function datosPedidoEnNube(datos, atemporal) {
    return {
      cliente: {
        nombre: datos.nombre, telefono: datos.telefono, direccion: datos.direccion,
        barrio: datos.barrioEntrega, pago: datos.pago, notas: datos.recoger ? ["Para recoger en el establecimiento", datos.notas].filter(Boolean).join(" · ") : datos.notas,
        entrega: datos.recoger ? "recoger" : undefined,
        domicilio: datos.domicilio, // null = se confirma por WhatsApp
        ubicacion: datos.ubicacion ? { lat: datos.ubicacion.lat, lng: datos.ubicacion.lng, precision: datos.ubicacion.acc } : undefined,
        modo: datos.modo,
        destinatario: datos.destinatario || undefined,
      },
      items: lineasDelCarrito(atemporal),
      total: totalPesos(),
    };
  }
  async function guardarPedidoEnNube(payload,codigo,huella,reintento){
    if(!window.Store?.supabaseDisponible?.())throw Object.assign(Error("No hay conexión con la tienda."),{rechazado:true});
    var timer;
    try{return await Promise.race([
      window.Store.crearPedido(Object.assign({},payload,{codigo:codigo,huella:huella,reintento:reintento})),
      new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error("La conexión tardó demasiado. Reintenta con los mismos datos; no se ha descartado el pedido anterior.")),25000);})
    ]);}finally{clearTimeout(timer);}
  }

