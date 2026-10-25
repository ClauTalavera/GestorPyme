import { redirect } from '@sveltejs/kit';
import { usuarioDe } from '#lib/server/cotizaciones.js';
import { isClerkConfigured } from '#lib/server/env.js';
import { csvDeReporte, nombreArchivoCsv } from '#lib/reporte.js';
import { datosReporteMensual } from '#lib/server/reporte.js';

export async function GET({ locals, url }) {
	// Los endpoints no pasan por el control de acceso del diseño de página.
	if (isClerkConfigured() && !usuarioDe(locals)) redirect(303, '/sign-in');

	const datos = await datosReporteMensual({
		mes: url.searchParams.get('mes'),
		orden: url.searchParams.get('orden')
	});

	return new Response(csvDeReporte(datos), {
		headers: {
			'Content-Type': 'text/csv; charset=utf-8',
			'Content-Disposition': `attachment; filename="${nombreArchivoCsv(datos.clave)}"`,
			'Cache-Control': 'private, no-store'
		}
	});
}
