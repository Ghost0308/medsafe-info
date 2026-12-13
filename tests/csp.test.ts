import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { contentSecurityPolicy, inlineScriptHashes, inlineStyleHashes, policyForPage } from '../server/utils/csp';

const hash = (text: string) => `'sha256-${createHash('sha256').update(text).digest('base64')}'`;

const page = `<!DOCTYPE html><html><head>
<style>.app{max-width:860px}</style>
<script type="importmap">{"imports":{"#entry":"/_nuxt/a.js"}}</script>
<script type="module" src="/_nuxt/a.js" crossorigin></script>
</head><body>
<script>window.__NUXT__={};window.__NUXT__.config={public:{}}</script>
<script type="application/json" id="__NUXT_DATA__">[{"serverRendered":1}]</script>
<script>window.__NUXT__={};window.__NUXT__.config={public:{}}</script>
</body></html>`;

describe('content security policy', () => {
	it('hashes inline scripts, once each, and skips external and data scripts', () => {
		expect(inlineScriptHashes(page)).toEqual([
			hash('{"imports":{"#entry":"/_nuxt/a.js"}}'),
			hash('window.__NUXT__={};window.__NUXT__.config={public:{}}'),
		]);
	});

	it('hashes inline styles', () => {
		expect(inlineStyleHashes(page)).toEqual([hash('.app{max-width:860px}')]);
	});

	it('builds a policy with no unsafe-inline', () => {
		const policy = contentSecurityPolicy(page);
		expect(policy).toContain(`script-src 'self' ${hash('{"imports":{"#entry":"/_nuxt/a.js"}}')}`);
		expect(policy).toContain("connect-src 'self'");
		expect(policy).toContain("frame-ancestors 'none'");
		expect(policy).toContain("object-src 'none'");
		expect(policy).not.toContain('unsafe');
	});

	it('still gives a strict policy for a page with no inline code', () => {
		expect(contentSecurityPolicy('<p>hi</p>')).toContain("script-src 'self'; style-src 'self';");
	});

	it('finds closing tags with spaces or odd capitals', () => {
		expect(inlineScriptHashes('<SCRIPT>a()</script >')).toEqual([hash('a()')]);
		expect(inlineScriptHashes('<script>b()</Script\n>')).toEqual([hash('b()')]);
		expect(inlineStyleHashes('<style>p{}</STYLE >')).toEqual([hash('p{}')]);
	});
});

describe('policy for a rendered page', () => {
	const config = '<script>window.__NUXT__={};window.__NUXT__.config={public:{}}</script>';
	const injected = '<script>steal()</script>';

	it("hashes Nuxt's head and appended scripts", () => {
		const policy = policyForPage({
			head: ['<style>.app{max-width:860px}</style>'],
			bodyAppend: [config],
		});
		expect(policy).toContain(hash('window.__NUXT__={};window.__NUXT__.config={public:{}}'));
		expect(policy).toContain(hash('.app{max-width:860px}'));
	});

	it("never hashes a script in the app's own markup", () => {
		const page = { head: [], body: [`<main><p>${injected}</p></main>`], bodyAppend: [config] };
		const policy = policyForPage(page);
		expect(policy).not.toContain(hash('steal()'));
		expect(policy).toContain(hash('window.__NUXT__={};window.__NUXT__.config={public:{}}'));
	});
});
