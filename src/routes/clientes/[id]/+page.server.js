import { redirect } from '@sveltejs/kit';
import { desactivarCliente, perfilDeCliente } from '#lib/server/clientes.js';

export async function load({ params, url }) {
	const perfil = await perfilDeCliente(params.id);
	return {
		...perfil,
		aviso:
			url.searchParams.get('aviso') === 'desactivado'
				? 'El cliente se desactivó. Su historial se conserva.'
				: ''
	};
}

export const actions = {
	desactivar: async ({ params }) => {
		await desactivarCliente(params.id);
		redirect(303, `/clientes/${params.id}?aviso=desactivado`);
	}
};
