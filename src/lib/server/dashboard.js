import { fechaHoyCobranza } from '#lib/cobranza.js';
import { fechaCampo } from '#lib/cotizaciones.js';
import {
	carteraDe,
	distribuirEstados,
	estadosActivos,
	etiquetaMes,
	ingresosPorMes,
	inicioDeMes,
	inicioVentana,
	mesesDeVentana,
	pesos,
	rankingPendiente,
	sumarCentavos
} from '#lib/dashboard.js';
import { prisma } from '#lib/server/prisma.js';

export async function cargarDashboard(ahora = new Date()) {
	const inicioMes = inicioDeMes(ahora);
	const inicioSeisMeses = inicioVentana(ahora);
	const hoy = fechaHoyCobranza(ahora);
	const meses = mesesDeVentana(hoy);

	const [facturadas, pagos, pendientes, activas, grupos, recientes] = await Promise.all([
		prisma.cotizacion.findMany({
			where: { estado: { not: 'BORRADOR' }, creadoEn: { gte: inicioMes } },
			select: { total: true }
		}),
		prisma.pago.findMany({
			where: { fecha: { gte: inicioSeisMeses } },
			select: { monto: true, fecha: true }
		}),
		prisma.cotizacion.findMany({
			where: { estado: { in: ['APROBADA', 'FACTURADA'] } },
			select: {
				total: true,
				cliente: { select: { id: true, nombre: true } },
				pagos: { select: { monto: true } }
			}
		}),
		prisma.cotizacion.count({ where: { estado: { in: estadosActivos } } }),
		prisma.cotizacion.groupBy({ by: ['estado'], _count: { _all: true } }),
		prisma.cotizacion.findMany({
			orderBy: { creadoEn: 'desc' },
			take: 5,
			select: {
				id: true,
				numero: true,
				estado: true,
				total: true,
				fecha: true,
				cliente: { select: { id: true, nombre: true } }
			}
		})
	]);

	const pagosDelMes = pagos.filter((pago) => pago.fecha >= inicioMes);

	return {
		mesEtiqueta: etiquetaMes(hoy),
		facturado: pesos(sumarCentavos(facturadas.map((cotizacion) => cotizacion.total))),
		cobrado: pesos(sumarCentavos(pagosDelMes.map((pago) => pago.monto))),
		cartera: pesos(carteraDe(pendientes)),
		activas,
		ingresos: ingresosPorMes(pagos, meses),
		estados: distribuirEstados(
			grupos.map((grupo) => ({ estado: grupo.estado, cantidad: grupo._count._all }))
		),
		recientes: recientes.map((cotizacion) => ({
			id: cotizacion.id,
			numero: cotizacion.numero,
			estado: cotizacion.estado,
			total: Number(cotizacion.total),
			fecha: fechaCampo(cotizacion.fecha),
			clienteId: cotizacion.cliente.id,
			clienteNombre: cotizacion.cliente.nombre
		})),
		clientes: rankingPendiente(pendientes)
	};
}
