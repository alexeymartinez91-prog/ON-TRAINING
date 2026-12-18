# ON TRAINING — conexión inicial a Supabase

## Estado
La rama `migration/supabase-on-training` contiene la primera integración del área de clientes con Supabase Auth y PostgreSQL. La web pública de `main` no se modifica hasta completar las pruebas.

Proyecto Supabase: `dark-muscle-method` (región eu-central-1). La clave publishable usada en `assets/js/supabase-config.js` es pública y está limitada por las políticas RLS. Nunca añadas una service_role key al frontend.

## Qué funciona en esta fase
- Inicio de sesión con email + contraseña + código OT.
- Consulta de ficha personal.
- Guardado de peso, cintura y sesiones semanales.
- Check-in semanal guardado en base de datos.
- Exportación JSON del perfil y los registros.
- Cierre de sesión y restauración de sesión.

## Preparación de cada cliente
1. En Supabase → Authentication → Users, crea/invita al usuario con el email del cliente.
2. En SQL Editor, crea su ficha asociada al UUID real del usuario:

```sql
insert into public.on_training_client_profiles
  (client_user_id, client_code, full_name, email, plan, start_date, status)
values
  ('UUID_REAL_DE_AUTH_USER', 'OT-123456', 'Nombre del cliente',
   'cliente@email.com', '3', current_date, 'active');
```

El plan acepta `1`, `3`, `6` o `12`. El código OT debe ser único. No crees contraseñas en SQL ni compartas credenciales por chats.

## Cuenta de administrador
La tabla `public.profiles` del esquema principal admite `role = 'admin'`. Después de crear el usuario de Óscar en Authentication → Users, su fila de perfil debe promoverse desde SQL Editor:

```sql
update public.profiles set role = 'admin'
where id = 'UUID_REAL_DE_OSCAR';
```

La función `public.is_admin()` usa ese perfil para las políticas administrativas.

## Pendiente antes de publicar
- Crear/invitar la cuenta real de Óscar y al menos una cuenta de prueba.
- Probar inicio de sesión, guardar peso/check-in, exportar y cerrar sesión.
- Probar aislamiento con dos usuarios distintos.
- Completar el panel administrativo para altas/edición de clientes y planes.
- Migrar las funciones de entrenamiento, nutrición, pagos y mensajería; esta fase solo conecta el portal básico.
- Revisar la migración histórica v2: no aplicar todavía `20261214010000_on_training_v2_planes_pagos.sql`; no coincide con las columnas de la migración inicial y requiere reconciliación.
- No fusionar a `main` hasta superar las pruebas.
