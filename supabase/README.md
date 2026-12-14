# Base de datos (Supabase)

Las migraciones están numeradas y se ejecutan **en orden** en
Supabase → **SQL Editor → New query → pegar → Run**.

| # | Archivo | Qué hace |
|---|---|---|
| 001 | `migraciones/001_setup.sql` | Tabla `restaurantes`, bucket `fotos` y permisos básicos. |
| 002 | `migraciones/002_pedidos.sql` | Tabla `pedidos`. |
| 003 | `migraciones/003_mejoras.sql` | Horarios, ajustes, perfiles/roles (admin y aliado), seguimiento y ventas. |
| 004 | `migraciones/004_pedidos_aliados.sql` | Los aliados ven y avanzan solo sus pedidos. |
| 005 | `migraciones/005_visitas.sql` | Contador de visitas anónimo. |
| 006 | `migraciones/006_map.sql` | **Opcional.** Envía cada pedido nuevo a map (requiere `pg_net` y configurar el secreto). |
| 007 | `migraciones/007_estabilidad.sql` | Registro idempotente de pedidos, modo mantenimiento y reacciones. |
| 008 | `migraciones/008_seguridad_pedidos.sql` | Validación de precios y entrega en el servidor. |
| 009 | `migraciones/009_seguridad_catalogo.sql` | Validador de precios contra la carta (variantes, adiciones, empaques). |
| 010 | `migraciones/010_seguridad_checkout.sql` | Activa la validación de carta y menús del día en cada pedido. |
| 011 | `migraciones/011_seguridad_roles_medios.sql` | Reduce privilegios y restringe fotos y datos de entrega. |
| 012 | `migraciones/012_seguridad_seguimiento.sql` | Límite de pedidos por minuto y seguimiento sin datos sensibles. |

| 013 | `migraciones/013_ghost_chat.sql` | Ghost Chat: conversaciones privadas, permisos, lectura, Realtime y fotos. Piloto inactivo por defecto. Ver `GHOST-CHAT.md`. |

| 014 | `migraciones/014_ghost_chat_piloto_cuentas.sql` | Acceso temporal solo al chat, sin perfiles administrativos. |

Todas se pueden volver a ejecutar sin borrar datos (`create or replace`,
`if not exists`, `drop … if exists`). Una migración posterior puede
redefinir una función de una anterior: **la versión vigente es la del
número más alto**.

## ¿Qué tengo aplicado?

Ejecuta `verificar.sql` (solo lee). Muestra cada migración como `OK` o
`FALTA` y qué objeto falta. Aplica las que falten en orden.

## Cambios nuevos

Crea el siguiente número (`015_descripcion.sql`), escríbelo para que se
pueda ejecutar varias veces y añade una línea en `verificar.sql` con un
objeto que solo exista después de aplicarlo.
