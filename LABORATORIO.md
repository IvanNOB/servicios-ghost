# Laboratorio de pruebas

Acceso: administrador general → Administración → Laboratorio de pruebas.

- Carga una copia del catálogo y ajustes mediante lecturas autorizadas. Los cambios de nombre, precio y disponibilidad se mantienen en memoria del panel, no en Supabase.
- La vista usa una copia aislada de la tienda: `js/laboratorio-app.js` y el cuerpo de `laboratorio-vista.html` se **generan** desde `js/app.js` e `index.html` con `node scripts/construir.mjs` (los cambios están en `scripts/laboratorio.mjs`). No usa configuración Supabase, SDK ni visitas, service worker, WhatsApp ni repartos. El iframe no tiene acceso al origen de la tienda; la política connect-src none y el adaptador local (`js/laboratorio-vista.js`) bloquean las comunicaciones de escritura. Las imágenes y estilos públicos se pueden cargar.
- Los pedidos GH-TEST son objetos locales, no filas de producción. La columna WhatsApp muestra el mensaje y destinatario calculados; no envía mensajes. La ubicación es ficticia.
- No edites `js/laboratorio-app.js` a mano: se sobrescribe. Para probar un cambio antes de publicarlo, hazlo en `js/app.js` en una rama, ejecuta `node scripts/construir.mjs` y ábrelo en el laboratorio de esa rama. Si `app.js` cambia una parte que el laboratorio simula, la construcción falla y dice qué ajustar en `scripts/laboratorio.mjs`. `npm test` incluye una prueba del laboratorio. No poner datos personales o secretos en archivos estáticos: el código del sitio es público.
- No usar el laboratorio como prueba de entrega real de WhatsApp, RLS o webhooks: estos servicios están deliberadamente simulados. Verificar en navegador Android/iOS y PC. Cerrar o recargar el panel descarta resultados y borradores en memoria.
