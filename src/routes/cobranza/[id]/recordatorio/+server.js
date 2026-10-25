import { json } from '@sveltejs/kit';
import { usuarioDe } from '#lib/server/cotizaciones.js';
import { isClerkConfigured } from '#lib/server/env.js';
import { vistaPreviaRecordatorio } from '#lib/server/recordatorios.js';

// Vista previa del correo para la ventana de confirmación. No envía ni guarda nada.
export async function GET({ locals, params }) {
	// Los endpoints no pasan por el control de acceso del diseño de página.
	if (isClerkConfigured() && !usuarioDe(locals)) {
		return json({ ok: false, motivo: 'sin-sesion' }, { status: 401 });
	}
	const vista = await vistaPreviaRecordatorio(params.id);
	return json(vista, { headers: { 'Cache-Control': 'private, no-store' } });
}
