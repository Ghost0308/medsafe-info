import { createError } from 'h3';

export interface NormalizedDrugLabel {
	brandNames: string[];
	genericNames: string[];
	manufacturer: string | null;
	productType: string | null;
	route: string[];
	substanceNames: string[];
	effectiveDate: string | null;
	applicationNumber: string | null;
	boxedWarning: string | null;
	warnings: string | null;
	contraindications: string | null;
	drugInteractions: string | null;
	adverseReactions: string | null;
	dosageAndAdministration: string | null;
	indicationsAndUsage: string | null;
	pregnancy: string | null;
	pediatricUse: string | null;
	overdosage: string | null;
}

export function sanitizeDrugTerm(raw: string): string {
	return raw
		.replace(/["\\:()[\]{}]/g, ' ')
		.replace(/\s+/g, ' ')
		.trim()
		.slice(0, 100);
}

export function flatten(arr: unknown): string | null {
	if (arr == null) return null;
	if (Array.isArray(arr)) {
		const joined = arr
			.map((x) => (typeof x === 'string' ? x : String(x)))
			.filter((s) => s.trim().length > 0)
			.join('\n\n');
		return joined || null;
	}
	const text = typeof arr === 'string' ? arr : String(arr);
	return text.trim().length > 0 ? text : null;
}

export function flattenText(arr: unknown): string {
	return flatten(arr) ?? '';
}

export function first<T = string>(arr: unknown): T | null {
	return Array.isArray(arr) ? ((arr[0] as T) ?? null) : null;
}

export function normalizeDrugLabel(hit: Record<string, any>): NormalizedDrugLabel {
	const openfda = hit.openfda ?? {};
	return {
		brandNames: Array.isArray(openfda.brand_name) ? openfda.brand_name : [],
		genericNames: Array.isArray(openfda.generic_name) ? openfda.generic_name : [],
		manufacturer: first<string>(openfda.manufacturer_name),
		productType: first<string>(openfda.product_type),
		route: Array.isArray(openfda.route) ? openfda.route : [],
		substanceNames: Array.isArray(openfda.substance_name) ? openfda.substance_name : [],
		effectiveDate: hit.effective_time ?? null,
		applicationNumber: first<string>(openfda.application_number),
		boxedWarning: flatten(hit.boxed_warning),
		warnings: flatten(hit.warnings ?? hit.warnings_and_precautions),
		contraindications: flatten(hit.contraindications),
		drugInteractions: flatten(hit.drug_interactions),
		adverseReactions: flatten(hit.adverse_reactions),
		dosageAndAdministration: flatten(hit.dosage_and_administration),
		indicationsAndUsage: flatten(hit.indications_and_usage),
		pregnancy: flatten(hit.pregnancy) ?? flatten(hit.pregnancy_or_breast_feeding),
		pediatricUse: flatten(hit.pediatric_use),
		overdosage: flatten(hit.overdosage),
	};
}

export function extractNames(openfda: Record<string, any>): string[] {
	const all = [
		...(Array.isArray(openfda?.brand_name) ? openfda.brand_name : []),
		...(Array.isArray(openfda?.generic_name) ? openfda.generic_name : []),
		...(Array.isArray(openfda?.substance_name) ? openfda.substance_name : []),
	];
	return Array.from(
		new Set(
			all
				.map((n) => String(n).toLowerCase().trim())
				.filter((n) => n.length >= 3),
		),
	);
}

export interface ScanMatch {
	matchedTerm: string;
	snippet: string;
}

export function scanForMention(haystack: string, needleNames: string[]): ScanMatch | null {
	if (!haystack) return null;
	const lower = haystack.toLowerCase();

	for (const rawNeedle of needleNames) {
		const needle = rawNeedle.trim().toLowerCase();
		if (!needle || needle.length < 3) continue;
		const escaped = needle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
		const re = new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, 'i');
		const match = re.exec(lower);
		if (match) {
			const idx = match.index;
			const start = Math.max(0, idx - 140);
			const end = Math.min(haystack.length, idx + needle.length + 220);
			const prefix = start > 0 ? '...' : '';
			const suffix = end < haystack.length ? '...' : '';
			return {
				matchedTerm: needle,
				snippet: `${prefix}${haystack.slice(start, end).trim()}${suffix}`,
			};
		}
	}
	return null;
}

export function buildOpenFdaUrl(term: string): string {
	const clean = sanitizeDrugTerm(term);
	const search = `openfda.brand_name:"${clean}" OR openfda.generic_name:"${clean}"`;
	return `https://api.fda.gov/drug/label.json?search=${encodeURIComponent(search)}&limit=1`;
}

export async function fetchOpenFdaLabel(
	rawTerm: string,
): Promise<{ hit: Record<string, any>; openfda: Record<string, any> } | null> {
	const clean = sanitizeDrugTerm(rawTerm);
	if (!clean) return null;
	const url = buildOpenFdaUrl(clean);
	try {
		const res = await $fetch<Record<string, any>>(url, { timeout: 12000 });
		const hit = res?.results?.[0];
		if (!hit) return null;
		return { hit, openfda: hit.openfda ?? {} };
	} catch (err: any) {
		if (err?.status === 404 || err?.statusCode === 404 || err?.response?.status === 404) {
			return null;
		}
		throw createError({
			statusCode: 502,
			statusMessage: 'Could not reach the FDA drug-label source. Try again.',
		});
	}
}
