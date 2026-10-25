import { listarCobranza } from '#lib/server/pagos.js';

export async function load() {
	return listarCobranza();
}
