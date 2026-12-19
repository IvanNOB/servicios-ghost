  /* ---------------- Operación: horarios, entregas e informes ---------------- */
  var MINUTOS_SIN_RESPUESTA = 10; // igual que en la tienda (js/app/14-confirmacion.js)

  // Pedido recibido hace rato y que nadie ha movido: hay que llamar al negocio.
  function pedidoSinRespuesta(p) {
    if (p.estado !== "recibido") return false;
    var minutos = (Date.now() - Date.parse(p.creado_en)) / 60000;
    return minutos >= MINUTOS_SIN_RESPUESTA && minutos < 1440;
  }

  /* ---- Marcar varios pedidos como entregados ---- */
  async function entregarSeleccionados(boton) {
    var lista = pedidos.filter(function (p) {
      return pedSel[p.id] && p.estado !== "entregado" && p.estado !== "cancelado";
    });
    if (!lista.length) { toast("Selecciona pedidos que no estén entregados ni cancelados", true); return; }
    if (!confirm("¿Marcar " + lista.length + (lista.length === 1 ? " pedido" : " pedidos") + " como ENTREGADO?\n\n" +
      "Hazlo solo si de verdad se entregaron: entran a Ventas y a los informes de los negocios.")) return;
    boton.disabled = true;
    var listos = 0, fallos = 0;
    for (var i = 0; i < lista.length; i += 5) {
      var res = await Promise.allSettled(lista.slice(i, i + 5).map(function (p) {
        return window.Store.actualizarEstadoPedido(p.id, "entregado").then(function (fila) {
          if (!fila) throw new Error("sin permiso");
          delete pedSel[p.id];
        });
      }));
      res.forEach(function (r) { if (r.status === "fulfilled") listos++; else fallos++; });
      boton.textContent = "Guardando " + (listos + fallos) + " de " + lista.length + "…";
    }
    boton.disabled = false;
    boton.textContent = "Marcar entregados";
    toast(listos + " entregados ✓" + (fallos ? " · " + fallos + " no se pudieron guardar" : ""), fallos > 0);
    if (!fallos) pedEligiendo = false; // terminó el lote: se cierra la selección
    await recargarPedidos();
  }

  /* ---- Horarios de todos los locales en una sola pantalla ---- */
  function tieneHorarioAdm(r) {
    return !!r.horario && DIAS_H.some(function (d) { return r.horario[d[0]]; });
  }
  function localesSinHorario() {
    return restaurantes.filter(function (r) { return r.visible !== false && !tieneHorarioAdm(r); });
  }
  function enlaceWaLocal(r, texto) {
    var num = window.Store.normalizarWhatsapp(r.whatsapp) || "";
    return "https://wa.me/" + num + "?text=" + encodeURIComponent(texto);
  }
  function horariosRapidosHTML() {
    var faltan = localesSinHorario();
    if (!faltan.length) return '<section class="aj-card op-horarios"><h3>Horarios</h3><p class="muted">Todos los negocios publicados tienen horario. Para cambiar uno, ábrelo en Vitrina y toca Editar.</p></section>';
    return '<section class="aj-card op-horarios"><h3>Negocios sin horario (' + faltan.length + ")</h3>" +
      '<p class="muted">Mientras no tengan horario, la tienda dice “Horario por confirmar”. Marca los días y las horas que te confirme cada negocio.</p>' +
      faltan.map(function (r) {
        var pregunta = "Hola " + r.nombre + ", somos Servicios Ghost 👻. Para mostrar bien tu negocio en la página, ¿qué días abres y a qué hora abres y cierras?";
        return '<details class="op-local"><summary>' + esc(r.nombre) + '</summary><form class="op-horario" data-op-horario="' + esc(r.id) + '">' +
          '<div class="op-dias">' + DIAS_H.map(function (d) {
            return '<label><input type="checkbox" name="dia" value="' + d[0] + '" checked> ' + d[1].slice(0, 3) + "</label>";
          }).join("") + "</div>" +
          '<div class="op-horas"><label>Abre <input class="field__input" type="time" name="abre" required></label>' +
          '<label>Cierra <input class="field__input" type="time" name="cierra" required></label>' +
          '<button type="submit" class="btn-primary">Guardar</button>' +
          '<a class="btn-copy" href="' + esc(enlaceWaLocal(r, pregunta)) + '" target="_blank" rel="noopener">Preguntar por WhatsApp</a></div></form></details>';
      }).join("") + "</section>";
  }
  function pintarHorariosRapidos() {
    var cont = $("#contHorarios");
    if (cont) cont.innerHTML = esAliado() ? "" : horariosRapidosHTML();
  }
  async function guardarHorarioRapido(form) {
    var r = restPorId(form.getAttribute("data-op-horario"));
    var datos = new FormData(form), dias = datos.getAll("dia"), abre = datos.get("abre"), cierra = datos.get("cierra");
    if (!r || !dias.length || !abre || !cierra) { toast("Marca al menos un día y las dos horas", true); return; }
    if (abre === cierra) { toast("La hora de abrir y la de cerrar no pueden ser iguales", true); return; }
    var horario = {};
    DIAS_H.forEach(function (d) { horario[d[0]] = dias.includes(d[0]) ? { abre: abre, cierra: cierra } : null; });
    var boton = form.querySelector("[type=submit]");
    boton.disabled = true;
    try {
      await window.Store.guardarHorario(r.id, horario);
      r.horario = horario;
      toast("Horario de " + r.nombre + " guardado ✓");
      // Se quita solo esta fila: las demás pueden tener horas a medio escribir.
      (form.closest(".op-local") || form).remove();
      if (!localesSinHorario().length) pintarHorariosRapidos();
    } catch (ex) {
      boton.disabled = false;
      toast("No se pudo guardar: " + (ex && ex.message ? ex.message : "error"), true);
    }
  }

  /* ---- Informe mensual para cada negocio ---- */
  function mesesInforme() {
    var hoy = hoyISO(), a = Number(hoy.slice(0, 4)), m = Number(hoy.slice(5, 7)), out = [];
    for (var i = 0; i < 6; i++) {
      out.push(a + "-" + String(m).padStart(2, "0"));
      if (--m === 0) { m = 12; a--; }
    }
    return out;
  }
  function nombreMes(mes) {
    return new Date(mes + "-15T12:00:00Z").toLocaleDateString("es-CO", { month: "long", year: "numeric", timeZone: "UTC" });
  }
  function calcularInforme(lista, mes) {
    var porLocal = {};
    lista.forEach(function (p) {
      if (p.estado === "cancelado" || fechaColombia(new Date(p.creado_en)).slice(0, 7) !== mes) return;
      var vistos = {};
      (p.items || []).forEach(function (it) {
        var id = restDeItem(it);
        var L = porLocal[id] || (porLocal[id] = { id: id, nombre: it.restaurante || id, pedidos: 0, entregados: 0, ventas: 0, platos: {} });
        if (!vistos[id]) { vistos[id] = true; L.pedidos++; if (p.estado === "entregado") L.entregados++; }
        L.ventas += Number(it.subtotal) || 0;
        var plato = String(it.plato || "").replace(/\s*\(.*\)\s*$/, "");
        L.platos[plato] = (L.platos[plato] || 0) + (Number(it.cantidad) || 0);
      });
    });
    return Object.values(porLocal).sort(function (a, b) { return b.pedidos - a.pedidos; });
  }
  function textoInforme(L, mes) {
    var top = Object.entries(L.platos).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 3)
      .map(function (x) { return "• " + x[0] + " (" + x[1] + ")"; }).join("\n");
    return "Hola " + L.nombre + " 👋 Este es tu resumen de " + nombreMes(mes) + " en Servicios Ghost:\n\n" +
      "🛵 Pedidos enviados desde la página: " + L.pedidos + "\n" +
      "💰 Valor de esos pedidos: " + money(L.ventas) + " (sin domicilio)\n\n" +
      "⭐ Lo que más te pidieron:\n" + top + "\n\n¡Gracias por trabajar con nosotros!";
  }
  async function pintarInforme() {
    var cont = $("#contInforme"), mes = ($("#mesInforme") || {}).value;
    if (!cont || !mes || esAliado()) return;
    cont.innerHTML = '<p class="muted">Calculando…</p>';
    try {
      var desde = new Date(mes + "-01T00:00:00-05:00").toISOString();
      var filas = calcularInforme(await window.Store.listarPedidos("todos", desde), mes);
      if (($("#mesInforme") || {}).value !== mes) return; // cambió de mes mientras cargaba
      cont.innerHTML = !filas.length ? '<p class="muted">No hay pedidos en ' + esc(nombreMes(mes)) + ".</p>" :
        '<p class="muted">Cuenta los pedidos enviados desde la página que no se cancelaron. “Entregados” son los que se marcaron así.</p>' +
        '<div class="tabla-scroll"><table class="tabla"><thead><tr><th>Negocio</th><th>Pedidos</th><th>Entregados</th><th>Valor</th><th></th></tr></thead><tbody>' +
        filas.map(function (L) {
          return "<tr><td>" + esc(L.nombre) + "</td><td>" + L.pedidos + "</td><td>" + L.entregados + "</td><td>" + esc(money(L.ventas)) +
            '</td><td><a class="btn-copy btn-sm" href="' + esc(enlaceWaLocal(restPorId(L.id) || {}, textoInforme(L, mes))) +
            '" target="_blank" rel="noopener">Enviar</a></td></tr>';
        }).join("") + "</tbody></table></div>";
    } catch (ex) {
      cont.innerHTML = '<p class="muted">No se pudo calcular el informe. Toca otra vez el mes para reintentar.</p>';
    }
  }
  function prepararInforme() {
    var sel = $("#mesInforme");
    if (!sel || esAliado()) return;
    if (!sel.options.length) sel.innerHTML = mesesInforme().map(function (m) {
      return '<option value="' + m + '">' + esc(nombreMes(m)) + "</option>";
    }).join("");
    pintarInforme();
  }

  // Imagen que no carga: usa la de respaldo (la CSP bloquea onerror en el HTML).
  document.addEventListener("error", function (e) {
    var img = e.target;
    if (!img || !img.dataset || !img.dataset.respaldo) return;
    img.src = img.dataset.respaldo;
    img.removeAttribute("data-respaldo");
  }, true);
  document.addEventListener("submit", function (e) {
    var f = e.target;
    if (f && f.matches && f.matches("[data-op-horario]")) { e.preventDefault(); guardarHorarioRapido(f); }
  });
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-ped-entregar-sel]");
    if (b) entregarSeleccionados(b);
  });
  document.addEventListener("change", function (e) {
    if (e.target.id === "mesInforme") pintarInforme();
    var corregir = e.target.getAttribute && e.target.getAttribute("data-ped-corregir");
    if (corregir) cambiarEstadoPedido(corregir, e.target.value, true);
  });

