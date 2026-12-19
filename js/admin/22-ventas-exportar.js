  // Publica en la tienda la sección "Lo más pedido" con los datos del periodo.
  async function publicarPopulares(lista, rango) {
    var nota = $("#notaPopulares");
    if (rango === "hoy") { if (nota) nota.textContent = "Elige 7 días o más para actualizar “Lo más pedido” en la tienda."; return; }
    if (window.Store.ajustesDisponibles() === false) {
      if (nota) nota.textContent = "Ejecuta supabase/migraciones/003_mejoras.sql para mostrar estos platos en la tienda como “Lo más pedido”.";
      return;
    }
    var v = calcularVentas(lista);
    var top = Object.keys(v.porPlato).map(function (k) { return v.porPlato[k]; })
      .sort(function (a, b) { return b.unidades - a.unidades; });
    // Máximo 2 por negocio: la portada se reparte entre todos.
    top = limitarPorLocal(top, 2, function (P) { return P.rest; }).slice(0, 8)
      .map(function (P) { return { rest: P.rest, item: P.item, veces: P.unidades }; });
    if (top.length < 3) { if (nota) nota.textContent = "Con al menos 3 platos vendidos aparecerá “Lo más pedido” en la tienda."; return; }
    var antes = JSON.stringify(cacheAjustes().populares || []);
    try {
      if (antes !== JSON.stringify(top)) await window.Store.guardarAjuste("populares", top);
      if (nota) nota.textContent = "✓ Estos platos se muestran en la tienda como “Lo más pedido”.";
    } catch (ex) {
      if (nota) nota.textContent = ex.message || "No se pudo publicar en la tienda.";
    }
  }

  function descargarCsv() {
    if (!ventasPedidos.length) { toast("No hay pedidos en este periodo", true); return; }
    var cab = ["fecha", "codigo", "estado", "cliente", "telefono", "barrio", "direccion", "pago",
      "restaurante", "plato", "cantidad", "precio_unitario", "subtotal", "total_productos", "domicilio", "ubicacion", "tipo", "recibe", "telefono_recibe", "referencia"];
    function celda(x) {
      x = x == null ? "" : String(x);
      // Evita que Excel ejecute como fórmula lo que escribió un cliente (=, +, -, @).
      if (/^[=+\-@\t\r]/.test(x) && !/^-?\d+(\.\d+)?$/.test(x)) x = "'" + x;
      return /[;"\n\r]/.test(x) ? '"' + x.replace(/"/g, '""') + '"' : x;
    }
    var filas = [cab.join(";")];
    ventasPedidos.forEach(function (p) {
      var c = p.cliente || {};
      (p.items && p.items.length ? p.items : [{}]).forEach(function (it) {
        filas.push([fechaColombia(new Date(p.creado_en)) + " " + new Date(p.creado_en).toLocaleTimeString("es-CO", { timeZone: "America/Bogota", hour: "2-digit", minute: "2-digit" }),
          p.codigo, p.estado, c.nombre, c.telefono, c.barrio, c.direccion, c.pago,
          it.restaurante, it.plato, it.cantidad, it.precio_unit, it.subtotal, p.total,
          typeof c.domicilio === "number" ? c.domicilio : "",
          ubicacionValida(c.ubicacion) ? "https://maps.google.com/?q=" + c.ubicacion.lat + "," + c.ubicacion.lng : "",
          c.modo === "regalo" ? "regalo" : "personal",
          c.destinatario ? c.destinatario.nombre : "", c.destinatario ? c.destinatario.telefono : "",
          c.destinatario ? c.destinatario.referencia : ""].map(celda).join(";"));
      });
    });
    var blob = new Blob(["\ufeff" + filas.join("\n")], { type: "text/csv;charset=utf-8" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "ventas-servicios-ghost-" + fechaColombia() + ".csv";
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

