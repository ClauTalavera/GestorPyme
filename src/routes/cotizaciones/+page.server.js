import { listarCotizaciones } from '#lib/server/cotizaciones.js';

export async function load() {
	return { cotizaciones: await listarCotizaciones() };
}
