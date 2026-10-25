<script>
	import ClienteForm from '#lib/ClienteForm.svelte';

	let { form } = $props();
	const vacio = {
		nombre: '',
		empresa: '',
		rfc: '',
		correo: '',
		telefono: '',
		direccion: '',
		notas: ''
	};
</script>

<section class="mx-auto max-w-3xl rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
	<h1 class="text-2xl font-semibold text-slate-900">Registrar cliente</h1>
	<p class="mt-2 text-sm text-slate-600">
		El nombre y el correo son obligatorios. El cliente queda listo para cotizaciones.
	</p>
	<div class="mt-6">
		<ClienteForm
			values={form?.values ?? vacio}
			errors={form?.errors ?? {}}
			submitLabel="Registrar cliente"
			cancelHref="/clientes"
		/>
	</div>
</section>
