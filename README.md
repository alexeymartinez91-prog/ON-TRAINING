# ON TRAINING

Plataforma digital premium de entrenamiento y asesoramiento deportivo.

**ENTRENAMIENTO · NUTRICIÓN · RESULTADOS**

Propietario y entrenador: Oscar (@oscar89_fit).

## Qué incluye

- **Web pública**: inicio, sobre Oscar, servicios configurables, metodología, resultados, testimonios autorizados, contacto y páginas legales.
- **Captación**: formulario multipaso de solicitud de asesoría con validación, consentimiento de privacidad y protección antispam.
- **Área privada de clientes**: plan de entrenamiento, nutrición, registro de sesiones, progreso, revisiones y notificaciones. Cada cliente solo accede a sus propios datos.
- **Panel administrativo**: indicadores, gestión de solicitudes, clientes, rutinas y ejercicios, servicios, testimonios y contenido.

Sin pagos online en esta primera versión. Sin precios, titulaciones ni resultados inventados: los servicios y testimonios los define y aprueba Oscar desde su panel.

## Arquitectura

- **Frontend**: aplicación web responsive (móvil primero), identidad visual negro / amarillo eléctrico / gris metalizado con líneas diagonales inspiradas en el logotipo.
- **Backend de producción**: Supabase (PostgreSQL + Auth + Storage) con Row Level Security.
- **Seguridad**: roles administrador/cliente validados en servidor, RLS en todas las tablas, políticas de Storage privadas, variables de entorno para claves.

### Modelo de datos

`profiles`, `services`, `consultation_requests`, `clients`, `training_plans`, `training_plan_items`, `exercises`, `workout_sessions`, `nutrition_plans`, `progress_records`, `check_ins`, `testimonials`, `notifications`.

UUID como identificadores principales y `created_at` / `updated_at` en todas las tablas.

## Puesta en producción

1. Crea un proyecto en [Supabase](https://supabase.com).
2. Ejecuta la migración de `supabase/migrations/` en el SQL Editor.
3. Crea el usuario administrador y promuévelo según la guía.
4. Configura las variables de entorno (ver `.env.example`).
5. Despliega el frontend y conecta tu dominio.

Guía completa paso a paso: [`docs/guia-despliegue-produccion.md`](docs/guia-despliegue-produccion.md).

## Datos que Oscar debe aportar antes de publicar

- Datos para el aviso legal (titular, NIF, dirección) y email de contacto.
- Servicios reales y, si quiere mostrarlos, precios.
- Testimonios con autorización por escrito de cada cliente.
- Dominio propio.

## Arquitectura futura

Preparada para incorporar pagos online, suscripciones, mensajería privada, calendario de revisiones, notificaciones automáticas y aplicación móvil.
