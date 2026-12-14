# ON TRAINING

## Qué hay en este repositorio

- Rama `main`: web pública estática premium de ON TRAINING publicada en
  GitHub Pages (`index.html`, `assets/`, `404.html`, `robots.txt`,
  `sitemap.xml`).
- Rama `on-training-artefacto-fullstack`: código fuente y paquete de
  producción de la plataforma fullstack (este README, `client/`, `server/`,
  `drizzle/`, `supabase/` y `docs/`).

La web estática de `main` no se sustituye por este snapshot: GitHub Pages
sigue sirviendo `index.html`. La plataforma fullstack necesita servidor y base
de datos, así que no funciona como página estática de GitHub Pages.

## Plataforma fullstack

Plataforma completa de asesoría online 1:1 de Oscar (entrenamiento, nutrición y
seguimiento): web pública premium, formulario de solicitud con código OT, área
privada de clientes y panel de administración.

> **Importante:** es una aplicación **fullstack con base de datos y cuentas**.
> GitHub guarda el código fuente y el paquete de producción; la app **no puede
> funcionar como página estática de GitHub Pages**. Para publicarla en un dominio
> propio hay que desplegar el servidor y conectar Supabase (ver
> `docs/produccion.md`). Supabase **todavía no está conectado** y el SQL de
> `supabase/` **no se ha ejecutado contra un PostgreSQL real**.

## Qué incluye

- **Web pública**: hero con planes reales (70 €/1 mes, 180 €/3 meses, 350 €/6
  meses, 500 €/1 año), pago por transferencia bancaria o efectivo (sin pasarela
  online), demo interactiva etiquetada, metodología, FAQ, herramientas
  (1RM, calorías/macros, RIR/RPE) y páginas legales editables.
- **Biblioteca de ejercicios honesta**: 498 ejercicios base curados en 16 grupos
  musculares (452 nombres distintos, 96 destacados) con ficha completa
  (músculos principales/secundarios, articulaciones, técnica paso a paso,
  errores comunes, alternativas, series/reps/descanso) y 9.614 variantes de
  equipamiento/agarre/ejecución etiquetadas como variantes. 22 equipamientos.
  Búsqueda, filtros y paginación en servidor.
- **Solicitud de asesoría** en 4 pasos con plan preseleccionado, validación en
  servidor, antispam y código OT de confirmación.
- **Panel de Oscar**: dashboard con ingresos por mes, solicitudes, conversión a
  cliente, pagos manuales y renovaciones, constructor de planes
  (reordenar, duplicar días, plantillas), nutrición con macros, check-ins,
  mensajes internos, servicios/precios, ejercicios, testimonios autorizados y
  contenido/legal editable.
- **Área privada del cliente**: plan por días, registro de sesiones y series
  con 1RM estimado, nutrición con adherencia, progreso con medidas y foto
  privada, check-ins, mensajes, plan/pagos e IBAN solo con sesión.
- **Modo prueba TEST aislado**: solicitud TEST o escenario completo etiquetado,
  notificaciones solo internas (sin email/WhatsApp/Instagram) y limpieza total
  de datos TEST con un botón. Borrado completo de cliente en cascada.
- **Traspaso de administrador**: código de un solo uso para que Oscar active su
  cuenta con su propio email y contraseña, sin compartir contraseñas.
- **Seguridad**: contraseñas con hash PBKDF2, sesiones con token hasheado,
  roles validados en servidor; cada cliente solo ve sus datos.

## Estructura

```
client/src/        React + TypeScript (App, Public, Showcase/demo+biblioteca base,
                   ClientArea, Admin, ui, theme)
server/src/        Acciones del servidor (actions.ts), esquema (schema.ts),
                   catálogo de ejercicios base y variantes (catalog.ts)
drizzle/           Migraciones SQLite de la app (0001–0005)
supabase/          Migración PostgreSQL/Supabase para producción (sin ejecutar)
docs/produccion.md Guía de despliegue a producción
.env.example       Variables de entorno (sin secretos)
```

## Ejecución

Esta versión corre dentro del entorno de Muse (artefacto web fullstack):
cliente React + acciones de servidor tipadas + base de datos propia. No incluye
la base de datos (`app.db`), ni secretos, ni datos de clientes: el repositorio
solo lleva código fuente y documentación.

El snapshot de GitHub es texto UTF-8 (código `client/`, `server/`, `drizzle/`,
configuración y documentación). Las imágenes binarias (`client/src/assets/`:
logo y fotos) no viajan en el push de texto y hay que subirlas con un clon git
normal; el SDK `@hatch/space-sdk` tampoco está en npm. Por eso el repositorio
es el código fuente completo de referencia y el paquete de producción, no un
`bun install && bun run build` autónomo fuera de Muse todavía.

Para producción fuera de Muse: seguir `docs/produccion.md` (Supabase Auth +
Postgres con RLS + Storage privado + despliegue con HTTPS).

## Verificación del flujo (2026-12-14)

Probado de punta a punta en un entorno aislado con base de datos nueva
(migraciones `drizzle/0001–0005` + acciones reales del servidor): solicitud
pública con código OT, configuración de administrador, solicitud TEST,
conversión a cliente, pago manual por transferencia, plan, login del cliente,
sesión, serie con RPE, progreso, check-in, mensaje, cumplimiento de nutrición,
escenario TEST completo, limpieza TEST (el login del cliente TEST deja de
funcionar) y traspaso de administrador (código de un solo uso, sesión anterior
invalidada, código no reutilizable). En la base de datos nueva la biblioteca
siembra 9.600 variantes (600 × 16 grupos); en la app viva son 9.614 porque se
conservan 14 ejercicios de la v1.

No probado en vivo con la cuenta de administrador actual: su contraseña la
creó quien hizo la configuración inicial y no se conoce fuera de esa persona
(no se fuerza ni se pide por chat). El camino seguro está en la propia web:
«Acceso» → entrar como administrador → «Modo prueba TEST» → crear escenario →
entrar como cliente TEST → volver y «Limpiar datos TEST»; y «Cuenta y
traspaso» para que Oscar active su cuenta con su propio email y contraseña.

## Datos pendientes de Oscar

Foto, titulaciones (no se inventa ninguna), testimonios autorizados, datos
legales (nombre, NIF, dirección), IBAN, email de contacto y su cuenta de
administrador definitiva (traspaso con código desde el panel).
