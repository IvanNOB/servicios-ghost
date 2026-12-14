# Ghost Chat

## Acceso desde las cartas

Las cartas con un aliado asignado abren Ghost Chat como invitado. El aliado responde desde **Mensajes** en el panel de su propio restaurante. La sesión de invitado dura 30 días y se reutiliza al abrir otra carta, con una conversación privada por restaurante. Las cuentas de prueba quedan aisladas de las conversaciones públicas.

Aplicar las migraciones en orden y desplegar la función `ghost-chat-invitado` con verificación JWT. La migración 016 habilita la disponibilidad según la asignación del aliado y conserva las pausas existentes. Para pausar una carta, guardar su fila en `ghost_chat_pilotos` con `invitados=false`; si aún no tiene fila, insertarla con `activo=true` e `invitados=false`.

Los pasos siguientes corresponden al entorno de pruebas privado.

## Pedidos desde la conversación

La migración 017 habilita la carta en el chat de invitados y el botón **Tomar pedido** del aliado. El cliente puede solicitar productos. El aliado elige la entrega y el pago y envía una propuesta. Una corrección invalida la propuesta anterior. Solo el cliente de ese hilo puede confirmar la última propuesta. La confirmación solicita nombre y celular y registra la venta una vez mediante el checkout habitual. El campo total del panel sigue siendo el subtotal de productos y el domicilio se almacena aparte.

Las tarjetas se generan con la columna de mensajes protegida por RLS. La entrada de texto no se interpreta como un pedido. El carrito convencional sigue independiente. La recogida fuera de Atemporal requiere la propuesta exacta del aliado. Las cuentas privadas de prueba y supervisión no pueden registrar ventas desde Ghost Chat.

Para probar la integración con PostgreSQL, ejecutar `supabase/tests/ghost_chat_pedidos.sql` tras las migraciones en la base de pruebas. El bloque revierte sus datos de ejemplo.

## Estado y alcance del piloto original

Rama de desarrollo: `ghost-chat-piloto`. No activar en producción hasta completar la lista de salida. El módulo no modifica carrito, pedidos, productos, pagos, reparto, roles existentes ni registros de cartas. No hay IA, mensajes automáticos ni servicios externos adicionales.

- `supabase/migraciones/013_ghost_chat.sql`: tablas, RPC, RLS, recibos, presencia, publicación Realtime y bucket privado.
- `ghost-chat.html`, `js/ghost-chat.js`, `css/ghost-chat.css`: cliente, bandeja de restaurante y supervisión técnica.
- `js/ghost-chat-integracion.js`: monta un botón en la ficha y otro en el panel en modo piloto, abre un diálogo con la interfaz independiente; no intercepta el checkout.
- `supabase/tests/`: base PostgreSQL descartable con roles simulados y prueba de aislamiento.
- `tests/ghost-chat.test.mjs`: prueba de interfaz con API simulada.
- `.github/workflows/ghost-chat-piloto.yml`: construye los derivados y ejecuta verificaciones, pruebas de seguridad y regresión.

## Arquitectura y seguridad

El cliente de chat usa Supabase Auth con una clave de almacenamiento de sesión independiente de la del panel; el aliado usa su sesión existente. Para el piloto no existe registro público. Se autorizan explícitamente cuentas de prueba sin perfil de administrador/aliado como clientes, y cuentas de prueba con perfil aliado del restaurante correspondiente. Un administrador obtiene únicamente contadores técnicos, nunca mensajes ni imágenes mediante la API del módulo. La base de datos comprueba `auth.uid()`, la pertenencia a la conversación y el restaurante incluso si se manipula la interfaz. Se revocó la escritura directa de las tablas del chat. Los mensajes se envían por RPC, con límites de longitud y frecuencia, e identificador idempotente por envío.

El historial vive en PostgreSQL. Supabase Realtime avisa de nuevos mensajes y cambios de lectura, con consultas de respaldo cada cinco segundos; los recibos se marcan al visualizar la conversación en primer plano. La presencia de un aliado significa un latido reciente del panel de chat (75 s); no equivale al horario de apertura ni garantiza atención inmediata. Las notificaciones son indicadores dentro de la plataforma mientras el chat está abierto o cargado en una pestaña. No son notificaciones push con navegador cerrado.

Adjuntos: JPEG, PNG y WebP, máximo 5 MB; el cliente valida firma binaria, decodifica, reduce a 1600 px y recodifica a JPEG sin metadatos. El servidor Edge de Supabase vuelve a decodificar y recodificar el JPEG, impone límites de dimensiones y bytes, autentica al remitente y solicita una reserva limitada por usuario (5 nuevas por minuto, 30 por día). El bucket privado rechaza escrituras directas de clientes y aliados; la RPC comprueba el objeto, ruta, reserva, remitente y metadatos. Las URL firmadas duran 60 segundos. Validar el flujo completo de Edge, Auth y Storage en Supabase real antes de liberar públicamente. El mantenimiento de cargas huérfanas y el presupuesto de almacenamiento se deben definir antes de abrir a todos. No eliminar conversaciones ni archivos automáticamente durante el piloto.

## Preparar un entorno de pruebas (NO producción)

1. Crear o usar un Supabase de pruebas separado de producción. Aplicar las migraciones previas necesarias en orden y después 013. No volver a aplicar migraciones de roles a una base real sin revisar su estado.
2. Crear un restaurante de prueba con id `atemporal` y dos usuarios ficticios mediante Supabase Auth. Asignar al usuario aliado el rol `aliado` de ese restaurante usando el procedimiento existente. No habilitar cuentas reales.
3. Como propietario de la base de pruebas, habilitar el piloto solo después de confirmar las cuentas. Sustituir los UUID de ejemplo por UUID reales del entorno de pruebas:

```sql
insert into public.ghost_chat_pilotos(restaurante_id,activo)
values ('atemporal',false) on conflict (restaurante_id) do nothing;
-- Reemplazar los valores antes de ejecutar. No usar cuentas reales.
insert into public.ghost_chat_accesos(restaurante_id,user_id,lado,nombre)
values ('atemporal','UUID_CLIENTE_PRUEBA','cliente','Cliente de prueba'),
       ('atemporal','UUID_ALIADO_PRUEBA','restaurante','Aliado de prueba');
update public.ghost_chat_pilotos set activo=true where restaurante_id='atemporal';
```

4. Desplegar la función `ghost-chat-foto` **solo en el Supabase de pruebas** con el CLI oficial (inicializar configuración local con `supabase init` si es necesario; `supabase functions deploy ghost-chat-foto --project-ref REF_PRUEBAS`). La función obtiene las claves anon y service-role del entorno protegido de Supabase; jamás enviarlas al navegador. Configurar el secreto `GHOST_CHAT_ORIGINS` con los orígenes HTTPS/localhost exactos autorizados, separados por comas. Revisar cuotas del plan existente: no se contrata otro proveedor.

5. Configurar `js/supabase-config.js` localmente con el URL y clave pública del entorno de pruebas (nunca publicar service-role ni credenciales privadas). Ajustar los orígenes permitidos en la CSP de `ghost-chat.html` a ese mismo entorno. Servir la rama por HTTPS o localhost, no abrir archivos directamente.
6. Cliente: `index.html?ghost-chat=piloto#r=atemporal`; abrir Hablar con el restaurante y entrar con la cuenta de prueba. Alternativa de diagnóstico: `ghost-chat.html?restaurante=atemporal`.
7. Aliado: `admin.html?ghost-chat=piloto`; iniciar sesión como aliado de prueba y abrir Mensajes. Administrador: mismo enlace con su cuenta de prueba, opción Supervisión Ghost Chat.
8. En dos navegadores o perfiles distintos, enviar y responder, comprobar historial, lectura, búsqueda, imagen, presencia, reconexión y que Fénix u otro cliente no pueda acceder. Cerrar y reabrir el chat; los mensajes deben persistir.

## Pruebas

```sh
npm ci
node scripts/construir.mjs
node scripts/verificar.mjs
npx playwright install chromium
npm test
```

La CI de esta rama usa PostgreSQL desechable con funciones y tablas simuladas de Auth/Storage. No sustituye pruebas en Supabase real. La prueba Playwright de Ghost Chat usa una API simulada, no un servicio de mensajería real. El workflow original de verificación espera los archivos derivados actualizados; al preparar la PR final, ejecutar la construcción y confirmar sus cambios antes de fusionar.

## Criterios obligatorios antes de publicar

- CI de seguridad y regresión sin errores, incluidos todos los pedidos existentes.
- Verificar migración, Auth, RLS, Realtime y Storage en un entorno Supabase de pruebas, incluyendo intentos directos con dos restaurantes y dos clientes, carga manipulada, MIME/tamaño inválido y URL firmada.
- Verificar que ningún usuario real puede acceder al piloto, que al desactivar el piloto se cierra el acceso y que los historiales no se mezclan.
- Verificar la función de validación de adjuntos en Supabase, cuotas, retención, notificaciones con la pestaña abierta y manejo de reconexión.
- Revisar diseño móvil/escritorio y regresión de checkout, pagos, domicilios y cartas.
- Solo cuando estén superadas estas pruebas: decidir incorporación a `main` y configuración de lanzamiento. La migración inicial mantiene el piloto desactivado y el enlace solo aparece con el parámetro de piloto.

## Desactivar sin borrar mensajes

```sql
update public.ghost_chat_pilotos set activo=false where restaurante_id='atemporal';
```

El módulo deja de autorizar acceso. Para retirar la interfaz, eliminar únicamente las dos referencias a `ghost-chat.css` y `ghost-chat-integracion.js` de index/admin y volver a construir. No eliminar tablas ni bucket sin una política de conservación y copia.

## Segunda etapa

El futuro envío de productos se diseñará como una referencia de catálogo (id de restaurante y producto), validada por el backend y entregada al carrito existente. Esta rama no crea carritos, pedidos, precios paralelos ni convierte conversaciones en pedidos automáticamente.

## Prueba integral con Supabase local

El workflow `Ghost Chat - Supabase real de pruebas` usa la CLI oficial para levantar Auth, PostgreSQL, PostgREST, Realtime, Storage y Edge en un runner descartable, aplica las migraciones existentes y crea cuentas sintéticas. El script `supabase/tests/ghost_chat_e2e.mjs` rechaza URL remotas; no usa datos o credenciales de producción. Comprueba WebSocket real, RLS, respuesta humana, adjuntos, invalidación de cargas directas y persistencia. Las pruebas no requieren contratar otro proyecto de Supabase. La publicación sigue condicionada al resultado real de estas verificaciones.

## Acceso de prueba sin perfil administrativo

La migración 014 permite autorizar una cuenta de restaurante exclusivamente para Ghost Chat mediante `solo_chat=true` y `vence_en` obligatorio en la autorización. Debe carecer de perfil admin o aliado. El acceso independiente es `ghost-chat.html?modo=aliado&acceso=piloto&restaurante=atemporal` y usa su propia sesión. Las cuentas cliente pueden tener igualmente una fecha de expiración. No se conceden permisos sobre pedidos reales. Los aliados de producción conservan el requisito de perfil y autorización individual. No guardar contraseñas de prueba en GitHub.
