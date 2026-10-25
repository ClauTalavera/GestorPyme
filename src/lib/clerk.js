import { dev } from '$app/env';

// El reloj de esta computadora va adelantado y no se puede sincronizar sin
// permisos de administrador. Sin tolerancia, Clerk da el token por vencido
// al nacer y /sign-in entra en un bucle. Los 20 minutos existen solo con
// `vite dev`: `dev` lo fija SvelteKit según el comando, no según una variable
// de entorno. En `vite build` el objeto queda vacío y Clerk usa 5 segundos.
export const opcionesRelojClerk = dev ? { clockSkewInMs: 20 * 60 * 1000 } : {};
