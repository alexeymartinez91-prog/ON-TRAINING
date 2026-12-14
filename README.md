# ON TRAINING

Web oficial de **ON TRAINING**, la marca de asesoramiento deportivo online personalizado 1:1 de Óscar ([@oscar89_fit](https://www.instagram.com/oscar89_fit/)).

**ENTRENAMIENTO · NUTRICIÓN · RESULTADOS**

🌐 **Web pública:** https://alexeymartinez91-prog.github.io/ON-TRAINING/

## Servicio y precios oficiales

Asesoría online personalizada 1:1 (entrenamiento + nutrición + seguimiento):

| Plan | Precio | Precio/mes |
|---|---|---|
| 1 mes | 70 € | 70,00 € |
| 3 meses | 180 € | 60,00 € |
| 6 meses | 350 € | 58,33 € |
| 12 meses | 500 € | 41,67 € |

Pago por **transferencia bancaria o efectivo**. Sin suscripción automática.

## Qué contiene la web

- **Inicio** con identidad ON TRAINING y llamada a contratar.
- **Sobre Óscar**: presentación, filosofía y forma de trabajar.
- **Asesoría online**: qué incluye el servicio 1:1.
- **Planes y precios** con selección interactiva de plan.
- **Metodología** en 5 pasos.
- **Calculadoras gratuitas**: 1RM estimado y calorías/macros orientativos.
- **Preguntas frecuentes** con acordeón.
- **Contacto**: formulario de solicitud en 3 pasos que genera el código de cliente (OT-XXXXXX) y prepara el mensaje para enviar por Instagram.
- **Área de clientes**: panel personal en el dispositivo del cliente (registro de peso/medidas/sesiones con gráfica, check-in semanal para enviar a Óscar y exportación de datos). Los datos se guardan solo en el navegador del cliente.

## Estructura del proyecto

```
index.html                  Página principal (todas las secciones)
404.html                    Página de error personalizada
assets/css/main.css         Estilos (identidad negro/carbón/amarillo)
assets/js/main.js           Interacción: planes, calculadoras, FAQ, formulario
assets/js/client-area.js    Área de clientes (panel local)
robots.txt / sitemap.xml    SEO básico
docs/                       Guía de despliegue a producción (backend)
supabase/                   Migraciones del backend de producción
.env.example                Plantilla de variables de entorno del backend
```

## Publicación

La web se publica con **GitHub Pages** desde la rama `main` (carpeta raíz). Al subir cambios a `main`, la URL pública se actualiza automáticamente.

## Backend de producción (fase siguiente)

Las carpetas `docs/` y `supabase/` contienen el paquete de producción para conectar un backend real (Supabase: PostgreSQL + Auth + Storage con RLS) con cuentas de cliente y panel de administración multi-dispositivo. Guía paso a paso en `docs/guia-despliegue-produccion.md`. La web actual funciona sin backend: el área de clientes guarda los datos en el navegador de cada cliente.

## Datos pendientes del titular

- Datos para el aviso legal completo (titular, NIF, dirección) y email de contacto.
- Foto profesional de Óscar para la sección «Sobre Óscar» (ahora se usa su identidad de marca).
- Testimonios de clientes con autorización por escrito (no se publican testimonios sin permiso).
- Dominio propio (opcional) y cuenta de administrador del backend a su nombre.

Sin titulaciones, testimonios ni resultados inventados: todo el contenido refleja el servicio y los precios reales confirmados por Óscar.
