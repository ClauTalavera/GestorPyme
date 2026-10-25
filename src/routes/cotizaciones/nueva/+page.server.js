import { fail, redirect } from '@sveltejs/kit';
import {
	cotizacionSchema,
	crearCotizacion,
	erroresDeCotizacion,
	listarClientesActivos,
	usuarioDe,
	valoresDeCotizacion
} from '#lib/server/cotizaciones.js';

export async function load() {
	const hoy = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Mexico_City' }).format(
		new Date()
	);
	return {
		clientes: await listarClientesActivos(),
		valores: {
			clienteId: '',
			fecha: hoy,
			vencimiento: '',
			notas: '',
			conceptos: [{ descripcion: '', cantidad: '1', precioUnitario: '' }]
		}
	};
}

export const actions = {
	default: async ({ locals, request }) => {
		const values = valoresDeCotizacion(await request.formData());
		const usuarioId = usuarioDe(locals);
		if (!usuarioId) {
			return fail(401, { values, errors: { clienteId: 'Inicia sesión para continuar.' } });
		}

		const parsed = cotizacionSchema.safeParse(values);
		if (!parsed.success) {
			return fail(400, { values, errors: erroresDeCotizacion(parsed.error) });
		}

		const resultado = await crearCotizacion(parsed.data, usuarioId);
		if (!resultado.ok) {
			return fail(400, { values, errors: { [resultado.campo]: resultado.mensaje } });
		}

		redirect(303, `/cotizaciones/${resultado.id}?aviso=creada`);
	}
};
