  /* ---- Horario del negocio: hoja propia, sin entrar a la carta ---- */
  function tieneHorario(r) {
    return !!r.horario && Object.keys(r.horario).some(function (k) { return r.horario[k]; });
  }
  function abrirHorario(id) {
    var r = restPorId(id);
    if (!r) return;
    abrirAli("Mi horario · " + r.nombre,
      '<p class="muted hoja-nota">La tienda abre y cierra sola con este horario. Hora de Colombia.</p>' +
      '<fieldset class="hor-todos"><legend>¿Abres a la misma hora todos los días?</legend>' +
        '<label>Abre <input class="field__input" type="time" id="horTodosAbre" /></label>' +
        '<label>Cierra <input class="field__input" type="time" id="horTodosCierra" /></label>' +
        '<button type="button" class="btn-copy" data-hor-todos>Poner en los 7 días</button>' +
      "</fieldset>" +
      '<p class="hoja-rotulo">O cambia solo los días que necesites</p>' +
      '<div class="hor">' + filasHorarioHTML(r.horario || {}) + "</div>" +
      '<p class="muted hoja-nota">Si cierras después de medianoche, pon la hora normal: de 6:00 p. m. a 2:00 a. m.</p>' +
      '<div class="actions"><button type="button" class="btn-primary" data-hor-guardar="' + esc(id) + '">Guardar horario</button></div>');
  }
  function ponerTodosLosDias() {
    var abre = $("#horTodosAbre").value, cierra = $("#horTodosCierra").value;
    if (!abre || !cierra) { toast("Pon la hora en que abres y la hora en que cierras", true); return; }
    DIAS_H.forEach(function (d) {
      var fila = elAliBody.querySelector('[data-hor="' + d[0] + '"]');
      fila.querySelector("[data-hor-abre-dia]").checked = true;
      [["[data-hor-abre]", abre], ["[data-hor-cierra]", cierra]].forEach(function (x) {
        var campo = fila.querySelector(x[0]);
        campo.disabled = false; campo.value = x[1];
      });
    });
    toast("Listo en los 7 días. Revisa y pulsa Guardar horario");
  }
  async function guardarHorario(id, boton) {
    var r = restPorId(id), horario = leerHorario(elAliBody);
    if (!r) return;
    if (!horario) { toast("Marca al menos un día y pon sus horas", true); return; }
    var malo = DIAS_H.find(function (d) {
      var fila = elAliBody.querySelector('[data-hor="' + d[0] + '"]'), x = horario[d[0]];
      return fila.querySelector("[data-hor-abre-dia]").checked && (!x || x.abre === x.cierra);
    });
    if (malo) { toast("Revisa las horas del " + malo[1].toLowerCase(), true); return; }
    var copia = JSON.parse(JSON.stringify(r));
    copia.horario = horario;
    boton.disabled = true;
    boton.textContent = "Guardando…";
    try {
      await window.Store.guardar(copia, { soloActualizar: esAliado() });
      reemplazarEnMemoria(copia);
      toast("Horario guardado. Ya se ve en la tienda");
      cerrarAli();
    } catch (ex) {
      toast(mensajeErrorGuardar(ex), true);
      boton.disabled = false;
      boton.textContent = "Guardar horario";
    }
  }

  /* ---- Productos sin foto: se sube y queda guardada ---- */
  function platosSinFoto(r) {
    return (r.carta || []).flatMap(function (s) {
      return (s.items || []).filter(function (it) { return !it.foto && !it.oculto; }).map(function (it) { return { sec: s.sec, it: it }; });
    });
  }
  function abrirSinFoto(id) {
    var r = restPorId(id);
    if (!r) return;
    var lista = platosSinFoto(r);
    abrirAli("Fotos de tus productos · " + r.nombre,
      '<p class="muted hoja-nota">' + (lista.length
        ? "Estos productos no tienen foto. Toca Subir foto y elígela: queda guardada y se ve en la tienda."
        : "Todos tus productos tienen foto. Para cambiar una, entra a Editar mi carta.") + "</p>" +
      '<div class="sin-foto">' + lista.map(function (x) {
        return '<div class="sin-foto__fila" data-sin-foto="' + esc(x.it.id) + '">' +
          '<span class="sin-foto__nombre"><strong>' + esc(x.it.n) + "</strong><small>" + esc(x.sec) + "</small></span>" +
          '<label class="btn-copy"><span>Subir foto</span><input type="file" accept="image/*" data-foto-rapida="' + esc(x.it.id) + '" data-rest="' + esc(id) +
          '" aria-label="Subir foto de ' + esc(x.it.n) + '" /></label></div>';
      }).join("") + "</div>");
  }
  // Una foto a la vez: dos guardados juntos chocarían entre sí.
  var colaFotos = Promise.resolve();
  function subirFotoRapida(entrada) {
    var platoId = entrada.dataset.fotoRapida, restId = entrada.dataset.rest, archivo = entrada.files[0];
    var fila = entrada.closest("[data-sin-foto]"), texto = fila.querySelector("label span");
    entrada.disabled = true;
    texto.textContent = "Subiendo…";
    colaFotos = colaFotos.then(async function () {
      try {
        var url = await subirFotoComprimida(archivo, "platos", 800);
        var copia = JSON.parse(JSON.stringify(restPorId(restId)));
        var plato = copia.carta.flatMap(function (s) { return s.items || []; }).find(function (it) { return it.id === platoId; });
        if (!plato) throw new Error("Ese producto ya no está en tu carta.");
        plato.foto = url;
        await window.Store.guardar(copia, { soloActualizar: esAliado() });
        reemplazarEnMemoria(copia);
        fila.classList.add("sin-foto__fila--ok");
        fila.querySelector("label").outerHTML = '<img src="' + esc(url) + '" alt="Foto de ' + esc(plato.n) + '" />';
        toast("Foto de " + plato.n + " guardada");
      } catch (ex) {
        toast("No se pudo guardar la foto: " + mensajeErrorGuardar(ex), true);
        entrada.disabled = false;
        entrada.value = "";
        texto.textContent = "Subir foto";
      }
    });
  }

  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-ali-horario],[data-ali-fotos],[data-hor-todos],[data-hor-guardar]");
    if (!b) return;
    if (b.dataset.aliHorario) abrirHorario(b.dataset.aliHorario);
    else if (b.dataset.aliFotos) abrirSinFoto(b.dataset.aliFotos);
    else if (b.dataset.horGuardar) guardarHorario(b.dataset.horGuardar, b);
    else ponerTodosLosDias();
  });
  document.addEventListener("change", function (e) {
    var t = e.target;
    if (!t.closest || !t.closest("#aliBody")) return;
    if (t.matches("[data-hor-abre-dia]"))
      t.closest("[data-hor]").querySelectorAll("[type=time]").forEach(function (x) { x.disabled = !t.checked; });
    else if (t.matches("[data-foto-rapida]") && t.files[0]) subirFotoRapida(t);
  });

