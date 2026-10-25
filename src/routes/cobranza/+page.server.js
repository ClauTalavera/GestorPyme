import { fail, redirect } from '@sveltejs/kit';
import { usuarioDe } from '#lib/server/cotizaciones.js';
import { datosTransferencia } from '#lib/server/correo.js';
import { listarCobranza } from '#lib/server/pagos.js';
import { clientesConRecordatorioHoy, enviarRecordatorio } from '#lib/server/recordatorios.js';

const avisos = {
	'recordatorio-enviado': { tipo: 'exito', texto: 'El recordatorio de pago se envió al cliente.' },
	'recordatorio-ya-hoy': {
		tipo: 'error',
		texto: 'Ese cliente ya recibió un recordatorio hoy. Solo se permite uno por día.'
	},
	'recordatorio-sin-saldo': {
		tipo: 'error',
		texto: 'La cotización ya no tiene saldo pendiente, así que no se envió el recordatorio.'
	},
	'recordatorio-sin-correo-cliente': {
		tipo: 'error',
		texto: 'El cliente no tiene un correo válido. Corrígelo en su perfil.'
	},
	'recordatorio-sin-configurar': {
		tipo: 'error',
		texto: 'El correo no se envió porque Resend todavía no está configurado.'
	},
	'recordatorio-datos-de-prueba': {
		tipo: 'error',
		texto:
			'No se envió: los datos bancarios son de prueba y solo pueden usarse con el remitente de prueba de Resend.'
	},
	'recordatorio-error': {
		tipo: 'error',
		texto: 'El recordatorio no pudo enviarse. Puedes intentarlo de nuevo.'
	},
	'recordatorio-no-existe': { tipo: 'error', texto: 'No encontramos esa cotización.' }
};

export async function load({ url }) {
	const cobranza = await listarCobranza();
	const clientesHoy = new Set(await clientesConRecordatorioHoy());
	return {
		...cobranza,
		filas: cobranza.filas.map((fila) => ({
			...fila,
			recordatorioHoy: clientesHoy.has(fila.clienteId)
		})),
		datosDePrueba: datosTransferencia.provisional,
		aviso: avisos[url.searchParams.get('aviso') ?? ''] ?? null
	};
}

export const actions = {
	enviarRecordatorio: async ({ locals, request }) => {
		const usuarioId = usuarioDe(locals);
		if (!usuarioId) return fail(401, { mensaje: 'Inicia sesión para continuar.' });

		const cotizacionId = String((await request.formData()).get('cotizacionId') ?? '');
		const resultado = await enviarRecordatorio(cotizacionId, usuarioId);

		const clave = `recordatorio-${resultado.ok ? 'enviado' : resultado.motivo}`;
		redirect(303, `/cobranza?aviso=${clave in avisos ? clave : 'recordatorio-error'}`);
	}
};
