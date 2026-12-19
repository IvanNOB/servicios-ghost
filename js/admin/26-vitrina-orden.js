  function ordenVitrina(v) {
    var pendientes = new Map(restaurantes.map(function (r) { return [r.id, r]; }));
    var ordenados = [];
    (Array.isArray(v.orden) ? v.orden : []).forEach(function (id) {
      if (pendientes.has(id)) ordenados.push(pendientes.get(id));
      pendientes.delete(id);
    });
    return ordenados.concat(Array.from(pendientes.values()));
  }

  function fechaBonita(iso) {
    var t = Date.parse(iso);
    if (isNaN(t)) return "";
    try {
      return new Date(t).toLocaleString("es-CO", { timeZone: "America/Bogota", weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
    } catch (e) { return new Date(t).toLocaleString(); }
  }
  // Estado legible de lo que está GUARDADO (no de lo que se está escribiendo).
  function vitrinaEstado(g) {
    if (!g?.activo || !g.ids?.length || (!g.hasta && !g.gestionarCartas)) return { cls: "off", txt: "La tienda muestra las cartas publicadas." };
    var nombres = g.ids.map(function (id) { var r = restaurantes.filter(function (x) { return x.id === id; })[0]; return r ? r.nombre : id; }).join(", ");
    var ahora = Date.now(), de = g.desde ? Date.parse(g.desde) : 0, ha = Date.parse(g.hasta);
    if (g.hasta && !(ahora < ha)) return { cls: "off", txt: "⏹ Terminó el " + fechaBonita(g.hasta) + " · La tienda ya muestra las cartas publicadas." };
    if (de && ahora < de) return { cls: "prog", txt: "⏳ Programado: desde el " + fechaBonita(g.desde) + (g.hasta ? " hasta el " + fechaBonita(g.hasta) : "") + " · Solo se verá: " + nombres };
    return { cls: "on", txt: "🟢 Activo ahora: la tienda solo muestra " + nombres + (g.hasta ? " hasta el " + fechaBonita(g.hasta) : "") + " · Se puede pedir normal" };
  }
  function modeloVitrina(v) {
    var lista = ordenVitrina(v);
    var ids = new Set(Array.isArray(v.ids) ? v.ids : lista.filter(r => r.visible !== false).map(r => r.id));
    return {
      activo: v.activo === true && (v.gestionarCartas === true || !!v.hasta),
      gestionarCartas: v.gestionarCartas === true,
      ids: lista.filter(r => ids.has(r.id) && (v.gestionarCartas === true || r.visible !== false)).map(r => r.id),
      orden: lista.map(r => r.id),
      opcionesEnTarjetas: Array.isArray(v.opcionesEnTarjetas) ? v.opcionesEnTarjetas.slice().sort() : ["chino-el-fenix"],
      desde: v.desde || null,
      hasta: v.hasta || null,
      mensaje: String(v.mensaje || ""),
    };
  }

  function renderControlesVitrina() {
    var v = vitrinaBorrador, opciones = new Set(v.opcionesEnTarjetas);
    var ajustesAbiertos = $("#ajVitrina .dir-programar")?.open;
    var desde = partesCol(v.desde), hasta = partesCol(v.hasta);
    $("#dirVitrina").innerHTML = '<section id="ajVitrina" class="dir-modo">' +
      '<div class="dir-modo-barra"><label class="dir-modo-control">Modo vitrina <input class="dir-switch-vitrina" type="checkbox" role="switch" id="ajVitOn" ' +
      (v.activo ? 'checked' : '') + '></label><span id="ajVitEstado"></span><span id="dirTotalVitrina"></span></div>' +
      '<details class="dir-programar"' + (ajustesAbiertos ? ' open' : '') + '><summary>' + gaIcon("calendar") + 'Programar horario</summary>' +
      '<div class="dir-programar-form"><div class="vit-fechas">' +
      '<label class="vit-campo">Empieza <span class="vit-fh"><input class="field__input" type="date" id="ajVitDesdeF" value="' + esc(desde.f) +
      '" aria-label="Fecha de inicio"><input class="field__input" type="time" id="ajVitDesdeH" value="' + esc(desde.h) + '" aria-label="Hora de inicio"></span></label>' +
      '<label class="vit-campo">Fin (opcional) <span class="vit-fh"><input class="field__input" type="date" id="ajVitHastaF" value="' + esc(hasta.f) +
      '" aria-label="Fecha de fin"><input class="field__input" type="time" id="ajVitHastaH" value="' + esc(hasta.h) + '" aria-label="Hora de fin"></span></label></div>' +
      '<p class="muted">Hora de Colombia. Deja el fin vacío para mantener la vitrina activa.</p>' +
      '<label class="vit-campo">Aviso en la tienda <input class="field__input" id="ajVitMsg" maxlength="100" value="' + esc(v.mensaje) + '" placeholder="' + esc(VIT_MSG_DEF) + '"></label>' +
      '<details><summary>Mostrar tamaños y precios en tarjetas</summary><div class="vit-rests" id="vitOpcionesEnTarjetas">' +
      ordenVitrina(v).map(r => '<label class="vit-rest"><input type="checkbox" value="' + esc(r.id) + '"' +
        (opciones.has(r.id) ? ' checked' : '') + '> ' + esc(r.nombre) + '</label>').join("") + '</div></details></div></details></section>';
    pintarEstadoVitrina();
  }

  function leerControlesVitrina() {
    var v = vitrinaBorrador;
    if (!v) return;
    v.activo = $("#ajVitOn").checked;
    v.desde = isoCol($("#ajVitDesdeF").value, $("#ajVitDesdeH").value) || null;
    v.hasta = isoCol($("#ajVitHastaF").value, $("#ajVitHastaH").value || "23:59") || null;
    v.mensaje = $("#ajVitMsg").value.trim();
    var opciones = Array.from($("#vitOpcionesEnTarjetas").querySelectorAll("input"));
    var existentes = new Set(opciones.map(campo => campo.value));
    v.opcionesEnTarjetas = v.opcionesEnTarjetas.filter(id => !existentes.has(id))
      .concat(opciones.filter(campo => campo.checked).map(campo => campo.value)).sort();
  }

  function cambiosVitrina() {
    return JSON.stringify(vitrinaBorrador) !== JSON.stringify(vitrinaPublicada);
  }

  function pintarEstadoVitrina() {
    var est = vitrinaEstado(vitrinaPublicada), estado = $("#ajVitEstado");
    if (!estado) return;
    estado.dataset.estado = est.cls;
    estado.textContent = {on:"Activa", prog:"Programada", off:"Apagada"}[est.cls];
    estado.title = est.txt;
    var ids = new Set(vitrinaBorrador.ids);
    $("#dirTotalVitrina").textContent = restaurantes.filter(r => ids.has(r.id)).length + " en vitrina · " +
      restaurantes.length + " establecimientos";
    var pendiente = cambiosVitrina();
    $("#dirCambios").textContent = pendiente ? "Cambios sin publicar" : "Sin cambios pendientes";
    document.querySelectorAll(".dir-publicacion [data-aj]").forEach(b => { b.disabled = !pendiente || vitrinaGuardando; });
  }

  function marcarEnVitrina(id, incluir) {
    if (!vitrinaBorrador) return;
    var v = vitrinaBorrador, ids = new Set(v.ids);
    if (incluir) ids.add(id);
    else ids.delete(id);
    v.orden = ordenVitrina(v).map(r => r.id);
    v.ids = v.orden.filter(id => ids.has(id));
    if (incluir) moverEnVitrina(id, v.ids.length);
    pintarEstadoVitrina();
  }

  function moverEnVitrina(id, posicion) {
    var v = vitrinaBorrador;
    if (!v) return;
    var ids = new Set(v.ids), orden = ordenVitrina(v).map(r => r.id);
    var seleccion = orden.filter(id => ids.has(id));
    if (!seleccion.includes(id) || !Number.isInteger(posicion) || posicion < 1 || posicion > seleccion.length) return;
    seleccion.splice(seleccion.indexOf(id), 1);
    seleccion.splice(posicion - 1, 0, id);
    var siguiente = 0;
    v.orden = orden.map(id => ids.has(id) ? seleccion[siguiente++] : id);
    v.ids = seleccion;
    pintarEstadoVitrina();
  }
  // ¿Lo ve el público? Se consulta SIN sesión, como un cliente cualquiera.
  async function vitrinaPublica() {
    if (typeof SUPABASE_URL === "undefined" || typeof SUPABASE_ANON_KEY === "undefined" || !SUPABASE_URL) return null;
    try {
      var r = await fetch(SUPABASE_URL + "/rest/v1/ajustes?select=valor&clave=eq.vitrina", {
        headers: { apikey: SUPABASE_ANON_KEY, Authorization: "Bearer " + SUPABASE_ANON_KEY },
        cache: "no-store",
      });
      if (!r.ok) return null;
      var d = await r.json();
      return Array.isArray(d) && d.length > 0;
    } catch (e) { return null; }
  }
  async function guardarVitrina(boton) {
    if (!vitrinaBorrador || vitrinaGuardando) return;
    leerControlesVitrina();
    if (!cambiosVitrina()) return;
    var anterior = structuredClone(vitrinaBorrador);
    var g = modeloVitrina(Object.assign({}, anterior, {gestionarCartas:true}));
    if (g.activo && !g.ids.length) { toast("Elige al menos una carta para mostrar", true); return; }
    if (g.activo && g.hasta && (!(Date.parse(g.hasta) > Date.now()) || (g.desde && Date.parse(g.desde) >= Date.parse(g.hasta)))) {
      toast("El fin debe ser posterior al inicio y a la hora actual", true); return;
    }
    vitrinaGuardando = true;
    pintarEstadoVitrina();
    try {
      var ajustes = await window.Store.leerAjustes(true);
      if (!ajustes) { toast("No se pudo leer la configuración actual", true); return; }
      var actual = ajustes.vitrina || {};
      if (JSON.stringify(modeloVitrina(actual)) !== JSON.stringify(modeloVitrina(vitrinaPublicada))) {
        toast("La vitrina cambió en otra sesión. Tu borrador sigue aquí. Revisa la configuración publicada antes de continuar.", true);
        return;
      }
      if (!(await guardarAj("vitrina", Object.assign({}, actual, g), boton, "Vitrina publicada ✓"))) return;
      vitrinaPublicada = g;
      leerControlesVitrina();
      if (JSON.stringify(vitrinaBorrador) === JSON.stringify(anterior)) vitrinaBorrador = structuredClone(g);
      if (g.activo && await vitrinaPublica() === false) toast("Se guardó la vitrina, pero la tienda todavía no puede leerla.", true);
    } catch (err) {
      toast(err?.message || "No se pudo publicar la vitrina.", true);
    } finally {
      vitrinaGuardando = false;
      pintarEstadoVitrina();
      directorio.pintarPrevia();
    }
  }

