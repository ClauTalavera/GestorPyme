<script>
	import CotizacionForm from '#lib/CotizacionForm.svelte';

	let { data, form } = $props();
</script>

<section class="mx-auto max-w-4xl rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
	<h1 class="text-2xl font-semibold text-slate-900">Nueva cotización</h1>
	<p class="mt-2 text-sm text-slate-600">
		Al guardar queda en borrador. El número se asigna con el año de la fecha.
	</p>
	{#if data.clientes.length === 0}
		<p class="mt-4 text-sm text-slate-600">Registra un cliente activo antes de cotizar.</p>
	{:else}
		<div class="mt-6">
			{#key form?.values}
				<CotizacionForm
					values={form?.values ?? data.valores}
					errors={form?.errors ?? {}}
					clientes={data.clientes}
					submitLabel="Guardar borrador"
					cancelHref="/cotizaciones"
				/>
			{/key}
		</div>
	{/if}
</section>
