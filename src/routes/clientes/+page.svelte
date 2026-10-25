<script>
	import { resolve } from '$app/paths';
	import { formatoFecha, normalizarBusqueda } from '#lib/clientes.js';

	let { data } = $props();

	let busqueda = $state('');
	let pagina = $state(1);
	const tamano = 20;

	let filtrados = $derived.by(() => {
		const consulta = normalizarBusqueda(busqueda.trim());
		if (!consulta) return data.clientes;
		return data.clientes.filter((cliente) =>
			[cliente.nombre, cliente.empresa, cliente.rfc].some((valor) =>
				normalizarBusqueda(valor).includes(consulta)
			)
		);
	});

	let totalPaginas = $derived(Math.max(1, Math.ceil(filtrados.length / tamano)));
	let paginaActual = $derived(Math.min(pagina, totalPaginas));
	let visibles = $derived(filtrados.slice((paginaActual - 1) * tamano, paginaActual * tamano));

	$effect(() => {
		busqueda;
		pagina = 1;
	});
</script>

<section class="mx-auto max-w-6xl">
	<div class="flex flex-wrap items-end justify-between gap-4">
		<div>
			<h1 class="text-2xl font-semibold text-slate-900">Clientes</h1>
			<p class="mt-1 text-sm text-slate-600">
				{filtrados.length === 1 ? '1 cliente' : `${filtrados.length} clientes`}
			</p>
		</div>
		<a
			href={resolve('/clientes/nuevo')}
			class="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
		>
			Registrar cliente
		</a>
	</div>

	{#if data.aviso}
		<p
			class="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
		>
			{data.aviso}
		</p>
	{/if}

	<div class="mt-4 flex flex-wrap items-center gap-3">
		<label class="min-w-64 flex-1 text-sm font-medium text-slate-700">
			Buscar por nombre, empresa o RFC
			<input
				type="search"
				bind:value={busqueda}
				placeholder="Escribe para filtrar"
				class="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-normal text-slate-900 outline-none focus:border-indigo-500"
			/>
		</label>

		{#if data.incluirInactivos}
			<a href={resolve('/clientes')} class="text-sm font-medium text-indigo-700"
				>Ocultar inactivos</a
			>
		{:else}
			<form method="GET" action={resolve('/clientes')}>
				<input type="hidden" name="inactivos" value="1" />
				<button type="submit" class="text-sm font-medium text-indigo-700">Mostrar inactivos</button>
			</form>
		{/if}
	</div>

	<div class="mt-4 overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
		<table class="min-w-full text-left text-sm">
			<thead class="border-b border-slate-200 bg-slate-50 text-slate-600">
				<tr>
					<th class="px-4 py-3 font-medium">Nombre</th>
					<th class="px-4 py-3 font-medium">Empresa</th>
					<th class="px-4 py-3 font-medium">RFC</th>
					<th class="px-4 py-3 font-medium">Teléfono</th>
					<th class="px-4 py-3 font-medium">Correo</th>
					<th class="px-4 py-3 font-medium">Fecha de alta</th>
					<th class="px-4 py-3 font-medium"><span class="sr-only">Acciones</span></th>
				</tr>
			</thead>
			<tbody>
				{#if visibles.length === 0}
					<tr>
						<td colspan="7" class="px-4 py-8 text-slate-600">
							{#if data.clientes.length === 0}
								{data.incluirInactivos
									? 'Todavía no hay clientes.'
									: 'Todavía no hay clientes activos.'}
							{:else}
								Ningún cliente coincide con la búsqueda.
							{/if}
						</td>
					</tr>
				{:else}
					{#each visibles as cliente (cliente.id)}
						<tr class="border-b border-slate-100 last:border-0">
							<td class="px-4 py-3 font-medium text-slate-900">
								<a
									href={resolve('/clientes/[id]', { id: cliente.id })}
									class="text-indigo-700 hover:underline"
								>
									{cliente.nombre}
								</a>
								{#if !cliente.activo}
									<span
										class="ml-2 rounded-full bg-slate-200 px-2 py-0.5 text-xs font-medium text-slate-700"
									>
										Inactivo
									</span>
								{/if}
							</td>
							<td class="px-4 py-3 text-slate-700">{cliente.empresa || '—'}</td>
							<td class="px-4 py-3 text-slate-700">{cliente.rfc || '—'}</td>
							<td class="px-4 py-3 text-slate-700">{cliente.telefono || '—'}</td>
							<td class="px-4 py-3 text-slate-700">{cliente.correo}</td>
							<td class="px-4 py-3 whitespace-nowrap text-slate-700"
								>{formatoFecha(cliente.creadoEn)}</td
							>
							<td class="px-4 py-3 text-right whitespace-nowrap">
								<a
									href={resolve('/clientes/[id]/editar', { id: cliente.id })}
									class="font-medium text-indigo-700 hover:underline"
								>
									Editar
								</a>
							</td>
						</tr>
					{/each}
				{/if}
			</tbody>
		</table>
	</div>

	{#if filtrados.length > tamano}
		<div class="mt-4 flex items-center justify-between text-sm">
			<button
				type="button"
				class="rounded-lg px-3 py-2 font-medium text-indigo-700 disabled:text-slate-400"
				disabled={paginaActual === 1}
				onclick={() => (pagina = paginaActual - 1)}
			>
				Anterior
			</button>
			<p class="text-slate-600">Página {paginaActual} de {totalPaginas}</p>
			<button
				type="button"
				class="rounded-lg px-3 py-2 font-medium text-indigo-700 disabled:text-slate-400"
				disabled={paginaActual === totalPaginas}
				onclick={() => (pagina = paginaActual + 1)}
			>
				Siguiente
			</button>
		</div>
	{/if}
</section>
