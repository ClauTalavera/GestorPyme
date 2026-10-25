import { formatoFecha } from '#lib/clientes.js';
import { fechaCampo } from '#lib/cotizaciones.js';
import {
	correoValido,
	estadosConRecordatorio,
	inicioDeDiaCobranza,
	notaRecordatorioEnProceso,
	notaRecordatorioEnviado,
	notaRecordatorioFallido,
	prefijoRecordatorioEnviado,
	saldoPendienteCentavos
} from '#lib/recordatorio.js';
import {
	asuntoRecordatorioPago,
	enviarRecordatorioPago,
	envioDeRecordatorioPermitido,
	htmlRecordatorioPago
} from '#lib/server/correo.js';
import { prisma } from '#lib/server/prisma.js';

const seleccion = {
	id: true,
	numero: true,
	estado: true,
	fecha: true,
	total: true,
	cliente: { select: { id: true, nombre: true, empresa: true, correo: true } },
	pagos: { select: { monto: true } }
};

// Entradas del historial que cuentan para el límite diario: enviadas y en proceso.
const cuentanParaElLimite = [
	{ nota: { startsWith: prefijoRecordatorioEnviado } },
	{ nota: { startsWith: notaRecordatorioEnProceso } }
];

function leerCotizacion(db, id) {
	return db.cotizacion.findUnique({ where: { id }, select: seleccion });
}

// Todo lo que se envía sale de la base de datos, nunca de lo que mande el navegador.
function evaluar(cotizacion) {
	if (!cotizacion) return { ok: false, motivo: 'no-existe' };
	if (!estadosConRecordatorio.includes(cotizacion.estado)) {
		return { ok: false, motivo: 'sin-saldo' };
	}
	const saldo = saldoPendienteCentavos(cotizacion.total, cotizacion.pagos);
	if (saldo.pendiente <= 0) return { ok: false, motivo: 'sin-saldo' };
	if (!correoValido(cotizacion.cliente.correo)) return { ok: false, motivo: 'sin-correo-cliente' };

	return {
		ok: true,
		datos: {
			cotizacionId: cotizacion.id,
			clienteId: cotizacion.cliente.id,
			estado: cotizacion.estado,
			numero: cotizacion.numero,
			fechaCotizacion: formatoFecha(`${fechaCampo(cotizacion.fecha)}T12:00:00.000Z`),
			total: saldo.total / 100,
			pagado: saldo.pagado / 100,
			pendiente: saldo.pendiente / 100,
			cliente: { nombre: cotizacion.cliente.nombre, correo: cotizacion.cliente.correo.trim() }
		}
	};
}

function recordatorioDelDia(db, clienteId, ahora) {
	return db.historialCot.findFirst({
		where: {
			creadoEn: { gte: inicioDeDiaCobranza(ahora) },
			cotizacion: { clienteId },
			OR: cuentanParaElLimite
		},
		select: { id: true }
	});
}

// Clientes que ya recibieron un recordatorio hoy (para deshabilitar el botón en Cobranza).
export async function clientesConRecordatorioHoy(ahora = new Date()) {
	const registros = await prisma.historialCot.findMany({
		where: { creadoEn: { gte: inicioDeDiaCobranza(ahora) }, OR: cuentanParaElLimite },
		select: { cotizacion: { select: { clienteId: true } } }
	});
	return [...new Set(registros.map((registro) => registro.cotizacion.clienteId))];
}

export async function vistaPreviaRecordatorio(cotizacionId, ahora = new Date()) {
	const evaluada = evaluar(await leerCotizacion(prisma, cotizacionId));
	if (!evaluada.ok) return evaluada;

	const { datos } = evaluada;
	const permiso = envioDeRecordatorioPermitido();
	let bloqueo = permiso.permitido ? null : permiso.motivo;
	if (!bloqueo && (await recordatorioDelDia(prisma, datos.clienteId, ahora))) bloqueo = 'ya-hoy';

	return {
		ok: true,
		para: datos.cliente.correo,
		clienteNombre: datos.cliente.nombre,
		numero: datos.numero,
		pendiente: datos.pendiente,
		asunto: asuntoRecordatorioPago(datos),
		// El logo del correo va adjunto; en la vista previa se toma de la carpeta pública.
		html: htmlRecordatorioPago({ ...datos, incluyeLogo: true }).replace(
			'cid:logo-gestorpyme',
			'/logo-gestorpyme.png'
		),
		bloqueo
	};
}

// Envía un recordatorio con estas garantías:
// - Los datos salen de la base de datos y se vuelven a revisar dentro de un bloqueo.
// - El bloqueo de la fila del cliente hace que dos solicitudes simultáneas se esperen: la
//   segunda ya ve la reserva de la primera y no envía nada.
// - Primero se reserva el registro en el historial y después se envía el correo, para no
//   mantener el bloqueo abierto mientras se espera a Resend.
export async function enviarRecordatorio(cotizacionId, usuarioId, ahora = new Date()) {
	const previa = evaluar(await leerCotizacion(prisma, cotizacionId));
	if (!previa.ok) return previa;

	const permiso = envioDeRecordatorioPermitido();
	if (!permiso.permitido) return { ok: false, motivo: permiso.motivo };

	const reserva = await prisma.$transaction(
		async (tx) => {
			await tx.$queryRaw`SELECT "id" FROM "Cliente" WHERE "id" = ${previa.datos.clienteId} FOR UPDATE`;
			await tx.$queryRaw`SELECT "id" FROM "Cotizacion" WHERE "id" = ${cotizacionId} FOR UPDATE`;

			const actual = evaluar(await leerCotizacion(tx, cotizacionId));
			if (!actual.ok) return actual;

			// El día se mide con el reloj de la base de datos, no con el de esta computadora.
			const [{ ahora: ahoraBase }] = await tx.$queryRaw`SELECT now() AS ahora`;
			if (await recordatorioDelDia(tx, actual.datos.clienteId, ahoraBase ?? ahora)) {
				return { ok: false, motivo: 'ya-hoy' };
			}

			const registro = await tx.historialCot.create({
				data: {
					cotizacionId,
					estadoAnterior: actual.datos.estado,
					estadoNuevo: actual.datos.estado,
					nota: notaRecordatorioEnProceso,
					usuarioId
				}
			});
			return { ok: true, datos: actual.datos, registroId: registro.id };
		},
		{ timeout: 15000 }
	);
	if (!reserva.ok) return reserva;

	const resultado = await enviarRecordatorioPago(reserva.datos);
	const nota = resultado.enviado
		? notaRecordatorioEnviado(reserva.datos.cliente.correo)
		: notaRecordatorioFallido;
	try {
		await prisma.historialCot.update({ where: { id: reserva.registroId }, data: { nota } });
	} catch {
		// Si no se pudo actualizar, la entrada queda "en proceso" y bloquea otro envío ese día.
		// Es el lado seguro: preferimos no enviar de más.
	}

	if (!resultado.enviado) return { ok: false, motivo: resultado.motivo };
	return { ok: true, correo: reserva.datos.cliente.correo, numero: reserva.datos.numero };
}
