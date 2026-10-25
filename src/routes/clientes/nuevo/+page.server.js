import { fail, redirect } from '@sveltejs/kit';
import {
	clienteSchema,
	crearCliente,
	erroresDeCliente,
	valoresDeFormulario
} from '#lib/server/clientes.js';

export const actions = {
	default: async ({ request }) => {
		const values = valoresDeFormulario(await request.formData());
		const parsed = clienteSchema.safeParse(values);

		if (!parsed.success) {
			return fail(400, { values, errors: erroresDeCliente(parsed.error) });
		}

		const resultado = await crearCliente(parsed.data);
		if (!resultado.ok) {
			return fail(400, { values, errors: { [resultado.campo]: resultado.mensaje } });
		}

		redirect(303, '/clientes?aviso=registrado');
	}
};
