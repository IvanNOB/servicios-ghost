# Servicios Ghost: reglas del proyecto

Tienda de domicilios en Cartagena del Chairá (https://servicioghost.es). La usan
clientes reales, casi siempre desde el celular. HTML, CSS y JavaScript puro, más
Supabase. `main` se publica sola en GitHub Pages.

## Antes de tocar algo
1. Trabaja en una rama. A `main` solo llega lo que Ivan aprueba.
2. **Un tema por archivo, máximo 300 líneas.** Si una parte crece, divídela.
3. **Antes de crear una función, busca si ya existe** (`grep -rn "function nombre" js/`).
   Lo que usan la tienda y el panel va en `js/comun.js`.
4. No inventes productos, precios, fotos, horarios, reseñas ni formas de pago.
5. Pregunta antes de cambiar la base de datos, borrar información o publicar.
6. No mezcles este proyecto con GestionPro ni con `IvanNOB/map`.

## Qué se edita y qué se genera
| Edita esto | Se genera esto (nunca a mano) |
|---|---|
| `js/app/NN-tema.js` (tienda) | `js/app.js`, `js/app.min.js`, `js/laboratorio-app.js` |
| `js/admin/NN-tema.js` (panel) | `js/admin.js` |
| `js/ghost-chat/`, `js/ghost-chat-pedidos/`, `js/barra-dbarrio/`, `js/importar/` (`NN-tema.js`) | el `.js` del mismo nombre |
| `js/vitrina-nueva/NN-tema.js`, `css/vitrina-nueva/NN-tema.css` (interfaz de Ivan, `index.html`; la tienda anterior quedó en `clasica.html`) | `js/vitrina-nueva.js`, `css/vitrina-nueva.css` y sus `.min` |
| `css/*.css` | `css/*.min.css` |
| carta en el panel (Supabase) | `restaurantes/*.html`, `sitemap.xml` |

Las partes de `js/app/` son trozos de un mismo bloque, unidos en orden de número:
comparten variables y no llevan `import`. `js/data.js` es solo el respaldo sin internet.

## Después de cambiar algo
```bash
node scripts/construir.mjs    # une las partes, minifica y pone versiones
node scripts/verificar.mjs    # sintaxis, construcción, enlaces rotos, legales
npm test                      # recorrido del pedido en navegador
```
Agrega una prueba en `tests/` para cada comportamiento nuevo.

## Reglas de la tienda
- Pruébala a 360 px. Botones de acción de 44 px o más y nada desbordado.
- Nunca decir "Abierto" sin horario cargado: sale "Horario por confirmar" y solo
  recibe pedidos en las horas de domicilio (`estadoSinHorario`).
- El cliente siempre tiene salida a WhatsApp, también si la tienda se cae.
- Máximo 2 platos por negocio en "Lo más pedido".
- Estilos: no repitas un selector en otro archivo; cambia el que ya existe.
  Los colores salen de las variables de `css/style.css` y `css/dorado.css`.
- Cómo se ve un plato se cambia solo en `css/platos.css`; un restaurante de la portada, solo en
  `css/locales.css`. Las fotos de la carta miden siempre lo mismo: foto 4:5 que llena la tarjeta,
  con nombre, precio y botón redondo de agregar encima (interfaz nueva, enero 2027), de a dos por fila;
  Atemporal sigue con foto cuadrada arriba y texto debajo. Los platos sin foto, en su tarjeta dorada con borde.
  Nunca la foto a un lado del texto. En la portada, todo plato se pinta con `tarjetaPlato`.
  Si una foto sale corrida, se encuadra en `ENCUADRES` de `js/negocios.js`.
- Portada en celular (vitrina 2 de enero 2027, como la imagen y el archivo de Ivan; estilos en `css/vitrina.css`):
  cabecera con logo, ciudad, avisos, favoritos y Mi cuenta; especial a lo ancho con el precio como botón; buscador
  con filtros; categorías con ícono; "Estados"; "Promociones" (fila con foto); "Establecimientos" (fila, foto arriba
  y texto debajo); Lo más pedido; menú del día; cómo funciona y la fila de WhatsApp de Servicios Ghost al final.
  Abajo 5 botones: Inicio, Locales, Chat (locales con Ghost Chat y WhatsApp), Pedidos (seguimiento) y Carrito.
  No la reordenes sin que él lo pida.
  El especial rota entre
  los locales de `ESPECIALES_SEMANA` (`js/negocios.js`) y solo muestra los que estén en la Vitrina.
- "Tu pedido" va en 3 pasos dentro de la misma hoja (`renderSheet` y `js/app/18-pasos-del-pedido.js`, estilos en
  `css/pedido.css`): 1 Carrito, 2 Entrega (entrega, datos y pago), 3 Resumen (totales y enviar). El formulario es uno
  solo: lo escrito no se pierde al moverse, y si falta un dato el botón de enviar lleva al paso y al campo que falta.
- Sin adornos de relleno: nada de emojis ni flechas en botones y títulos, ni el mismo ícono repetido.
  Plato sin foto = solo texto. El mensaje de WhatsApp sí conserva sus emojis.
- Velocidad: la tienda abre con la copia guardada en el celular y se actualiza por detrás
  (`GhostComun.leerCopia`). En una pintada, calcula las listas una sola vez y no por cada plato.
- Los logos se muestran livianos desde `assets/logos/`; los crea `scripts/logos.mjs` al publicar.
- Mascota dentro de la tienda: fantasma blanco (`assets/inicio/ghost.webp`).
- Las reglas de un negocio concreto van en `js/negocios.js`.

## Reglas del panel
- Los locales entran desde la tienda: "Mi cuenta" y el pie de página ("Para negocios", `negocios/index.html`). No quites esos accesos.
- Guardar un negocio pasa siempre por `Store.guardar`: envía solo lo que cambió y junta lo que otra persona
  haya cambiado (`js/cambios.js`). Nunca escribas la fila completa por otro lado.
- Si un plato u opción gana un dato nuevo, agrégalo a `leerEditor` (`js/admin/10-guardar.js`) o se pierde al guardar.
- "Valor de los pedidos" = no cancelados. Comisión y domicilios = solo entregados.

- Un pedido se atiende desde su tarjeta (`tarjetaPedidoHTML`, `js/admin/18-pedidos-tarjeta.js`): datos en renglones con rótulo (`datoTarjeta`),
  abajo siempre los mismos botones y todas las de una fila con la misma altura. El paso siguiente es un toque
  y siempre se puede deshacer. Los estados se cambian solo con `cambiarEstadoPedido`.
- Menú del día: se publica tocando fichas (`js/admin/11-menu-partes.js`), nunca escribiendo códigos. "Sin sopa" se guarda como el grupo
  "Opción" y la sopa con `mostrarSi`, que es lo que valida la base de datos.
- Íconos del panel: solo `gaIcon`. Nada de emojis ni flechas, salvo en los textos que salen a WhatsApp.
- Estilos del panel por tema: `css/pedidos-admin.css`, `css/empaques-admin.css`, `css/atemporal-admin.css`,
  `css/aliado-admin.css` (menú y "Mi negocio"). No van dentro de `admin.html`.
- El aliado en el celular tiene abajo Pedidos, Mensajes, Mi negocio y Menú del día; lo demás se abre desde los cuadros de "Mi negocio".
  Si agregas una sección nueva para aliados, agrega también su cuadro en `js/admin/12-tablero-aliado.js`.
  El horario y las fotos que faltan se guardan desde ahí (`js/admin/13-horario-y-fotos-aliado.js`), sin abrir el editor de la carta.

## Central de despacho (`central/`)
- `central/index.html` + `central/central.js`: entrada con la misma sesión del panel. Solo un administrador recibe la llave
  (tabla `central_llave`) y con ella descifra `central/central.enc` en el celular.
- `central.enc` se arma en el proyecto del mapa (`IvanNOB/map`, `node lab/cloud.js`): no se edita aquí. La llave nunca va al repositorio.
- La central solo lee pedidos; lo único que escribe es la ubicación de un local (`central_ubicaciones`).

## Todavía por mejorar
- `js/admin/15-clics.js` pasa de 300 líneas porque es una sola función.
- `js/mapa-admin.js`, `js/store.js`, `css/style.css` y `css/admin.css` siguen grandes.
- `css/dorado.css` se partió en `dorado.css` (carta) y `dorado-vistas.css` (portada en celular, escritorio y cabecera), que carga justo después.
- `js/data.js` es solo datos de respaldo y no cuenta para el límite.
