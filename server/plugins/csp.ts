import { setResponseHeader } from 'h3';
import { policyForPage } from '../utils/csp';

export default defineNitroPlugin((nitroApp) => {
	// Vite's dev server injects its own inline code, so the policy is production only.
	if (import.meta.dev) return;

	// render:html runs before the page is put together, while Nuxt's own head and body
	// scripts are still separate from the app's markup.
	nitroApp.hooks.hook('render:html', (html, { event }) => {
		setResponseHeader(event, 'content-security-policy', policyForPage(html));
	});
});
