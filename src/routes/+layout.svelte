<script>
	import './layout.css';
	import favicon from '#lib/assets/favicon.svg';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { opcionesRelojClerk } from '#lib/clerk.js';
	import { ClerkProvider, SignOutButton } from 'svelte-clerk';

	let { children, data } = $props();

	const links = [
		{ href: '/dashboard', label: 'Tablero' },
		{ href: '/clientes', label: 'Clientes' },
		{ href: '/cotizaciones', label: 'Cotizaciones' },
		{ href: '/cobranza', label: 'Cobranza' },
		{ href: '/reportes/mes', label: 'Reporte mensual' }
	];

	let isSignIn = $derived(
		page.url.pathname === '/sign-in' || page.url.pathname.startsWith('/sign-in/')
	);
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<title>GestorPyme</title>
</svelte:head>

{#snippet shell()}
	{#if isSignIn}
		{@render children()}
	{:else}
		<div class="min-h-screen bg-slate-100 text-slate-900">
			<div class="flex min-h-screen flex-col md:flex-row">
				<aside class="border-slate-200 bg-white md:w-64 md:border-r">
					<div class="bg-indigo-600 px-4 py-4 text-white">
						<a href={resolve('/')} class="flex items-center gap-3">
							<img
								src="/logo-gestorpyme.png"
								alt=""
								width="44"
								height="44"
								class="h-10 w-10 shrink-0 rounded-xl bg-white object-contain shadow-sm sm:h-11 sm:w-11"
							/>
							<span class="min-w-0">
								<span
									class="block truncate text-base leading-tight font-semibold tracking-tight sm:text-lg"
								>
									GestorPyme
								</span>
								<span class="mt-0.5 block text-xs font-medium text-indigo-100 sm:text-sm">
									Despacho contable
								</span>
							</span>
						</a>
					</div>
					<nav class="flex gap-2 overflow-x-auto p-3 md:flex-col">
						{#each links as link (link.href)}
							<a
								href={resolve(link.href)}
								class="rounded-lg px-3 py-2 text-sm font-medium whitespace-nowrap {page.url
									.pathname === link.href || page.url.pathname.startsWith(`${link.href}/`)
									? 'bg-indigo-50 text-indigo-800'
									: 'text-slate-700 hover:bg-slate-100'}"
								aria-current={page.url.pathname === link.href ? 'page' : undefined}
							>
								{link.label}
							</a>
						{/each}
					</nav>
				</aside>

				<div class="flex min-w-0 flex-1 flex-col">
					<header
						class="flex items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 py-3"
					>
						<p class="text-sm text-slate-500">Clientes, cotizaciones y cobranza</p>
						{#if data.user}
							<div class="flex items-center gap-3">
								<img
									src={data.user.imageUrl}
									alt="Foto de {data.user.name}"
									class="h-9 w-9 rounded-full"
								/>
								<span class="text-sm font-medium">{data.user.name}</span>
								<SignOutButton redirectUrl="/sign-in" class="text-sm font-medium text-indigo-700">
									Cerrar sesión
								</SignOutButton>
							</div>
						{:else}
							<a href={resolve('/sign-in')} class="text-sm font-medium text-indigo-700"
								>Iniciar sesión</a
							>
						{/if}
					</header>

					{#if !data.clerkConfigured}
						<p class="border-b border-amber-200 bg-amber-50 px-4 py-2 text-sm text-amber-900">
							El acceso con Google se activa al guardar las claves de Clerk en el archivo .env.
						</p>
					{/if}

					<main class="flex-1 p-4 md:p-8">
						{@render children()}
					</main>
				</div>
			</div>
		</div>
	{/if}
{/snippet}

{#if data.clerkConfigured}
	<ClerkProvider {...opcionesRelojClerk}>
		{@render shell()}
	</ClerkProvider>
{:else}
	{@render shell()}
{/if}
