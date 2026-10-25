import { CLERK_SECRET_KEY } from '$app/env/private';
import { PUBLIC_CLERK_PUBLISHABLE_KEY } from '$app/env/public';

export function isClerkConfigured() {
	return Boolean(CLERK_SECRET_KEY && PUBLIC_CLERK_PUBLISHABLE_KEY);
}
