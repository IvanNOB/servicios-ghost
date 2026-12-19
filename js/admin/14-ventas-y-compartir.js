  /* ---- Mis ventas ---- */
  function abrirVentasAliado(id) {
    var r = restPorId(id);
    if (!r) return;
    abrirAli("📊 Mis ventas · " + r.nombre,
      '<div class="inline-actions" style="margin-bottom:12px"><select class="field__select" id="aliRango" aria-label="Periodo">' +
        '<option value="hoy">Hoy</option><option value="7">Últimos 7 días</option><option value="30" selected>Últimos 30 días</option><option value="mes">Este mes</option><option value="todo">Todo</option>' +
      "</select></div>" +
      '<div id="aliVentas"><p class="muted">Calculando…</p></div>');
    cargarVentasAliado();
  }
  async function cargarVentasAliado() {
    var cont = $("#aliVentas");
    if (!cont) return;
    var rango = ($("#aliRango") || {}).value || "30";
    cont.innerHTML = '<p class="muted">Calculando…</p>';
    try {
      var d = await window.Store.misVentas(desdeRango(rango));
      if (!$("#aliVentas")) return;
      if (!d.pedidos && !d.cancelados) {
        cont.innerHTML = '<p class="muted">Todavía no hay pedidos en este periodo. ¡Comparte tu carta para recibir los primeros! 📲</p>';
        return;
      }
      var kpis = [
        ["Ventas entregadas", money(Number(d.ventas) || 0)],
        ["Pedidos entregados", (d.entregados || 0) + " de " + (d.pedidos || 0)],
        ["En curso", String(d.en_curso || 0)],
        ["Productos vendidos", String(d.unidades || 0)],
      ];
      var dias = Object.keys(d.por_dia || {}).sort();
      cont.innerHTML =
        '<div class="kpis">' + kpis.map(function (k) {
          return '<div class="kpi"><span class="kpi__etq">' + esc(k[0]) + '</span><strong class="kpi__val">' + esc(k[1]) + "</strong></div>";
        }).join("") + "</div>" +
        (dias.length > 1 ? '<div class="ventas-card"><h3>Ventas por día</h3>' +
          barrasHTML(dias.map(function (x) { return [x.slice(8, 10) + "/" + x.slice(5, 7), Number(d.por_dia[x]) || 0]; }), money) + "</div>" : "") +
        ((d.top || []).length ? '<div class="ventas-card"><h3>🏆 Lo que más te piden</h3><ol class="top-platos">' +
          d.top.map(function (t) { return "<li><span>" + esc(t.plato) + "</span><strong>" + esc(t.unidades) + "</strong></li>"; }).join("") +
          "</ol></div>" : "") +
        '<p class="muted" style="font-size:.8rem">Las ventas cuentan solo pedidos entregados. Por privacidad, aquí no se muestran datos de los clientes.</p>';
    } catch (ex) {
      cont.innerHTML = ex && ex.code === "SIN_SQL"
        ? '<p class="aviso-sql aviso-sql--inline">Las estadísticas se activan cuando el equipo de Servicios Ghost termine de configurar el sistema.</p>'
        : '<p class="muted">No se pudieron cargar las ventas: ' + esc(ex && ex.message ? ex.message : "error") + "</p>";
    }
  }

  /* ---- Compartir mi carta (enlace + QR) ---- */
  function abrirCompartir(id) {
    var r = restPorId(id);
    if (!r) return;
    var url = enlaceTienda(id);
    var qr = "https://api.qrserver.com/v1/create-qr-code/?size=480x480&margin=16&data=" + encodeURIComponent(url);
    var wa = "https://wa.me/?text=" + encodeURIComponent("Mira la carta de " + r.nombre + " y pide a domicilio 🛵👻 " + url);
    abrirAli("📲 Compartir · " + r.nombre,
      (r.visible === false ? '<p class="aviso-sql aviso-sql--inline">Tu negocio aún no está publicado: el enlace y el QR funcionarán cuando lo publiques.</p>' : "") +
      '<div class="compartir">' +
        '<figure class="compartir__qr"><img src="' + esc(qr) + '" alt="Código QR de la carta de ' + esc(r.nombre) + '" width="220" height="220" />' +
          "<figcaption>Escanea y pide a domicilio</figcaption></figure>" +
        '<div class="compartir__acc">' +
          '<p class="muted" style="margin-top:0">Imprime el QR y ponlo en tus mesas, el mostrador o tus bolsas. Comparte el enlace en tus estados de WhatsApp, Instagram y Facebook.</p>' +
          '<input class="field__input" readonly value="' + esc(url) + '" id="aliUrl" aria-label="Enlace de tu carta" />' +
          '<div class="inline-actions">' +
            '<button type="button" class="btn-primary btn-sm" data-ali-copiar>📋 Copiar enlace</button>' +
            '<a class="btn-copy btn-sm" href="' + esc(wa) + '" target="_blank" rel="noopener">💬 Enviar por WhatsApp</a>' +
            '<a class="btn-copy btn-sm" href="' + esc(qr.replace("480x480", "1000x1000")) + '" target="_blank" rel="noopener">⬇️ QR para imprimir</a>' +
          "</div>" +
        "</div>" +
      "</div>");
  }
  function copiarEnlaceAli() {
    var inp = $("#aliUrl");
    if (!inp) return;
    function ok() { toast("Enlace copiado ✓ Pégalo donde quieras"); }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(inp.value).then(ok, function () { inp.select(); document.execCommand("copy"); ok(); });
    } else { inp.select(); document.execCommand("copy"); ok(); }
  }

  /* ---- Eventos de las herramientas ---- */
  document.addEventListener("click", function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    if (t.closest("[data-ali-close]")) { cerrarAli(); return; }
    var x;
    if ((x = t.closest("[data-ali-abrir]"))) { alternarAbierto(x.getAttribute("data-ali-abrir"), x); return; }
    if ((x = t.closest("[data-ali-disp]"))) { abrirDisponibilidad(x.getAttribute("data-ali-disp")); return; }
    if ((x = t.closest("[data-ali-estado]"))) { abrirEstado(x.getAttribute("data-ali-estado")); return; }
    if ((x = t.closest("[data-estado-publicar],[data-estado-quitar]"))) { guardarEstado(x, x.hasAttribute("data-estado-quitar")); return; }
    if ((x = t.closest("[data-ali-promo]"))) { abrirPromo(x.getAttribute("data-ali-promo")); return; }
    if ((x = t.closest("[data-ali-ventas]"))) { abrirVentasAliado(x.getAttribute("data-ali-ventas")); return; }
    if ((x = t.closest("[data-ali-compartir]"))) { abrirCompartir(x.getAttribute("data-ali-compartir")); return; }
    if (t.closest("[data-ali-copiar]")) { copiarEnlaceAli(); return; }
    if ((x = t.closest("[data-tab-ir]"))) { cambiarTab(x.getAttribute("data-tab-ir")); window.scrollTo(0, 0); return; }
    if ((x = t.closest("[data-promo-idea]"))) { $("#promoTexto").value = x.getAttribute("data-promo-idea"); pintarVistaPromo(); return; }
    if ((x = t.closest("[data-promo-guardar]"))) { guardarPromo(x.getAttribute("data-promo-guardar"), false, x); return; }
    if ((x = t.closest("[data-promo-quitar]"))) { guardarPromo(x.getAttribute("data-promo-quitar"), true, x); return; }
  });
  document.addEventListener("change", function (e) {
    var t = e.target;
    if (!t || !t.getAttribute) return;
    var k = t.getAttribute("data-disp-ag");
    if (k) {
      var it = itemDisp(k);
      if (!it) return;
      it.agotado = !t.checked;
      var fila = t.closest("[data-disp-fila]");
      fila.classList.toggle("disp-fila--agotado", it.agotado);
      fila.querySelector(".disp-tag").textContent = it.agotado ? "Agotado" : "Disponible";
      programarGuardadoDisp();
      return;
    }
    if (t.hasAttribute("data-disp-extra")) {
      var producto = itemDisp(t.dataset.dispExtra);
      var opcion = producto.opciones[t.dataset.grupo].opciones[t.dataset.opcion];
      if (!t.value || !t.validity.valid) { t.value = Number(opcion.precio) || 0; return; }
      opcion.precio = Number(t.value);
      programarGuardadoDisp();
      return;
    }
    k = t.getAttribute("data-disp-p");
    if (k) {
      var it2 = itemDisp(k);
      if (!it2) return;
      var v = Math.max(0, Math.round(Number(t.value) || 0));
      if (v === (Number(it2.p) || 0)) return;
      it2.p = v;
      programarGuardadoDisp();
      return;
    }
    if (t.id === "aliRango") cargarVentasAliado();
  });
  document.addEventListener("input", function (e) {
    var t = e.target;
    if (!t) return;
    if (t.id === "promoTexto") { pintarVistaPromo(); return; }
    if (t.id === "dispBuscar") {
      var q = t.value.trim().toLowerCase();
      elAliBody.querySelectorAll("[data-disp-sec]").forEach(function (sec) {
        var alguna = false;
        sec.querySelectorAll("[data-disp-fila]").forEach(function (f) {
          var ver = !q || f.getAttribute("data-n").indexOf(q) !== -1;
          f.hidden = !ver;
          if (ver) alguna = true;
        });
        sec.hidden = !alguna;
      });
    }
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && elAli && !elAli.hidden) cerrarAli();
  });

