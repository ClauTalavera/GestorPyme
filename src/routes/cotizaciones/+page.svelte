<script>
	import { resolve } from '$app/paths';
	import { formatoFecha, formatoMxn, normalizarBusqueda } from '#lib/clientes.js';
	import {
		colorEstadoCotizacion,
		estadosCotizacion,
		etiquetaEstadoCotizacion
	} from '#lib/cotizaciones.js';

	let { data } = $props();

	let estados = $state([...estadosCotizacion]);
	let clienteId = $state('');
	let busquedaCliente = $state('');
	let desde = $state('');
	let hasta = $state('');

	let clientes = $derived.by(() => {
		const vistos = [];
		for (const cotizacion of data.cotizaciones) {
			if (!vistos.some((cliente) => cliente.id === cotizacion.clienteId)) {
				vistos.push({ id: cotizacion.clienteId, nombre: cotizacion.clienteNombre });
			}
		}
		return vistos.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es-MX'));
	});

	let clientesVisibles = $derived(
		clientes.filter((cliente) =>
			normalizarBusqueda(cliente.nombre).includes(normalizarBusqueda(busquedaCliente.trim()))
		)
	);

	let filtradas = $derived(
		data.cotizaciones.filter((cotizacion) => {
			if (!estados.includes(cotizacion.estado)) return false;
			if (clienteId && cotizacion.clienteId !== clienteId) return false;
			if (desde && cotizacion.fecha < desde) return false;
			if (hasta && cotizacion.fecha > hasta) return false;
			return true;
		})
	);

	function alternarEstado(estado, marcado) {
		estados = marcado ? [...estados, estado] : estados.filter((actual) => actual !== estado);
	}
</script>

<section class="mx-auto max-w-6xl">
	<div class="flex flex-wrap items-end justify-between gap-4">
		<div>
			<h1 class="text-2xl font-semibold text-slate-900">Cotizaciones</h1>
			<p class="mt-1 text-sm text-slate-600">
				{filtradas.length === 1 ? '1 cotización' : `${filtradas.length} cotizaciones`}
			</p>
		</div>
		<a
			href={resolve('/cotizaciones/nueva')}
			class="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
		>
			Nueva cotización
		</a>
	</div>

	<div class="mt-4 space-y-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
		<fieldset>
			<legend class="text-sm font-medium text-slate-700">Estado</legend>
			<div class="mt-2 flex flex-wrap gap-3">
				{#each estadosCotizacion as estado (estado)}
					<label class="flex items-center gap-2 text-sm text-slate-700">
						<input
							type="checkbox"
							checked={estados.includes(estado)}
							onchange={(event) => alternarEstado(estado, event.currentTarget.checked)}
						/>
						{etiquetaEstadoCotizacion[estado]}
					</label>
				{/each}
			</div>
		</fieldset>

		<div class="grid gap-4 md:grid-cols-4">
			<label class="block text-sm font-medium text-slate-700">
				Buscar cliente
				<input
					type="search"
					bind:value={busquedaCliente}
					placeholder="Nombre del cliente"
					class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-normal"
				/>
			</label>
			<label class="block text-sm font-medium text-slate-700">
				Cliente
				<select
					bind:value={clienteId}
					class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
				>
					<option value="">Todos</option>
					{#each clientesVisibles as cliente (cliente.id)}
						<option value={cliente.id}>{cliente.nombre}</option>
					{/each}
				</select>
			</label>
			<label class="block text-sm font-medium text-slate-700">
				Desde
				<input
					type="date"
					bind:value={desde}
					class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
				/>
			</label>
			<label class="block text-sm font-medium text-slate-700">
				Hasta
				<input
					type="date"
					bind:value={hasta}
					class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
				/>
			</label>
		</div>
	</div>

	<div class="mt-4 overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
		<table class="min-w-full text-left text-sm">
			<thead class="border-b border-slate-200 bg-slate-50 text-slate-600">
				<tr>
					<th class="px-4 py-3 font-medium">Número</th>
					<th class="px-4 py-3 font-medium">Cliente</th>
					<th class="px-4 py-3 font-medium">Fecha</th>
					<th class="px-4 py-3 font-medium">Monto total</th>
					<th class="px-4 py-3 font-medium">Estado</th>
				</tr>
			</thead>
			<tbody>
				{#if filtradas.length === 0}
					<tr>
						<td colspan="5" class="px-4 py-8 text-slate-600">
							{data.cotizaciones.length === 0
								? 'Todavía no hay cotizaciones.'
								: 'Ninguna cotización coincide con los filtros.'}
						</td>
					</tr>
				{:else}
					{#each filtradas as cotizacion (cotizacion.id)}
						<tr class="border-b border-slate-100 last:border-0">
							<td class="px-4 py-3 font-medium">
								<a
									href={resolve('/cotizaciones/[id]', { id: cotizacion.id })}
									class="text-indigo-700 hover:underline"
								>
									{cotizacion.numero}
								</a>
							</td>
							<td class="px-4 py-3 text-slate-700">{cotizacion.clienteNombre}</td>
							<td class="px-4 py-3 whitespace-nowrap text-slate-700"
								>{formatoFecha(`${cotizacion.fecha}T12:00:00.000Z`)}</td
							>
							<td class="px-4 py-3 text-slate-900">{formatoMxn(cotizacion.total)}</td>
							<td class="px-4 py-3">
								<span
									class="rounded-full px-2 py-0.5 text-xs font-medium {colorEstadoCotizacion[
										cotizacion.estado
									]}"
								>
									{etiquetaEstadoCotizacion[cotizacion.estado]}
								</span>
							</td>
						</tr>
					{/each}
				{/if}
			</tbody>
		</table>
	</div>
</section>
