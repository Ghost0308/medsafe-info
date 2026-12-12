import { describe, expect, it } from 'vitest';
import {
	buildOpenFdaUrl,
	extractNames,
	flatten,
	normalizeDrugLabel,
	sanitizeDrugTerm,
	scanForMention,
} from '../server/utils/openfda';

describe('openFDA utilities', () => {
	it('sanitizes drug query terms against Lucene quote injection', () => {
		expect(sanitizeDrugTerm('  ibuprofen" OR *:*  ')).toBe('ibuprofen OR * *');
		expect(sanitizeDrugTerm('lisinopril:(10mg)')).toBe('lisinopril 10mg');
		expect(sanitizeDrugTerm('')).toBe('');
	});

	it('builds properly encoded openFDA URLs', () => {
		const url = buildOpenFdaUrl('ibuprofen');
		expect(url).toContain('https://api.fda.gov/drug/label.json?search=');
		expect(url).toContain('ibuprofen');
	});

	it('flattens arrays and strings safely without returning empty strings', () => {
		expect(flatten(['Line 1', 'Line 2'])).toBe('Line 1\n\nLine 2');
		expect(flatten([])).toBeNull();
		expect(flatten('   ')).toBeNull();
		expect(flatten(null)).toBeNull();
	});

	it('normalizes raw FDA hit fields into predictable shape', () => {
		const normalized = normalizeDrugLabel({
			effective_time: '20250101',
			openfda: {
				brand_name: ['ADVIL'],
				generic_name: ['IBUPROFEN'],
				manufacturer_name: ['Haleon'],
				route: ['ORAL'],
			},
			warnings: ['May cause stomach bleeding.'],
			pregnancy_or_breast_feeding: ['Ask a health professional before use.'],
		});

		expect(normalized.brandNames).toEqual(['ADVIL']);
		expect(normalized.manufacturer).toBe('Haleon');
		expect(normalized.warnings).toBe('May cause stomach bleeding.');
		expect(normalized.pregnancy).toBe('Ask a health professional before use.');
		expect(normalized.boxedWarning).toBeNull();
	});

	it('extracts deduplicated names of length >= 3', () => {
		const names = extractNames({
			brand_name: ['COUMADIN', 'Jantoven'],
			generic_name: ['WARFARIN', 'A'],
			substance_name: ['WARFARIN SODIUM'],
		});
		expect(names).toEqual(['coumadin', 'jantoven', 'warfarin', 'warfarin sodium']);
	});

	it('matches drug names on word boundaries without substring false positives', () => {
		const haystack = 'Avoid taking acetaminophen with alcohol. NSAIDs such as ibuprofen may increase bleeding.';
		expect(scanForMention(haystack, ['ace'])).toBeNull();

		const hit = scanForMention(haystack, ['ibuprofen']);
		expect(hit).not.toBeNull();
		expect(hit?.matchedTerm).toBe('ibuprofen');
		expect(hit?.snippet).toContain('ibuprofen');
	});
});
