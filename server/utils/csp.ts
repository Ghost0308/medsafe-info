import { createHash } from 'node:crypto';

// Nuxt puts a few inline scripts and styles into every page (the import map, the
// runtime config, critical CSS), and some of them change with each build. Instead of
// allowing all inline code, the Content-Security-Policy lists a hash of each one.

// Script types the browser treats as data, not code. CSP doesn't apply to them.
const DATA_SCRIPT = /\btype\s*=\s*["']?application\/(?:json|ld\+json)/i;

function sha256(text: string): string {
	return `'sha256-${createHash('sha256').update(text, 'utf8').digest('base64')}'`;
}

export function inlineScriptHashes(html: string): string[] {
	const hashes = new Set<string>();
	for (const [, attrs = '', body = ''] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\b[^>]*>/gi)) {
		if (/\bsrc\s*=/i.test(attrs) || DATA_SCRIPT.test(attrs)) continue;
		hashes.add(sha256(body));
	}
	return [...hashes];
}

export function inlineStyleHashes(html: string): string[] {
	const hashes = new Set<string>();
	for (const [, body = ''] of html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style\b[^>]*>/gi)) {
		hashes.add(sha256(body));
	}
	return [...hashes];
}

export function contentSecurityPolicy(html: string): string {
	return [
		"default-src 'self'",
		["script-src 'self'", ...inlineScriptHashes(html)].join(' '),
		["style-src 'self'", ...inlineStyleHashes(html)].join(' '),
		"img-src 'self' data:",
		"font-src 'self'",
		"connect-src 'self'",
		"object-src 'none'",
		"base-uri 'self'",
		"form-action 'self'",
		"frame-ancestors 'none'"
	].join('; ');
}

// The pieces of a page Nuxt hands to its render:html hook. Only the parts Nuxt writes
// itself are hashed: the head and the scripts it appends to the body. The app's own
// markup is left out on purpose, because label text and search terms end up there.
// Vue escapes them, but if a script tag ever slipped through, hashing the whole page
// would put that script on the allow list too.
export interface RenderedPage {
	head: string[];
	bodyAppend: string[];
}

export function policyForPage(page: RenderedPage): string {
	return contentSecurityPolicy([...page.head, ...page.bodyAppend].join('\n'));
}
