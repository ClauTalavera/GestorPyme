<script>
	import { resolve } from '$app/paths';

	let { values, errors = {}, submitLabel, cancelHref } = $props();

	const campos = [
		{ name: 'nombre', label: 'Nombre completo', required: true, max: 160 },
		{ name: 'empresa', label: 'Empresa', max: 160 },
		{
			name: 'rfc',
			label: 'RFC',
			max: 13,
			hint: '12 o 13 caracteres alfanuméricos. Si lo dejas vacío, no se guarda.'
		},
		{ name: 'correo', label: 'Correo', required: true, type: 'email', max: 160 },
		{ name: 'telefono', label: 'Teléfono', max: 40 },
		{ name: 'direccion', label: 'Dirección', max: 300 }
	];
</script>

<form method="POST" class="space-y-5" novalidate>
	<div class="grid gap-5 md:grid-cols-2">
		{#each campos as campo (campo.name)}
			<label class="block text-sm font-medium text-slate-700">
				{campo.label}
				{#if campo.required}<span class="text-rose-700"> *</span>{/if}
				<input
					name={campo.name}
					type={campo.type ?? 'text'}
					maxlength={campo.max}
					value={values[campo.name] ?? ''}
					autocomplete="off"
					aria-invalid={errors[campo.name] ? 'true' : undefined}
					class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900 outline-none focus:border-indigo-500"
				/>
				{#if campo.hint}
					<span class="mt-1 block text-xs font-normal text-slate-500">{campo.hint}</span>
				{/if}
				{#if errors[campo.name]}
					<span class="mt-1 block text-sm font-normal text-rose-700">{errors[campo.name]}</span>
				{/if}
			</label>
		{/each}
	</div>

	<label class="block text-sm font-medium text-slate-700">
		Notas internas
		<textarea
			name="notas"
			maxlength="2000"
			rows="4"
			value={values.notas ?? ''}
			class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900 outline-none focus:border-indigo-500"
		></textarea>
		{#if errors.notas}
			<span class="mt-1 block text-sm font-normal text-rose-700">{errors.notas}</span>
		{/if}
	</label>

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
