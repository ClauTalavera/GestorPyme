<script>
	import { resolve } from '$app/paths';
	import { formatoMxn } from '#lib/clientes.js';
	import { calcularCotizacion, pesosDesdeCentavos } from '#lib/cotizaciones.js';

	let { values, errors = {}, clientes, submitLabel, cancelHref } = $props();

	let consecutivo = 0;
	function filaNueva(concepto = {}) {
		consecutivo += 1;
		return {
			clave: consecutivo,
			descripcion: concepto.descripcion ?? '',
			cantidad: String(concepto.cantidad ?? '1'),
			precioUnitario: String(concepto.precioUnitario ?? '')
		};
	}

	let filas = $state(
		values.conceptos?.length
			? values.conceptos.map((concepto) => filaNueva(concepto))
			: [filaNueva()]
	);

	let calculo = $derived(
		calcularCotizacion(
			filas.map((fila) => ({
				cantidad: Number(fila.cantidad) || 0,
				precioUnitario: Number(fila.precioUnitario) || 0
			}))
		)
	);

	function agregar() {
		filas = [...filas, filaNueva()];
	}

	function quitar(indice) {
		if (filas.length === 1) return;
		filas = filas.filter((_, actual) => actual !== indice);
	}
</script>

<form method="POST" class="space-y-6" novalidate>
	<div class="grid gap-5 md:grid-cols-2">
		<label class="block text-sm font-medium text-slate-700 md:col-span-2">
			Cliente <span class="text-rose-700">*</span>
			<select
				name="clienteId"
				value={values.clienteId ?? ''}
				class="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-normal text-slate-900"
			>
				<option value="">Selecciona un cliente</option>
				{#each clientes as cliente (cliente.id)}
					<option value={cliente.id}>
						{cliente.nombre}{cliente.empresa ? ` · ${cliente.empresa}` : ''}
					</option>
				{/each}
			</select>
			{#if errors.clienteId}
				<span class="mt-1 block font-normal text-rose-700">{errors.clienteId}</span>
			{/if}
		</label>

		<label class="block text-sm font-medium text-slate-700">
			Fecha <span class="text-rose-700">*</span>
			<input
				type="date"
				name="fecha"
				value={values.fecha ?? ''}
				class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-normal"
			/>
			{#if errors.fecha}
				<span class="mt-1 block font-normal text-rose-700">{errors.fecha}</span>
			{/if}
		</label>

		<label class="block text-sm font-medium text-slate-700">
			Vencimiento
			<input
				type="date"
				name="vencimiento"
				value={values.vencimiento ?? ''}
				class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-normal"
			/>
			{#if errors.vencimiento}
				<span class="mt-1 block font-normal text-rose-700">{errors.vencimiento}</span>
			{/if}
		</label>
	</div>

	<div>
		<div class="flex items-center justify-between gap-3">
			<h2 class="text-sm font-medium text-slate-700">
				Conceptos <span class="text-rose-700">*</span>
			</h2>
			<button type="button" class="text-sm font-medium text-indigo-700" onclick={agregar}>
				Agregar concepto
			</button>
		</div>
		{#if errors.conceptos}
			<p class="mt-2 text-sm text-rose-700">{errors.conceptos}</p>
		{/if}
		<div class="mt-3 space-y-3">
			{#each filas as fila, indice (fila.clave)}
				<div class="grid gap-3 rounded-lg border border-slate-200 p-3 md:grid-cols-12">
					<label class="block text-sm text-slate-600 md:col-span-5">
						Descripción
						<input
							name="descripcion"
							value={fila.descripcion}
							oninput={(event) => (fila.descripcion = event.currentTarget.value)}
							class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900"
						/>
					</label>
					<label class="block text-sm text-slate-600 md:col-span-2">
						Cantidad
						<input
							name="cantidad"
							inputmode="decimal"
							value={fila.cantidad}
							oninput={(event) => (fila.cantidad = event.currentTarget.value)}
							class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900"
						/>
					</label>
					<label class="block text-sm text-slate-600 md:col-span-2">
						Precio unitario
						<input
							name="precioUnitario"
							inputmode="decimal"
							value={fila.precioUnitario}
							oninput={(event) => (fila.precioUnitario = event.currentTarget.value)}
							class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900"
						/>
					</label>
					<div class="text-sm text-slate-600 md:col-span-2">
						Subtotal
						<p class="mt-2 font-medium text-slate-900">
							{formatoMxn(Number(pesosDesdeCentavos(calculo.filas[indice].subtotalCentavos)))}
						</p>
					</div>
					<div class="md:col-span-1 md:pt-6">
						<button
							type="button"
							class="text-sm font-medium text-rose-700 disabled:text-slate-300"
							disabled={filas.length === 1}
							onclick={() => quitar(indice)}
						>
							Quitar
						</button>
					</div>
				</div>
			{/each}
		</div>
	</div>

	<dl class="grid gap-2 rounded-lg bg-slate-50 p-4 text-sm md:grid-cols-3">
		<div>
			<dt class="text-slate-500">Subtotal</dt>
			<dd class="font-medium">
				{formatoMxn(Number(pesosDesdeCentavos(calculo.subtotalCentavos)))}
			</dd>
		</div>
		<div>
			<dt class="text-slate-500">IVA 16%</dt>
			<dd class="font-medium">{formatoMxn(Number(pesosDesdeCentavos(calculo.ivaCentavos)))}</dd>
		</div>
		<div>
			<dt class="text-slate-500">Total</dt>
			<dd class="text-base font-semibold">
				{formatoMxn(Number(pesosDesdeCentavos(calculo.totalCentavos)))}
			</dd>
		</div>
	</dl>

	<label class="block text-sm font-medium text-slate-700">
		Notas
		<textarea
			name="notas"
			rows="4"
			maxlength="2000"
			class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-normal"
			>{values.notas ?? ''}</textarea
		>
		{#if errors.notas}
			<span class="mt-1 block font-normal text-rose-700">{errors.notas}</span>
		{/if}
	</label>

	{#if errors.estado}
		<p class="text-sm text-rose-700">{errors.estado}</p>
	{/if}

	<div class="flex flex-wrap gap-3">
		<button
			type="submit"
			class="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
		>
			{submitLabel}
		</button>
		<a href={resolve(cancelHref)} class="rounded-lg px-4 py-2 text-sm font-medium text-slate-700">
			Cancelar
		</a>
	</div>
</form>
