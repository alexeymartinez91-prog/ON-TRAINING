# ON TRAINING

Plataforma digital premium de entrenamiento y asesoramiento deportivo.

**ENTRENAMIENTO · NUTRICIÓN · RESULTADOS**

Propietario y entrenador: Oscar (@oscar89_fit).

## Qué incluye

- **Web pública**: inicio, planes y precios reales, biblioteca navegable de 9.614 ejercicios (16 grupos, 22 equipamientos), calculadoras (1RM, calorías/macros, RIR/RPE), metodología, sobre Oscar, testimonios autorizados y páginas legales editables.
- **Captación**: formulario multipaso de solicitud con plan preseleccionado, validación en servidor, consentimiento de privacidad, protección antispam y código de solicitud OT.
- **Área privada de clientes**: plan de entrenamiento por días con registro de sesiones (peso, reps, RPE, 1RM estimado), nutrición con cumplimiento diario, progreso con medidas y fotos privadas, check-ins semanales, mensajes con Oscar y estado de pagos/renovación. Cada cliente solo accede a sus propios datos.
- **Panel administrativo**: ingresos y renovaciones, solicitudes convertibles a cliente, constructor de planes con plantillas, nutrición, biblioteca con CRUD, registro manual de pagos, bandeja de check-ins, mensajes y edición de precios/FAQ/testimonios/datos legales.

**Servicio y precios reales (confirmados por Oscar, 2026-12-14):** asesoría online personalizada 1:1 — 70 €/1 mes · 180 €/3 meses · 350 €/6 meses · 500 €/1 año. Pago por transferencia bancaria o efectivo, sin pasarela online. Sin titulaciones ni resultados inventados: los testimonios los aprueba Oscar desde su panel.

## Arquitectura

- **Frontend**: aplicación web responsive (móvil primero), identidad visual negro / amarillo eléctrico / gris metalizado con líneas diagonales inspiradas en el logotipo.
- **Backend de producción**: Supabase (PostgreSQL + Auth + Storage) con Row Level Security.
- **Seguridad**: roles administrador/cliente validados en servidor, RLS en todas las tablas, políticas de Storage privadas, variables de entorno para claves.

### Modelo de datos

`profiles`, `services`, `consultation_requests`, `clients`, `training_plans`, `training_plan_items`, `plan_templates`, `exercises`, `workout_sessions`, `exercise_logs`, `nutrition_plans`, `nutrition_logs`, `progress_records`, `check_ins`, `messages`, `payments`, `testimonials`, `notifications`, `site_content`, `password_resets`.

UUID como identificadores principales y `created_at` / `updated_at` en todas las tablas.

## Puesta en producción

1. Crea un proyecto en [Supabase](https://supabase.com).
2. Ejecuta las migraciones de `supabase/migrations/` en el SQL Editor, en orden (primero la inicial, después la v2 de planes/pagos).
3. Crea el usuario administrador y promuévelo según la guía.
4. Configura las variables de entorno (ver `.env.example`).
5. Despliega el frontend y conecta tu dominio.

Guía completa paso a paso: [`docs/guia-despliegue-produccion.md`](docs/guia-despliegue-produccion.md).

## Datos que Oscar debe aportar antes de publicar

- Datos para el aviso legal (titular, NIF, dirección), email de contacto e IBAN para las instrucciones de pago.
- Su foto para «Sobre Oscar».
- Testimonios con autorización por escrito de cada cliente.
- Dominio propio y su cuenta de administrador con su propia contraseña.

## Arquitectura futura

Preparada para incorporar pagos online, suscripciones, mensajería privada, calendario de revisiones, notificaciones automáticas y aplicación móvil.
