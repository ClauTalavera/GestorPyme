<script>
	import ClienteForm from '#lib/ClienteForm.svelte';

	let { data, form } = $props();
</script>

<section class="mx-auto max-w-3xl rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
	<h1 class="text-2xl font-semibold text-slate-900">Editar cliente</h1>
	<p class="mt-2 text-sm text-slate-600">Los cambios se guardan sobre el mismo registro.</p>
	<div class="mt-6">
		<ClienteForm
			values={form?.values ?? data.cliente}
			errors={form?.errors ?? {}}
			submitLabel="Guardar cambios"
			cancelHref={`/clientes/${data.cliente.id}`}
		/>
	</div>
</section>
