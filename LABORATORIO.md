# Laboratorio de pruebas

Acceso: administrador general → Administración → Laboratorio de pruebas.

- Carga una copia del catálogo y ajustes mediante lecturas autorizadas. Los cambios de nombre, precio y disponibilidad se mantienen en memoria del panel, no en Supabase.
- La vista usa una copia aislada de index.html y app.js basada en aae1cd423078722fd49b2dc1e6da3b84a04dae7e. No usa configuración Supabase, SDK ni visitas, service worker, WhatsApp ni repartos. El iframe no tiene acceso al origen de la tienda; la política connect-src none y el adaptador local bloquean las comunicaciones de escritura. Las imágenes y estilos públicos se pueden cargar.
- Los pedidos GH-TEST son objetos locales, no filas de producción. La columna WhatsApp muestra el mensaje y destinatario calculados; no envía mensajes. La ubicación es ficticia.
- Para desarrollar cambios de código antes de publicar, modificar laboratorio-vista.html, js/laboratorio-app.js y los estilos específicos del laboratorio; no tocar index.html o js/app.js hasta aprobación. La copia no sincroniza automáticamente HTML/JS futuros. No poner datos personales o secretos en archivos estáticos: el código del sitio es público.
- No usar el laboratorio como prueba de entrega real de WhatsApp, RLS o webhooks: estos servicios están deliberadamente simulados. Verificar en navegador Android/iOS y PC. Cerrar o recargar el panel descarta resultados y borradores en memoria.
