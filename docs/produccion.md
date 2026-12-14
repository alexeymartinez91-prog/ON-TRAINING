# ON TRAINING — guía de producción

Estado real (14/12/2026): la app funciona completa dentro de Muse (web pública,
solicitudes, cuentas, panel, área de cliente, modo TEST). **Supabase no está
conectado** y el SQL de `supabase/migrations/` **no se ha ejecutado contra un
PostgreSQL real**: es el paquete listo para ejecutar y revisar.

GitHub guarda **código y documentación**, no la app en ejecución: es fullstack
con base de datos, no una página estática de GitHub Pages.

## Pasos para publicar en un dominio propio

1. **Cuentas a nombre de Oscar**: Supabase, dominio y hosting deben ser suyos.
2. Crear el proyecto en Supabase; guardar URL y claves en variables de entorno
   (ver `.env.example`). La clave `service_role` solo en servidor.
3. Ejecutar la migración en el SQL Editor, **una sola de las dos rutas**:
   - Instalación nueva: `supabase/migrations/20261214_on_training.sql`
     (consolidada: 20 tablas con UUID, índices, `is_test`, `admin_transfers`,
     Row Level Security y políticas base).
   - Si ya se ejecutaron las migraciones v2 del repositorio
     (`20261214000000_on_training_init.sql` y
     `20261214010000_on_training_v2_planes_pagos.sql`), ejecutar solo el delta
     `20261214020000_on_training_v3_test_traspaso.sql` (añade `is_test`,
     `admin_transfers` y `site_content`).
   Nunca ejecutar la consolidada encima de la ruta v2. Revisar y probar las
   políticas con dos usuarios (cliente y administrador) antes de abrir al
   público: cliente = solo sus filas vía `auth.uid()`; administrador = rol en
   `profiles` comprobado en servidor.
4. Activar Supabase Auth (email + contraseña) y la recuperación por email.
   Crear el bucket **privado** de Storage para fotos de progreso, con políticas
   por usuario.
5. Adaptar la capa de datos: las acciones de `server/src/actions.ts` ya
   replican el modelo y las reglas de acceso; en producción se sustituye el
   almacenamiento propio por Supabase (Postgres + Auth + Storage) manteniendo
   las mismas validaciones de servidor.
6. Desplegar frontend + servidor con HTTPS en el dominio de Oscar.
7. Completar en el panel («Contenido y legal»): nombre legal, NIF, dirección,
   email de contacto e IBAN. Sin esos datos, las páginas legales muestran
   «pendiente de completar por Oscar».
8. Traspaso de administrador: desde el panel («Cuenta y traspaso») generar el
   código y que Oscar active su cuenta con su email y contraseña. Limpiar los
   datos TEST antes de abrir.
9. Antes de lanzar: copia de seguridad, prueba de acceso cruzado entre dos
   clientes, revisión de privacidad/cookies y prueba del flujo completo
   (solicitud → cliente → pago manual → plan → login → sesión/check-in).

## Cobro

Manual por transferencia bancaria o efectivo, con registro de pagos y
renovaciones en el panel. No hay pasarela online en esta versión.
