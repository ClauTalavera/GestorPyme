import { error } from '@sveltejs/kit';
import { z } from 'zod';
import { fechaCampo, pesosDesdeCentavos } from '#lib/cotizaciones.js';
import {
	centavosDeCaptura,
	centavosDeMonto,
	diasAntiguedad,
	fechaCalendarioValida,
	fechaHoyCobranza,
	metodosPago,
	puedeRegistrarPago
} from '#lib/cobranza.js';
import { prisma } from '#lib/server/prisma.js';

const pagoSchema = z.object({
	monto: z.string().trim().min(1, 'El monto es obligatorio.'),
	fecha: z
		.string()
		.trim()
		.regex(/^\d{4}-\d{2}-\d{2}$/, 'La fecha es obligatoria.'),
	metodo: z
		.string()
		.trim()
		.refine((valor) => metodosPago.includes(valor), 'Selecciona un método de pago.'),
	referencia: z
		.string()
		.trim()
		.max(120, 'La referencia es demasiado larga.')
		.transform((valor) => (valor === '' ? null : valor))
});

function erroresDePago(zodError) {
	/** @type {Record<string, string>} */
	const errores = {};
	for (const issue of zodError.issues) {
		const campo = issue.path[0];
		if (typeof campo === 'string' && !errores[campo]) errores[campo] = issue.message;
	}
	return errores;
}

function fechaAlmacenada(valor) {
	return new Date(`${valor}T12:00:00.000Z`);
}

async function bloquearCotizacion(tx, cotizacionId) {
	return tx.$queryRaw`
		SELECT "estado"::text AS estado, "total"::text AS total
		FROM "Cotizacion"
		WHERE "id" = ${cotizacionId}
		FOR UPDATE
	`;
}

export async function registrarPago(cotizacionId, entrada, usuarioId) {
	const revisado = pagoSchema.safeParse(entrada);
	const values = {
		monto: String(entrada.monto ?? ''),
		fecha: String(entrada.fecha ?? ''),
		metodo: String(entrada.metodo ?? ''),
		referencia: String(entrada.referencia ?? '')
	};
	if (!revisado.success) {
		return { ok: false, errores: erroresDePago(revisado.error), values };
	}

	if (!fechaCalendarioValida(revisado.data.fecha)) {
		return { ok: false, errores: { fecha: 'La fecha no es válida.' }, values };
	}
	if (revisado.data.fecha > fechaHoyCobranza()) {
		return {
			ok: false,
			errores: { fecha: 'La fecha no puede ser posterior a hoy en Chihuahua.' },
			values
		};
	}

	const montoCentavos = centavosDeCaptura(revisado.data.monto);
	if (montoCentavos === null) {
		return {
			ok: false,
			errores: { monto: 'Captura un monto mayor que cero, con hasta dos decimales.' },
			values
		};
	}

	return prisma.$transaction(async (tx) => {
		const filas = await bloquearCotizacion(tx, cotizacionId);
		if (filas.length === 0) error(404, 'No encontramos esa cotización.');

		const estado = filas[0].estado;
		if (!puedeRegistrarPago(estado)) {
			return {
				ok: false,
				mensaje: 'Solo se registran pagos de cotizaciones aprobadas o facturadas.',
				errores: {},
				values
			};
		}

		const pagos = await tx.pago.findMany({
			where: { cotizacionId },
			select: { monto: true }
		});
		const pagadoCentavos = pagos.reduce((suma, pago) => suma + centavosDeMonto(pago.monto), 0);
		const pendienteCentavos = centavosDeMonto(filas[0].total) - pagadoCentavos;
		if (montoCentavos > pendienteCentavos) {
			return {
				ok: false,
				mensaje: 'El monto supera el saldo pendiente.',
				errores: { monto: 'El monto supera el saldo pendiente.' },
				values
			};
		}

		await tx.pago.create({
			data: {
				cotizacionId,
				monto: pesosDesdeCentavos(montoCentavos),
				fecha: fechaAlmacenada(revisado.data.fecha),
				metodo: revisado.data.metodo,
				referencia: revisado.data.referencia
			}
		});

		const quedaEnCero = pendienteCentavos - montoCentavos === 0;
		if (quedaEnCero) {
			await tx.cotizacion.update({
				where: { id: cotizacionId },
				data: { estado: 'PAGADA' }
			});
			await tx.historialCot.create({
				data: {
					cotizacionId,
					estadoAnterior: estado,
					estadoNuevo: 'PAGADA',
					usuarioId
				}
			});
		}

		return { ok: true, pagada: quedaEnCero };
	});
}

export async function eliminarPago(cotizacionId, pagoId) {
	return prisma.$transaction(async (tx) => {
		const filas = await bloquearCotizacion(tx, cotizacionId);
		if (filas.length === 0) error(404, 'No encontramos esa cotización.');
		if (filas[0].estado === 'PAGADA') {
			return {
				ok: false,
				mensaje: 'No se pueden eliminar los pagos de una cotización pagada.'
			};
		}

		const pago = await tx.pago.findFirst({
			where: { id: pagoId, cotizacionId },
			select: { id: true }
		});
		if (!pago) return { ok: false, mensaje: 'No encontramos ese pago.' };

		await tx.pago.delete({ where: { id: pagoId } });
		return { ok: true };
	});
}

export async function listarCobranza(ahora = new Date()) {
	const hoy = fechaHoyCobranza(ahora);
	const cotizaciones = await prisma.cotizacion.findMany({
		where: { estado: { in: ['APROBADA', 'FACTURADA'] } },
		include: {
			cliente: { select: { nombre: true, empresa: true } },
			pagos: { select: { monto: true } }
		}
	});

	const filas = [];
	let carteraPendiente = 0;
	let carteraVencida = 0;
	for (const cotizacion of cotizaciones) {
		const totalCentavos = centavosDeMonto(cotizacion.total);
		const pagadoCentavos = cotizacion.pagos.reduce(
			(suma, pago) => suma + centavosDeMonto(pago.monto),
			0
		);
		const pendienteCentavos = totalCentavos - pagadoCentavos;
		if (pendienteCentavos <= 0) continue;

		const fecha = fechaCampo(cotizacion.fecha);
		const dias = diasAntiguedad(fecha, hoy);
		carteraPendiente += pendienteCentavos;
		if (dias >= 31) carteraVencida += pendienteCentavos;
		filas.push({
			id: cotizacion.id,
			numero: cotizacion.numero,
			estado: cotizacion.estado,
			clienteId: cotizacion.clienteId,
			clienteNombre: cotizacion.cliente.empresa
				? `${cotizacion.cliente.nombre} · ${cotizacion.cliente.empresa}`
				: cotizacion.cliente.nombre,
			total: totalCentavos / 100,
			pagado: pagadoCentavos / 100,
			pendiente: pendienteCentavos / 100,
			dias
		});
	}

	filas.sort((a, b) => b.dias - a.dias || a.numero.localeCompare(b.numero, 'es-MX'));

	return {
		filas,
		carteraPendiente: carteraPendiente / 100,
		carteraVencida: carteraVencida / 100
	};
}
