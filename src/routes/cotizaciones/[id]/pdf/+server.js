import { redirect } from '@sveltejs/kit';
import { obtenerCotizacion, usuarioDe } from '#lib/server/cotizaciones.js';
import { isClerkConfigured } from '#lib/server/env.js';
import { generarPdfCotizacion } from '#lib/server/pdf.js';
import { prisma } from '#lib/server/prisma.js';

export async function GET({ locals, params }) {
	// Los endpoints no pasan por el control de acceso del diseño de página.
	if (isClerkConfigured() && !usuarioDe(locals)) redirect(303, '/sign-in');

	const cotizacion = await obtenerCotizacion(params.id);
	const cliente =
		(await prisma.cliente.findUnique({
			where: { id: cotizacion.cliente.id },
			select: { nombre: true, rfc: true, telefono: true, direccion: true }
		})) ?? {};

	const bytes = await generarPdfCotizacion(cotizacion, cliente);
	const nombreArchivo = `Cotizacion-${cotizacion.numero.replace(/[^A-Za-z0-9-]/g, '')}.pdf`;

	return new Response(bytes, {
		headers: {
			'Content-Type': 'application/pdf',
			'Content-Disposition': `attachment; filename="${nombreArchivo}"`,
			'Cache-Control': 'private, no-store'
		}
	});
}
