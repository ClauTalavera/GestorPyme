import { fail, redirect } from '@sveltejs/kit';
import {
	actualizarCliente,
	clienteSchema,
	erroresDeCliente,
	obtenerCliente,
	valoresDeFormulario
} from '#lib/server/clientes.js';

export async function load({ params }) {
	return { cliente: await obtenerCliente(params.id) };
}

export const actions = {
	default: async ({ params, request }) => {
		const values = valoresDeFormulario(await request.formData());
		const parsed = clienteSchema.safeParse(values);

		if (!parsed.success) {
			return fail(400, { values, errors: erroresDeCliente(parsed.error) });
		}

		const resultado = await actualizarCliente(params.id, parsed.data);
		if (!resultado.ok) {
			return fail(400, { values, errors: { [resultado.campo]: resultado.mensaje } });
		}

		redirect(303, '/clientes?aviso=actualizado');
	}
};
