import { redirect } from '@sveltejs/kit';
import { buildClerkProps, clerkClient } from 'svelte-clerk/server';
import { isClerkConfigured } from '#lib/server/env.js';

export const load = async ({ locals, url }) => {
	const clerkConfigured = isClerkConfigured();
	const auth = typeof locals.auth === 'function' ? locals.auth() : { userId: null };
	const userId = auth?.userId ?? null;
	const isSignIn = url.pathname === '/sign-in' || url.pathname.startsWith('/sign-in/');

	if (clerkConfigured && !userId && !isSignIn) {
		redirect(303, '/sign-in');
	}

	let user = null;

	if (clerkConfigured && userId) {
		const record = await clerkClient.users.getUser(userId);
		user = {
			name: record.fullName || record.username || 'Usuario',
			imageUrl: record.imageUrl ?? '',
			email: record.primaryEmailAddress?.emailAddress ?? ''
		};
	}

	return {
		clerkConfigured,
		user,
		...(clerkConfigured ? buildClerkProps(auth) : {})
	};
};
