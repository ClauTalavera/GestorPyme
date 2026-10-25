<script>
	import { resolve } from '$app/paths';
	import { formatoFecha, formatoMxn } from '#lib/clientes.js';
	import { trazoEstado } from '#lib/dashboard.js';
	import { colorEstadoCotizacion, etiquetaEstadoCotizacion } from '#lib/cotizaciones.js';

	let { data } = $props();

	const totalEstados = $derived(data.estados.reduce((suma, estado) => suma + estado.cantidad, 0));
	const maximoIngreso = $derived(Math.max(...data.ingresos.map((mes) => mes.monto), 0));
	const maximoPendiente = $derived(
		Math.max(...data.clientes.map((cliente) => cliente.pendiente), 0)
	);
	const radio = 58;
	const circunferencia = 2 * Math.PI * radio;

	const segmentos = $derived.by(() => {
		let recorrido = 0;
		return data.estados
			.filter((estado) => estado.cantidad > 0)
			.map((estado) => {
				const largo = (estado.cantidad / totalEstados) * circunferencia;
				const segmento = { ...estado, largo, desplazamiento: recorrido };
				recorrido += largo;
				return segmento;
			});
	});

	const puntoEstado = {
		BORRADOR: 'bg-blue-600',
		ENVIADA: 'bg-yellow-500',
		APROBADA: 'bg-green-600',
		RECHAZADA: 'bg-red-600',
		FACTURADA: 'bg-purple-600',
		PAGADA: 'bg-slate-500'
	};
</script>

{#snippet iconoDocumento()}
	<svg viewBox="0 0 24 24" class="h-5 w-5" fill="none" stroke="currentColor" stroke-width="1.8">
		<path d="M7 3.5h7l5 5V20a1.5 1.5 0 0 1-1.5 1.5H7A1.5 1.5 0 0 1 5.5 20V5A1.5 1.5 0 0 1 7 3.5z" />
		<path d="M14 3.5V9h5.5M8.5 13h7M8.5 16.5h4.5" />
	</svg>
{/snippet}

{#snippet iconoCobro()}
	<svg viewBox="0 0 24 24" class="h-5 w-5" fill="none" stroke="currentColor" stroke-width="1.8">
		<path
			d="M12 4.5v15M8 8.5c0-1.4 1.6-2.5 4-2.5s4 1.1 4 2.5-1.6 2.4-4 2.5-4 1.1-4 2.5 1.6 2.5 4 2.5 4-1.1 4-2.5"
		/>
	</svg>
{/snippet}

{#snippet iconoCartera()}
	<svg viewBox="0 0 24 24" class="h-5 w-5" fill="none" stroke="currentColor" stroke-width="1.8">
		<circle cx="12" cy="12" r="8" />
		<path d="M12 8v4.5l3 1.5" />
	</svg>
{/snippet}

{#snippet iconoActivas()}
	<svg viewBox="0 0 24 24" class="h-5 w-5" fill="none" stroke="currentColor" stroke-width="1.8">
		<path d="M5 8.5 12 5l7 3.5L12 12 5 8.5z" />
		<path d="M5 12.5 12 16l7-3.5M5 16l7 3.5L19 16" />
	</svg>
{/snippet}

<section class="mx-auto max-w-6xl">
	<div class="flex flex-wrap items-end justify-between gap-3">
		<div>
			<p class="text-xs font-semibold tracking-[0.14em] text-indigo-700 uppercase">Resumen</p>
			<h1 class="mt-1 text-2xl font-semibold text-slate-900">Tablero</h1>
		</div>
		<p class="rounded-full bg-white px-3 py-1 text-sm font-medium text-slate-700 shadow-sm">
			{data.mesEtiqueta}
		</p>
	</div>

	<div class="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
		<article class="rounded-2xl bg-indigo-600 p-5 text-white shadow-sm">
			<div class="flex items-start justify-between gap-3">
				<p class="text-sm font-medium text-indigo-100">Total facturado este mes</p>
				<span class="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/15">
					{@render iconoDocumento()}
				</span>
			</div>
			<p class="mt-5 text-3xl font-semibold tracking-tight">{formatoMxn(data.facturado)}</p>
			<p class="mt-2 text-sm text-indigo-100">Creadas este mes, excepto borradores</p>
		</article>

		<article class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
			<div class="flex items-start justify-between gap-3">
				<p class="text-sm font-medium text-slate-500">Total cobrado este mes</p>
				<span
					class="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-700"
				>
					{@render iconoCobro()}
				</span>
			</div>
			<p class="mt-5 text-3xl font-semibold tracking-tight text-slate-900">
				{formatoMxn(data.cobrado)}
			</p>
			<p class="mt-2 text-sm text-slate-500">Pagos con fecha de este mes</p>
		</article>

		<a
			href={resolve('/cobranza')}
			class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-amber-300"
		>
			<div class="flex items-start justify-between gap-3">
				<p class="text-sm font-medium text-slate-500">Cartera pendiente</p>
				<span
					class="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-amber-50 text-amber-700"
				>
					{@render iconoCartera()}
				</span>
			</div>
			<p class="mt-5 text-3xl font-semibold tracking-tight text-slate-900">
				{formatoMxn(data.cartera)}
			</p>
			<p class="mt-2 text-sm font-medium text-amber-700">Ver cobranza</p>
		</a>

		<a
			href={resolve('/cotizaciones')}
			class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-indigo-300"
		>
			<div class="flex items-start justify-between gap-3">
				<p class="text-sm font-medium text-slate-500">Cotizaciones activas</p>
				<span
					class="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-indigo-50 text-indigo-700"
				>
					{@render iconoActivas()}
				</span>
			</div>
			<p class="mt-5 text-3xl font-semibold tracking-tight text-slate-900">{data.activas}</p>
			<p class="mt-2 text-sm font-medium text-indigo-700">Enviadas, aprobadas y facturadas</p>
		</a>
	</div>

	<div class="mt-4 grid gap-4 lg:grid-cols-5">
		<article class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-3">
			<div class="flex items-start justify-between gap-3">
				<div>
					<h2 class="text-lg font-semibold text-slate-900">Ingresos cobrados</h2>
					<p class="mt-1 text-sm text-slate-500">Últimos seis meses</p>
				</div>
				<p class="rounded-full bg-indigo-50 px-3 py-1 text-sm font-semibold text-indigo-800">
					{formatoMxn(data.cobrado)}
				</p>
			</div>
			<div class="mt-6 grid grid-cols-6 gap-2 sm:gap-3">
				{#each data.ingresos as mes, indice (mes.clave)}
					<div class="min-w-0">
						<p
							class="truncate text-center text-[11px] font-medium text-slate-600"
							title={formatoMxn(mes.monto)}
						>
							{formatoMxn(mes.monto)}
						</p>
						<div class="mt-2 flex h-40 items-end rounded-lg bg-slate-50 px-1.5 sm:px-2">
							<div
								class="w-full rounded-t-md {indice === data.ingresos.length - 1
									? 'bg-indigo-600'
									: 'bg-indigo-300'}"
								style:height={mes.monto === 0
									? '3px'
									: `${Math.max((mes.monto / maximoIngreso) * 100, 8)}%`}
							></div>
						</div>
						<p class="mt-2 truncate text-center text-xs font-medium text-slate-600">
							{mes.etiqueta}
						</p>
					</div>
				{/each}
			</div>
		</article>

		<article class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2">
			<h2 class="text-lg font-semibold text-slate-900">Cotizaciones por estado</h2>
			<p class="mt-1 text-sm text-slate-500">Distribución actual</p>
			{#if totalEstados === 0}
				<p class="mt-8 text-sm text-slate-600">Todavía no hay cotizaciones.</p>
			{:else}
				<div class="mt-6 flex flex-col items-center gap-6">
					<div class="relative h-40 w-40">
						<svg
							viewBox="0 0 160 160"
							class="h-full w-full"
							role="img"
							aria-label="Distribución por estado"
						>
							<g transform="rotate(-90 80 80)">
								{#each segmentos as segmento (segmento.estado)}
									<circle
										cx="80"
										cy="80"
										r={radio}
										fill="none"
										stroke-width="16"
										class={trazoEstado[segmento.estado]}
										stroke-dasharray="{segmento.largo} {circunferencia}"
										stroke-dashoffset={-segmento.desplazamiento}
									/>
								{/each}
							</g>
						</svg>
						<div class="absolute inset-0 flex flex-col items-center justify-center">
							<p class="text-3xl font-semibold text-slate-900">{totalEstados}</p>
							<p class="text-xs text-slate-500">en total</p>
						</div>
					</div>
					<ul class="w-full space-y-2.5">
						{#each data.estados as estado (estado.estado)}
							<li>
								<div class="flex items-center justify-between gap-3 text-sm">
									<span class="flex items-center gap-2 text-slate-700">
										<span class="h-2.5 w-2.5 rounded-full {puntoEstado[estado.estado]}"></span>
										{etiquetaEstadoCotizacion[estado.estado]}
									</span>
									<span class="font-semibold text-slate-900">{estado.cantidad}</span>
								</div>
								<div class="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100">
									<div
										class="h-full rounded-full {puntoEstado[estado.estado]}"
										style:width="{totalEstados === 0 ? 0 : (estado.cantidad / totalEstados) * 100}%"
									></div>
								</div>
							</li>
						{/each}
					</ul>
				</div>
			{/if}
		</article>
	</div>

	<div class="mt-4 grid gap-4 lg:grid-cols-5">
		<article class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-3">
			<h2 class="text-lg font-semibold text-slate-900">Cotizaciones recientes</h2>
			{#if data.recientes.length === 0}
				<p class="mt-4 text-sm text-slate-600">Todavía no hay cotizaciones.</p>
			{:else}
				<ul class="mt-3">
					{#each data.recientes as cotizacion (cotizacion.id)}
						<li>
							<a
								href={resolve('/cotizaciones/[id]', { id: cotizacion.id })}
								class="flex flex-wrap items-center justify-between gap-3 rounded-xl px-2 py-3 transition hover:bg-slate-50"
							>
								<div class="min-w-0">
									<p class="font-semibold text-slate-900">{cotizacion.numero}</p>
									<p class="truncate text-sm text-slate-500">
										{cotizacion.clienteNombre} · {formatoFecha(`${cotizacion.fecha}T12:00:00.000Z`)}
									</p>
								</div>
								<div class="text-right">
									<p class="font-semibold text-slate-900">{formatoMxn(cotizacion.total)}</p>
									<span
										class="mt-1 inline-block rounded-full px-2 py-0.5 text-xs font-medium {colorEstadoCotizacion[
											cotizacion.estado
										]}"
									>
										{etiquetaEstadoCotizacion[cotizacion.estado]}
									</span>
								</div>
							</a>
						</li>
					{/each}
				</ul>
			{/if}
		</article>

		<article class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2">
			<h2 class="text-lg font-semibold text-slate-900">Mayor saldo pendiente</h2>
			{#if data.clientes.length === 0}
				<div class="mt-6 rounded-xl bg-emerald-50 px-4 py-5">
					<p class="font-medium text-emerald-800">Cartera al corriente</p>
					<p class="mt-1 text-sm text-emerald-700">No hay clientes con saldo pendiente.</p>
				</div>
			{:else}
				<ol class="mt-4 space-y-4">
					{#each data.clientes as cliente, indice (cliente.id)}
						<li>
							<div class="flex items-center justify-between gap-3">
								<div class="flex min-w-0 items-center gap-3">
									<span
										class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-sm font-semibold text-white"
									>
										{indice + 1}
									</span>
									<a
										href={resolve('/clientes/[id]', { id: cliente.id })}
										class="truncate font-medium text-slate-900 hover:text-indigo-700"
									>
										{cliente.nombre}
									</a>
								</div>
								<p class="shrink-0 font-semibold text-slate-900">{formatoMxn(cliente.pendiente)}</p>
							</div>
							<div class="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
								<div
									class="h-full rounded-full bg-amber-500"
									style:width="{maximoPendiente === 0
										? 0
										: (cliente.pendiente / maximoPendiente) * 100}%"
								></div>
							</div>
						</li>
					{/each}
				</ol>
			{/if}
		</article>
	</div>
</section>
