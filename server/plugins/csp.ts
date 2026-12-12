import { contentSecurityPolicy } from '../utils/csp';

export default defineNitroPlugin((nitroApp) => {
	// Vite's dev server injects its own inline code, so the policy is production only.
	if (import.meta.dev) return;

	nitroApp.hooks.hook('render:response', (response) => {
		if (typeof response.body !== 'string' || !response.headers) return;
		const type = String(response.headers['content-type'] ?? '');
		if (!type.includes('text/html')) return;
		response.headers['content-security-policy'] = contentSecurityPolicy(response.body);
	});
});
