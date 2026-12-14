# Snapshot GitHub ON TRAINING — 2026-12-14 (noche)

Snapshot listo para push (texto UTF-8, sin secretos, sin `app.db`, sin blobs,
sin `node_modules`, sin datos reales de clientes). Sustituye al paquete v2 de
5 archivos: conserva sus dos migraciones y su guía (actualizada) y añade el
código fuente completo exportable, la migración consolidada, el delta v3
(TEST + traspaso) y este manifiesto.

## Estado honesto

- La app viva es el artefacto fullstack de Muse (web pública, solicitudes,
  cuentas, panel, área de cliente, modo TEST). GitHub guarda código y paquete
  de producción; **no funciona como GitHub Pages estático**.
- Este snapshot se sube a la rama `on-training-artefacto-fullstack`, creada
  desde `main` tras publicarse allí la web estática premium. `main` conserva
  `index.html`/`assets/` para GitHub Pages; el README de la rama se reconcilia
  para explicar ambas piezas sin sustituir la web pública.
- **Supabase no está conectado** y **ningún SQL de `supabase/` se ha ejecutado
  contra un PostgreSQL real**.
- Precios reales: 70 €/1 mes, 180 €/3 meses, 350 €/6 meses, 500 €/1 año.
  Pago por transferencia bancaria o efectivo, sin pasarela online.
- Biblioteca honesta: 498 ejercicios base curados (452 nombres distintos, 96
  destacados) frente a 9.614 variantes etiquetadas en la app viva (9.600 al
  sembrar una base nueva + 14 ejercicios v1 conservados), 16 grupos,
  22 equipamientos. Demo interactiva etiquetada DEMO.
- Sin foto, titulación, testimonios, datos legales ni IBAN de Oscar
  inventados: pendientes de que él los aporte.

## Verificación del flujo (entorno aislado, 2026-12-14)

Con base de datos nueva y las acciones reales del servidor: solicitud pública
con código OT → configuración admin → solicitud TEST → conversión a cliente →
pago manual → plan → login cliente → sesión/serie/progreso/check-in/mensaje/
nutrición → escenario TEST completo → limpieza TEST (login TEST imposible
después) → traspaso admin (un solo uso, sesión anterior invalidada). Todo en
verde. La cuenta admin viva no se probó: su contraseña solo la conoce quien
hizo la configuración inicial; el camino seguro está en la web
(«Acceso» → panel → «Modo prueba TEST» → «Limpiar datos TEST», y «Cuenta y
traspaso» para Oscar). El modo TEST no envía email, WhatsApp ni Instagram.

## Archivos (34 + este manifiesto)

| Ruta | Bytes |
|---|---:|
| `.env.example` | 523 |
| `.gitignore` | 294 |
| `README.md` | 6209 |
| `client/build.mjs` | 361 |
| `client/index.html` | 2148 |
| `client/src/Admin.tsx` | 127852 |
| `client/src/App.tsx` | 16529 |
| `client/src/ClientArea.tsx` | 58561 |
| `client/src/Public.tsx` | 62859 |
| `client/src/Showcase.tsx` | 24262 |
| `client/src/api.ts` | 935 |
| `client/src/globals.d.ts` | 290 |
| `client/src/main.tsx` | 1151 |
| `client/src/theme.css` | 5092 |
| `client/src/ui.tsx` | 6316 |
| `client/tsconfig.json` | 430 |
| `docs/guia-despliegue-produccion.md` | 13521 |
| `docs/produccion.md` | 2872 |
| `drizzle/0001_initial.sql` | 265 |
| `drizzle/0002_on_training_platform.sql` | 5805 |
| `drizzle/0003_exercise_catalog_level_source_search.sql` | 468 |
| `drizzle/0004_planes_precios_y_pagos.sql` | 2608 |
| `drizzle/0005_modo_prueba_y_traspaso_admin.sql` | 459 |
| `drizzle/meta/_journal.json` | 816 |
| `package.json` | 874 |
| `server/src/actions.ts` | 110735 |
| `server/src/catalog.ts` | 50947 |
| `server/src/schema.ts` | 10601 |
| `server/tsconfig.json` | 343 |
| `supabase/migrations/20261214000000_on_training_init.sql` | 33353 |
| `supabase/migrations/20261214010000_on_training_v2_planes_pagos.sql` | 12897 |
| `supabase/migrations/20261214020000_on_training_v3_test_traspaso.sql` | 1687 |
| `supabase/migrations/20261214_on_training.sql` | 11234 |
| `tsconfig.base.json` | 635 |

Total sin manifiesto: 573932 bytes. Si el push tiene límite por llamada,
subir en lotes: (1) raíz + docs + supabase + drizzle, (2) `server/`,
(3) `client/` (Admin.tsx y ClientArea.tsx son los archivos grandes).

## Qué queda fuera y por qué

- `client/src/assets/` (logo.png 52837, hero.jpg 135808, meal.jpg 280443,
  row.jpg 134616): binarios; el push de texto UTF-8 no los lleva. Subirlos con
  un clon git normal para que el código compile fuera de Muse.
- `@hatch/space-sdk`: no está en npm; `package.json` del snapshot lo omite y
  usa versiones de registro (lucide-react 0.469.0). Sin el SDK y sin los
  assets, el repo es código de referencia + paquete de producción, no un
  build autónomo todavía.
- `app.db`, blobs/fotos, `node_modules/`, builds (`client/dist*`,
  `server/dist`), auditorías y metadatos de Muse (`space.json`, DATA-PLAN):
  datos y artefactos locales, nunca al repositorio.
- Ningún secreto: `.env.example` solo lleva marcadores.

## Migraciones Supabase (elegir una ruta, nunca ambas)

- Instalación nueva: `20261214_on_training.sql` (consolidada, 20 tablas).
- Ya ejecutada la ruta v2 (init + v2): solo el delta
  `20261214020000_on_training_v3_test_traspaso.sql`.
