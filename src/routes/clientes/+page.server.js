import { listarClientes } from '#lib/server/clientes.js';

const avisos = {
	registrado: 'Cliente registrado exitosamente.',
	actualizado: 'Los datos del cliente se actualizaron.'
};

export async function load({ url }) {
	const incluirInactivos = url.searchParams.get('inactivos') === '1';
	const codigo = url.searchParams.get('aviso');

	return {
		clientes: await listarClientes(incluirInactivos),
		incluirInactivos,
		aviso: avisos[codigo] ?? ''
	};
}
