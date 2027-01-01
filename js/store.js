/* =====================================================================
   Servicios Ghost — Capa de datos (store)
   ---------------------------------------------------------------------
   Expone window.Store con todo lo que lee/escribe la web.

   - Si Supabase está configurado (supabase-config.js) y responde, los
     datos vienen de la nube.
   - Si no, usa los datos de data.js como respaldo, para que la web nunca
     se quede en blanco.
   - Todo lo "nuevo" (ajustes, seguimiento, aliados) funciona aunque aún
     no se haya ejecutado supabase/migraciones/003_mejoras.sql: simplemente se desactiva
     y la web sigue andando como antes.
   ===================================================================== */
(function () {
  "use strict";

  // ¿Hay credenciales de Supabase y la librería cargada?
  function supabaseDisponible() {
    return (
      typeof SUPABASE_URL === "string" && SUPABASE_URL &&
      typeof SUPABASE_ANON_KEY === "string" && SUPABASE_ANON_KEY &&
      typeof window.supabase !== "undefined" &&
      typeof window.supabase.createClient === "function"
    );
  }

  // Cliente único de Supabase (o null si no está configurado).
  var _client = null;
  function client() {
    if (_client) return _client;
    if (!supabaseDisponible()) return null;
    _client = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    return _client;
  }

  // Columnas que la base de datos dijo no tener (para avisar en el admin).
  var columnasFaltantes = {};
  var columnasTabla = null; // columnas vistas al leer restaurantes

  // ¿El error de Supabase significa "esa función / tabla / columna no existe"?
  function esNoExiste(err) {
    if (!err) return false;
    var code = String(err.code || "");
    var msg = String(err.message || "");
    return code === "PGRST202" || code === "PGRST205" || code === "PGRST204" ||
      code === "42883" || code === "42P01" || code === "42703" ||
      /does not exist|Could not find the/i.test(msg);
  }

  // Convierte una fila de la tabla "restaurantes" al formato de la app.
  function filaARestaurante(row) {
    return {
      _nube: true,  // viene de Supabase (no de data.js)
      id: row.id,
      nombre: row.nombre,
      cat: row.cat,
      tiempo: row.tiempo,
      abierto: !!row.abierto,
      color: row.color || "#3b82f6",
      desc: row.descripcion || "",
      logo: row.logo || "",
      logoAjuste: leerLogo(row.logo_ajuste).modo,
      logoPos: leerLogo(row.logo_ajuste).pos,
      visible: row.visible !== false,
      promo: normalizarPromo(row.promo),
      whatsapp: normalizarWhatsapp(row.whatsapp),
      transferencia: String(row.transferencia || "").trim(),
      carta: Array.isArray(row.carta) ? row.carta : [],
      almuerzo: row.almuerzo || null,
      desayuno: row.desayuno || null,
      horario: normalizarHorario(row.horario),
      orden: typeof row.orden === "number" ? row.orden : 0,
    };
  }

  function agregarFotosObleas(lista) {
    var restaurante = lista.find(function (r) { return r.id === "obleas-y-mas"; });
    if (!restaurante) return;
    var productos = new Set([
      "bf-lim-cerezada",
      "bf-lim-hierbabuena",
      "bf-lim-maracuya",
      "bf-michelada",
      "bs-helado",
      "he-affogato",
      "he-crujiente",
      "he-ensalada",
      "he-fantasia",
      "he-festival",
      "he-fresas-crema",
      "he-frutal",
      "he-frutos-amarillos",
      "he-frutos-rojos",
      "he-malteada",
      "he-maracumango",
      "he-michelada-mango",
      "he-queso",
      "he-sunday",
      "mi-oceano",
      "mi-osito",
      "mi-payasito",
      "ob-nachos",
      "sa-deditos",
      "sa-panzerotti",
      "sa-sandwich-ranchero",
      "so-queso",
      "sp-especial",
      "wa-especial",
    ]);
    restaurante.carta.forEach(function (sec) {
      sec.items.forEach(function (it) {
        var archivo = String(it.id || "").slice(3);
        if (!it.foto && productos.has(archivo)) it.foto = "assets/obleas-y-mas/" + archivo + ".webp";
      });
    });
  }

  // ¿La última lista vino de Supabase o es el respaldo de data.js?
  var nubeRespondio = false;
  function llegoDeLaNube() { return nubeRespondio; }

  // Lee todos los restaurantes. Combina Supabase + data.js: la nube manda y
  // se AÑADEN los de data.js cuyo id aún no exista en Supabase.
  async function listar(opciones) {
    var base = (typeof RESTAURANTES !== "undefined" ? RESTAURANTES : []).slice();
    var sb = client();
    agregarFotosObleas(base);
    if (!sb) return base;

    try {
      var res = await sb
        .from("restaurantes")
        .select("*")
        .order("orden", { ascending: true })
        .order("nombre", { ascending: true });
      if (res.error) throw res.error;
      // Qué columnas tiene la tabla (para avisar en el panel si falta alguna nueva).
      if (res.data && res.data[0]) columnasTabla = Object.keys(res.data[0]);
      var nube = (res.data || []).map(filaARestaurante);
      nubeRespondio = nube.length > 0;
      quitarIlustraciones(nube);
      if (opciones && opciones.completarCartaPublica) {
        completarCartaCroasanBloom(nube, base);
        completarDobleCapricho(nube, base);
        agregarFotosObleas(nube);
      }
      // El panel recuerda cómo estaba cada negocio al abrirlo, para no pisar a otros al guardar.
      else if (window.GhostCambios) nube.forEach(recordarBase);
      var idsNube = {};
      for (var i = 0; i < nube.length; i++) idsNube[nube[i].id] = true;
      var faltantes = base.filter(function (r) { return !idsNube[r.id]; });
      return nube.concat(faltantes);
    } catch (e) {
      console.warn("Supabase no respondió, uso data.js:", e && e.message);
      return base;
    }
  }

  // Actualiza la carta anterior sin cambiar datos de despacho, horarios ni extras locales.
  function completarDobleCapricho(nube, base) {
    var actual = nube.find(r => r.id === "doble-capricho");
    var fuente = base.find(r => r.id === "doble-capricho");
    if (!actual || !fuente) return;
    var anteriores = new Map(actual.carta.flatMap(sec => sec.items || []).map(it => [it.id, it]));
    var migrar = anteriores.has("dc-su-crunchy-chicken") || anteriores.has("dc-li-coco");
    var grupos = {
      "dc-su-sushi": ["dc-su-crunchy-chicken", "dc-su-camaron-crispy"],
      "dc-li-sabores": ["dc-li-sandia", "dc-li-cereza", "dc-li-hierbabuena", "dc-li-coco"]
    };
    var reemplazados = new Set(Object.values(grupos).flat());
    if (migrar) actual.carta = actual.carta.map(sec => ({
      ...sec, items: sec.items.filter(it => !reemplazados.has(it.id))
    }));
    fuente.carta.forEach(sec => sec.items.forEach(it => {
      if (!it.foto) return;
      var previo = anteriores.get(it.id);
      if (previo) {
        if (migrar && !previo.opciones?.length) {
          Object.assign(previo, it, {p: previo.p || it.p});
        } else {
          if (!previo.foto) previo.foto = it.foto;
          previo.opciones?.[0]?.opciones?.forEach(op => {
            var original = it.opciones?.[0]?.opciones.find(o => o.n === op.n);
            if (original?.foto && !op.foto) op.foto = original.foto;
          });
        }
        return;
      }
      if (!migrar || (!grupos[it.id] && it.id !== "dc-bu-burrito")) return;
      var destino = actual.carta.find(s => s.sec === sec.sec);
      if (!destino) {
        destino = {sec: sec.sec, items: []};
        actual.carta.push(destino);
      }
      var nuevo = JSON.parse(JSON.stringify(it));
      if (grupos[it.id]) {
        var opciones = nuevo.opciones[0].opciones;
        opciones.forEach((op, i) => {
          op.agotado = !!anteriores.get(grupos[it.id][i])?.agotado;
        });
        nuevo.agotado = opciones.every(op => op.agotado);
      }
      destino.items.unshift(nuevo);
    }));
  }

  // Completa la carta publicada de Croasan Bloom con sus fotos y los salados
  // incorporados después de que se guardó la primera versión en el panel.
  function completarCartaCroasanBloom(nube, base) {
    var actual = nube.find(function (r) { return r.id === "croasan-bloom"; });
    var publicada = base.find(function (r) { return r.id === "croasan-bloom"; });
    if (!actual || !publicada) return;

    var porId = completarFotosCarta(nube, base, "croasan-bloom");

    var nuevos = ["cb-sandwich-carne", "cb-perro-sencillo", "cb-perro-especial"];
    var salados = publicada.carta.find(function (sec) { return sec.sec === "Salados"; });
    var destino = actual.carta.find(function (sec) { return sec.sec === "Salados"; });
    // El catálogo del panel manda cuando ya incorpora los platos nuevos.
    if (!salados || !destino || nuevos.some(function (id) { return porId.has(id); })) return;
    var versionAnterior = publicada.carta.flatMap(function (sec) { return sec.items; })
      .filter(function (it) { return nuevos.indexOf(it.id) === -1; });
    if (porId.size !== versionAnterior.length || !versionAnterior.every(function (it) { return porId.has(it.id); })) return;
    salados.items.forEach(function (it) {
      if (nuevos.indexOf(it.id) !== -1) destino.items.push(Object.assign({}, it));
    });
  }

  function completarFotosCarta(nube, base, restauranteId) {
    var actual = nube.find(function (r) { return r.id === restauranteId; });
    var publicada = base.find(function (r) { return r.id === restauranteId; });
    var porId = new Map();
    if (!actual || !publicada) return porId;

    actual.carta.forEach(function (sec) {
      sec.items.forEach(function (it) { porId.set(it.id, it); });
    });
    publicada.carta.forEach(function (sec) {
      sec.items.forEach(function (it) {
        var guardado = porId.get(it.id);
        if (guardado && !guardado.foto && it.foto) guardado.foto = it.foto;
      });
    });

    return porId;
  }

  // Las imágenes ilustrativas (assets/platos/…) ya no existen: si alguna quedó
  // guardada en un plato, se quita para que no salga una imagen rota.
  function quitarIlustraciones(lista) {
    lista.forEach(function (r) {
      (r.carta || []).forEach(function (s) {
        (s.items || []).forEach(function (it) { if (/^assets\/platos\//.test(String(it.foto || ""))) delete it.foto; });
      });
    });
  }

  // Ajustes de la foto de perfil (ver js/logo.js).
  function leerLogo(v) {
    if (window.LogoGhost) return LogoGhost.leer(v);
    return { modo: v === "logo" ? "logo" : "foto", pos: null };
  }

  /* ----------------------- Normalizadores -------------------------- */

  function normalizarOpciones(grupos) {
    return grupos.map(function (g) {
      return {
        nombre: g && g.nombre ? String(g.nombre) : "Opción",
        opciones: Array.isArray(g && g.opciones) ? g.opciones.map(function (op) {
          var o = { n: String(op.n || ""), agotado: !!op.agotado };
          if (/^assets\/doble-capricho\/[a-z0-9-]+\.webp$/.test(op.foto || "")) o.foto = op.foto;
          if (Number(op.precio) > 0) o.precio = Number(op.precio);
          return o;
        }) : [],
      };
    });
  }

  // Carta: array de secciones con items válidos (conserva opciones y foto).
  function normalizarCarta(carta) {
    if (!Array.isArray(carta)) return [];
    return carta.map(function (sec) {
      var salida = {
        sec: (sec && sec.sec ? String(sec.sec) : "Sección"),
        items: Array.isArray(sec && sec.items) ? sec.items.map(function (it) {
          var plato = {
            id: it.id || (String(it.n || "plato").toLowerCase().replace(/[^a-z0-9]+/g, "-") + "-" +
                 Math.random().toString(36).slice(2, 6)),
            n: String(it.n || ""),
            d: String(it.d || ""),
            p: Number(it.p) || 0,
            agotado: !!it.agotado,
          };
          // Oculto para el cliente sin borrarlo (sabores del día de D'Barrio).
          if (it.oculto) plato.oculto = true;
          if (it.foto) plato.foto = String(it.foto);
          // Mensaje del negocio en el producto ("🔥 El más pedido"), que puede apagar sin borrarlo.
          if (it.msg && String(it.msg.texto || "").trim()) plato.msg = { texto: String(it.msg.texto).trim().slice(0, 60), mostrar: it.msg.mostrar !== false };
          // Mensaje en vaso o tarjeta: solo en los productos donde el negocio lo activa.
          if (it.ded && Number(it.ded.max) > 0) plato.ded = { max: Math.min(500, Math.max(5, Math.round(Number(it.ded.max)))) };
          if (Array.isArray(it.opciones) && it.opciones.length) plato.opciones = normalizarOpciones(it.opciones);
          return plato;
        }) : [],
      };
      // Adiciones de la sección (queso extra, tocineta…): el cliente marca las que quiera.
      var adic = normalizarAdiciones(sec && sec.adiciones);
      if (adic.length) salida.adiciones = adic;
      return salida;
    });
  }

  function normalizarAdiciones(lista) {
    if (!Array.isArray(lista)) return [];
    return lista.map(function (a) {
      var o = { n: String((a && a.n) || "").trim(), precio: Math.max(0, Number(a && a.precio) || 0) };
      if (a && a.agotado) o.agotado = true;
      return o;
    }).filter(function (a) { return a.n; });
  }

  // WhatsApp del negocio: solo celulares colombianos (10 dígitos que empiezan
  // por 3, con el 57 de Colombia: "321 428 6626" → "573214286626").
  function normalizarWhatsapp(v) {
    var d = String(v || "").replace(/\D/g, "");
    if (d.length === 12 && d.indexOf("57") === 0) d = d.slice(2);
    if (d.length === 10 && d.charAt(0) === "3") return "57" + d;
    return "";
  }

  // Promoción propia del negocio: { texto, hasta: "YYYY-MM-DD" | "" } o null.
  function normalizarPromo(p) {
    if (!p || typeof p !== "object") return null;
    var texto = String(p.texto || "").trim().slice(0, 40);
    var estados = listaEstados(p).filter(function (estado) {
      return estado && /^https:\/\//i.test(estado.foto || "") && Number.isFinite(Date.parse(estado.hasta));
    }).map(function (estado) {
      return { id: estado.id || estado.hasta + "|" + estado.foto, foto: estado.foto,
        texto: String(estado.texto || "").trim().slice(0, 150), hasta: estado.hasta,
        desde: Number.isFinite(Date.parse(estado.desde)) ? estado.desde : "",
        creado: Number.isFinite(Date.parse(estado.creado)) ? estado.creado : "",
        portada: estado.portada !== false, duracion: Math.max(3,Math.min(30,Number(estado.duracion)||5)) };
    });
    var e = p.especialAtemporal;
    var especial = e && typeof e === "object" ? {activo:e.activo !== false,recomendaciones:e.recomendaciones !== false,banner:e.banner !== false,titulo:String(e.titulo || "").slice(0,70),mensaje:String(e.mensaje || "").slice(0,140),portada:String(e.portada || "").slice(0,160),fotoPersonalizada:/^https:\/\//i.test(e.fotoPersonalizada || "") ? String(e.fotoPersonalizada).slice(0,2048) : "",productos:Array.isArray(e.productos) ? e.productos.filter(function(id){return typeof id === "string";}).slice(0,3) : null} : null;
    var ep = p.empaques;
    var empaques = ep && typeof ep === "object" ? {activo:ep.activo === true,mensaje:String(ep.mensaje || "").slice(0,160),ids:Array.isArray(ep.ids)?ep.ids.filter(x=>typeof x==="string"):[],productos:Array.isArray(ep.productos)?ep.productos.filter(x=>typeof x==="string"):null,porProducto:Object.fromEntries(Object.entries(ep.porProducto || {}).filter(([k,v])=>Array.isArray(v)).map(([k,v])=>[k,v.filter(x=>typeof x==="string")]))} : null;
    if (!texto && !estados.length && !especial && !empaques) return null;
    var promo = { texto: texto, hasta: /^\d{4}-\d{2}-\d{2}$/.test(p.hasta || "") ? p.hasta : "" };
    if (estados.length) promo.estados = estados;
    if (especial) promo.especialAtemporal = especial;
    if (empaques) promo.empaques = empaques;
    return promo;
  }

  function listaEstados(promo) {
    return Array.isArray(promo?.estados) ? promo.estados : promo?.estado ? [promo.estado] : [];
  }
  function estadosActivos(promo) {
    return listaEstados(normalizarPromo(promo)).filter(function (estado) { return Date.parse(estado.hasta) > Date.now() && (!estado.desde || Date.parse(estado.desde) <= Date.now()); });
  }

  async function actualizarPromoParcial(id, cambios) {
    var sb = client();
    if (!sb) throw new Error("Supabase no está configurado.");
    var consulta = await sb.from("restaurantes").select("promo").eq("id", id).single();
    if (consulta.error) throw consulta.error;
    var anterior = consulta.data.promo;
    var promo = normalizarPromo(Object.assign({}, anterior, typeof cambios === "function" ? cambios(anterior) : cambios));
    var guardarPromo = sb.from("restaurantes").update({promo:promo}).eq("id", id);
    guardarPromo = anterior == null ? guardarPromo.is("promo", null) : guardarPromo.eq("promo", JSON.stringify(anterior));
    var resultado = await guardarPromo.select("id");
    if (resultado.error) throw resultado.error;
    if (!resultado.data.length) throw new Error("El local cambió o no tienes permiso. Vuelve a intentarlo.");
    return promo;
  }

  // Almuerzo del día (o null).
  function normalizarAlmuerzo(a) {
    if (!a || typeof a !== "object") return null;
    return {
      activo: !!a.activo,
      titulo: a.titulo ? String(a.titulo) : "Almuerzo del día",
      desc: a.desc ? String(a.desc) : "",
      precio: Number(a.precio) || 0,
      fecha: a.fecha ? String(a.fecha) : "",
      foto: a.foto ? String(a.foto) : "",
      grupos: Array.isArray(a.grupos) ? a.grupos.map(function (g) {
        var grupo = {
          nombre: g && g.nombre ? String(g.nombre) : "Opciones",
          tipo: g && g.tipo ? String(g.tipo) : "unico",
          opciones: Array.isArray(g && g.opciones) ? g.opciones.map(function (op) {
            var o = { n: String(op.n || ""), agotado: !!op.agotado };
            if (/^assets\/doble-capricho\/[a-z0-9-]+\.webp$/.test(op.foto || "")) o.foto = op.foto;
          if (Number(op.precio) > 0) o.precio = Number(op.precio);
            return o;
          }) : [],
        };
        if (g && g.mostrarSi) grupo.mostrarSi = g.mostrarSi;
        if (g && g.opcional) grupo.opcional = true;
        if (g && g.obligatorio) grupo.obligatorio = true;
        return grupo;
      }) : [],
    };
  }

  // Horario: { lun: {abre:"11:00", cierra:"22:00"} | null, ..., dom }.
  // Devuelve null si no hay ningún día configurado.
  var DIAS = ["lun", "mar", "mie", "jue", "vie", "sab", "dom"];
  var RE_HORA = /^([01]\d|2[0-3]):[0-5]\d$/;
  function normalizarHorario(h) {
    if (!h || typeof h !== "object") return null;
    var out = {}, alguno = false;
    DIAS.forEach(function (d) {
      var x = h[d];
      if (x && RE_HORA.test(x.abre || "") && RE_HORA.test(x.cierra || "")) {
        out[d] = { abre: x.abre, cierra: x.cierra };
        alguno = true;
      } else {
        out[d] = null;
      }
    });
    return alguno ? out : null;
  }

  /* ---------------- Operaciones de administración ----------------- */

  // Escribe una fila y, si la base de datos no tiene alguna columna (porque
  // aún no se ejecutó el SQL de mejoras), la quita y reintenta. Así guardar
  // NUNCA falla por una columna nueva.
  async function escribirResiliente(hacer, fila) {
    for (var intento = 0; intento < 4; intento++) {
      var res = await hacer(fila);
      if (!res.error) return res;
      var m = String(res.error.message || "").match(/Could not find the '([^']+)' column/i) ||
              String(res.error.message || "").match(/column "?([a-z_]+)"? .*does not exist/i);
      if (m && m[1] in fila) {
        columnasFaltantes[m[1]] = true;
        fila = Object.assign({}, fila);
        delete fila[m[1]];
        continue;
      }
      throw res.error;
    }
    throw new Error("No se pudo guardar.");
  }

  // Un negocio en el formato de la tabla.
  function restauranteAFila(rest) {
    return {
      id: rest.id,
      nombre: rest.nombre,
      cat: rest.cat,
      tiempo: rest.tiempo,
      abierto: !!rest.abierto,
      color: rest.color || "#3b82f6",
      descripcion: rest.desc || "",
      logo: rest.logo || "",
      logo_ajuste: window.LogoGhost ? LogoGhost.guardar(rest.logoAjuste, rest.logoPos) : (rest.logoAjuste === "logo" ? "logo" : "foto"),
      visible: rest.visible !== false,
      promo: normalizarPromo(rest.promo),
      whatsapp: normalizarWhatsapp(rest.whatsapp) || null,
      transferencia: String(rest.transferencia || "").trim() || null,
      carta: normalizarCarta(rest.carta),
      almuerzo: normalizarAlmuerzo(rest.almuerzo),
      desayuno: normalizarAlmuerzo(rest.desayuno),
      horario: normalizarHorario(rest.horario),
      orden: typeof rest.orden === "number" ? rest.orden : 0,
    };
  }
  // En texto: así una copia en edición nunca cambia sin querer la versión original.
  function recordarBase(rest) { rest._base = JSON.stringify(restauranteAFila(rest)); }

  var NOMBRE_CAMPO = { nombre: "el nombre", cat: "la categoría", tiempo: "el tiempo", abierto: "si recibe pedidos", color: "el color",
    descripcion: "la descripción", logo: "la foto de perfil", logo_ajuste: "la foto de perfil", visible: "si está publicado", promo: "la promoción",
    whatsapp: "el WhatsApp", transferencia: "los datos de transferencia", almuerzo: "el almuerzo", desayuno: "el desayuno", horario: "el horario", orden: "el orden" };

  // Solo lo que cambié yo, junto con lo que otra persona haya cambiado mientras tanto.
  async function cambiosSinPisar(sb, fila, base, encima) {
    var Cambios = window.GhostCambios;
    var campos = Object.keys(fila).filter(function (k) { return !Cambios.igual(fila[k], base[k]); });
    if (!campos.length) return {};
    var res = await sb.from("restaurantes").select("*").eq("id", fila.id);
    if (res.error) throw res.error;
    if (!res.data || !res.data.length) throw new Error("Este negocio ya no existe o no tienes permiso para verlo.");
    var rest = filaARestaurante(res.data[0]);
    quitarIlustraciones([rest]);
    var actual = restauranteAFila(rest), enviar = {}, choques = [];
    campos.forEach(function (k) {
      enviar[k] = fila[k];
      if (encima || Cambios.igual(actual[k], base[k]) || Cambios.igual(actual[k], fila[k])) return;
      if (k !== "carta") { choques.push(NOMBRE_CAMPO[k] || k); return; }
      var junta = Cambios.combinarCarta(base.carta, fila.carta, actual.carta);
      if (junta.choques.length) choques = choques.concat(junta.choques);
      else enviar.carta = junta.carta;
    });
    if (choques.length) {
      var error = new Error("Otra persona acaba de cambiar " + choques.slice(0, 3).join(", ") + ".");
      error.code = "CAMBIO_AJENO";
      throw error;
    }
    return enviar;
  }

  // Crea o actualiza un restaurante. Con { soloActualizar: true } usa UPDATE
  // (necesario para los aliados, que pueden editar pero no crear). Si el negocio
  // ya existía, envía solo lo que cambió. { encima: true } = aunque otro lo haya cambiado.
  async function guardar(rest, opciones) {
    var sb = client();
    if (!sb) throw new Error("Supabase no está configurado.");
    var fila = restauranteAFila(rest);
    var conocido = !!(rest._base && window.GhostCambios);
    var soloActualizar = conocido || !!(opciones && opciones.soloActualizar);
    var envio = conocido ? await cambiosSinPisar(sb, fila, JSON.parse(rest._base), opciones && opciones.encima) : fila;
    if (!Object.keys(envio).length) return fila;
    var res = await escribirResiliente(function (f) {
      return soloActualizar
        ? sb.from("restaurantes").update(f).eq("id", fila.id).select()
        : sb.from("restaurantes").upsert(f, { onConflict: "id" }).select();
    }, envio);
    if (soloActualizar && (!res.data || !res.data.length)) {
      throw new Error("No tienes permiso para editar este restaurante.");
    }
    // Lo que yo tengo pasa a ser mi punto de partida; lo del otro se ve al recargar la lista.
    if (window.GhostCambios) rest._base = JSON.stringify(fila);
    return res.data && res.data[0];
  }

  async function eliminar(id) {
    var sb = client();
    if (!sb) throw new Error("Supabase no está configurado.");
    var res = await sb.from("restaurantes").delete().eq("id", id);
    if (res.error) throw res.error;
    return true;
  }

  /* ------------------------------ Ajustes -------------------------- */
  // Tabla "ajustes" (clave → valor JSON): domicilios, promociones,
  // comisión, lo más pedido… Si la tabla no existe, devuelve null.

  var _ajustes = null, _ajustesPromesa = null, ajustesDisponibles = null;

  async function leerAjustes(forzar) {
    if (_ajustes && !forzar) return _ajustes;
    if (_ajustesPromesa && !forzar) return _ajustesPromesa;
    var sb = client();
    if (!sb) { ajustesDisponibles = false; return null; }
    _ajustesPromesa = (async function () {
      try {
        var res = await sb.from("ajustes").select("clave, valor");
        if (res.error) throw res.error;
        var out = {};
        (res.data || []).forEach(function (f) { out[f.clave] = f.valor; });
        _ajustes = out;
        ajustesDisponibles = true;
        return out;
      } catch (e) {
        ajustesDisponibles = false;
        if (!esNoExiste(e)) console.warn("No se pudieron leer los ajustes:", e && e.message);
        return null;
      } finally {
        _ajustesPromesa = null;
      }
    })();
    return _ajustesPromesa;
  }

  // Cambia SOLO el horario: no toca la carta ni nada más del negocio.
  async function guardarHorario(id, horario) {
    var sb = client();
    if (!sb) throw new Error("Supabase no está configurado.");
    var res = await sb.from("restaurantes").update({ horario: normalizarHorario(horario) }).eq("id", id).select("id");
    if (res.error) throw res.error;
    if (!res.data || !res.data.length) throw new Error("No tienes permiso para cambiar este negocio.");
  }

  async function guardarAjuste(clave, valor) {
    var sb = client();
    if (!sb) throw new Error("Supabase no está configurado.");
    var res = await sb.from("ajustes")
      .upsert({ clave: clave, valor: valor, actualizado: new Date().toISOString() }, { onConflict: "clave" });
    if (res.error) {
      if (esNoExiste(res.error)) {
        var e = new Error("Falta ejecutar supabase/migraciones/003_mejoras.sql en Supabase para guardar ajustes.");
        e.code = "SIN_SQL";
        throw e;
      }
      throw res.error;
    }
    if (_ajustes) _ajustes[clave] = valor;
    return true;
  }

  /* ----------------------------- Pedidos -------------------------- */

  // Código corto, fácil de dictar (sin 0/O ni 1/I): GH-7K3QPA
  function nuevoCodigo() {
    var abc = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ", s = "";
    var rnd = new Uint32Array(10);
    if (window.crypto && window.crypto.getRandomValues) window.crypto.getRandomValues(rnd);
    else for (var j = 0; j < rnd.length; j++) rnd[j] = Math.floor(Math.random() * 4294967296);
    for (var i = 0; i < rnd.length; i++) s += abc[rnd[i] % abc.length];
    return "GH-" + s;
  }

  // Crea un pedido (lo puede hacer un cliente sin cuenta).
  // IMPORTANTE: sin .select(). El cliente anónimo no tiene permiso de LEER
  // pedidos, y pedir la fila de vuelta hacía que Supabase rechazara el
  // pedido entero (los pedidos de clientes reales no llegaban al panel).
  // Solo se reintenta la RPC idempotente, nunca un INSERT sin confirmación.
  async function registrarPedidoConConfirmacion(sb, args) {
    var ultimo;
    for (var intento = 0; intento < 2; intento++) {
      var control = typeof AbortController === "function" ? new AbortController() : null;
      var timer;
      try {
        var consulta = sb.rpc("ghost_registrar_pedido", args);
        if (control && typeof consulta.abortSignal === "function") {
          consulta = consulta.abortSignal(control.signal);
          timer = setTimeout(function () { control.abort(); }, 9000);
        }
        ultimo = await consulta;
      } catch (e) {
        ultimo = {error: e, status: 0};
      } finally { clearTimeout(timer); }
      if (!ultimo.error) return ultimo;
      var status = ultimo.status;
      var err = ultimo.error;
      var red = status === 0 || [408,429,500,502,503,504,520,522,524].includes(status) ||
        (!err.code && (err.name === "AbortError" || /failed to fetch|networkerror|network request failed|load failed|aborted|fetch failed/i.test(err.message || "")));
      if (intento > 0 && err.code === "PGRST202") return {error: new Error("No se pudo verificar el envío anterior."), status: 0};
      if (!red || intento === 1) return ultimo;
      await new Promise(function (resolve) { setTimeout(resolve, 700); });
    }
    return ultimo;
  }

  async function crearPedido(pedido) {
    var sb = client();
    if (!sb) throw new Error("Supabase no está configurado.");
    var fila = {
      codigo: pedido.codigo || nuevoCodigo(),
      estado: "recibido",
      cliente: pedido.cliente || {},
      items: pedido.items || [],
      total: pedido.total || 0,
    };
    // RPC idempotente si está instalada. No usar fallback ante errores de red.
    if(pedido.huella){
      var rpc=await registrarPedidoConConfirmacion(sb,{p_codigo:fila.codigo,p_cliente:fila.cliente,p_items:fila.items,p_total:fila.total,p_huella:pedido.huella});
      if(!rpc.error){if(rpc.data!==fila.codigo)throw Error("No se pudo verificar el código.");return {codigo:fila.codigo};}
      if(rpc.error.code!=="PGRST202"){if(["23514","22023","42501"].includes(rpc.error.code))rpc.error.rechazado=true;throw rpc.error;}
    }
    if(pedido.reintento)throw Error("El registro anterior no pudo verificarse automáticamente. Consulta el código con Servicios Ghost; no se enviará otro pedido.");
    var res = await sb.from("pedidos").insert(fila);
    if (res.error) {
      if(res.error.code==="23505")throw Error("El código ya existe. Consulta su registro con Servicios Ghost antes de reenviar.");
      if(["23514","22023","42501","22P02","23502"].includes(res.error.code))res.error.rechazado=true;
      throw res.error;
    }
    return { codigo: fila.codigo };
  }

  // Lista pedidos (solo admin). estado: "todos" o uno concreto.
  // desdeISO (opcional): solo pedidos creados desde esa fecha.
  // Supabase entrega máximo 1000 filas por consulta: pedimos de a páginas
  // para que los reportes nunca se queden cortos sin avisar.
  // columnas (opcional): para consultas livianas, ej. el aviso de pedidos nuevos.
  async function listarPedidos(estado, desdeISO, columnas) {
    var sb = client();
    if (!sb) throw new Error("Supabase no está configurado.");
    var PAGINA = 1000, todos = [];
    for (var desde = 0; desde < 50000; desde += PAGINA) {
      var q = sb.from("pedidos").select(columnas || "*").order("creado_en", { ascending: false });
      if (estado && estado !== "todos") q = q.eq("estado", estado);
      if (desdeISO) q = q.gte("creado_en", desdeISO);
      var res = await q.range(desde, desde + PAGINA - 1);
      if (res.error) throw res.error;
      var filas = res.data || [];
      todos = todos.concat(filas);
      if (filas.length < PAGINA) break;
    }
    return todos;
  }

  async function actualizarEstadoPedido(id, estado, incidencia) {
    var sb = client();
    if (!sb) throw new Error("Supabase no está configurado.");
    var cambios = { estado: estado, actualizado: new Date().toISOString() };
    if (typeof incidencia === "string") cambios.incidencia = incidencia;
    var res = await sb.from("pedidos").update(cambios).eq("id", id).select();
    if (res.error) throw res.error;
    return res.data && res.data[0];
  }

  // Borra pedidos (solo admin). Devuelve cuántos se borraron de verdad: si la
  // base no tiene permiso de borrar (falta el SQL), devuelve 0 sin error.
  async function borrarPedidos(ids) {
    var sb = client();
    if (!sb) throw new Error("Supabase no está configurado.");
    if (!ids || !ids.length) return 0;
    var res = await sb.from("pedidos").delete().in("id", ids).select("id");
    if (res.error) throw res.error;
    return (res.data || []).length;
  }

  // Integración con map (si se ejecutó supabase/migraciones/006_map.sql). null = no disponible.
  async function reenviarPedidoMap(id) { return rpcAdmin("reenviar_pedido_map", { p_id: id }); }
  async function estadoEnviosMap(ids) {
    if (!ids || !ids.length) return {};
    try {
      var d = await rpcAdmin("estado_envios_map", { p_ids: ids });
      var out = {};
      (d || []).forEach(function (x) { out[x.pedido_id] = x; });
      return out;
    } catch (e) { if (e && e.code === "SIN_SQL") return null; throw e; }
  }

  // Seguimiento público: el cliente consulta SOLO el estado de su pedido
  // con el código (función segura en la base de datos, sin datos personales).
  // Devuelve el pedido, null si no existe, o lanza { code: "SIN_SQL" }.
  async function estadoPedido(codigo) {
    var sb = client();
    if (!sb) { var e0 = new Error("sin supabase"); e0.code = "SIN_SQL"; throw e0; }
    var res = await sb.rpc("estado_pedido", { p_codigo: String(codigo || "").trim().toUpperCase() });
    if (res.error) {
      if (esNoExiste(res.error)) { var e = new Error("sin función"); e.code = "SIN_SQL"; throw e; }
      throw res.error;
    }
    var d = Array.isArray(res.data) ? res.data[0] : res.data;
    return d || null;
  }

  /* -------------------------- Calificaciones ----------------------- */
  // El cliente califica su pedido entregado; la tienda ve el promedio de cada
  // local solo cuando ya tiene 5 calificaciones o más (supabase/migraciones/020).
  async function calificarPedido(codigo, estrellas) {
    var sb = client();
    if (!sb) throw new Error("Sin conexión con la tienda.");
    var res = await sb.rpc("calificar_pedido", { p_codigo: String(codigo || "").trim().toUpperCase(), p_estrellas: Number(estrellas) });
    if (res.error) throw new Error(res.error.message || "No se pudo guardar la calificación.");
    return res.data;
  }
  async function promediosCalificaciones() {
    var sb = client();
    if (!sb) return {};
    var res = await sb.rpc("promedios_calificaciones");
    if (res.error || !Array.isArray(res.data)) return {};
    var mapa = {};
    res.data.forEach(function (f) { mapa[f.restaurante_id] = { promedio: Number(f.promedio), total: f.total }; });
    return mapa;
  }

  /* ------------------------------ Fotos ---------------------------- */

  // Verifica tamaño, MIME y cabecera antes de enviar al almacenamiento.
  async function validarMedio(file, soloJpeg) {
    var permitidos = {"image/jpeg":"jpg","image/png":"png","image/webp":"webp","video/mp4":"mp4","video/webm":"webm"};
    var tipo = String(file && file.type || "").toLowerCase();
    if (!file || !Object.prototype.hasOwnProperty.call(permitidos,tipo) || (soloJpeg && tipo !== "image/jpeg") ||
        !Number.isFinite(file.size) || file.size < 12 || file.size > 20*1024*1024) {
      throw new Error("Usa JPG, PNG, WebP, MP4 o WebM de máximo 20 MB.");
    }
    var a = new Uint8Array(await file.slice(0,16).arrayBuffer());
    function bytes(pos, esperado) { return esperado.every(function(x,i){return a[pos+i]===x;}); }
    var valido = tipo==="image/jpeg" ? bytes(0,[255,216,255]) :
      tipo==="image/png" ? bytes(0,[137,80,78,71,13,10,26,10]) :
      tipo==="image/webp" ? bytes(0,[82,73,70,70]) && bytes(8,[87,69,66,80]) :
      tipo==="video/mp4" ? bytes(4,[102,116,121,112]) :
      bytes(0,[26,69,223,163]);
    if (!valido) throw new Error("El archivo no coincide con su formato de imagen o video.");
    return permitidos[tipo];
  }
  // Sube una foto al bucket y devuelve su URL pública.
  async function subirFoto(file, carpeta) {
    var sb = client();
    if (!sb) throw new Error("Supabase no está configurado.");
    var ext = await validarMedio(file, false);
    var nombre = (carpeta ? carpeta + "/" : "") +
      Date.now() + "-" + Math.random().toString(36).slice(2, 8) + "." + ext;
    var up = await sb.storage.from(SUPABASE_BUCKET).upload(nombre, file, {
      cacheControl: "31536000",   // las fotos no cambian de nombre: caché de 1 año
      upsert: false,
      contentType: file.type,
    });
    if (up.error) throw up.error;
    var pub = sb.storage.from(SUPABASE_BUCKET).getPublicUrl(nombre);
    return pub.data.publicUrl;
  }

  // Imagen que sale al compartir el enlace de la tienda (WhatsApp, Facebook…).
  // Siempre en la misma ruta: index.html apunta a ella y el panel la reemplaza.
  var RUTA_PORTADA_ENLACE = "portada/og.jpg";
  function urlPortadaEnlace() {
    return typeof SUPABASE_URL === "string" && SUPABASE_URL
      ? SUPABASE_URL + "/storage/v1/object/public/" + SUPABASE_BUCKET + "/" + RUTA_PORTADA_ENLACE : "";
  }
  async function subirPortadaEnlace(blob) {
    var sb = client();
    if (!sb) throw new Error("Supabase no está configurado.");
    await validarMedio(blob, true);
    var up = await sb.storage.from(SUPABASE_BUCKET).upload(RUTA_PORTADA_ENLACE, blob, {
      cacheControl: "300",   // 5 min: así el cambio se ve pronto
      upsert: true,
      contentType: "image/jpeg",
    });
    if (up.error) throw up.error;
    return urlPortadaEnlace();
  }

  /* ------------------------------ Auth ----------------------------- */

  async function sesionActual() {
    var sb = client();
    if (!sb) return null;
    var res = await sb.auth.getSession();
    return res.data ? res.data.session : null;
  }

  async function entrar(email, password) {
    var sb = client();
    if (!sb) throw new Error("Supabase no está configurado.");
    var res = await sb.auth.signInWithPassword({ email: email, password: password });
    if (res.error) throw res.error;
    return res.data.session;
  }

  async function salir() {
    var sb = client();
    if (!sb) return;
    await sb.auth.signOut();
  }

  // Rol del usuario con sesión: { rol: "admin" } o { rol: "aliado", restaurante_id }.
  // Si aún no se ejecutó el SQL de mejoras, todos los usuarios son admin
  // (comportamiento de antes) y se marca legado: true.
  // Devuelve null si el usuario no tiene ningún permiso asignado.
  async function miPerfil() {
    var sb = client();
    if (!sb) return null;
    var res = await sb.rpc("mi_perfil");
    if (res.error) {
      if (esNoExiste(res.error)) return { rol: "admin", legado: true };
      throw res.error;
    }
    var d = Array.isArray(res.data) ? res.data[0] : res.data;
    return d && d.rol ? d : null;
  }

  async function rpcAdmin(nombre, args) {
    var sb = client();
    if (!sb) throw new Error("Supabase no está configurado.");
    var res = await sb.rpc(nombre, args || {});
    if (res.error) {
      if (esNoExiste(res.error)) {
        var e = new Error("Falta ejecutar supabase/migraciones/003_mejoras.sql en Supabase.");
        e.code = "SIN_SQL";
        throw e;
      }
      throw res.error;
    }
    return res.data;
  }
  function listarAliados() { return rpcAdmin("listar_aliados").then(function (d) { return d || []; }); }
  function asignarAliado(email, restauranteId) {
    return rpcAdmin("asignar_aliado", { p_email: email, p_restaurante: restauranteId });
  }

  /* ----------------------------- Visitas --------------------------- */
  // Cuenta una entrada a la tienda. Anónima y silenciosa: si falla, no pasa nada.
  async function registrarVisita(datos) {
    var sb = client();
    if (!sb) return;
    datos = datos || {};
    var res = await sb.rpc("registrar_visita", {
      p_visita: datos.visita || "",
      p_pagina: datos.pagina || "tienda",
      p_ref: datos.ref || null,
      p_dispositivo: datos.dispositivo || null,
    });
    if (res.error) throw res.error;
  }

  // Resumen de visitas para el panel (solo administrador).
  function resumenVisitas(desdeISO) {
    return rpcAdmin("resumen_visitas", { p_desde: desdeISO || null }).then(function (d) { return d || {}; });
  }

  // Ventas del negocio aliado con sesión (solo totales, sin datos de clientes).
  function misVentas(desdeISO) { return rpcAdmin("mis_ventas", { p_desde: desdeISO || null }).then(function (d) { return d || {}; }); }
  function quitarAliado(email) { return rpcAdmin("quitar_aliado", { p_email: email }); }

  async function registrarReaccion(rest,estado,dispositivo,reaccion){
    var sb=client();if(!sb)return;
    var res=await sb.rpc("ghost_reaccion_estado",{p_restaurante:rest,p_estado:estado,p_dispositivo:dispositivo,p_reaccion:reaccion});
    if(res.error)throw res.error;
  }
  async function resumenReacciones(rest){
    return rpcAdmin("ghost_resumen_reacciones",{p_restaurante:rest});
  }
  window.Store = {
    registrarReaccion:registrarReaccion,
    resumenReacciones:resumenReacciones,
    supabaseDisponible: supabaseDisponible,
    listar: listar,
    guardar: guardar,
    eliminar: eliminar,
    leerAjustes: leerAjustes,
    guardarAjuste: guardarAjuste,
    guardarHorario: guardarHorario,
    ajustesDisponibles: function () { return ajustesDisponibles; },
    _ajustesCache: function () { return _ajustes || {}; },
    // Solo las que la base de datos rechazó al guardar (seguro).
    columnasRechazadas: function () { return Object.keys(columnasFaltantes); },
    columnasFaltantes: function () {
      var faltan = Object.keys(columnasFaltantes);
      if (columnasTabla) ["horario", "desayuno", "visible", "logo_ajuste", "promo", "whatsapp", "transferencia"].forEach(function (c) {
        if (columnasTabla.indexOf(c) === -1 && faltan.indexOf(c) === -1) faltan.push(c);
      });
      return faltan;
    },
    nuevoCodigo: nuevoCodigo,
    normalizarWhatsapp: normalizarWhatsapp,
    crearPedido: crearPedido,
    listarPedidos: listarPedidos,
    actualizarEstadoPedido: actualizarEstadoPedido,
    borrarPedidos: borrarPedidos,
    reenviarPedidoMap: reenviarPedidoMap,
    estadoEnviosMap: estadoEnviosMap,
    estadoPedido: estadoPedido,
    calificarPedido: calificarPedido,
    promediosCalificaciones: promediosCalificaciones,
    actualizarPromoParcial: actualizarPromoParcial,
    estadosActivos: estadosActivos,
    subirFoto: subirFoto,
    urlPortadaEnlace: urlPortadaEnlace,
    subirPortadaEnlace: subirPortadaEnlace,
    llegoDeLaNube: llegoDeLaNube,
    sesionActual: sesionActual,
    entrar: entrar,
    salir: salir,
    miPerfil: miPerfil,
    listarAliados: listarAliados,
    asignarAliado: asignarAliado,
    quitarAliado: quitarAliado,
    misVentas: misVentas,
    registrarVisita: registrarVisita,
    resumenVisitas: resumenVisitas,
  };
})();
