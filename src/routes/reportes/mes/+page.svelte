<script>
	import { resolve } from '$app/paths';
	import { formatoMxn } from '#lib/clientes.js';
	import { formatoPorcentaje } from '#lib/reporte.js';

	let { data } = $props();

	const ordenContrario = $derived(data.orden === 'desc' ? 'asc' : 'desc');
</script>

<section class="mx-auto max-w-6xl">
	<div class="flex flex-wrap items-end justify-between gap-3">
		<div>
			<p class="text-xs font-semibold tracking-[0.14em] text-indigo-700 uppercase">Reportes</p>
			<h1 class="mt-1 text-2xl font-semibold text-slate-900">Reporte mensual</h1>
			<p class="mt-1 text-sm text-slate-600">
				Resumen de cotizaciones por cliente. {data.mesEtiqueta}.
			</p>
		</div>

		<form method="GET" class="flex flex-wrap items-end gap-2">
			<input type="hidden" name="orden" value={data.orden} />
			<label class="text-sm font-medium text-slate-700">
				Mes y año
				<select
					name="mes"
					value={data.clave}
					onchange={(evento) => evento.currentTarget.form.requestSubmit()}
					class="mt-1 block rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
				>
					{#each data.meses as mes (mes.clave)}
						<option value={mes.clave}>{mes.etiqueta}</option>
					{/each}
				</select>
			</label>
			<button
				type="submit"
				class="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
			>
				Ver
			</button>
			{#if data.filas.length > 0}
				<a
					href="{resolve('/reportes/mes/csv')}?mes={data.clave}&orden={data.orden}"
					download
					class="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
				>
					<svg
						viewBox="0 0 24 24"
						class="h-4 w-4"
						fill="none"
						stroke="currentColor"
						stroke-width="2"
					>
						<path d="M12 4v10m0 0-4-4m4 4 4-4M5 19h14" />
					</svg>
					Exportar a CSV
				</a>
			{/if}
		</form>
	</div>

	<div class="mt-4 grid gap-4 sm:grid-cols-3">
		<article class="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
			<p class="text-sm text-slate-500">Cotizaciones del mes</p>
			<p class="mt-1 text-xl font-semibold">{data.totales.cotizaciones}</p>
		</article>
		<article class="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
			<p class="text-sm text-slate-500">Monto total</p>
			<p class="mt-1 text-xl font-semibold">{formatoMxn(data.totales.total)}</p>
		</article>
		<article class="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
			<p class="text-sm text-slate-500">Monto cobrado</p>
			<p class="mt-1 text-xl font-semibold text-emerald-700">{formatoMxn(data.totales.cobrado)}</p>
		</article>
	</div>

	<div class="mt-4 overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
		{#if data.filas.length === 0}
			<p class="p-6 text-sm text-slate-600">
				No hay cotizaciones ni pagos registrados en {data.mesEtiqueta}.
			</p>
		{:else}
			<table class="min-w-full text-left text-sm">
				<thead class="border-b border-slate-200 text-slate-600">
					<tr>
						<th class="px-4 py-3 font-medium">Cliente</th>
						<th class="px-4 py-3 text-right font-medium"># cotizaciones</th>
						<th
							class="px-4 py-3 text-right font-medium"
							aria-sort={data.orden === 'desc' ? 'descending' : 'ascending'}
						>
							<a
								href="{resolve('/reportes/mes')}?mes={data.clave}&orden={ordenContrario}"
								class="text-indigo-700 hover:underline"
								title={data.orden === 'desc'
									? 'Ordenado de mayor a menor. Pulsa para invertir.'
									: 'Ordenado de menor a mayor. Pulsa para invertir.'}
							>
								Monto total {data.orden === 'desc' ? '↓' : '↑'}
							</a>
						</th>
						<th class="px-4 py-3 text-right font-medium">Monto cobrado</th>
						<th class="px-4 py-3 text-right font-medium">% del total del mes</th>
					</tr>
				</thead>
				<tbody>
					{#each data.filas as fila (fila.id)}
						<tr class="border-b border-slate-100">
							<td class="px-4 py-3">
								<a
									href={resolve('/clientes/[id]', { id: fila.id })}
									class="font-medium text-indigo-700 hover:underline"
								>
									{fila.nombre}
								</a>
							</td>
							<td class="px-4 py-3 text-right">{fila.cotizaciones}</td>
							<td class="px-4 py-3 text-right font-medium">{formatoMxn(fila.total)}</td>
							<td class="px-4 py-3 text-right">{formatoMxn(fila.cobrado)}</td>
							<td class="px-4 py-3 text-right">
								{formatoPorcentaje(fila.porcentaje)}
								<span class="mt-1 ml-auto block h-1.5 w-24 rounded-full bg-slate-100">
									<span
										class="block h-1.5 rounded-full bg-indigo-500"
										style="width: {Math.min(fila.porcentaje, 100)}%"
									></span>
								</span>
							</td>
						</tr>
					{/each}
				</tbody>
				<tfoot class="border-t border-slate-200 bg-slate-50 font-semibold">
					<tr>
						<td class="px-4 py-3">Total del mes</td>
						<td class="px-4 py-3 text-right">{data.totales.cotizaciones}</td>
						<td class="px-4 py-3 text-right">{formatoMxn(data.totales.total)}</td>
						<td class="px-4 py-3 text-right">{formatoMxn(data.totales.cobrado)}</td>
						<td class="px-4 py-3 text-right">{formatoPorcentaje(data.totales.porcentaje)}</td>
					</tr>
				</tfoot>
			</table>
		{/if}
	</div>

	<p class="mt-3 text-xs text-slate-500">
		Se cuentan las cotizaciones creadas en el mes que ya no son borrador. El monto cobrado son los
		pagos con fecha dentro del mes, aunque correspondan a cotizaciones de otros meses. Las fechas
		usan la hora de Chihuahua.
	</p>
</section>
