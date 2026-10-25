import { fail, redirect } from '@sveltejs/kit';
import { fechaHoyCobranza } from '#lib/cobranza.js';
import { estadosCotizacion } from '#lib/cotizaciones.js';
import { cambiarEstadoCotizacion, obtenerCotizacion, usuarioDe } from '#lib/server/cotizaciones.js';
import { eliminarPago, registrarPago } from '#lib/server/pagos.js';

const avisos = {
	creada: 'La cotización se guardó en borrador.',
	actualizada: 'La cotización se actualizó.',
	estado: 'El estado se actualizó.',
	enviada: 'La cotización quedó enviada y el correo salió al cliente.',
	'sin-correo':
		'La cotización quedó enviada. El correo no se envió porque Resend todavía no está configurado.',
	'correo-fallo': 'La cotización quedó enviada, pero el correo no pudo enviarse.',
	aprobada: 'La cotización quedó aprobada y el correo de aprobación salió al cliente.',
	'aprobada-sin-correo':
		'La cotización quedó aprobada. El correo no se envió porque Resend todavía no está configurado.',
	'aprobada-correo-fallo': 'La cotización quedó aprobada, pero el correo no pudo enviarse.',
	pago: 'El pago se registró.',
	pagada: 'El pago se registró y la cotización quedó pagada.',
	'pago-eliminado': 'El pago se eliminó y el saldo se actualizó.'
};

export async function load({ params, url }) {
	const cotizacion = await obtenerCotizacion(params.id);
	const codigo = url.searchParams.get('aviso') ?? '';
	return { cotizacion, aviso: avisos[codigo] ?? '', hoy: fechaHoyCobranza() };
}

export const actions = {
	cambiarEstado: async ({ locals, params, request, url }) => {
		const usuarioId = usuarioDe(locals);
		if (!usuarioId) return fail(401, { mensaje: 'Inicia sesión para continuar.' });

		const estado = String((await request.formData()).get('estado') ?? '');
		if (!estadosCotizacion.includes(estado)) {
			return fail(400, { mensaje: 'Esa transición de estado no está permitida.' });
		}

		const resultado = await cambiarEstadoCotizacion(params.id, estado, usuarioId, url.origin);
		if (!resultado.ok) return fail(400, { mensaje: resultado.mensaje });

		let aviso = 'estado';
		if (estado === 'ENVIADA') {
			if (resultado.correo?.motivo === 'sin-configurar') aviso = 'sin-correo';
			else if (resultado.correo?.motivo === 'error') aviso = 'correo-fallo';
			else aviso = 'enviada';
		}
		if (estado === 'APROBADA') {
			if (resultado.correo?.motivo === 'sin-configurar') aviso = 'aprobada-sin-correo';
			else if (resultado.correo?.motivo === 'error') aviso = 'aprobada-correo-fallo';
			else aviso = 'aprobada';
		}

		redirect(303, `/cotizaciones/${params.id}?aviso=${aviso}`);
	},
	registrarPago: async ({ locals, params, request }) => {
		const usuarioId = usuarioDe(locals);
		if (!usuarioId) return fail(401, { mensaje: 'Inicia sesión para continuar.' });

		const formulario = await request.formData();
		const entrada = {
			monto: String(formulario.get('monto') ?? ''),
			fecha: String(formulario.get('fecha') ?? ''),
			metodo: String(formulario.get('metodo') ?? ''),
			referencia: String(formulario.get('referencia') ?? '')
		};
		const resultado = await registrarPago(params.id, entrada, usuarioId);
		if (!resultado.ok) {
			return fail(400, {
				mensaje: resultado.mensaje ?? 'Revisa los datos del pago.',
				errores: resultado.errores ?? {},
				values: resultado.values ?? entrada
			});
		}

		redirect(303, `/cotizaciones/${params.id}?aviso=${resultado.pagada ? 'pagada' : 'pago'}`);
	},
	eliminarPago: async ({ locals, params, request }) => {
		const usuarioId = usuarioDe(locals);
		if (!usuarioId) return fail(401, { mensaje: 'Inicia sesión para continuar.' });

		const pagoId = String((await request.formData()).get('pagoId') ?? '');
		const resultado = await eliminarPago(params.id, pagoId);
		if (!resultado.ok) return fail(400, { mensaje: resultado.mensaje });

		redirect(303, `/cotizaciones/${params.id}?aviso=pago-eliminado`);
	}
};
