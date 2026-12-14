# ON TRAINING — Guía de despliegue a producción

> **Actualización 2026-12-14 (noche):** esta guía detallada sigue válida como
> referencia paso a paso, pero el estado vigente está en `docs/produccion.md` y
> en el README. Cambios desde la v2: biblioteca honesta (498 ejercicios base
> curados, 452 nombres distintos, 96 destacados, frente a 9.614 variantes
> etiquetadas; 16 grupos, 22 equipamientos), demo interactiva etiquetada,
> modo prueba TEST aislado sin envíos externos y traspaso de administrador con
> código de un solo uso. Migraciones: instalación nueva =
> `supabase/migrations/20261214_on_training.sql`; si ya se ejecutó la ruta v2
> (init + v2 planes/pagos), ejecutar solo el delta
> `20261214020000_on_training_v3_test_traspaso.sql`. Nunca ambas rutas.
> **Supabase sigue sin conectar y ningún SQL se ha ejecutado contra un
> PostgreSQL real.**

Guía paso a paso para poner la plataforma ON TRAINING en producción real con Supabase (base de datos, autenticación y almacenamiento) y un frontend desplegado en Vercel o equivalente.

> Alcance actual (v2, 2026-12-14): web pública con planes y precios reales de Oscar (asesoría 1:1: 70 €/1 mes · 180 €/3 meses · 350 €/6 meses · 500 €/1 año), biblioteca honesta de 498 ejercicios base y 9.614 variantes etiquetadas, calculadoras, formulario de captación, área privada de clientes (sesiones, nutrición, progreso, check-ins, mensajes, pagos) y panel administrativo completo. El cobro es por **transferencia bancaria o efectivo** con registro manual de pagos en el panel; **no hay pasarela de pago online** ni app móvil.

---

## 1. Crear el proyecto Supabase

1. Entra en [supabase.com](https://supabase.com) y crea una cuenta (o inicia sesión).
2. **New project**: nombre `on-training`, contraseña de base de datos fuerte (guárdala en un gestor de contraseñas, no en chats ni en el código) y región europea (p. ej. `eu-west` / Fráncfort) para cumplir mejor el RGPD con clientes en España/UE.
3. Espera a que el proyecto termine de aprovisionarse (1–2 minutos).
4. En **Project Settings → API** anota:
   - **Project URL** (`https://<ref>.supabase.co`)
   - **anon public key** (clave pública, segura para el frontend porque RLS protege los datos)
   - **service_role key** (clave secreta: solo servidor, jamás en el frontend ni en Git)

## 2. Ejecutar las migraciones

1. Abre **SQL Editor** en el panel de Supabase.
2. Pega el contenido de `supabase/migrations/20261214000000_on_training_init.sql` y pulsa **Run**; después repite con `supabase/migrations/20261214010000_on_training_v2_planes_pagos.sql` (planes/precios reales, pagos, check-ins, mensajes, fotos, plantillas y registros).
3. Comprueba en **Table Editor** que existen las tablas: `profiles`, `clients`, `services`, `consultation_requests`, `exercises`, `training_plans`, `training_plan_items`, `plan_templates`, `workout_sessions`, `exercise_logs`, `nutrition_plans`, `nutrition_logs`, `progress_records`, `check_ins`, `messages`, `payments`, `testimonials`, `notifications`, `site_content`, `password_resets`.
4. Comprueba en **Authentication → Policies** (o en cada tabla) que **RLS está activado** en todas.
5. Comprueba en **Storage** que existe el bucket privado `client-progress`.

El script es idempotente: si algo falla a mitad, puedes corregirlo y volver a ejecutarlo entero sin duplicar objetos.

Alternativa con CLI (recomendada a futuro): guarda el archivo como `supabase/migrations/<timestamp>_initial.sql` y ejecuta `supabase db push`. Así las migraciones quedan versionadas en Git.

## 3. Crear el usuario administrador (Oscar)

1. **Authentication → Users → Add user**: crea el usuario con el email real de Oscar y una contraseña fuerte (o envíale la invitación por email).
2. Al crearse el usuario, el trigger `on_auth_user_created` genera su fila en `profiles` con rol `client`.
3. Promuévelo a administrador en el SQL Editor:

```sql
update public.profiles
set role = 'admin'
where email = 'EMAIL_REAL_DE_OSCAR';
```

4. Verifica: `select email, role from public.profiles;` debe mostrar `admin` para Oscar.
5. Activa la verificación en dos pasos (MFA) para la cuenta de Oscar en **Authentication → Providers / MFA** y en su cuenta de Supabase. La cuenta administradora es la llave de toda la plataforma.

## 4. Variables de entorno

Configúralas en Vercel (**Project → Settings → Environment Variables**) y en local en un archivo `.env.local` que **nunca** se sube a Git.

| Variable | Dónde va | Valor |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Frontend (pública) | Project URL de Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Frontend (pública) | anon public key |
| `SUPABASE_SERVICE_ROLE_KEY` | Solo servidor | service_role key — secreta |
| `NEXT_PUBLIC_SITE_URL` | Frontend | URL pública final (p. ej. `https://ontraining.es`) |
| `RESEND_API_KEY` o equivalente | Solo servidor | Solo si se activan emails transaccionales |
| `ADMIN_NOTIFICATION_EMAIL` | Solo servidor | Email que recibe aviso de solicitudes nuevas |

Reglas de oro:

- La `service_role key` **salta RLS**: solo puede usarse en código de servidor (API routes / server actions), nunca en el navegador.
- Ninguna clave secreta en el repositorio, en capturas ni en mensajes.
- Si una clave se expone, se rota de inmediato en Supabase (**Settings → API → Reset**).

## 5. Conectar el frontend

1. Instala el cliente oficial: `npm install @supabase/supabase-js` (y `@supabase/ssr` si el frontend es Next.js, recomendado para sesiones con cookies seguras).
2. Crea dos clientes:
   - **Cliente público/navegador** con la anon key: lo usan la web pública, el formulario de captación y las pantallas de cliente. RLS decide qué puede ver cada uno.
   - **Cliente servidor** con la service_role key: solo para operaciones privilegiadas puntuales (crear invitaciones, notificaciones del sistema, URLs firmadas de Storage).
3. El formulario público inserta en `consultation_requests` con la anon key; la política `requests_public_insert` solo acepta solicitudes nuevas con consentimiento de privacidad. Añade además en el servidor: validación de campos, honeypot o captcha (p. ej. Cloudflare Turnstile) y límite de envíos por IP para frenar spam.
4. Las rutas privadas (`/dashboard`, `/admin`) deben comprobar sesión en el servidor y redirigir a `/login` si no hay usuario. El rol se lee siempre de `profiles` en servidor, nunca de un valor que envíe el navegador.
5. Las fotos de progreso se suben al bucket `client-progress` bajo la carpeta `<profile_id>/...` y se muestran con **URLs firmadas** de corta duración generadas en servidor. Nunca se hacen públicas.

## 6. Despliegue del frontend (Vercel)

1. Sube el código a un repositorio privado de GitHub.
2. En [vercel.com](https://vercel.com): **Add New → Project** → importa el repositorio.
3. Configura las variables de entorno del paso 4 (Production y Preview).
4. Despliega. Vercel da una URL `*.vercel.app` para probar.
5. Prueba el flujo completo en esa URL antes de conectar el dominio: registro de solicitud, login de Oscar, alta de un cliente de prueba, login del cliente y comprobación de que **no** ve datos de otros clientes.

Alternativas equivalentes: Netlify, Cloudflare Pages o un VPS con Docker. Vercel es la opción más simple para un frontend Next.js.

## 7. Dominio propio

1. Registra el dominio (p. ej. `ontraining.es`) en un registrador.
2. En Vercel: **Project → Settings → Domains** → añade el dominio y sigue las instrucciones DNS (registro A o CNAME que indique Vercel).
3. Espera la propagación DNS y verifica el certificado HTTPS automático.
4. Actualiza `NEXT_PUBLIC_SITE_URL` y las URLs de Supabase Auth (paso 8) con el dominio final.

## 8. Configuración de Supabase Auth

En **Authentication → URL Configuration**:

- **Site URL**: la URL final con dominio.
- **Redirect URLs**: añade `https://TU_DOMINIO/auth/callback` y las rutas de recuperación de contraseña.

En **Authentication → Providers → Email**:

- Activa confirmación por email para registros (si se permite registro público; en v1 lo recomendado es **solo invitación**: desactiva el registro abierto y crea clientes desde el panel).
- Personaliza las plantillas de email (confirmación, recuperación de contraseña, invitación) con la marca ON TRAINING y en español.
- Configura un SMTP propio (p. ej. Resend, Postmark o el del dominio) para que los correos no caigan en spam y no dependan del límite del SMTP de prueba de Supabase.

Flujo de alta de clientes en v1:

1. Oscar recibe una solicitud en el panel y decide aceptarla.
2. Desde el panel (o desde Supabase Auth → Invite user) se envía la invitación al email del cliente.
3. El cliente acepta, crea su contraseña y su `profile` nace automáticamente.
4. Oscar crea su ficha en `clients` y le asigna planes.

## 9. Storage

- El bucket `client-progress` ya queda creado por la migración, privado y con políticas por carpeta de usuario.
- Límites recomendados en **Storage → Settings**: tamaño máximo por archivo (p. ej. 10 MB) y tipos MIME permitidos (imágenes JPEG/PNG/WebP).
- Las fotos de progreso son datos personales sensibles en la práctica: tratarlas con la misma confidencialidad que el resto de la ficha y nunca usarlas en marketing sin autorización expresa y separada del cliente.

## 10. Copias de seguridad y mantenimiento

- **Backups de base de datos**: el plan gratuito de Supabase incluye copias diarias con retención limitada; el plan Pro amplía retención y permite Point-in-Time Recovery. Para un negocio con clientes reales, el plan Pro es lo recomendable.
- **Exportación periódica**: programa una exportación mensual (Supabase CLI `supabase db dump`) guardada fuera de Supabase.
- **Backups de Storage**: las copias de la base de datos no incluyen los archivos del bucket; descarga periódicamente el contenido del bucket o usa una herramienta de sincronización.
- **Actualizaciones**: aplica nuevas migraciones siempre como archivos nuevos versionados, nunca editando migraciones ya aplicadas en producción.
- **Monitorización**: revisa semanalmente los logs de Auth y de la API en el panel de Supabase en busca de errores o accesos anómalos.

## 11. Datos que Oscar debe aportar antes de publicar

Sin estos datos la web no debe salir a producción, porque las páginas legales y comerciales quedarían incompletas o con información inventada:

1. **Datos identificativos para el aviso legal** (LSSI en España): nombre y apellidos o razón social, NIF/CIF, dirección, email de contacto y, si aplica, datos registrales.
2. **Email de contacto público** y, si quiere, teléfono/WhatsApp de negocio.
3. **Servicios reales que ofrece** (nombre, descripción y qué incluye cada uno) y si quiere mostrar precios públicos o solo "solicitar información".
4. **Titulación y experiencia reales** que quiera mencionar en "Sobre Oscar" (solo datos verificables; nada inventado).
5. **Testimonios autorizados por escrito** por cada cliente (nombre o anonimato pactado). Sin autorización, la sección de testimonios se publica vacía o se oculta.
6. **Fotografías propias o con licencia** para la web (evitar fotos de bancos sin licencia comercial clara).
7. **Dominio** elegido y acceso al registrador para configurar DNS.
8. **Cuenta de Supabase y de Vercel** a su nombre (o traspaso posterior), para que la plataforma sea suya.
9. **Política de cancelación y condiciones del servicio** que quiera aplicar a sus clientes (se reflejarán en los textos legales).
10. Si en el futuro cobra online: datos fiscales y cuenta de Stripe (fuera de v1).

## 12. Qué queda fuera de esta v1 (honestidad de alcance)

- **Pasarela de pago online**: no implementada por decisión de Oscar; el cobro es por transferencia o efectivo y se registra manualmente en el panel (tabla `payments`). Stripe sería una fase posterior si Oscar lo pide.
- **Mensajería privada** entrenador–cliente: implementada dentro de la plataforma (tabla `messages`); no envía emails ni push por sí sola.
- **Notificaciones automáticas por email/push**: la tabla `notifications` existe para avisos internos; el envío de emails requiere conectar un proveedor (Resend/Postmark) en una fase posterior.
- **Calendario de revisiones con reservas**: las revisiones se programan como `check_ins` con fecha, sin sistema de reserva de huecos.
- **Aplicación móvil nativa**: la web es responsive y puede instalarse como PWA si se decide; no hay app en tiendas.
- **Analítica avanzada**: se puede añadir analítica respetuosa con la privacidad (p. ej. Plausible) tras configurar el consentimiento de cookies.

## 13. Checklist final antes de abrir al público

- [ ] Migraciones ejecutadas y RLS verificado en todas las tablas
- [ ] Oscar promovido a `admin` y con MFA activado
- [ ] Registro público desactivado (solo invitación) o confirmación por email activa
- [ ] SMTP propio configurado y emails de Auth probados (invitación y recuperación)
- [ ] Variables de entorno en producción sin claves secretas en el frontend
- [ ] Dominio conectado con HTTPS y `NEXT_PUBLIC_SITE_URL` actualizado
- [ ] Aviso legal, privacidad y cookies completados con los datos reales de Oscar
- [ ] Planes y precios revisados por Oscar (70/180/350/500 €) e IBAN rellenado en el panel
- [ ] Testimonios solo con autorización escrita
- [ ] Prueba de aislamiento: un cliente de prueba no puede ver datos de otro
- [ ] Copia de seguridad inicial realizada tras el lanzamiento
