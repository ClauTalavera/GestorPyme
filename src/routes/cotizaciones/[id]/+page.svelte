<script>
	import { resolve } from '$app/paths';
	import { formatoFecha, formatoMxn } from '#lib/clientes.js';
	import {
		clasePendiente,
		etiquetaMetodoPago,
		formatoFechaCobranza,
		metodosPago,
		puedeRegistrarPago
	} from '#lib/cobranza.js';
	import {
		colorEstadoCotizacion,
		etiquetaEstadoCotizacion,
		transicionesCotizacion
	} from '#lib/cotizaciones.js';
	import { esRecordatorio, formatoFechaHora } from '#lib/recordatorio.js';

	let { data, form } = $props();
	const cotizacion = $derived(data.cotizacion);
	const destinos = $derived(transicionesCotizacion[cotizacion.estado] ?? []);

	function confirmar(destino) {
		if (destino !== 'RECHAZADA') return true;
		return confirm('¿Rechazar esta cotización? Después no podrá cambiar de estado.');
	}

	function confirmarEliminacion() {
		return confirm('¿Eliminar este pago? Esta acción no se puede deshacer.');
	}
</script>

<section class="mx-auto max-w-4xl">
	<div class="flex flex-wrap items-start justify-between gap-4">
		<div>
			<p class="text-sm font-medium text-indigo-700">{cotizacion.numero}</p>
			<h1 class="mt-1 text-2xl font-semibold text-slate-900">{cotizacion.cliente.nombre}</h1>
			<p class="mt-2">
				<span
					class="rounded-full px-2 py-0.5 text-xs font-medium {colorEstadoCotizacion[
						cotizacion.estado
					]}"
				>
					{etiquetaEstadoCotizacion[cotizacion.estado]}
				</span>
			</p>
		</div>
		<div class="flex flex-wrap items-center gap-2">
			<a
				href={resolve('/cotizaciones/[id]/pdf', { id: cotizacion.id })}
				download
				class="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
			>
				<svg
					aria-hidden="true"
					viewBox="0 0 20 20"
					fill="none"
					stroke="currentColor"
					stroke-width="1.8"
					stroke-linecap="round"
					stroke-linejoin="round"
					class="size-4"
				>
					<path d="M10 3v9m0 0 3.5-3.5M10 12 6.5 8.5M4 16h12" />
				</svg>
				Descargar PDF
			</a>
			{#if cotizacion.estado === 'BORRADOR'}
				<a
					href={resolve('/cotizaciones/[id]/editar', { id: cotizacion.id })}
					class="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800"
				>
					Editar
				</a>
			{/if}
		</div>
	</div>

	{#if data.aviso}
		<p
			class="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
		>
			{data.aviso}
		</p>
	{/if}
	{#if form?.mensaje}
		<p class="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
			{form.mensaje}
		</p>
	{/if}

	<dl
		class="mt-6 grid gap-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm md:grid-cols-2"
	>
		<div>
			<dt class="text-sm text-slate-500">Cliente</dt>
			<dd class="mt-1">
				<a
					href={resolve('/clientes/[id]', { id: cotizacion.cliente.id })}
					class="text-indigo-700 hover:underline"
				>
					{cotizacion.cliente.nombre}
				</a>
			</dd>
		</div>
		<div>
			<dt class="text-sm text-slate-500">Correo</dt>
			<dd class="mt-1 text-slate-900">{cotizacion.cliente.correo}</dd>
		</div>
		<div>
			<dt class="text-sm text-slate-500">Fecha</dt>
			<dd class="mt-1 text-slate-900">{formatoFecha(`${cotizacion.fecha}T12:00:00.000Z`)}</dd>
		</div>
		<div>
			<dt class="text-sm text-slate-500">Vencimiento</dt>
			<dd class="mt-1 text-slate-900">
				{cotizacion.vencimiento ? formatoFecha(`${cotizacion.vencimiento}T12:00:00.000Z`) : '—'}
			</dd>
		</div>
		{#if cotizacion.notas}
			<div class="md:col-span-2">
				<dt class="text-sm text-slate-500">Notas</dt>
				<dd class="mt-1 whitespace-pre-wrap text-slate-900">{cotizacion.notas}</dd>
			</div>
		{/if}
	</dl>

	<div class="mt-4 overflow-x-auto rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
		<h2 class="text-lg font-semibold">Conceptos</h2>
		<table class="mt-4 min-w-full text-left text-sm">
			<thead class="border-b border-slate-200 text-slate-600">
				<tr>
					<th class="py-2 pr-4 font-medium">Descripción</th>
					<th class="py-2 pr-4 font-medium">Cantidad</th>
					<th class="py-2 pr-4 font-medium">Precio unitario</th>
					<th class="py-2 font-medium">Subtotal</th>
				</tr>
			</thead>
			<tbody>
				{#each cotizacion.conceptos as concepto (concepto.id)}
					<tr class="border-b border-slate-100 last:border-0">
						<td class="py-3 pr-4">{concepto.descripcion}</td>
						<td class="py-3 pr-4">{concepto.cantidad}</td>
						<td class="py-3 pr-4">{formatoMxn(concepto.precioUnitario)}</td>
						<td class="py-3">{formatoMxn(concepto.subtotal)}</td>
					</tr>
				{/each}
			</tbody>
		</table>
		<dl class="mt-4 grid gap-2 text-sm md:grid-cols-3">
			<div>
				<dt class="text-slate-500">Subtotal</dt>
				<dd class="font-medium">{formatoMxn(cotizacion.subtotal)}</dd>
			</div>
			<div>
				<dt class="text-slate-500">IVA 16%</dt>
				<dd class="font-medium">{formatoMxn(cotizacion.iva)}</dd>
			</div>
			<div>
				<dt class="text-slate-500">Total</dt>
				<dd class="text-base font-semibold">{formatoMxn(cotizacion.total)}</dd>
			</div>
		</dl>
	</div>

	<div class="mt-4 grid gap-4 md:grid-cols-2">
		<article class="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
			<p class="text-sm text-slate-500">Pagado</p>
			<p class="mt-1 text-xl font-semibold">{formatoMxn(cotizacion.pagado)}</p>
		</article>
		<article class="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
			<p class="text-sm text-slate-500">Pendiente</p>
			<p
				class="mt-1 text-xl font-semibold {clasePendiente(cotizacion.pagado, cotizacion.pendiente)}"
			>
				{formatoMxn(cotizacion.pendiente)}
			</p>
		</article>
	</div>

	{#if puedeRegistrarPago(cotizacion.estado) && cotizacion.pendiente > 0}
		<form
			method="POST"
			action="?/registrarPago"
			class="mt-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
		>
			<h2 class="text-lg font-semibold">Registrar pago</h2>
			<div class="mt-4 grid gap-4 md:grid-cols-2">
				<label class="block text-sm text-slate-700">
					Monto
					<input
						name="monto"
						type="number"
						min="0.01"
						step="0.01"
						required
						value={form?.values?.monto ?? ''}
						class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
					/>
					{#if form?.errores?.monto}
						<span class="mt-1 block text-rose-700">{form.errores.monto}</span>
					{/if}
				</label>
				<label class="block text-sm text-slate-700">
					Fecha
					<input
						name="fecha"
						type="date"
						required
						max={data.hoy}
						value={form?.values?.fecha || data.hoy}
						class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
					/>
					{#if form?.errores?.fecha}
						<span class="mt-1 block text-rose-700">{form.errores.fecha}</span>
					{/if}
				</label>
				<label class="block text-sm text-slate-700">
					Método
					<select
						name="metodo"
						required
						class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
					>
						<option value="">Selecciona</option>
						{#each metodosPago as metodo (metodo)}
							<option value={metodo} selected={form?.values?.metodo === metodo}>
								{etiquetaMetodoPago[metodo]}
							</option>
						{/each}
					</select>
					{#if form?.errores?.metodo}
						<span class="mt-1 block text-rose-700">{form.errores.metodo}</span>
					{/if}
				</label>
				<label class="block text-sm text-slate-700">
					Referencia
					<input
						name="referencia"
						type="text"
						maxlength="120"
						value={form?.values?.referencia ?? ''}
						class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
					/>
					{#if form?.errores?.referencia}
						<span class="mt-1 block text-rose-700">{form.errores.referencia}</span>
					{/if}
				</label>
			</div>
			<button
				type="submit"
				class="mt-4 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
			>
				Guardar pago
			</button>
		</form>
	{/if}

	<div class="mt-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
		<h2 class="text-lg font-semibold">Pagos</h2>
		{#if cotizacion.pagos.length === 0}
			<p class="mt-3 text-sm text-slate-600">Todavía no hay pagos registrados.</p>
		{:else}
			<ul class="mt-4 divide-y divide-slate-100 text-sm">
				{#each cotizacion.pagos as pago (pago.id)}
					<li class="flex flex-wrap items-center justify-between gap-3 py-3">
						<div>
							<p class="font-medium text-slate-900">
								{formatoMxn(pago.monto)} · {etiquetaMetodoPago[pago.metodo]}
							</p>
							<p class="text-slate-600">
								{formatoFechaCobranza(`${pago.fecha}T12:00:00.000Z`)}
								· {pago.referencia || 'Sin referencia'}
							</p>
						</div>
						{#if cotizacion.estado !== 'PAGADA'}
							<form
								method="POST"
								action="?/eliminarPago"
								onsubmit={(event) => {
									if (!confirmarEliminacion()) event.preventDefault();
								}}
							>
								<input type="hidden" name="pagoId" value={pago.id} />
								<button
									type="submit"
									class="rounded-lg border border-rose-300 px-3 py-1.5 text-sm font-medium text-rose-800"
								>
									Eliminar
								</button>
							</form>
						{/if}
					</li>
				{/each}
			</ul>
		{/if}
	</div>

	{#if destinos.length > 0}
		<div class="mt-6 flex flex-wrap gap-3">
			{#each destinos as destino (destino)}
				<form
					method="POST"
					action="?/cambiarEstado"
					onsubmit={(event) => {
						if (!confirmar(destino)) event.preventDefault();
					}}
				>
					<input type="hidden" name="estado" value={destino} />
					<button
						type="submit"
						class="rounded-lg px-4 py-2 text-sm font-medium {destino === 'RECHAZADA'
							? 'border border-rose-300 text-rose-800'
							: 'bg-indigo-600 text-white hover:bg-indigo-700'}"
					>
						Pasar a {etiquetaEstadoCotizacion[destino]}
					</button>
				</form>
			{/each}
		</div>
	{/if}

	<div class="mt-6 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
		<h2 class="text-lg font-semibold">Historial</h2>
		<ol class="mt-4 space-y-3 text-sm">
			{#each cotizacion.historial as registro (registro.id)}
				<li class="border-b border-slate-100 pb-3 last:border-0">
					<p class="font-medium text-slate-900">
						{esRecordatorio(registro)
							? 'Recordatorio de pago'
							: registro.estadoAnterior
								? `${etiquetaEstadoCotizacion[registro.estadoAnterior]} → ${etiquetaEstadoCotizacion[registro.estadoNuevo]}`
								: etiquetaEstadoCotizacion[registro.estadoNuevo]}
					</p>
					<p class="text-slate-600">
						{esRecordatorio(registro)
							? formatoFechaHora(registro.creadoEn)
							: formatoFecha(registro.creadoEn)}
						· {registro.usuarioId ? `Usuario ${registro.usuarioId}` : 'Usuario no registrado'}
					</p>
					{#if registro.nota}
						<p class="mt-1 text-slate-700">{registro.nota}</p>
					{/if}
				</li>
			{/each}
		</ol>
	</div>
</section>
