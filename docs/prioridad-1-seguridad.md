# Prioridad 1 — fase 1 (2026-12-03)
 
Migración `supabase-prioridad1-fase1.sql` aplicada en producción. No volver a habilitar INSERT directo en pedidos al ejecutar SQL antiguos.
 
## Verificado
- 294 pedidos y 294 códigos distintos antes y después; índice único de código ya existente.
- INSERT de anon/authenticated revocado; ejecución de RPC de registro conservada.
- Prueba negativa de precio incorrecto de artículo de catálogo sin empaque: rechazada antes de insertar, sin generar pedido ni notificar a repartidores.
- Seguimiento público sin notas, tarjeta ni incidencia de texto libre.
- Inmutabilidad adicional de id, fecha de creación y huella para aliados.
- Código de tienda conserva reintento idempotente y carrito ante errores.
 
## Cambios de frontend pendientes de publicación
- Sin fallback de INSERT directo; solo RPC con huella.
- Desbloqueo de intento ante rechazo definitivo; conservar el código ante respuesta incierta.
- Consentimiento para recordar datos de entrega y opción de borrar los datos locales.
- Versiones de recursos y service worker actualizadas.
 
## Pendientes críticos antes de cerrar P1
1. Implementar un contrato estructurado de carrito para combos, opciones, adiciones, empaques, menús diarios y tarifas de domicilio; validar y reconstruir precios y disponibilidad exclusivamente con el catálogo en el servidor. No activar rechazo general de IDs dinámicos hasta probar estos casos. La protección actual de precios solo cubre IDs exactos sin empaque.
2. Sustituir lectura de filas completas de pedidos por una RPC/vista que proyecte las líneas de cada aliado; comprobar edición de estados de pedidos compartidos sin romper el panel. Añadir límites contra pedidos automatizados y verificación de identidad adecuada.
3. Pruebas de integración de pedido válido, pago, regalo, varios restaurantes, conexión lenta, reintento tras recargar, notificación al panel y al mapa en un entorno aislado. No generar pedidos reales para probar.
4. Plan Supabase Free confirmado. No hay evidencia verificable de una copia externa restaurable; verificar en el panel, crear exportación cifrada fuera del proyecto y hacer restauración de prueba. No guardar datos de clientes ni claves en GitHub.
5. Revisar advertencias del asesor de seguridad, en especial funciones SECURITY DEFINER accesibles y protección de contraseñas filtradas.
