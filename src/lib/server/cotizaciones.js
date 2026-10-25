import { error } from '@sveltejs/kit';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { centavosDeMonto } from '#lib/cobranza.js';
import {
	calcularCotizacion,
	fechaCampo,
	pesosDesdeCentavos,
	puedeTransicionar
} from '#lib/cotizaciones.js';
import {
	enviarCotizacionAprobada,
	enviarCotizacionEnviada,
	notaDeFalloCorreo
} from '#lib/server/correo.js';
import { prisma } from '#lib/server/prisma.js';

const fechaPattern = /^\d{4}-\d{2}-\d{2}$/;

const conceptoSchema = z.object({
	descripcion: z.string().trim().min(1, 'La descripción es obligatoria.').max(300),
	cantidad: z.coerce
		.number({ error: 'La cantidad debe ser un número.' })
		.positive('La cantidad debe ser mayor que cero.')
		.max(99999999.99, 'La cantidad es demasiado grande.'),
	precioUnitario: z.coerce
		.number({ error: 'El precio debe ser un número.' })
		.min(0, 'El precio no puede ser negativo.')
		.max(9999999999.99, 'El precio es demasiado grande.')
});

export const cotizacionSchema = z
	.object({
		clienteId: z.string().trim().min(1, 'Selecciona un cliente.'),
		fecha: z.string().trim().regex(fechaPattern, 'La fecha es obligatoria.'),
		vencimiento: z
			.string()
			.trim()
			.transform((valor) => (valor === '' ? null : valor))
			.refine((valor) => valor === null || fechaPattern.test(valor), {
				message: 'La fecha de vencimiento no es válida.'
			}),
		notas: z
			.string()
			.trim()
			.max(2000, 'Las notas son demasiado largas.')
			.transform((valor) => (valor === '' ? null : valor)),
		conceptos: z.array(conceptoSchema).min(1, 'Agrega al menos un concepto.')
	})
	.refine((datos) => datos.vencimiento === null || datos.vencimiento >= datos.fecha, {
		message: 'El vencimiento no puede ser anterior a la fecha.',
		path: ['vencimiento']
	});

export function usuarioDe(locals) {
	const auth = typeof locals.auth === 'function' ? locals.auth() : null;
	return auth?.userId ?? null;
}

export function erroresDeCotizacion(zodError) {
	/** @type {Record<string, string>} */
	const errores = {};
	for (const issue of zodError.issues) {
		const campo = issue.path[0] === 'conceptos' ? 'conceptos' : issue.path[0];
		if (typeof campo === 'string' && !errores[campo]) errores[campo] = issue.message;
	}
	return errores;
}

export function valoresDeCotizacion(formData) {
	const descripciones = formData.getAll('descripcion');
	const cantidades = formData.getAll('cantidad');
	const precios = formData.getAll('precioUnitario');
	const conceptos =
		descripciones.length === 0
			? []
			: descripciones.map((descripcion, indice) => ({
					descripcion: String(descripcion),
					cantidad: String(cantidades[indice] ?? ''),
					precioUnitario: String(precios[indice] ?? '')
				}));

	return {
		clienteId: String(formData.get('clienteId') ?? ''),
		fecha: String(formData.get('fecha') ?? ''),
		vencimiento: String(formData.get('vencimiento') ?? ''),
		notas: String(formData.get('notas') ?? ''),
		conceptos
	};
}

function fechaAlmacenada(valor) {
	return new Date(`${valor}T12:00:00.000Z`);
}

function dinero(centavos) {
	return pesosDesdeCentavos(centavos);
}

async function clienteActivo(id) {
	return prisma.cliente.findFirst({
		where: { id, activo: true },
		select: { id: true }
	});
}

async function siguienteNumero(tx, fecha) {
	const anio = fecha.slice(0, 4);
	const prefijo = `COT-${anio}-`;
	const existentes = await tx.cotizacion.findMany({
		where: { numero: { startsWith: prefijo } },
		select: { numero: true }
	});
	let maximo = 0;
	for (const existente of existentes) {
		const consecutivo = Number(existente.numero.slice(prefijo.length));
		if (Number.isInteger(consecutivo) && consecutivo > maximo) maximo = consecutivo;
	}
	return `${prefijo}${String(maximo + 1).padStart(3, '0')}`;
}

function datosConceptos(filas) {
	return filas.map((fila) => ({
		descripcion: fila.descripcion,
		cantidad: fila.cantidad,
		precioUnitario: fila.precioUnitario,
		subtotal: dinero(fila.subtotalCentavos)
	}));
}

async function guardarNueva(tx, datos, calculo, usuarioId) {
	const numero = await siguienteNumero(tx, datos.fecha);
	const cotizacion = await tx.cotizacion.create({
		data: {
			numero,
			clienteId: datos.clienteId,
			estado: 'BORRADOR',
			fecha: fechaAlmacenada(datos.fecha),
			vencimiento: datos.vencimiento ? fechaAlmacenada(datos.vencimiento) : null,
			subtotal: dinero(calculo.subtotalCentavos),
			iva: dinero(calculo.ivaCentavos),
			total: dinero(calculo.totalCentavos),
			notas: datos.notas,
			conceptos: { create: datosConceptos(calculo.filas) }
		}
	});
	await tx.historialCot.create({
		data: {
			cotizacionId: cotizacion.id,
			estadoAnterior: null,
			estadoNuevo: 'BORRADOR',
			usuarioId
		}
	});
	return cotizacion.id;
}

export async function crearCotizacion(datos, usuarioId) {
	if (!(await clienteActivo(datos.clienteId))) {
		return { ok: false, campo: 'clienteId', mensaje: 'Selecciona un cliente activo.' };
	}

	const calculo = calcularCotizacion(datos.conceptos);
	for (let intento = 0; intento < 3; intento += 1) {
		try {
			const id = await prisma.$transaction((tx) => guardarNueva(tx, datos, calculo, usuarioId));
			return { ok: true, id };
		} catch (excepcion) {
			const duplicado =
				excepcion instanceof Prisma.PrismaClientKnownRequestError && excepcion.code === 'P2002';
			if (!duplicado || intento === 2) throw excepcion;
		}
	}
	return {
		ok: false,
		campo: 'conceptos',
		mensaje: 'No se pudo asignar el número. Inténtalo de nuevo.'
	};
}

export async function actualizarCotizacion(id, datos) {
	const actual = await prisma.cotizacion.findUnique({
		where: { id },
		select: { estado: true, clienteId: true }
	});
	if (!actual) error(404, 'No encontramos esa cotización.');
	if (actual.estado !== 'BORRADOR') {
		return {
			ok: false,
			campo: 'estado',
			mensaje: 'Solo se puede editar una cotización en borrador.'
		};
	}
	if (datos.clienteId !== actual.clienteId && !(await clienteActivo(datos.clienteId))) {
		return { ok: false, campo: 'clienteId', mensaje: 'Selecciona un cliente activo.' };
	}
	if (datos.clienteId === actual.clienteId) {
		const existe = await prisma.cliente.findUnique({
			where: { id: datos.clienteId },
			select: { id: true }
		});
		if (!existe) return { ok: false, campo: 'clienteId', mensaje: 'Selecciona un cliente activo.' };
	}

	const calculo = calcularCotizacion(datos.conceptos);
	await prisma.$transaction([
		prisma.concepto.deleteMany({ where: { cotizacionId: id } }),
		prisma.cotizacion.update({
			where: { id },
			data: {
				clienteId: datos.clienteId,
				fecha: fechaAlmacenada(datos.fecha),
				vencimiento: datos.vencimiento ? fechaAlmacenada(datos.vencimiento) : null,
				subtotal: dinero(calculo.subtotalCentavos),
				iva: dinero(calculo.ivaCentavos),
				total: dinero(calculo.totalCentavos),
				notas: datos.notas,
				conceptos: { create: datosConceptos(calculo.filas) }
			}
		})
	]);
	return { ok: true, id };
}

function numero(valor) {
	return Number(valor);
}

export async function listarCotizaciones() {
	const cotizaciones = await prisma.cotizacion.findMany({
		orderBy: { fecha: 'desc' },
		include: { cliente: { select: { id: true, nombre: true, activo: true } } }
	});

	return cotizaciones.map((cotizacion) => ({
		id: cotizacion.id,
		numero: cotizacion.numero,
		fecha: fechaCampo(cotizacion.fecha),
		total: numero(cotizacion.total),
		estado: cotizacion.estado,
		clienteId: cotizacion.cliente.id,
		clienteNombre: cotizacion.cliente.nombre,
		clienteActivo: cotizacion.cliente.activo
	}));
}

export async function listarClientesActivos() {
	const clientes = await prisma.cliente.findMany({
		where: { activo: true },
		orderBy: { nombre: 'asc' },
		select: { id: true, nombre: true, empresa: true }
	});
	return clientes;
}

export async function obtenerCotizacion(id) {
	const cotizacion = await prisma.cotizacion.findUnique({
		where: { id },
		include: {
			cliente: true,
			conceptos: { orderBy: { id: 'asc' } },
			pagos: { orderBy: [{ fecha: 'desc' }, { creadoEn: 'desc' }] },
			historial: { orderBy: { creadoEn: 'asc' } }
		}
	});
	if (!cotizacion) error(404, 'No encontramos esa cotización.');

	const pagadoCentavos = cotizacion.pagos.reduce(
		(suma, pago) => suma + centavosDeMonto(pago.monto),
		0
	);
	const totalCentavos = centavosDeMonto(cotizacion.total);

	return {
		id: cotizacion.id,
		numero: cotizacion.numero,
		estado: cotizacion.estado,
		fecha: fechaCampo(cotizacion.fecha),
		vencimiento: cotizacion.vencimiento ? fechaCampo(cotizacion.vencimiento) : '',
		notas: cotizacion.notas ?? '',
		subtotal: numero(cotizacion.subtotal),
		iva: numero(cotizacion.iva),
		total: numero(cotizacion.total),
		pagado: pagadoCentavos / 100,
		pendiente: Math.max(0, totalCentavos - pagadoCentavos) / 100,
		cliente: {
			id: cotizacion.cliente.id,
			nombre: cotizacion.cliente.nombre,
			empresa: cotizacion.cliente.empresa,
			correo: cotizacion.cliente.correo,
			activo: cotizacion.cliente.activo
		},
		conceptos: cotizacion.conceptos.map((concepto) => ({
			id: concepto.id,
			descripcion: concepto.descripcion,
			cantidad: numero(concepto.cantidad),
			precioUnitario: numero(concepto.precioUnitario),
			subtotal: numero(concepto.subtotal)
		})),
		pagos: cotizacion.pagos.map((pago) => ({
			id: pago.id,
			monto: numero(pago.monto),
			fecha: fechaCampo(pago.fecha),
			metodo: pago.metodo,
			referencia: pago.referencia ?? '',
			creadoEn: pago.creadoEn.toISOString()
		})),
		historial: cotizacion.historial.map((registro) => ({
			id: registro.id,
			estadoAnterior: registro.estadoAnterior,
			estadoNuevo: registro.estadoNuevo,
			nota: registro.nota ?? '',
			usuarioId: registro.usuarioId,
			creadoEn: registro.creadoEn.toISOString()
		}))
	};
}

export function valoresParaEditar(cotizacion) {
	return {
		clienteId: cotizacion.cliente.id,
		fecha: cotizacion.fecha,
		vencimiento: cotizacion.vencimiento,
		notas: cotizacion.notas,
		conceptos: cotizacion.conceptos.map((concepto) => ({
			descripcion: concepto.descripcion,
			cantidad: String(concepto.cantidad),
			precioUnitario: String(concepto.precioUnitario)
		}))
	};
}

export async function cambiarEstadoCotizacion(id, estadoNuevo, usuarioId, origen = '') {
	const actual = await prisma.cotizacion.findUnique({
		where: { id },
		include: {
			cliente: true,
			conceptos: true
		}
	});
	if (!actual) error(404, 'No encontramos esa cotización.');
	if (!puedeTransicionar(actual.estado, estadoNuevo)) {
		return { ok: false, mensaje: 'Esa transición de estado no está permitida.' };
	}

	// El cambio solo procede si el estado sigue siendo el que leímos. Así, dos solicitudes
	// al mismo tiempo (por ejemplo, un doble clic) no repiten el cambio ni el correo.
	const historial = await prisma.$transaction(async (tx) => {
		const cambio = await tx.cotizacion.updateMany({
			where: { id, estado: actual.estado },
			data: { estado: estadoNuevo }
		});
		if (cambio.count === 0) return null;
		return tx.historialCot.create({
			data: {
				cotizacionId: id,
				estadoAnterior: actual.estado,
				estadoNuevo,
				usuarioId
			}
		});
	});
	if (!historial) {
		return {
			ok: false,
			mensaje: 'La cotización ya cambió de estado. Actualiza la página para ver el estado actual.'
		};
	}

	if (estadoNuevo !== 'ENVIADA' && estadoNuevo !== 'APROBADA') return { ok: true, correo: null };

	const enlaceInterno = origen ? new URL(`/cotizaciones/${id}`, origen).href : '';
	const enviarCorreo =
		estadoNuevo === 'APROBADA' ? enviarCotizacionAprobada : enviarCotizacionEnviada;
	const correo = await enviarCorreo({
		numero: actual.numero,
		subtotal: numero(actual.subtotal),
		iva: numero(actual.iva),
		total: numero(actual.total),
		notas: actual.notas,
		enlaceInterno,
		cliente: { nombre: actual.cliente.nombre, correo: actual.cliente.correo },
		conceptos: actual.conceptos.map((concepto) => ({
			descripcion: concepto.descripcion,
			cantidad: numero(concepto.cantidad),
			precioUnitario: numero(concepto.precioUnitario),
			subtotal: numero(concepto.subtotal)
		}))
	});
	const nota = notaDeFalloCorreo(correo.motivo);
	if (nota) {
		await prisma.historialCot.update({ where: { id: historial.id }, data: { nota } });
	}
	return { ok: true, correo };
}
