import { error } from '@sveltejs/kit';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { rfcEsValido } from '#lib/clientes.js';
import { prisma } from '#lib/server/prisma.js';

const textoOpcional = (maximo) =>
	z
		.string()
		.trim()
		.max(maximo, `Usa como máximo ${maximo} caracteres.`)
		.transform((valor) => (valor === '' ? null : valor));

export const clienteSchema = z.object({
	nombre: z
		.string()
		.trim()
		.min(1, 'El nombre es obligatorio.')
		.max(160, 'El nombre es demasiado largo.'),
	empresa: textoOpcional(160),
	rfc: z
		.string()
		.trim()
		.max(13, 'El RFC debe tener 12 o 13 caracteres alfanuméricos.')
		.transform((valor) => valor.toUpperCase())
		.refine((valor) => valor === '' || rfcEsValido(valor), {
			message: 'El RFC debe tener 12 o 13 caracteres alfanuméricos.'
		})
		.transform((valor) => (valor === '' ? null : valor)),
	correo: z
		.string()
		.trim()
		.min(1, 'El correo es obligatorio.')
		.max(160, 'El correo es demasiado largo.')
		.email('Escribe un correo válido.'),
	telefono: textoOpcional(40),
	direccion: textoOpcional(300),
	notas: textoOpcional(2000)
});

export function erroresDeCliente(zodError) {
	/** @type {Record<string, string>} */
	const errores = {};
	for (const issue of zodError.issues) {
		const campo = issue.path[0];
		if (typeof campo === 'string' && !errores[campo]) errores[campo] = issue.message;
	}
	return errores;
}

export function valoresDeFormulario(formData) {
	return {
		nombre: String(formData.get('nombre') ?? ''),
		empresa: String(formData.get('empresa') ?? ''),
		rfc: String(formData.get('rfc') ?? ''),
		correo: String(formData.get('correo') ?? ''),
		telefono: String(formData.get('telefono') ?? ''),
		direccion: String(formData.get('direccion') ?? ''),
		notas: String(formData.get('notas') ?? '')
	};
}

function datosPrisma(datos) {
	return {
		nombre: datos.nombre,
		empresa: datos.empresa,
		rfc: datos.rfc,
		correo: datos.correo,
		telefono: datos.telefono,
		direccion: datos.direccion,
		notas: datos.notas
	};
}

async function rfcDuplicado(rfc, id) {
	if (!rfc) return false;
	const existente = await prisma.cliente.findFirst({
		where: {
			rfc,
			...(id ? { NOT: { id } } : {})
		},
		select: { id: true }
	});
	return Boolean(existente);
}

function esRfcDuplicado(excepcion) {
	return excepcion instanceof Prisma.PrismaClientKnownRequestError && excepcion.code === 'P2002';
}

export async function crearCliente(datos) {
	if (await rfcDuplicado(datos.rfc)) {
		return { ok: false, campo: 'rfc', mensaje: 'Ya existe un cliente con ese RFC.' };
	}

	try {
		const cliente = await prisma.cliente.create({ data: datosPrisma(datos) });
		return { ok: true, id: cliente.id };
	} catch (excepcion) {
		if (esRfcDuplicado(excepcion)) {
			return { ok: false, campo: 'rfc', mensaje: 'Ya existe un cliente con ese RFC.' };
		}
		throw excepcion;
	}
}

export async function actualizarCliente(id, datos) {
	await obtenerCliente(id);
	if (await rfcDuplicado(datos.rfc, id)) {
		return { ok: false, campo: 'rfc', mensaje: 'Ya existe un cliente con ese RFC.' };
	}

	try {
		await prisma.cliente.update({ where: { id }, data: datosPrisma(datos) });
		return { ok: true, id };
	} catch (excepcion) {
		if (esRfcDuplicado(excepcion)) {
			return { ok: false, campo: 'rfc', mensaje: 'Ya existe un cliente con ese RFC.' };
		}
		throw excepcion;
	}
}

export async function listarClientes(incluirInactivos) {
	const clientes = await prisma.cliente.findMany({
		where: incluirInactivos ? {} : { activo: true },
		orderBy: { creadoEn: 'desc' },
		select: {
			id: true,
			nombre: true,
			empresa: true,
			rfc: true,
			telefono: true,
			correo: true,
			activo: true,
			creadoEn: true
		}
	});

	return clientes.map((cliente) => ({
		...cliente,
		creadoEn: cliente.creadoEn.toISOString()
	}));
}

export async function obtenerCliente(id) {
	const cliente = await prisma.cliente.findUnique({ where: { id } });
	if (!cliente) error(404, 'No encontramos ese cliente.');

	return {
		id: cliente.id,
		nombre: cliente.nombre,
		empresa: cliente.empresa ?? '',
		rfc: cliente.rfc ?? '',
		correo: cliente.correo,
		telefono: cliente.telefono ?? '',
		direccion: cliente.direccion ?? '',
		notas: cliente.notas ?? '',
		activo: cliente.activo,
		creadoEn: cliente.creadoEn.toISOString(),
		actualizadoEn: cliente.actualizadoEn.toISOString()
	};
}

function centavos(valor) {
	return Math.round(Number(valor) * 100);
}

export async function perfilDeCliente(id) {
	const cliente = await prisma.cliente.findUnique({
		where: { id },
		include: {
			cotizaciones: {
				orderBy: { fecha: 'desc' },
				include: { pagos: { select: { monto: true } } }
			}
		}
	});

	if (!cliente) error(404, 'No encontramos ese cliente.');

	let facturado = 0;
	let cobrado = 0;
	let pendiente = 0;

	const cotizaciones = cliente.cotizaciones.map((cotizacion) => {
		const total = centavos(cotizacion.total);
		const pagado = cotizacion.pagos.reduce((suma, pago) => suma + centavos(pago.monto), 0);
		cobrado += pagado;

		if (cotizacion.estado === 'FACTURADA' || cotizacion.estado === 'PAGADA') {
			facturado += total;
		}

		if (cotizacion.estado === 'APROBADA' || cotizacion.estado === 'FACTURADA') {
			pendiente += Math.max(0, total - pagado);
		}

		return {
			id: cotizacion.id,
			numero: cotizacion.numero,
			fecha: cotizacion.fecha.toISOString(),
			estado: cotizacion.estado,
			total: total / 100
		};
	});

	return {
		cliente: {
			id: cliente.id,
			nombre: cliente.nombre,
			empresa: cliente.empresa,
			rfc: cliente.rfc,
			correo: cliente.correo,
			telefono: cliente.telefono,
			direccion: cliente.direccion,
			notas: cliente.notas,
			activo: cliente.activo,
			creadoEn: cliente.creadoEn.toISOString(),
			actualizadoEn: cliente.actualizadoEn.toISOString()
		},
		cotizaciones,
		totales: {
			facturado: facturado / 100,
			cobrado: cobrado / 100,
			pendiente: pendiente / 100
		}
	};
}

export async function desactivarCliente(id) {
	const cliente = await prisma.cliente.findUnique({ where: { id }, select: { activo: true } });
	if (!cliente) error(404, 'No encontramos ese cliente.');
	if (!cliente.activo) return;

	await prisma.cliente.update({ where: { id }, data: { activo: false } });
}
