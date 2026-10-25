<script>
	import { resolve } from '$app/paths';
	import { formatoMxn } from '#lib/clientes.js';
	import { claseAntiguedad, etiquetaAntiguedad } from '#lib/cobranza.js';
	import { etiquetaEstadoCotizacion } from '#lib/cotizaciones.js';

	let { data } = $props();
</script>

<section class="mx-auto max-w-6xl">
	<div>
		<h1 class="text-2xl font-semibold text-slate-900">Cobranza</h1>
		<p class="mt-1 text-sm text-slate-600">
			{data.filas.length === 1
				? '1 cotización con saldo'
				: `${data.filas.length} cotizaciones con saldo`}
		</p>
	</div>

	<div class="mt-4 grid gap-4 md:grid-cols-2">
		<article class="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
			<p class="text-sm text-slate-500">Cartera pendiente</p>
			<p class="mt-1 text-xl font-semibold">{formatoMxn(data.carteraPendiente)}</p>
		</article>
		<article class="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
			<p class="text-sm text-slate-500">Cartera con más de 30 días</p>
			<p class="mt-1 text-xl font-semibold text-rose-700">{formatoMxn(data.carteraVencida)}</p>
		</article>
	</div>

	<div class="mt-4 overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
		{#if data.filas.length === 0}
			<p class="p-6 text-sm text-slate-600">No hay cotizaciones con saldo pendiente.</p>
		{:else}
			<table class="min-w-full text-left text-sm">
				<thead class="border-b border-slate-200 text-slate-600">
					<tr>
						<th class="px-4 py-3 font-medium">Cliente</th>
						<th class="px-4 py-3 font-medium">Cotización</th>
						<th class="px-4 py-3 font-medium">Total</th>
						<th class="px-4 py-3 font-medium">Pagado</th>
						<th class="px-4 py-3 font-medium">Pendiente</th>
						<th class="px-4 py-3 font-medium">Días desde la emisión</th>
					</tr>
				</thead>
				<tbody>
					{#each data.filas as fila (fila.id)}
						<tr class="border-b border-slate-100 last:border-0 {claseAntiguedad(fila.dias)}">
							<td class="px-4 py-3">{fila.clienteNombre}</td>
							<td class="px-4 py-3">
								<a
									href={resolve('/cotizaciones/[id]', { id: fila.id })}
									class="font-medium text-indigo-700 hover:underline"
								>
									{fila.numero}
								</a>
								<span class="mt-1 block text-xs text-slate-500">
									{etiquetaEstadoCotizacion[fila.estado]}
								</span>
							</td>
							<td class="px-4 py-3">{formatoMxn(fila.total)}</td>
							<td class="px-4 py-3">{formatoMxn(fila.pagado)}</td>
							<td class="px-4 py-3 font-medium">{formatoMxn(fila.pendiente)}</td>
							<td class="px-4 py-3">
								{fila.dias}
								{#if etiquetaAntiguedad(fila.dias)}
									<span class="mt-1 block text-xs">{etiquetaAntiguedad(fila.dias)}</span>
								{/if}
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		{/if}
	</div>
</section>
