import { withClerkHandler } from 'svelte-clerk/server';
import { opcionesRelojClerk } from '#lib/clerk.js';
import { isClerkConfigured } from '#lib/server/env.js';

export const handle = isClerkConfigured()
	? withClerkHandler(opcionesRelojClerk)
	: async ({ event, resolve }) => {
			event.locals.auth = () => ({ userId: null });
			return resolve(event);
		};
