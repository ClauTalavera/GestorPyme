# GestorPyme

Aplicación web privada para un despacho contable. Permite administrar clientes, cotizaciones, pagos y cobranza, enviar correos y consultar un tablero y un reporte mensual.

Proyecto del curso **Programación Asistida con Inteligencia Artificial**.

## Qué incluye

- Inicio de sesión con Google (Clerk).
- Clientes: alta, edición, búsqueda, perfil y desactivación sin borrar el historial.
- Cotizaciones: conceptos, IVA 16 %, folio automático, estados, PDF y filtros.
- Pagos y cobranza: pagos parciales, cartera pendiente y recordatorio de pago.
- Correos al enviar o aprobar una cotización (Resend).
- Tablero con indicadores y reporte mensual exportable a CSV.

## Tecnologías

- SvelteKit (JavaScript) y Tailwind CSS
- Prisma sobre PostgreSQL (Supabase)
- Clerk, Resend, Zod y pdf-lib
- Publicación en Render con `@sveltejs/adapter-node`

## Cómo correrlo en local

1. Copia `.env.example` a `.env` y completa los valores reales.
2. Instala dependencias: `npm install`
3. Genera el cliente de Prisma: `npx prisma generate`
4. Arranca el servidor: `npm run dev`

Variables que espera el proyecto (solo los nombres):

- `DATABASE_URL`
- `PUBLIC_CLERK_PUBLISHABLE_KEY`
- `CLERK_SECRET_KEY`
- `PUBLIC_CLERK_SIGN_IN_URL`
- `PUBLIC_CLERK_SIGN_IN_FALLBACK_REDIRECT_URL`
- `PUBLIC_CLERK_SIGN_UP_FALLBACK_REDIRECT_URL`
- `RESEND_API_KEY`
- `FROM_EMAIL`

No subas el archivo `.env`. No contiene el repositorio claves reales.

## Compilación

```sh
npm run build
```

En Render el build es `npm install && npx prisma generate && npm run build` y el arranque es `node build/index.js`.
