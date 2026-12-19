  async function guardarAj(clave, valor, boton, okMsg) {
    var texto = boton.textContent;
    boton.disabled = true;
    boton.innerHTML = '<span class="spinner"></span>Guardando…';
    try {
      await window.Store.guardarAjuste(clave, valor);
      toast(okMsg);
      return true;
    } catch (ex) {
      toast(ex && ex.message ? ex.message : "No se pudo guardar", true);
      return false;
    } finally {
      boton.disabled = false;
      boton.textContent = texto;
    }
  }

  async function accionAjustes(accion, el) {
    leerAjustesDOM();
    var i = Number(el.getAttribute("data-i"));
    switch (accion) {
      case "add-barrio": ajLocal.barrios.push({ n: "", p: "" }); renderAjustes(); cargarAliados();
        var ult = document.querySelectorAll("#ajBarrios [data-b-n]"); if (ult.length) ult[ult.length - 1].focus(); return;
      case "del-barrio": ajLocal.barrios.splice(i, 1); renderAjustes(); cargarAliados(); return;
      case "add-horario":
        ajLocal.horarios = ajLocal.horarios || [];
        ajLocal.horarios.push({ desde: "", hasta: "", p: "" });
        renderAjustes(); cargarAliados();
        var hs = document.querySelectorAll("#ajHorarios [data-h-desde]");
        if (hs.length) hs[hs.length - 1].focus();
        return;
      case "del-horario":
        ajLocal.horarios = ajLocal.horarios || [];
        ajLocal.horarios.splice(i, 1);
        renderAjustes(); cargarAliados();
        return;
      case "pegar-barrios": {
        var txt = ($("#ajPegarBarrios") || {}).value || "";
        var n = 0;
        txt.split(/\r?\n/).forEach(function (l) {
          var m = l.trim().match(/^(.*?)[\s:\-–—|]*\$?\s*([\d.,]+\s*(?:mil|k)?)\s*$/i);
          if (m && m[1].trim()) { ajLocal.barrios.push({ n: m[1].trim(), p: window.Importar ? window.Importar.precio(m[2]) : Number(m[2].replace(/\D/g, "")) }); n++; }
          else if (l.trim()) { ajLocal.barrios.push({ n: l.trim(), p: 0 }); n++; }
        });
        renderAjustes(); cargarAliados();
        toast(n ? n + " barrios agregados. Revisa y pulsa Guardar." : "No encontré barrios en el texto", !n);
        return;
      }
      case "guardar-barrios": {
        var limpios = ajLocal.barrios.filter(function (b) { return b.n; })
          .sort(function (a, b) { return a.n.localeCompare(b.n, "es"); });
        var vistos = {}, dup = limpios.filter(function (b) { var k = b.n.toLowerCase(); if (vistos[k]) return true; vistos[k] = 1; return false; });
        if (dup.length) { toast("Hay barrios repetidos: " + dup.map(function (b) { return b.n; }).join(", "), true); return; }
        // Horarios: se exige desde y hasta; el valor puede ser 0 (domicilio gratis).
        var horas = [], incompleto = false;
        (ajLocal.horarios || []).forEach(function (h) {
          var desde = String(h.desde || "").trim(), hasta = String(h.hasta || "").trim();
          if (!desde && !hasta && !Number(h.p)) return; // fila vacía: se ignora
          if (!desde || !hasta) { incompleto = true; return; }
          horas.push({ desde: desde, hasta: hasta, p: Math.max(0, Number(h.p) || 0) });
        });
        if (incompleto) { toast("Cada horario necesita la hora de inicio y la de fin", true); return; }
        horas.sort(function (a, b) { return a.desde.localeCompare(b.desde); });
        ajLocal.barrios = limpios;
        ajLocal.horarios = horas;
        await guardarAj("domicilios", { barrios: limpios, horarios: horas }, el,
          limpios.length || horas.length
            ? "Domicilios guardados ✓" + (limpios.length ? " (" + limpios.length + " barrios)" : "") +
              (horas.length ? " · " + horas.length + (horas.length === 1 ? " horario" : " horarios") : "")
            : "Listo: el domicilio se confirmará por WhatsApp");
        renderAjustes(); cargarAliados();
        return;
      }
      case "add-promo": ajLocal.promos.push({ emoji: "", titulo: "", texto: "", rest: "", activo: true }); renderAjustes(); cargarAliados(); return;
      case "del-promo": ajLocal.promos.splice(i, 1); renderAjustes(); cargarAliados(); return;
      case "guardar-promos": {
        var promos = ajLocal.promos.filter(function (p) { return p.titulo || p.texto; });
        await guardarAj("promos", promos, el, "Promociones guardadas ✓");
        return;
      }
      case "portada-original": return cambiarPortadaEnlace("assets/og.jpg", "Se volvió a la portada original ✓");
      case "guardar-comision": {
        if (ajLocal.comision < 0 || ajLocal.comision > 100) { toast("La comisión debe estar entre 0 y 100", true); return; }
        await guardarAj("comision", ajLocal.comision, el, "Comisión guardada ✓");
        return;
      }
      case "asignar": return asignarAliadoUI(el);
      case "quitar": return quitarAliadoUI(el.getAttribute("data-email"));
    }
  }

  async function cargarAliados() {
    var cont = $("#ajAliados");
    if (!cont) return;
    try {
      var lista = await window.Store.listarAliados();
      if (!lista.length) { cont.innerHTML = '<p class="muted">Aún no hay aliados con acceso.</p>'; return; }
      cont.innerHTML = lista.map(function (x) {
        var r = restaurantes.filter(function (y) { return y.id === x.restaurante_id; })[0];
        return '<div class="aj-aliado"><span><strong>' + esc(x.email) + "</strong> → " + esc(r ? r.nombre : x.restaurante_id) + "</span>" +
          '<button type="button" class="btn-danger btn-sm" data-aj="quitar" data-email="' + esc(x.email) + '">Quitar acceso</button></div>';
      }).join("");
    } catch (ex) {
      cont.innerHTML = '<p class="aviso-sql aviso-sql--inline">' + esc(ex && ex.code === "SIN_SQL"
        ? "Para crear cuentas de aliados, ejecuta supabase/migraciones/003_mejoras.sql en Supabase."
        : "No se pudieron cargar los aliados: " + (ex && ex.message ? ex.message : "error")) + "</p>";
    }
  }

  async function asignarAliadoUI(boton) {
    var email = ($("#ajAliadoEmail").value || "").trim();
    var rid = $("#ajAliadoRest").value;
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { toast("Escribe un correo válido", true); return; }
    if (!rid) { toast("Elige el restaurante del aliado", true); return; }
    var texto = boton.textContent;
    boton.disabled = true;
    boton.innerHTML = '<span class="spinner"></span>Dando acceso…';
    try {
      try {
        await window.Store.asignarAliado(email, rid);
      } catch (ex) {
        // Si el restaurante solo estaba en data.js, lo subimos a la nube y reintentamos.
        if (!/no está guardado/i.test(ex && ex.message || "")) throw ex;
        var r = restaurantes.filter(function (x) { return x.id === rid; })[0];
        if (typeof r.orden !== "number") r.orden = restaurantes.indexOf(r);
        await window.Store.guardar(r);
        await window.Store.asignarAliado(email, rid);
      }
      toast("Listo: " + email + " ya puede editar su restaurante ✓");
      $("#ajAliadoEmail").value = "";
      cargarAliados();
    } catch (ex) {
      toast(ex && ex.message ? ex.message : "No se pudo dar acceso", true);
    } finally {
      boton.disabled = false;
      boton.textContent = texto;
    }
  }

  async function quitarAliadoUI(email) {
    if (!confirm("¿Quitarle el acceso a " + email + "? Ya no podrá editar su restaurante.")) return;
    try {
      await window.Store.quitarAliado(email);
      toast("Acceso quitado");
      cargarAliados();
    } catch (ex) {
      toast(ex && ex.message ? ex.message : "No se pudo quitar", true);
    }
  }

