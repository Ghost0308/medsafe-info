import { describe, expect, it, vi } from 'vitest';
import {
	LabelCache,
	buildOpenFdaUrl,
	dailyMedUrl,
	extractNames,
	fetchOpenFdaLabel,
	first,
	flatten,
	flattenText,
	normalizeDrugLabel,
	pickBestLabel,
	sanitizeDrugTerm,
	scanForMention,
	warningsText,
} from '../server/utils/openfda';
import {
	ibuprofenOtcLabel,
	ibuprofenRxLabel,
	lisinoprilComboLabel,
	lisinoprilLabel,
	warfarinLabel,
} from './fixtures';

// Built at runtime so no scanner mistakes it for a real key.
const fakeKey = ['test', 'key', 'not', 'real'].join('-');

describe('sanitizeDrugTerm', () => {
	it('strips characters that could break out of the quoted phrase', () => {
		expect(sanitizeDrugTerm('  ibuprofen" OR *:*  ')).toBe('ibuprofen OR * *');
		expect(sanitizeDrugTerm('lisinopril:(10mg)')).toBe('lisinopril 10mg');
		expect(sanitizeDrugTerm('a\\"b')).toBe('a b');
		expect(sanitizeDrugTerm('')).toBe('');
	});

	it('caps the length', () => {
		expect(sanitizeDrugTerm('x'.repeat(500))).toHaveLength(100);
	});
});

describe('buildOpenFdaUrl', () => {
	it('builds an encoded search for brand or generic name', () => {
		const url = new URL(buildOpenFdaUrl('ibuprofen'));
		expect(url.origin + url.pathname).toBe('https://api.fda.gov/drug/label.json');
		expect(url.searchParams.get('search')).toBe(
			'openfda.brand_name:"ibuprofen" OR openfda.generic_name:"ibuprofen"',
		);
		expect(url.searchParams.get('limit')).toBe('25');
		expect(url.searchParams.has('api_key')).toBe(false);
	});

	it('sanitizes the term even when called directly', () => {
		const url = new URL(buildOpenFdaUrl('x" OR _exists_:id'));
		expect(url.searchParams.get('search')).toBe(
			'openfda.brand_name:"x OR _exists_ id" OR openfda.generic_name:"x OR _exists_ id"',
		);
	});

	it('adds the API key and limit when given', () => {
		const url = new URL(buildOpenFdaUrl('ibuprofen', { apiKey: fakeKey, limit: 5 }));
		expect(url.searchParams.get('api_key')).toBe(fakeKey);
		expect(url.searchParams.get('limit')).toBe('5');
	});
});

describe('small helpers', () => {
	it('flattens arrays and strings without returning empty strings', () => {
		expect(flatten(['Line 1', 'Line 2'])).toBe('Line 1\n\nLine 2');
		expect(flatten(['', '  ', 'kept'])).toBe('kept');
		expect(flatten([])).toBeNull();
		expect(flatten('   ')).toBeNull();
		expect(flatten('text')).toBe('text');
		expect(flatten(42)).toBe('42');
		expect(flatten(null)).toBeNull();
		expect(flattenText(undefined)).toBe('');
	});

	it('takes the first element of arrays only', () => {
		expect(first(['a', 'b'])).toBe('a');
		expect(first([])).toBeNull();
		expect(first('a')).toBeNull();
	});

	it('only builds DailyMed links from well-formed set ids', () => {
		expect(dailyMedUrl('0CBCE382-9c88-4f58-ae0f-532a841e8f95')).toBe(
			'https://dailymed.nlm.nih.gov/dailymed/lookup.cfm?setid=0cbce382-9c88-4f58-ae0f-532a841e8f95',
		);
		expect(dailyMedUrl('javascript:alert(1)')).toBeNull();
		expect(dailyMedUrl('0cbce382-9c88-4f58-ae0f-532a841e8f95&x=1')).toBeNull();
		expect(dailyMedUrl(undefined)).toBeNull();
	});

	it('reads warnings from the current and the older label formats', () => {
		expect(warningsText({ warnings_and_cautions: ['new'], warnings: ['old'] })).toBe('new');
		expect(warningsText({ warnings: ['old'] })).toBe('old');
		expect(warningsText({})).toBeNull();
	});
});

describe('normalizeDrugLabel', () => {
	it('maps a prescription label, including warnings_and_cautions', () => {
		const label = normalizeDrugLabel(warfarinLabel);
		expect(label.brandNames).toEqual(['Warfarin Sodium']);
		expect(label.productType).toBe('HUMAN PRESCRIPTION DRUG');
		expect(label.warnings).toContain('Hemorrhage');
		expect(label.boxedWarning).toContain('BLEEDING RISK');
		expect(label.effectiveDate).toBe('20250617');
		expect(label.dailyMedUrl).toContain('setid=0cbce382');
		expect(label.doNotUse).toBeNull();
	});

	it('maps the Drug Facts sections of an OTC label', () => {
		const label = normalizeDrugLabel(ibuprofenOtcLabel);
		expect(label.warnings).toContain('Stomach bleeding warning');
		expect(label.doNotUse).toBe('right before or after heart surgery');
		expect(label.askDoctorOrPharmacist).toContain("doctor's care");
		expect(label.stopUse).toContain('stomach bleeding');
		expect(label.drugInteractions).toBeNull();
	});

	it('copes with a bare record', () => {
		const label = normalizeDrugLabel({ pregnancy_or_breast_feeding: ['Ask a health professional.'] });
		expect(label.brandNames).toEqual([]);
		expect(label.manufacturer).toBeNull();
		expect(label.effectiveDate).toBeNull();
		expect(label.dailyMedUrl).toBeNull();
		expect(label.pregnancy).toBe('Ask a health professional.');
	});
});

describe('extractNames', () => {
	it('lowercases, de-duplicates and drops very short names', () => {
		const names = extractNames({
			brand_name: ['COUMADIN', 'Jantoven'],
			generic_name: ['WARFARIN', 'A'],
			substance_name: ['WARFARIN SODIUM'],
		});
		expect(names).toEqual(['coumadin', 'jantoven', 'warfarin', 'warfarin sodium']);
	});

	it('adds the name without its salt, as other labels write it', () => {
		expect(extractNames(warfarinLabel.openfda)).toEqual(['warfarin sodium', 'warfarin']);
		expect(extractNames({ generic_name: ['SERTRALINE HYDROCHLORIDE'] })).toContain('sertraline');
	});

	it('handles missing fields', () => {
		expect(extractNames({})).toEqual([]);
	});
});

describe('scanForMention', () => {
	const text = 'Avoid taking acetaminophen with alcohol. NSAIDs such as ibuprofen may increase bleeding.';

	it('matches whole words only', () => {
		expect(scanForMention(text, ['ace'])).toBeNull();
		expect(scanForMention(text, ['phen'])).toBeNull();
		const hit = scanForMention(text, ['ibuprofen']);
		expect(hit?.matchedTerm).toBe('ibuprofen');
		expect(hit?.snippet).toContain('ibuprofen');
	});

	it('allows a plural s', () => {
		expect(scanForMention(text, ['nsaid'])?.matchedTerm).toBe('nsaid');
	});

	it('tries needles in order and skips short ones', () => {
		expect(scanForMention(text, ['zz', 'alcohol', 'ibuprofen'])?.matchedTerm).toBe('alcohol');
	});

	it('treats needles as text, not regex', () => {
		expect(scanForMention('a (b) c', ['(b)'])?.matchedTerm).toBe('(b)');
		expect(scanForMention('abc', ['a.c'])).toBeNull();
	});

	it('trims long text around the match', () => {
		const long = `${'x '.repeat(200)}warfarin${' y'.repeat(200)}`;
		const hit = scanForMention(long, ['warfarin']);
		expect(hit?.snippet.startsWith('...')).toBe(true);
		expect(hit?.snippet.endsWith('...')).toBe(true);
	});

	it('returns null for empty text', () => {
		expect(scanForMention('', ['warfarin'])).toBeNull();
	});
});

describe('pickBestLabel', () => {
	it('prefers the single-ingredient label over a combination product', () => {
		expect(pickBestLabel([lisinoprilComboLabel, lisinoprilLabel], 'lisinopril')).toBe(lisinoprilLabel);
	});

	it('prefers a prescription label for a generic name', () => {
		expect(pickBestLabel([ibuprofenOtcLabel, ibuprofenRxLabel], 'ibuprofen')).toBe(ibuprofenRxLabel);
	});

	it('prefers an exact brand match', () => {
		expect(pickBestLabel([ibuprofenRxLabel, ibuprofenOtcLabel], 'ibuprofen dye free')).toBe(ibuprofenOtcLabel);
	});

	it('breaks ties by the newest label', () => {
		const older = { ...lisinoprilLabel, effective_time: '20200101' };
		expect(pickBestLabel([older, lisinoprilLabel], 'lisinopril')).toBe(lisinoprilLabel);
	});

	it('ignores junk and returns null for nothing', () => {
		expect(pickBestLabel([null, 'x', 3], 'x')).toBeNull();
		expect(pickBestLabel([], 'x')).toBeNull();
	});
});

describe('LabelCache', () => {
	it('expires entries', () => {
		let now = 0;
		const cache = new LabelCache(10, 1000, () => now);
		cache.set('a', null);
		expect(cache.get('a')).toBeNull();
		now = 1000;
		expect(cache.get('a')).toBeUndefined();
		expect(cache.size).toBe(0);
	});

	it('drops the least recently used entry when full', () => {
		const cache = new LabelCache(2);
		const value = { hit: {}, openfda: {} };
		cache.set('a', value);
		cache.set('b', value);
		cache.get('a');
		cache.set('c', value);
		expect(cache.get('a')).toBe(value);
		expect(cache.get('b')).toBeUndefined();
		expect(cache.get('c')).toBe(value);
	});
});

describe('fetchOpenFdaLabel', () => {
	const upstream = (status: number) => Object.assign(new Error(`upstream ${status} at ...api_key=${fakeKey}`), { status });

	it('picks the best label and caches it', async () => {
		const fetchJson = vi.fn().mockResolvedValue({ results: [lisinoprilComboLabel, lisinoprilLabel] });
		const cache = new LabelCache();
		const first = await fetchOpenFdaLabel('Lisinopril', { fetchJson, cache, apiKey: fakeKey });
		expect(first?.hit).toBe(lisinoprilLabel);
		expect(fetchJson.mock.calls[0]?.[0]).toContain(`api_key=${fakeKey}`);

		const again = await fetchOpenFdaLabel('lisinopril', { fetchJson, cache });
		expect(again?.hit).toBe(lisinoprilLabel);
		expect(fetchJson).toHaveBeenCalledTimes(1);
	});

	it('returns null without calling out for an empty term', async () => {
		const fetchJson = vi.fn();
		expect(await fetchOpenFdaLabel(' "" ', { fetchJson, cache: new LabelCache() })).toBeNull();
		expect(fetchJson).not.toHaveBeenCalled();
	});

	it('treats a 404 or an empty result as not found, and caches that', async () => {
		const cache = new LabelCache();
		const notFound = vi.fn().mockRejectedValue(upstream(404));
		expect(await fetchOpenFdaLabel('nothing', { fetchJson: notFound, cache })).toBeNull();
		expect(await fetchOpenFdaLabel('nothing', { fetchJson: notFound, cache })).toBeNull();
		expect(notFound).toHaveBeenCalledTimes(1);

		const empty = vi.fn().mockResolvedValue({ results: [] });
		expect(await fetchOpenFdaLabel('empty', { fetchJson: empty, cache })).toBeNull();
		const odd = vi.fn().mockResolvedValue('not json');
		expect(await fetchOpenFdaLabel('odd', { fetchJson: odd, cache })).toBeNull();
	});

	it('turns rate limiting into a 503', async () => {
		const fetchJson = vi.fn().mockRejectedValue(upstream(429));
		await expect(fetchOpenFdaLabel('x', { fetchJson, cache: new LabelCache() })).rejects.toMatchObject({
			statusCode: 503,
		});
	});

	it('turns other failures into a 502 that does not leak the API key', async () => {
		for (const err of [upstream(500), new Error('timeout')]) {
			const fetchJson = vi.fn().mockRejectedValue(err);
			const result = fetchOpenFdaLabel('x', { fetchJson, cache: new LabelCache(), apiKey: fakeKey });
			await expect(result).rejects.toMatchObject({ statusCode: 502 });
			const caught = await result.catch((e) => e);
			expect(JSON.stringify(caught)).not.toContain(fakeKey);
			expect(String(caught.message)).not.toContain(fakeKey);
		}
	});

	it('does not cache failures', async () => {
		const cache = new LabelCache();
		const fetchJson = vi
			.fn()
			.mockRejectedValueOnce(upstream(500))
			.mockResolvedValueOnce({ results: [lisinoprilLabel] });
		await expect(fetchOpenFdaLabel('lisinopril', { fetchJson, cache })).rejects.toBeTruthy();
		expect((await fetchOpenFdaLabel('lisinopril', { fetchJson, cache }))?.hit).toBe(lisinoprilLabel);
	});
});
