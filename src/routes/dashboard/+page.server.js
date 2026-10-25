import { cargarDashboard } from '#lib/server/dashboard.js';

export async function load() {
	return cargarDashboard();
}
