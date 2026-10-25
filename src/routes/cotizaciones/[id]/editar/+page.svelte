<script>
	import CotizacionForm from '#lib/CotizacionForm.svelte';

	let { data, form } = $props();
</script>

<section class="mx-auto max-w-4xl rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
	<h1 class="text-2xl font-semibold text-slate-900">Editar {data.cotizacion.numero}</h1>
	<p class="mt-2 text-sm text-slate-600">
		El número no cambia. Los totales se recalculan al guardar.
	</p>
	<div class="mt-6">
		{#key form?.values}
			<CotizacionForm
				values={form?.values ?? data.valores}
				errors={form?.errors ?? {}}
				clientes={data.clientes}
				submitLabel="Guardar cambios"
				cancelHref={`/cotizaciones/${data.cotizacion.id}`}
			/>
		{/key}
	</div>
</section>
