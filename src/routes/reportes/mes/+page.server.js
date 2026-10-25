import { cargarReporteMensual } from '#lib/server/reporte.js';

export async function load({ url }) {
	return cargarReporteMensual({
		mes: url.searchParams.get('mes'),
		orden: url.searchParams.get('orden')
	});
}
