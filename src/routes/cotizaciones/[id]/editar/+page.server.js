import { fail, redirect } from '@sveltejs/kit';
import {
	actualizarCotizacion,
	cotizacionSchema,
	erroresDeCotizacion,
	listarClientesActivos,
	obtenerCotizacion,
	usuarioDe,
	valoresDeCotizacion,
	valoresParaEditar
} from '#lib/server/cotizaciones.js';

export async function load({ params }) {
	const cotizacion = await obtenerCotizacion(params.id);
	if (cotizacion.estado !== 'BORRADOR') {
		redirect(303, `/cotizaciones/${params.id}`);
	}

	const activos = await listarClientesActivos();
	const clientes = activos.some((cliente) => cliente.id === cotizacion.cliente.id)
		? activos
		: [
				{
					id: cotizacion.cliente.id,
					nombre: cotizacion.cliente.nombre,
					empresa: cotizacion.cliente.empresa
				},
				...activos
			];

	return { cotizacion, clientes, valores: valoresParaEditar(cotizacion) };
}

export const actions = {
	default: async ({ locals, params, request }) => {
		const values = valoresDeCotizacion(await request.formData());
		if (!usuarioDe(locals)) {
			return fail(401, { values, errors: { estado: 'Inicia sesión para continuar.' } });
		}

		const parsed = cotizacionSchema.safeParse(values);
		if (!parsed.success) {
			return fail(400, { values, errors: erroresDeCotizacion(parsed.error) });
		}

		const resultado = await actualizarCotizacion(params.id, parsed.data);
		if (!resultado.ok) {
			return fail(400, { values, errors: { [resultado.campo]: resultado.mensaje } });
		}

		redirect(303, `/cotizaciones/${params.id}?aviso=actualizada`);
	}
};
