  function vasoDbarrioHTML(r, productos) {
    var dia = ahoraColombia().dia;
    var finDeSemana = dia === 0 || dia === 6;
    var gomas = findItem(r.id, "gd-gomas");
    var habilitado = abiertoAhora(r) && !MODO_PANEL;
    var disponibles = productos.filter(function (it) { return !it.agotado; });
    var sabores = SABORES_DBARRIO;
    var inicial = disponibles.find(function (it) { return it.id === "gd-12"; }) || disponibles[0];
    var busqueda = productos.map(function (it) { return it.n; }).concat(
      sabores.map(function (sabor) { return sabor.n; })
    ).join(" ");
    return '<div class="vaso-dbarrio vaso-dbarrio--pedido" data-vaso-dbarrio data-montando data-vaso-vista="foto" data-dish data-busqueda="' + esc(busqueda) + '">' +
      '<div class="barra-espera" role="status"><img src="assets/granizados-dbarrio/barra/vacio.webp" alt="" width="409" height="415"><span>Preparando el vaso…</span></div>' +
      '<div class="vaso-dbarrio__presentacion">' +
        '<figure class="vaso-dbarrio__foto-referencia">' +
          '<div class="vaso-dbarrio__toma">' +
            '<img src="assets/granizados-dbarrio/barra/vacio.webp" alt="Vaso de Granizados D’Barrio sobre hielo" width="840" height="840" decoding="async">' +
            '<div class="vaso-dbarrio__llenado" aria-hidden="true">' +
              '<img src="assets/granizados-dbarrio/vaso-con-hielo.webp" alt="" width="840" height="840" decoding="async">' +
              '<span class="vaso-dbarrio__tinte"></span></div>' +
            '<div class="vaso-dbarrio__caida" aria-hidden="true">' +
              '<i></i><i></i><i></i><i></i><i></i><i></i><i></i></div></div>' +
          '<figcaption><span data-vaso-vista-resumen></span><small>Vista ilustrativa</small></figcaption></figure>' +
        '<div class="vaso-dbarrio__vistas" role="group" aria-label="Vista del granizado">' +
          '<button type="button" data-vaso-ver="foto" aria-pressed="true">Vista interactiva</button>' +
          '<button type="button" data-vaso-ver="panorama" aria-pressed="false">Vista panorámica</button></div>' +
        '<div class="barra-panorama" role="group" aria-label="Desplazar la vista">' +
          '<button type="button" data-pan="-28" aria-label="Mover vista a la izquierda">‹</button>' +
          '<span>Arrastra para explorar</span>' +
          '<button type="button" data-pan="28" aria-label="Mover vista a la derecha">›</button></div>' +
        '<div class="vaso-dbarrio__ficha"><span data-vaso-ficha></span><strong data-vaso-nombre></strong></div>' +
      '</div>' +
      '<div class="vaso-dbarrio__controles">' +
        '<h4 class="dish__name">Arma tu <em>vaso</em></h4>' +
        '<fieldset class="vaso-dbarrio__grupo"><legend>Tamaño o presentación</legend>' +
          '<div class="vaso-dbarrio__medidas">' +
          disponibles.map(function (it) {
            var nombre = it.id === "gd-fruta" ? "Con fruta" : it.id.slice(3) + " oz";
            return '<label><input type="radio" name="tamano-dbarrio" data-vaso-tamano value="' + esc(it.id) + '"' +
              (it === inicial ? " checked" : "") + '><span><strong>' + esc(nombre) + '</strong><small>' +
              esc(money(it.p)) + '</small></span></label>';
          }).join("") + '</div></fieldset>' +
        '<fieldset class="vaso-dbarrio__grupo"><legend>Sabor</legend>' +
          (!finDeSemana ? '<p class="dish__desc">Elige tu sabor preferido. Entre semana el local confirma cuáles tres preparó hoy.</p>' : '') +
          '<div class="vaso-dbarrio__sabores" data-vaso-sabores>' +
          sabores.map(function (sabor) {
            return '<button type="button" aria-pressed="false" data-vaso-confirmar="' + (finDeSemana ? "no" : "si") + '" data-vaso-sabor="' + esc(sabor.n) +
              '" style="--sabor-a:' + esc(sabor.color) + ';--sabor-b:' + esc(sabor.color2 || sabor.color) +
              '"><span aria-hidden="true"></span><strong>' + esc(sabor.n) + '</strong></button>';
          }).join("") + '</div></fieldset>' +
        '<fieldset class="vaso-dbarrio__grupo"><legend>Extras</legend><div class="vaso-dbarrio__extras">' +
          (gomas && !gomas.agotado ? '<label class="vaso-dbarrio__extra"><input type="checkbox" data-vaso-gomas>' +
            '<span><strong>Gomitas</strong><small>Porción surtida</small></span><b>+' + esc(money(gomas.p)) + '</b></label>' : "") +
          (r.promo?.empaques?.activo === false ? '' : '<label class="vaso-dbarrio__extra"><input type="checkbox" data-vaso-empaque checked>' +
            '<span><strong>Para llevar</strong><small>Tapa y bolsa</small></span><b data-vaso-empaque-precio></b></label>') +
        '</div></fieldset>' +
        '<div class="vaso-dbarrio__compra"><div><span>Total del vaso</span><output data-vaso-total aria-live="polite"></output></div>' +
          '<button type="button" class="add-btn vaso-dbarrio__listo" data-vaso-listo' +
            (habilitado ? "" : ' data-vaso-cerrado') + ' disabled>' +
            (habilitado ? "Elige un sabor" : "Pedidos no disponibles") + '</button></div>' +
        '<p data-vaso-estado role="status"></p></div>' +
      '<div class="barra-agregado" data-vaso-agregado hidden>' +
        '<strong data-vaso-confirmacion tabindex="-1"></strong>' +
        '<p data-vaso-agregado-detalle></p>' +
        '<div class="barra-agregado__acciones">' +
          '<button type="button" data-vaso-otro>Armar otro granizado</button>' +
          '<button type="button" data-vaso-ver-pedido>Ver mi pedido</button>' +
          '<button type="button" data-vaso-igual>Agregar otro igual</button>' +
        '</div></div></div>';
  }

  function cambiarVistaVasoDbarrio(box, vista) {
    box.dataset.vasoVista = vista;
    box.querySelectorAll("[data-vaso-ver]").forEach(function (boton) {
      boton.setAttribute("aria-pressed", String(boton.dataset.vasoVer === vista));
    });
  }

  function actualizarVasoDbarrio(box) {
    var tamano = (box.querySelector("[data-vaso-tamano]:checked") || {}).value || "";
    var marcado = box.querySelector('[data-vaso-sabor][aria-pressed="true"]');
    var sabor = marcado && SABORES_DBARRIO.find(function (s) { return s.n === marcado.dataset.vasoSabor; });
    var gomas = box.querySelector("[data-vaso-gomas]:checked");
    var it = findItem("granizados-dbarrio", tamano);
    var porcion = gomas && findItem("granizados-dbarrio", "gd-gomas");
    var empaque = box.querySelector("[data-vaso-empaque]")?.checked;
    var boton = box.querySelector("[data-vaso-listo]");
    box.dataset.vasoMedida = tamano.slice(3);
    box.classList.toggle("vaso-dbarrio--lleno", !!(it && marcado));
    box.classList.toggle("vaso-dbarrio--gomas", !!(it && porcion));
    box.classList.remove("vaso-dbarrio--sellado");
    box.style.setProperty("--granizado-a", sabor ? sabor.color : "#78d5ee");
    box.style.setProperty("--granizado-b", sabor ? sabor.color2 || sabor.color : "#78d5ee");
    var elegido = marcado ? marcado.dataset.vasoSabor : "";
    var repetirLlenado = box.dataset.vasoFotoSabor && box.dataset.vasoFotoSabor !== elegido;
    box.dataset.vasoFotoSabor = elegido;
    box.dataset.vasoFotoColor = sabor && !sabor.color2 ? "tinte" : "original";
    box.querySelector("[data-vaso-vista-resumen]").textContent = elegido
      ? elegido + (porcion ? " + gomitas" : "") : "Vaso escarchado";
    var llenado = box.querySelector(".vaso-dbarrio__llenado");
    if (repetirLlenado && elegido && llenado.animate && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      llenado.getAnimations().forEach(function (animacion) { animacion.cancel(); });
      llenado.animate([{ clipPath: "inset(46% 0 0)" }, { clipPath: "inset(0)" }],
        { duration: 800, easing: "cubic-bezier(.22,.72,.15,1)" });
    }
    var empaquePrecio = it ? Number(it.opciones.find(g => g.nombre === "Empaque")?.opciones[1]?.precio) || 0 : 0;
    var total = it ? it.p + (empaque ? empaquePrecio : 0) + (porcion ? porcion.p : 0) : 0;
    if (box.querySelector("[data-vaso-empaque-precio]")) box.querySelector("[data-vaso-empaque-precio]").textContent = empaquePrecio ? "+" + money(empaquePrecio) : "";
    box.querySelector("[data-vaso-total]").textContent = it ? money(total) : "—";
    box.querySelector("[data-vaso-ficha]").textContent = !it ? "" : tamano === "gd-fruta" ? "Con fruta" : tamano.slice(3) + " oz";
    box.querySelector("[data-vaso-nombre]").textContent = marcado ? marcado.dataset.vasoSabor : "Elige un sabor";
    if (boton.hasAttribute("data-vaso-cerrado")) return;
    boton.disabled = !it || !marcado;
    boton.textContent = !it ? "Elige un vaso" : !marcado ? "Elige un sabor" : "Agregar al pedido";
    box.querySelector("[data-vaso-estado]").textContent = "";
  }

  function terminarVasoDbarrio(box) {
    var r = findRest("granizados-dbarrio");
    var it = findItem(r.id, (box.querySelector("[data-vaso-tamano]:checked") || {}).value);
    var sabor = box.querySelector('[data-vaso-sabor][aria-pressed="true"]');
    var boton = box.querySelector("[data-vaso-listo]");
    if (!it || it.agotado || !sabor || boton.disabled || MODO_PANEL || !abiertoAhora(r)) return;
    var empaque = box.querySelector("[data-vaso-empaque]")?.checked;
    var porcion = box.querySelector("[data-vaso-gomas]:checked") && findItem(r.id, "gd-gomas");
    var elecciones = it.opciones.map(function (g) {
      return g.nombre === "Sabor" ? sabor.dataset.vasoSabor + (sabor.dataset.vasoConfirmar === "si" ? " (por confirmar)" : "") : g.opciones[empaque ? 1 : 0].n;
    });
    var mezcla = porcion && box.dataset.surtido ? box.dataset.surtido.split("|") : [];
    var combo = armarCombo(r, it, elecciones, [], mezcla);
    if (!combo || (porcion && porcion.agotado)) return;
    almuerzosArmados[combo.id] = { restId: r.id, item: combo };
    setQty(r.id, combo.id, getQty(r.id, combo.id) + 1);
    if (porcion && !mezcla.length) setQty(r.id, porcion.id, getQty(r.id, porcion.id) + 1);
    refreshCart();
    if (porcion) repintarPlato(r.id, porcion.id);

    var confirmacion = box.querySelector("[data-vaso-agregado]");
    var cantidad = getQty(r.id, combo.id);
    var mensaje = confirmacion.querySelector("[data-vaso-confirmacion]");
    mensaje.textContent = cantidad === 1 ? "Granizado agregado" : cantidad + " granizados iguales en tu pedido";
    confirmacion.querySelector("[data-vaso-agregado-detalle]").textContent = combo.n;
    box.classList.add("vaso-dbarrio--sellado");
    box.dispatchEvent(new Event("vaso-agregado"));
    confirmacion.hidden = false;
    box.querySelector(".vaso-dbarrio__controles").hidden = true;
    var pasos = box.querySelector(".barra-pasos");
    if (pasos) pasos.hidden = true;
    mensaje.focus({preventScroll:true});
    confirmacion.scrollIntoView({block:"nearest"});
  }

  function prepararOtroVaso(box) {
    var gomas = box.querySelector("[data-vaso-gomas]");
    if (gomas) gomas.checked = false;
    box.querySelectorAll("[data-vaso-sabor]").forEach(function (sabor) {
      sabor.setAttribute("aria-pressed", "false");
    });
    box.querySelector("[data-vaso-agregado]").hidden = true;
    box.querySelector(".vaso-dbarrio__controles").hidden = false;
    var pasos = box.querySelector(".barra-pasos");
    if (pasos) pasos.hidden = false;
    cambiarVistaVasoDbarrio(box, "foto");
    actualizarVasoDbarrio(box);
    box.dispatchEvent(new Event("vaso-reiniciar"));
    if (pasos) pasos.querySelector("button").focus();
  }

