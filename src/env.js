import { defineEnvVars } from '@sveltejs/kit/env';

export const variables = defineEnvVars({
	DATABASE_URL: {
		description: 'Conexión PostgreSQL de Supabase'
	},
	CLERK_SECRET_KEY: {
		description: 'Secret key de Clerk. No se expone al navegador.'
	},
	RESEND_API_KEY: {
		description: 'API key de Resend. Puede quedar vacía hasta la etapa de correos.'
	},
	FROM_EMAIL: {
		description: 'Remitente de los correos transaccionales.'
	},
	PUBLIC_CLERK_PUBLISHABLE_KEY: {
		public: true,
		description: 'Publishable key de Clerk.'
	},
	PUBLIC_CLERK_SIGN_IN_URL: {
		public: true,
		description: 'Ruta de inicio de sesión.'
	},
	PUBLIC_CLERK_SIGN_IN_FALLBACK_REDIRECT_URL: {
		public: true,
		description: 'Destino después de iniciar sesión.'
	},
	PUBLIC_CLERK_SIGN_UP_FALLBACK_REDIRECT_URL: {
		public: true,
		description: 'Destino después de crear una cuenta.'
	}
});
