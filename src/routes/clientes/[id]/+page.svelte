<script>
	import { resolve } from '$app/paths';
	import { etiquetaEstado, formatoFecha, formatoMxn } from '#lib/clientes.js';

	let { data } = $props();
	const cliente = $derived(data.cliente);

	const datos = $derived([
		['Empresa', cliente.empresa],
		['RFC', cliente.rfc],
		['Correo', cliente.correo],
		['Teléfono', cliente.telefono],
		['Dirección', cliente.direccion],
		['Alta', formatoFecha(cliente.creadoEn)],
		['Última modificación', formatoFecha(cliente.actualizadoEn)]
	]);

	const totales = $derived([
		['Total facturado', data.totales.facturado],
		['Total cobrado', data.totales.cobrado],
		['Saldo pendiente', data.totales.pendiente]
	]);
</script>

<section class="mx-auto max-w-5xl">
	<div class="flex flex-wrap items-start justify-between gap-4">
		<div>
			<p class="text-sm font-medium text-indigo-700">Cliente</p>
			<h1 class="mt-1 text-2xl font-semibold text-slate-900">{cliente.nombre}</h1>
			<p class="mt-2 text-sm text-slate-600">
				{cliente.activo ? 'Activo' : 'Inactivo'}
			</p>
		</div>
		<a
			href={resolve('/clientes/[id]/editar', { id: cliente.id })}
			class="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800"
		>
			Editar
		</a>
	</div>

	{#if data.aviso}
		<p
			class="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
		>
			{data.aviso}
		</p>
	{/if}

	<dl
		class="mt-6 grid gap-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm md:grid-cols-2"
	>
		{#each datos as [etiqueta, valor] (etiqueta)}
			<div>
				<dt class="text-sm text-slate-500">{etiqueta}</dt>
				<dd class="mt-1 text-slate-900">{valor || '—'}</dd>
			</div>
		{/each}
		{#if cliente.notas}
			<div class="md:col-span-2">
				<dt class="text-sm text-slate-500">Notas internas</dt>
				<dd class="mt-1 whitespace-pre-wrap text-slate-900">{cliente.notas}</dd>
			</div>
		{/if}
	</dl>

	<div class="mt-4 grid gap-4 md:grid-cols-3">
		{#each totales as [etiqueta, monto] (etiqueta)}
			<article class="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
				<p class="text-sm text-slate-500">{etiqueta}</p>
				<p class="mt-1 text-xl font-semibold text-slate-900">{formatoMxn(monto)}</p>
			</article>
		{/each}
	</div>

	<div class="mt-6 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
		<h2 class="text-lg font-semibold text-slate-900">Cotizaciones</h2>
		{#if data.cotizaciones.length === 0}
			<p class="mt-3 text-slate-600">Este cliente todavía no tiene cotizaciones.</p>
			<a
				href={resolve('/cotizaciones/nueva')}
				class="mt-4 inline-block rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
			>
				Crear cotización
			</a>
		{:else}
			<div class="mt-4 overflow-x-auto">
				<table class="min-w-full text-left text-sm">
					<thead class="border-b border-slate-200 text-slate-600">
						<tr>
							<th class="py-2 pr-4 font-medium">Número</th>
							<th class="py-2 pr-4 font-medium">Fecha</th>
							<th class="py-2 pr-4 font-medium">Estado</th>
							<th class="py-2 font-medium">Total</th>
						</tr>
					</thead>
					<tbody>
						{#each data.cotizaciones as cotizacion (cotizacion.id)}
							<tr class="border-b border-slate-100 last:border-0">
								<td class="py-3 pr-4">
									<a
										href={resolve('/cotizaciones/[id]', { id: cotizacion.id })}
										class="font-medium text-indigo-700 hover:underline"
									>
										{cotizacion.numero}
									</a>
								</td>
								<td class="py-3 pr-4 text-slate-700">{formatoFecha(cotizacion.fecha)}</td>
								<td class="py-3 pr-4 text-slate-700">{etiquetaEstado(cotizacion.estado)}</td>
								<td class="py-3 text-slate-900">{formatoMxn(cotizacion.total)}</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		{/if}
	</div>

	{#if cliente.activo}
		<form
			method="POST"
			action="?/desactivar"
			class="mt-6"
			onsubmit={(event) => {
				if (!confirm('¿Desactivar a este cliente? Se conserva su historial.')) {
					event.preventDefault();
				}
			}}
		>
			<button
				type="submit"
				class="rounded-lg border border-rose-300 px-4 py-2 text-sm font-medium text-rose-800"
			>
				Desactivar cliente
			</button>
		</form>
	{/if}
</section>
