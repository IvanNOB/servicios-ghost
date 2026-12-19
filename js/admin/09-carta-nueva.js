  /* ------------- Carta nueva en el código (data.js) vs. la guardada ------------- */
  // La tienda muestra la copia de Supabase. Si en data.js hay una carta
  // distinta para el mismo restaurante, ofrecemos pasarla a Supabase.
  function huellaCarta(carta) {
    return JSON.stringify((carta || []).map(function (s) {
      return [s.sec, (s.items || []).map(function (it) {
        return [it.id, it.n, it.d || "", Number(it.p) || 0, JSON.stringify((it.opciones || []).map(function (g) {
          return [g.nombre, (g.opciones || []).map(function (o) { return [o.n, Number(o.precio) || 0]; })];
        }))];
      })];
    }));
  }
  function cartaDelCodigo(id) {
    var base = typeof RESTAURANTES !== "undefined" ? RESTAURANTES : [];
    for (var i = 0; i < base.length; i++) if (base[i].id === id) return base[i];
    return null;
  }
  function cartaNueva(r) {
    if (!r || !r._nube) return false;
    var c = cartaDelCodigo(r.id);
    if (c && c.cartaPropia) return false;  // el negocio maneja su carta: nunca se reemplaza
    return !!c && huellaCarta(c.carta) !== huellaCarta(r.carta);
  }

  // Qué cambia entre la carta guardada (panel) y la del código (lo que pegaste en el chat).
  function diferenciasCarta(guardada, codigo) {
    function mapa(carta) {
      var m = {};
      (carta || []).forEach(function (s) { (s.items || []).forEach(function (it) { m[it.id] = it; }); });
      return m;
    }
    var a = mapa(guardada), b = mapa(codigo), d = { nuevos: [], quitados: [], precios: [], textos: 0 };
    Object.keys(b).forEach(function (k) {
      if (!a[k]) { d.nuevos.push(b[k].n); return; }
      if ((Number(a[k].p) || 0) !== (Number(b[k].p) || 0)) d.precios.push({ n: b[k].n, de: Number(a[k].p) || 0, a: Number(b[k].p) || 0 });
      else if (a[k].n !== b[k].n || (a[k].d || "") !== (b[k].d || "")) d.textos++;
    });
    Object.keys(a).forEach(function (k) { if (!b[k]) d.quitados.push(a[k].n); });
    return d;
  }
  function lista(arr, n) { return arr.slice(0, n).join(", ") + (arr.length > n ? " y " + (arr.length - n) + " más" : ""); }

  async function sincronizarCarta(id, boton) {
    var r = restaurantes.filter(function (x) { return x.id === id; })[0];
    var c = cartaDelCodigo(id);
    if (!r || !c || c.cartaPropia) return;
    var nPlatos = c.carta.reduce(function (n, s) { return n + (s.items || []).length; }, 0);
    var df = diferenciasCarta(r.carta, c.carta);
    var bajanACero = df.precios.filter(function (x) { return x.de > 0 && x.a === 0; });
    var lineas = ["Carta de " + r.nombre.toUpperCase() + " (solo este restaurante).", ""];
    if (df.nuevos.length) lineas.push("➕ Se agregan " + df.nuevos.length + ": " + lista(df.nuevos, 4));
    if (df.precios.length) lineas.push("💲 Cambian " + df.precios.length + " precios: " + lista(df.precios.map(function (x) {
      return x.n + " " + (x.de ? money(x.de) : "$0") + " → " + (x.a ? money(x.a) : "$0"); }), 4));
    if (df.textos) lineas.push("✏️ Cambian nombres o descripciones de " + df.textos + " productos");
    if (df.quitados.length) lineas.push("➖ Se QUITAN " + df.quitados.length + ": " + lista(df.quitados, 4));
    if (!df.nuevos.length && !df.precios.length && !df.textos && !df.quitados.length) lineas.push("Solo cambian secciones u opciones.");
    lineas.push("");
    if (df.quitados.length || bajanACero.length) {
      lineas.push("⚠️ OJO: la copia del panel tiene productos o precios que la carta nueva no tiene. " +
        "Si los agregaste o corregiste tú desde el panel, se perderán. En ese caso toca Cancelar.");
      lineas.push("");
    }
    lineas.push("Se conservan: fotos, agotados, mensajes, adiciones, horario, portada, menús del día y si está abierto.");
    lineas.push("¿Usar la carta nueva?");
    if (!confirm(lineas.join("\n"))) return;
    if (df.quitados.length && !confirm("⚠️ Segunda confirmación: se van a BORRAR " + df.quitados.length +
      " productos de " + r.nombre + " (" + lista(df.quitados, 3) + ").\n\nSi el negocio los subió desde su panel, se pierden. ¿Seguro?")) return;
    // Fotos y agotados de la copia actual, por id de plato.
    var previos = {};
    (r.carta || []).forEach(function (s) { (s.items || []).forEach(function (it) { previos[it.id] = it; }); });
    var nueva = JSON.parse(JSON.stringify(c.carta));
    nueva.forEach(function (s) {
      (s.items || []).forEach(function (it) {
        var p = previos[it.id];
        if (p && p.foto && !it.foto) it.foto = p.foto;
        if (p && p.agotado) it.agotado = true;
        if (p && p.oculto) it.oculto = true;
        if (p && p.msg && !it.msg) it.msg = p.msg;
        if (p && p.ded && !it.ded) it.ded = p.ded;
      });
    });
    conservarAdiciones(r.carta, nueva);
    var copia = JSON.parse(JSON.stringify(r));
    copia.carta = nueva;
    copia.nombre = c.nombre; copia.cat = c.cat; copia.tiempo = c.tiempo; copia.desc = c.desc;
    if (!copia.color) copia.color = c.color;
    delete copia._nube;
    var texto = boton.textContent;
    boton.disabled = true;
    boton.innerHTML = '<span class="spinner"></span>Actualizando…';
    try {
      await window.Store.guardar(copia);
      toast("Carta de " + c.nombre + " actualizada ✓ (" + nPlatos + " productos)");
      await recargarLista();
    } catch (ex) {
      toast(mensajeErrorGuardar(ex), true);
      boton.disabled = false;
      boton.textContent = texto;
    }
  }

  // Al reemplazar una carta, cada sección conserva sus adiciones (por nombre),
  // salvo que la carta nueva ya traiga las suyas.
  function conservarAdiciones(vieja, nueva) {
    var porNombre = {};
    (vieja || []).forEach(function (s) { if (s.adiciones && s.adiciones.length) porNombre[slug(s.sec || "")] = s.adiciones; });
    (nueva || []).forEach(function (s) {
      var prev = porNombre[slug(s.sec || "")];
      if (prev && !(s.adiciones && s.adiciones.length)) s.adiciones = JSON.parse(JSON.stringify(prev));
    });
  }

  function contarConFoto(r) {
    var n = 0;
    (r.carta || []).forEach(function (s) { (s.items || []).forEach(function (it) { if (it.foto) n++; }); });
    return n;
  }

