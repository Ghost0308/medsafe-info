import { describe, expect, it } from 'vitest';
import { SECTIONS, displayName, productTypeLabel, routeLabel, sentenceCase } from '../app/utils/sections';

describe('SECTIONS', () => {
	it('lists each label field once', () => {
		const keys = SECTIONS.map((s) => s.key);
		expect(new Set(keys).size).toBe(keys.length);
	});

	it('puts the serious sections first', () => {
		const tones = SECTIONS.map((s) => s.tone);
		expect(tones.lastIndexOf('serious')).toBeLessThan(tones.indexOf('caution'));
		expect(tones.lastIndexOf('caution')).toBeLessThan(tones.indexOf('info'));
	});
});

describe('productTypeLabel', () => {
	it('names the usual product types plainly', () => {
		expect(productTypeLabel('HUMAN PRESCRIPTION DRUG')).toBe('Prescription medicine');
		expect(productTypeLabel('HUMAN OTC DRUG')).toBe('Over the counter');
	});

	it('falls back to sentence case', () => {
		expect(productTypeLabel('PLASMA DERIVATIVE')).toBe('Plasma derivative');
	});

	it('returns null without a type', () => {
		expect(productTypeLabel(null)).toBeNull();
	});
});

describe('routeLabel', () => {
	it('describes one route', () => {
		expect(routeLabel(['ORAL'])).toBe('Taken by mouth');
	});

	it('joins several routes and drops repeats', () => {
		expect(routeLabel(['TOPICAL', 'CUTANEOUS', 'NASAL'])).toBe('Taken on the skin or in the nose');
		expect(routeLabel(['ORAL', 'INTRAVENOUS', 'INTRAMUSCULAR'])).toBe('Taken by mouth, into a vein or into a muscle');
	});

	it('lowercases a route it has no words for', () => {
		expect(routeLabel(['INTRATHECAL'])).toBe('Taken intrathecal');
	});

	it('returns null without routes', () => {
		expect(routeLabel([])).toBeNull();
	});
});

describe('displayName', () => {
	it('title-cases names in capitals', () => {
		expect(displayName('WARFARIN SODIUM')).toBe('Warfarin Sodium');
		expect(displayName('LISINOPRIL AND HYDROCHLOROTHIAZIDE')).toBe('Lisinopril And Hydrochlorothiazide');
		expect(displayName('ACETAMINOPHEN/CODEINE')).toBe('Acetaminophen/Codeine');
	});

	it('leaves mixed-case names alone', () => {
		expect(displayName('Advil')).toBe('Advil');
		expect(displayName('iPLEDGE')).toBe('iPLEDGE');
	});
});

describe('sentenceCase', () => {
	it('capitalises only the first letter', () => {
		expect(sentenceCase('HUMAN OTC DRUG')).toBe('Human otc drug');
		expect(sentenceCase('')).toBe('');
	});
});
