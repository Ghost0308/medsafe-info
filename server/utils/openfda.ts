import { createError } from 'h3';

export const OPENFDA_LABEL_URL = 'https://api.fda.gov/drug/label.json';

type Hit = Record<string, any>;

export interface NormalizedDrugLabel {
	brandNames: string[];
	genericNames: string[];
	manufacturer: string | null;
	productType: string | null;
	route: string[];
	substanceNames: string[];
	effectiveDate: string | null;
	applicationNumber: string | null;
	/** Links to the full label on DailyMed, when the label has a valid set id. */
	dailyMedUrl: string | null;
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
	// Over-the-counter "Drug Facts" labels split their warnings into these.
	doNotUse: string | null;
	askDoctor: string | null;
	askDoctorOrPharmacist: string | null;
	whenUsing: string | null;
	stopUse: string | null;
}

/**
 * The term goes inside a quoted openFDA (Lucene) phrase, so quotes, backslashes and
 * the grouping characters are dropped. Everything else is literal inside a phrase.
 */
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

const SET_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function dailyMedUrl(setId: unknown): string | null {
	return typeof setId === 'string' && SET_ID.test(setId)
		? `https://dailymed.nlm.nih.gov/dailymed/lookup.cfm?setid=${setId.toLowerCase()}`
		: null;
}

/**
 * Prescription labels in the current format keep "Warnings and Precautions" in
 * `warnings_and_cautions`; older and OTC labels use `warnings`.
 */
export function warningsText(hit: Hit): string | null {
	return flatten(hit.warnings_and_cautions) ?? flatten(hit.warnings);
}

export function normalizeDrugLabel(hit: Hit): NormalizedDrugLabel {
	const openfda = hit.openfda ?? {};
	return {
		brandNames: Array.isArray(openfda.brand_name) ? openfda.brand_name : [],
		genericNames: Array.isArray(openfda.generic_name) ? openfda.generic_name : [],
		manufacturer: first<string>(openfda.manufacturer_name),
		productType: first<string>(openfda.product_type),
		route: Array.isArray(openfda.route) ? openfda.route : [],
		substanceNames: Array.isArray(openfda.substance_name) ? openfda.substance_name : [],
		effectiveDate: typeof hit.effective_time === 'string' ? hit.effective_time : null,
		applicationNumber: first<string>(openfda.application_number),
		dailyMedUrl: dailyMedUrl(hit.set_id),
		boxedWarning: flatten(hit.boxed_warning),
		warnings: warningsText(hit),
		contraindications: flatten(hit.contraindications),
		drugInteractions: flatten(hit.drug_interactions),
		adverseReactions: flatten(hit.adverse_reactions),
		dosageAndAdministration: flatten(hit.dosage_and_administration),
		indicationsAndUsage: flatten(hit.indications_and_usage),
		pregnancy: flatten(hit.pregnancy) ?? flatten(hit.pregnancy_or_breast_feeding),
		pediatricUse: flatten(hit.pediatric_use),
		overdosage: flatten(hit.overdosage),
		doNotUse: flatten(hit.do_not_use),
		askDoctor: flatten(hit.ask_doctor),
		askDoctorOrPharmacist: flatten(hit.ask_doctor_or_pharmacist),
		whenUsing: flatten(hit.when_using),
		stopUse: flatten(hit.stop_use)
	};
}

// Salt and hydrate words that labels usually leave off when they mention a drug:
// the warfarin label is "WARFARIN SODIUM", but other labels just say "warfarin".
const SALT_WORDS = new Set([
	'sodium', 'potassium', 'calcium', 'magnesium', 'hydrochloride', 'hcl', 'hydrobromide',
	'besylate', 'maleate', 'mesylate', 'succinate', 'tartrate', 'citrate', 'sulfate',
	'phosphate', 'acetate', 'fumarate', 'bromide', 'chloride', 'trihydrate', 'dihydrate',
	'monohydrate', 'anhydrous'
]);

function withoutSalt(name: string): string {
	return name
		.split(/\s+/)
		.filter((word) => !SALT_WORDS.has(word))
		.join(' ');
}

export function extractNames(openfda: Record<string, any>): string[] {
	const all = [
		...(Array.isArray(openfda?.brand_name) ? openfda.brand_name : []),
		...(Array.isArray(openfda?.generic_name) ? openfda.generic_name : []),
		...(Array.isArray(openfda?.substance_name) ? openfda.substance_name : [])
	].map((n) => String(n).toLowerCase().trim());
	return Array.from(new Set([...all, ...all.map(withoutSalt)].filter((n) => n.length >= 3)));
}

export interface ScanMatch {
	matchedTerm: string;
	snippet: string;
}

/**
 * Finds the first needle that appears in the text as a whole word (an optional
 * plural "s" is allowed, so "nsaid" finds "NSAIDs"). Needles are tried in order.
 */
export function scanForMention(haystack: string, needleNames: string[]): ScanMatch | null {
	if (!haystack) return null;
	const lower = haystack.toLowerCase();

	for (const rawNeedle of needleNames) {
		const needle = rawNeedle.trim().toLowerCase();
		if (!needle || needle.length < 3) continue;
		const escaped = needle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
		const re = new RegExp(`(^|[^a-z0-9])${escaped}s?([^a-z0-9]|$)`);
		const match = re.exec(lower);
		if (match) {
			const idx = match.index + (match[1] ?? '').length;
			const start = Math.max(0, idx - 140);
			const end = Math.min(haystack.length, idx + needle.length + 220);
			const prefix = start > 0 ? '...' : '';
			const suffix = end < haystack.length ? '...' : '';
			return {
				matchedTerm: needle,
				snippet: `${prefix}${haystack.slice(start, end).trim()}${suffix}`
			};
		}
	}
	return null;
}

export function buildOpenFdaUrl(term: string, options: { limit?: number; apiKey?: string } = {}): string {
	const clean = sanitizeDrugTerm(term);
	const search = `openfda.brand_name:"${clean}" OR openfda.generic_name:"${clean}"`;
	const params = new URLSearchParams({ search, limit: String(options.limit ?? 25) });
	if (options.apiKey) params.set('api_key', options.apiKey);
	return `${OPENFDA_LABEL_URL}?${params}`;
}

const SAFETY_FIELDS = [
	'boxed_warning',
	'contraindications',
	'warnings_and_cautions',
	'warnings',
	'drug_interactions',
	'adverse_reactions'
];

function lowerStrings(value: unknown): string[] {
	return Array.isArray(value) ? value.map((v) => String(v).trim().toLowerCase()) : [];
}

function labelScore(hit: Hit, wanted: string): number[] {
	const openfda = hit.openfda ?? {};
	const generics = lowerStrings(openfda.generic_name);
	const names = [...lowerStrings(openfda.brand_name), ...generics];
	return [
		names.includes(wanted) ? 1 : 0,
		generics.some((g) => / and |,/.test(g)) ? 0 : 1,
		first<string>(openfda.product_type) === 'HUMAN PRESCRIPTION DRUG' ? 1 : 0,
		SAFETY_FIELDS.filter((f) => flatten(hit[f])).length,
		Number(hit.effective_time) || 0
	];
}

function compareScores(a: number[], b: number[]): number {
	for (let i = 0; i < a.length; i++) {
		const diff = (a[i] ?? 0) - (b[i] ?? 0);
		if (diff !== 0) return diff;
	}
	return 0;
}

/**
 * A search for "lisinopril" also returns combination products and dozens of
 * repackaged copies, and openFDA's own order puts any of them first. This prefers a
 * label whose brand or generic name is exactly the search term, then a single
 * ingredient, then a prescription label (those carry the interaction sections),
 * then the one with the most safety sections, then the newest.
 */
export function pickBestLabel(results: unknown[], term: string): Hit | null {
	const wanted = term.trim().toLowerCase();
	let best: Hit | null = null;
	let bestScore: number[] = [];
	for (const hit of results) {
		if (!hit || typeof hit !== 'object') continue;
		const score = labelScore(hit as Hit, wanted);
		if (best === null || compareScores(score, bestScore) > 0) {
			best = hit as Hit;
			bestScore = score;
		}
	}
	return best;
}

export interface LabelLookup {
	hit: Hit;
	openfda: Record<string, any>;
}

export type FetchJson = (url: string, options: { timeout: number }) => Promise<unknown>;

/** A small in-memory cache so repeated lookups don't spend the shared openFDA quota. */
export class LabelCache {
	private entries = new Map<string, { value: LabelLookup | null; expires: number }>();

	constructor(
		private readonly maxEntries = 200,
		private readonly ttlMs = 60 * 60 * 1000,
		private readonly now: () => number = Date.now
	) {}

	get(key: string): LabelLookup | null | undefined {
		const entry = this.entries.get(key);
		if (!entry) return undefined;
		if (entry.expires <= this.now()) {
			this.entries.delete(key);
			return undefined;
		}
		// Re-insert so the Map's order tracks recent use.
		this.entries.delete(key);
		this.entries.set(key, entry);
		return entry.value;
	}

	set(key: string, value: LabelLookup | null): void {
		this.entries.delete(key);
		this.entries.set(key, { value, expires: this.now() + this.ttlMs });
		while (this.entries.size > this.maxEntries) {
			const oldest = this.entries.keys().next().value as string;
			this.entries.delete(oldest);
		}
	}

	get size(): number {
		return this.entries.size;
	}
}

const sharedCache = new LabelCache();

function upstreamStatus(err: any): number | undefined {
	return err?.status ?? err?.statusCode ?? err?.response?.status;
}

export async function fetchOpenFdaLabel(
	rawTerm: string,
	deps: { apiKey?: string; fetchJson?: FetchJson; cache?: LabelCache } = {}
): Promise<LabelLookup | null> {
	const clean = sanitizeDrugTerm(rawTerm);
	if (!clean) return null;

	const cache = deps.cache ?? sharedCache;
	const key = clean.toLowerCase();
	const cached = cache.get(key);
	if (cached !== undefined) return cached;

	const fetchJson: FetchJson = deps.fetchJson ?? ((url, options) => $fetch(url, options));
	let res: any;
	try {
		res = await fetchJson(buildOpenFdaUrl(clean, { apiKey: deps.apiKey }), { timeout: 12000 });
	} catch (err) {
		const status = upstreamStatus(err);
		if (status === 404) {
			cache.set(key, null);
			return null;
		}
		// Never pass the upstream error on: its message includes the URL, and with it the API key.
		throw createError({
			statusCode: status === 429 ? 503 : 502,
			statusMessage:
				status === 429
					? 'The FDA drug-label source is busy. Try again in a minute.'
					: 'Could not reach the FDA drug-label source. Try again.'
		});
	}

	const hit = pickBestLabel(Array.isArray(res?.results) ? res.results : [], clean);
	const value = hit ? { hit, openfda: hit.openfda ?? {} } : null;
	cache.set(key, value);
	return value;
}
