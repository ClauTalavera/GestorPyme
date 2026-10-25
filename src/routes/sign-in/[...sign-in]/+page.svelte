<script>
	import { resolve } from '$app/paths';
	import { SignIn } from 'svelte-clerk';

	let { data } = $props();
</script>

<div class="flex min-h-screen items-center justify-center bg-slate-100 px-4 py-10">
	{#if data.clerkConfigured}
		<SignIn />
	{:else}
		<section class="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-8 shadow-sm">
			<p class="text-sm font-medium text-indigo-700">GestorPyme</p>
			<h1 class="mt-2 text-2xl font-semibold text-slate-900">Iniciar sesión con Google</h1>
			<p class="mt-3 text-slate-600">
				El botón de Google aparece cuando el archivo .env tiene
				<code class="rounded bg-slate-100 px-1">PUBLIC_CLERK_PUBLISHABLE_KEY</code>
				y
				<code class="rounded bg-slate-100 px-1">CLERK_SECRET_KEY</code>.
			</p>
			<a href={resolve('/')} class="mt-6 inline-block text-sm font-medium text-indigo-700"
				>Volver al inicio</a
			>
		</section>
	{/if}
</div>
