  function ayudaWhatsapp(v) {
    var n = window.Store && window.Store.normalizarWhatsapp ? window.Store.normalizarWhatsapp(v) : "";
    if (n) return "✅ Los pedidos de este negocio le llegan directo a <strong>+" + esc(n.replace(/^(\d{2})(\d{3})(\d{3})(\d+)$/, "$1 $2 $3 $4")) + "</strong> por WhatsApp.";
    if (String(v || "").replace(/\D/g, "")) return "⚠️ Ese número no es válido. Escribe un celular colombiano de 10 dígitos que empiece por 3 (ej. 321 428 6626).";
    return "Si lo dejas vacío, los pedidos le llegan a Servicios Ghost y nosotros te avisamos.";
  }
  document.addEventListener("input", function (e) {
    if (e.target && e.target.id === "campoWhatsapp") {
      // Solo dígitos colombianos: máximo 12 (10 del celular + 57).
      var limpio = String(e.target.value || "").replace(/\D/g, "").slice(0, 12);
      if (limpio !== e.target.value) e.target.value = limpio;
      var a = document.getElementById("campoWhatsappAyuda");
      if (a) { a.innerHTML = ayudaWhatsapp(limpio); a.classList.remove("campo-wa__ayuda--error"); }
    }
  });

  function campo(label, key, val, tipo, ph) {
    return '<div class="field"><label class="field__label">' + esc(label) + "</label>" +
      '<input class="field__input" data-campo="' + key + '" type="' + tipo + '" value="' + esc(val || "") +
      '" placeholder="' + esc(ph || "") + '" /></div>';
  }
  function campoTextarea(label, key, val, ph) {
    return '<div class="field"><label class="field__label">' + esc(label) + "</label>" +
      '<textarea class="field__textarea" data-campo="' + key + '" placeholder="' + esc(ph || "") +
      '">' + esc(val || "") + "</textarea></div>";
  }
  function campoColor(val) {
    return '<div class="field"><label class="field__label">Color (si no hay foto)</label>' +
      '<input class="field__input" data-campo="color" type="color" value="' + esc(val || "#3b82f6") +
      '" style="height:46px; padding:4px" /></div>';
  }

  // Flechas dibujadas (los símbolos ⤒ ↑ no se ven en todos los equipos).
  var svgO = function (d) { return '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + "</svg>"; };
  var ICO_ORDEN = {
    primero: svgO('<path d="M5 4h14M12 20V9M7 13l5-5 5 5"/>'),
    arriba: svgO('<path d="M12 19V5M6 11l6-6 6 6"/>'),
    abajo: svgO('<path d="M12 5v14M6 13l6 6 6-6"/>'),
    ultimo: svgO('<path d="M5 20h14M12 4v11M7 11l5 5 5-5"/>'),
  };
  // Flechas para cambiar el orden: primero, subir, bajar, último.
  function ordenHTML(tipo, clave, pos, total, que) {
    if (total < 2) return "";
    var b = function (dir, ico, txt, off) {
      return '<button type="button" class="orden-btn" data-orden="' + tipo + "|" + clave + "|" + dir + '" title="' + txt + " este " + que + '" aria-label="' + txt + '"' + (off ? " disabled" : "") + ">" + ico + "</button>";
    };
    return '<span class="orden">' +
      b("primero", ICO_ORDEN.primero, "Poner de primero", pos === 0) + b("arriba", ICO_ORDEN.arriba, "Subir", pos === 0) +
      b("abajo", ICO_ORDEN.abajo, "Bajar", pos === total - 1) + b("ultimo", ICO_ORDEN.ultimo, "Poner de último", pos === total - 1) + "</span>";
  }
  function moverEnLista(lista, i, dir) {
    var j = dir === "arriba" ? i - 1 : dir === "abajo" ? i + 1 : dir === "primero" ? 0 : lista.length - 1;
    if (j < 0 || j >= lista.length || j === i) return -1;
    var x = lista.splice(i, 1)[0];
    lista.splice(j, 0, x);
    return j;
  }

  function seccionHTML(sec, idx) {
    var platos = "";
    for (var i = 0; i < (sec.items || []).length; i++) {
      platos += platoHTML(sec.items[i], idx, i);
    }
    var n = (sec.items || []).length;
    return (
      '<div class="editor-section cat-row" data-seccion="' + idx + '">' +
        '<div class="cat-row__head">' +
          '<button type="button" class="cat-row__toggle" data-cat-ir="' + idx + '" aria-label="Abrir o cerrar la categoría">' +
            '<span class="cat-row__n">' + (idx + 1) + "</span>" +
            '<span class="cat-row__chev" aria-hidden="true">›</span>' +
          "</button>" +
          '<input class="field__input cat-row__nombre" data-sec-nombre="' + idx + '" value="' + esc(sec.sec || "") +
            '" placeholder="Ej. Bebidas frías, Postres…" aria-label="Nombre de la categoría" />' +
          '<span class="cat-row__count">' + n + (n === 1 ? " producto" : " productos") + "</span>" +
          '<button type="button" class="btn-danger btn-sm cat-row__quitar" data-del-seccion="' + idx + '" title="Quitar esta categoría">✕</button>' +
        "</div>" +
        '<div class="cat-row__body" hidden>' +
          '<div class="cat-row__tools">' +
            '<span class="muted">Posición ' + (idx + 1) + " de " + editando.carta.length + "</span>" +
            ordenHTML("sec", String(idx), idx, editando.carta.length, "sección") +
          "</div>" +
          '<div data-platos="' + idx + '">' + platos +
            (n ? "" : '<p class="muted cat-vacia">Esta categoría aún no tiene productos. Agrega el primero 👇</p>') + "</div>" +
          '<button type="button" class="btn-primary cat-add-prod" data-add-plato="' + idx + '">+ Agregar producto</button>' +
          adicionesSeccionHTML(sec, idx) +
        "</div>" +
      "</div>"
    );
  }


  // Adiciones de la sección: el cliente puede marcar las que quiera en
  // cualquier plato de esta sección, y cada una suma su precio.
  function adicionesSeccionHTML(sec, idx) {
    var lista = sec.adiciones || [];
    var n = lista.filter(function (a) { return a.n; }).length;
    return (
      '<details class="plato-opc sec-adic"' + (lista.length ? " open" : "") + ' data-ad="' + idx + '">' +
        "<summary>➕ Adiciones de esta sección <span class=\"muted\">(queso extra, tocineta…)</span>" + (n ? " · " + n : "") + "</summary>" +
        '<p class="muted plato-opc__ayuda" style="margin-top:0">El cliente puede marcar las que quiera en <strong>cualquier producto de esta sección</strong>, y cada una suma su precio.</p>' +
        lista.map(function (a, oi) { return filaOpcionHTML("data-ad-o", a, 'data-ad-del="' + idx + "|" + oi + '"'); }).join("") +
        '<div class="inline-actions">' +
          '<button type="button" class="btn-copy btn-sm" data-ad-add="' + idx + '">+ Agregar adición</button>' +
          (n ? '<button type="button" class="btn-link btn-sm" data-adic-todas="' + idx + '">Usar en todas las secciones</button>' : "") +
        "</div>" +
      "</details>"
    );
  }
  function leerAdicionesSeccion(secEl) {
    var out = [];
    secEl.querySelectorAll("[data-ad-o]").forEach(function (oEl) {
      var a = { n: (oEl.querySelector("[data-op-n]").value || "").trim(), precio: Number(oEl.querySelector("[data-op-p]").value) || 0 };
      if (oEl.querySelector("[data-op-ag]").checked) a.agotado = true;
      out.push(a);
    });
    return out;
  }

  function platoHTML(it, si, pi) {
    return (
      '<div class="plato-row" data-plato="' + si + "-" + pi + '" data-plato-id="' + esc(it.id || "") + '">' +
        '<div class="plato-row__top">' +
          '<input class="field__input plato-row__nombre" data-plato-n="' + si + "-" + pi + '" value="' + esc(it.n || "") +
            '" placeholder="Nombre del producto (ej: Frappé de caramelo)" aria-label="Nombre del producto" />' +
          '<button type="button" class="btn-danger" data-del-plato="' + si + "-" + pi + '" title="Quitar este producto">✕</button>' +
        "</div>" +
        '<div class="plato-row__precio">' +
          '<label class="op-fila__p op-fila__p--grande"><span>$</span><input class="field__input" data-plato-p="' + si + "-" + pi + '" type="number" min="0" step="100" inputmode="numeric" value="' +
            esc(it.p != null ? it.p : "") + '" placeholder="Precio" aria-label="Precio' + (Array.isArray(it.opciones) && it.opciones.length ? " (el más bajo)" : "") + '" /></label>' +
          '<label class="agotado-check"><input type="checkbox" data-plato-ag="' + si + "-" + pi + '"' +
            (it.agotado ? " checked" : "") + " /> Agotado</label>" +
          '<label class="agotado-check" title="Se guarda en la carta, pero el cliente no lo ve"><input type="checkbox" data-plato-oculto' +
            (it.oculto ? " checked" : "") + " /> Oculto</label>" +
        "</div>" +
        (it.p > 0 || !it.n ? "" : '<span class="falta-precio">⚠️ Falta el precio</span>') +
        '<input class="field__input" data-plato-d="' + si + "-" + pi + '" value="' + esc(it.d || "") +
          '" placeholder="Descripción corta (opcional)" aria-label="Descripción" />' +
        '<div class="plato-foto">' +
          (it.foto ? '<img src="' + esc(it.foto) + '" alt="" loading="lazy" />' : "") +
          '<input type="hidden" data-plato-foto="' + si + "-" + pi + '" value="' + esc(it.foto || "") + '" />' +
          '<label class="btn-copy btn-sm" style="cursor:pointer">' +
            '<span data-plato-foto-txt="' + si + "-" + pi + '">' + (it.foto ? "📷 Cambiar foto" : "📷 Foto del plato") + "</span>" +
            '<input type="file" accept="image/*" hidden data-plato-foto-input="' + si + "-" + pi + '" />' +
          "</label>" +
          (it.foto ? '<button type="button" class="btn-danger btn-sm" data-plato-foto-quitar="' + si + "-" + pi + '">Quitar</button>' : "") +
        "</div>" +
        '<details class="plato-mas"><summary>⚙️ Más opciones <span class="muted">(etiqueta, tamaños, mensaje, orden)</span></summary>' +
          '<div class="orden-fila"><span class="muted">Posición ' + (pi + 1) + " de " + editando.carta[si].items.length + "</span>" +
            ordenHTML("plato", si + "-" + pi, pi, editando.carta[si].items.length, "producto") +
          "</div>" +
          platoMensajeHTML(it, si + "-" + pi) +
          platoDedicatoriaHTML(it) +
          platoOpcionesHTML(it, si + "-" + pi) +
        "</details>" +
      "</div>"
    );
  }

  // Mensaje en el producto: el negocio decide si se muestra o no.
  var MENSAJES_LISTOS = ["🔥 El más pedido", "⭐ Recomendado", "🆕 Nuevo", "🌶️ Picante", "🌱 Vegetariano", "🏠 Hecho en casa", "⏱️ Tarda un poco más", "🎉 Promoción"];
  function platoMensajeHTML(it, key) {
    var m = it.msg && it.msg.texto ? it.msg : null;
    var on = m ? m.mostrar !== false : true;
    return '<details class="plato-opc plato-msg plato-extra"' + (m ? " open" : "") + ' data-msg-box="' + key + '">' +
        extraSummary("🏷", "Etiqueta en la carta", "Ej. 🔥 El más pedido, 🆕 Nuevo",
          m ? (on ? chip("Se muestra", "on") : chip("Oculta")) : chip("Sin etiqueta")) +
        '<div class="plato-extra__body">' +
        '<label class="plato-msg__on"><input type="checkbox" data-plato-msg-on' + (on ? " checked" : "") + " /> Mostrarlo a los clientes</label>" +
        '<input class="field__input" data-plato-msg maxlength="60" value="' + esc(m ? m.texto : "") + '" placeholder="Ej: 🔥 El más pedido · Solo fines de semana · Pídelo bien frío" aria-label="Mensaje en el producto" />' +
        '<div class="op-plantillas"><span class="muted">Ideas:</span>' +
          MENSAJES_LISTOS.map(function (t) { return '<button type="button" class="btn-copy btn-sm" data-msg-listo="' + esc(t) + '">' + esc(t) + "</button>"; }).join("") +
        "</div>" +
        '<p class="muted plato-opc__ayuda">Sale en la carta junto al producto. Para quitarlo un tiempo sin borrarlo, desmarca “Mostrarlo a los clientes”.</p>' +
      "</div></details>";
  }
  // Mensaje en vaso o tarjeta: el negocio decide en qué productos el cliente
  // puede escribir un mensaje (bebidas, tortas…) y cuántas letras caben.
  var DED_MAX_DEF = 100, DED_MAX_TOPE = 500;
  var DED_LISTOS = [{ t: "🥤 Vaso pequeño", n: 30 }, { t: "🥤 Vaso grande", n: 60 }, { t: "💌 Tarjeta", n: 150 }];
  function dedSub(on, n) { return on ? "El cliente puede escribir hasta " + n + " letras" : "Apagado · el cliente no ve esta opción"; }
