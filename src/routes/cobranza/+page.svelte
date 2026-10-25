<script>
	import { resolve } from '$app/paths';
	import { formatoMxn } from '#lib/clientes.js';
	import { claseAntiguedad, etiquetaAntiguedad } from '#lib/cobranza.js';
	import { etiquetaEstadoCotizacion } from '#lib/cotizaciones.js';

	let { data, form } = $props();

	const mensajesBloqueo = {
		'ya-hoy': 'Este cliente ya recibió un recordatorio hoy. Solo se permite uno por día.',
		'datos-de-prueba':
			'Los datos bancarios son de prueba, así que este correo solo puede enviarse con el remitente de prueba de Resend.',
		'sin-configurar': 'Resend todavía no está configurado, así que no se puede enviar.'
	};
	const mensajesError = {
		'sin-saldo': 'Esta cotización ya no tiene saldo pendiente.',
		'sin-correo-cliente': 'El cliente no tiene un correo válido. Corrígelo en su perfil.',
		'no-existe': 'No encontramos esa cotización.',
		'sin-sesion': 'Tu sesión terminó. Vuelve a iniciar sesión.'
	};

	let dialogo = $state();
	let filaActual = $state(null);
	let vista = $state(null);
	let cargando = $state(false);
	let errorVista = $state('');
	let enviando = $state(false);

	async function abrir(fila) {
		filaActual = fila;
		vista = null;
		errorVista = '';
		enviando = false;
		cargando = true;
		dialogo.showModal();
		try {
			const respuesta = await fetch(resolve('/cobranza/[id]/recordatorio', { id: fila.id }));
			const resultado = await respuesta.json();
			if (resultado.ok) vista = resultado;
			else errorVista = mensajesError[resultado.motivo] ?? 'No se pudo preparar la vista previa.';
		} catch {
			errorVista = 'No se pudo preparar la vista previa. Intenta de nuevo.';
		} finally {
			cargando = false;
		}
	}

	function cerrar() {
		dialogo.close();
	}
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

	{#if data.aviso}
		<p
			class="mt-4 rounded-lg border px-4 py-3 text-sm {data.aviso.tipo === 'exito'
				? 'border-emerald-200 bg-emerald-50 text-emerald-900'
				: 'border-rose-200 bg-rose-50 text-rose-800'}"
		>
			{data.aviso.texto}
		</p>
	{/if}
	{#if form?.mensaje}
		<p class="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
			{form.mensaje}
		</p>
	{/if}
	{#if data.datosDePrueba}
		<p class="mt-4 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
			Los datos bancarios de los recordatorios son <strong>de prueba</strong> (ficticios). Los correos
			salen marcados como prueba y solo se pueden enviar en modo de prueba de Resend.
		</p>
	{/if}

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
						<th class="px-4 py-3 font-medium">Recordatorio</th>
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
							<td class="px-4 py-3">
								{#if fila.recordatorioHoy}
									<span class="text-xs font-medium text-slate-500">Ya se envió hoy</span>
								{:else}
									<button
										type="button"
										onclick={() => abrir(fila)}
										class="rounded-lg border border-indigo-300 bg-white px-3 py-1.5 text-xs font-medium whitespace-nowrap text-indigo-800 hover:bg-indigo-50"
									>
										Enviar recordatorio
									</button>
								{/if}
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		{/if}
	</div>
</section>

<dialog
	bind:this={dialogo}
	aria-labelledby="titulo-recordatorio"
	class="m-auto w-full max-w-3xl rounded-xl p-0 shadow-xl backdrop:bg-slate-900/50"
>
	<div class="p-6">
		<h2 id="titulo-recordatorio" class="text-lg font-semibold text-slate-900">
			Enviar recordatorio de pago
		</h2>

		{#if cargando}
			<p class="mt-4 text-sm text-slate-600">Preparando la vista previa…</p>
		{:else if errorVista}
			<p class="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
				{errorVista}
			</p>
		{:else if vista}
			<dl class="mt-4 grid gap-1 text-sm sm:grid-cols-[auto_1fr] sm:gap-x-4">
				<dt class="font-medium text-slate-600">Para</dt>
				<dd class="text-slate-900">{vista.clienteNombre} &lt;{vista.para}&gt;</dd>
				<dt class="font-medium text-slate-600">Asunto</dt>
				<dd class="text-slate-900">{vista.asunto}</dd>
				<dt class="font-medium text-slate-600">Cotización</dt>
				<dd class="text-slate-900">
					{vista.numero} · saldo pendiente {formatoMxn(vista.pendiente)}
				</dd>
			</dl>

			{#if vista.bloqueo}
				<p
					class="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
				>
					{mensajesBloqueo[vista.bloqueo] ?? 'Este recordatorio no se puede enviar ahora.'}
				</p>
			{/if}

			<iframe
				title="Vista previa del correo"
				srcdoc={vista.html}
				sandbox=""
				class="mt-4 h-96 w-full rounded-lg border border-slate-200 bg-white"
			></iframe>
		{/if}

		<div class="mt-5 flex flex-wrap justify-end gap-2">
			<button
				type="button"
				onclick={cerrar}
				class="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800"
			>
				Cancelar
			</button>
			<form method="POST" action="?/enviarRecordatorio" onsubmit={() => (enviando = true)}>
				<input type="hidden" name="cotizacionId" value={filaActual?.id ?? ''} />
				<button
					type="submit"
					disabled={!vista || Boolean(vista.bloqueo) || enviando}
					class="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300"
				>
					{enviando ? 'Enviando…' : 'Confirmar y enviar'}
				</button>
			</form>
		</div>
	</div>
</dialog>
