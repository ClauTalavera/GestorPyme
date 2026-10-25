import { fechaHoyCobranza } from '#lib/cobranza.js';
import { etiquetaMes, pesos } from '#lib/dashboard.js';
import {
	claveMesChihuahua,
	construirReporte,
	mesesDisponibles,
	normalizarMes,
	normalizarOrden,
	rangoDeMes
} from '#lib/reporte.js';
import { prisma } from '#lib/server/prisma.js';

// Solo lee datos: no crea ni cambia cotizaciones, pagos ni clientes.
export async function datosReporteMensual({ mes, orden } = {}, ahora = new Date()) {
	const hoy = fechaHoyCobranza(ahora);
	const clave = normalizarMes(mes, hoy);
	const { inicio, fin } = rangoDeMes(clave);

	const [cotizaciones, pagos] = await Promise.all([
		prisma.cotizacion.findMany({
			where: { estado: { not: 'BORRADOR' }, creadoEn: { gte: inicio, lt: fin } },
			select: { total: true, cliente: { select: { id: true, nombre: true } } }
		}),
		prisma.pago.findMany({
			where: { fecha: { gte: inicio, lt: fin } },
			select: {
				monto: true,
				cotizacion: { select: { cliente: { select: { id: true, nombre: true } } } }
			}
		})
	]);

	const ordenFinal = normalizarOrden(orden);
	return {
		hoy,
		clave,
		orden: ordenFinal,
		...construirReporte({ cotizaciones, pagos, orden: ordenFinal })
	};
}

export async function cargarReporteMensual(parametros, ahora = new Date()) {
	const datos = await datosReporteMensual(parametros, ahora);

	const [primeraCotizacion, primerPago] = await Promise.all([
		prisma.cotizacion.aggregate({ _min: { creadoEn: true } }),
		prisma.pago.aggregate({ _min: { fecha: true } })
	]);
	const claves = [primeraCotizacion._min.creadoEn, primerPago._min.fecha]
		.filter(Boolean)
		.map(claveMesChihuahua);
	const masAntiguo = claves.length > 0 ? claves.sort()[0] : datos.hoy.slice(0, 7);

	const aPesos = (fila) => ({ ...fila, total: pesos(fila.total), cobrado: pesos(fila.cobrado) });
	return {
		clave: datos.clave,
		orden: datos.orden,
		mesEtiqueta: etiquetaMes(`${datos.clave}-01`),
		meses: mesesDisponibles(masAntiguo, datos.hoy.slice(0, 7), datos.clave),
		filas: datos.filas.map(aPesos),
		totales: aPesos(datos.totales)
	};
}
