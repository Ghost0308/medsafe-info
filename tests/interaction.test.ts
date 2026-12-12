import { describe, expect, it } from 'vitest';
import { drugClasses } from '../server/utils/classes';
import { compareLabels, INTERACTION_DISCLAIMER } from '../server/utils/interaction';
import {
	ibuprofenOtcLabel,
	ibuprofenRxLabel,
	lisinoprilComboLabel,
	lisinoprilLabel,
	lookup,
	simvastatinLabel,
	warfarinLabel,
} from './fixtures';

describe('drugClasses', () => {
	it('maps openFDA pharmacologic classes', () => {
		expect(drugClasses(simvastatinLabel.openfda).map((c) => c.name)).toEqual(['statins']);
		expect(drugClasses(ibuprofenRxLabel.openfda).map((c) => c.name)).toEqual(['NSAIDs']);
	});

	it('falls back to the generic name, salt and all', () => {
		expect(drugClasses(warfarinLabel.openfda).map((c) => c.name)).toEqual(['coumarin anticoagulants']);
		expect(drugClasses(lisinoprilLabel.openfda).map((c) => c.name)).toEqual(['ACE inhibitors']);
	});

	it('gives each ingredient of a combination its class, once', () => {
		expect(drugClasses(lisinoprilComboLabel.openfda).map((c) => c.name).sort()).toEqual([
			'ACE inhibitors',
			'thiazide diuretics',
		]);
	});

	it('returns nothing for unknown drugs or missing data', () => {
		expect(drugClasses({ generic_name: ['MADEUPINE'], pharm_class_epc: ['Something Else [EPC]'] })).toEqual([]);
		expect(drugClasses(undefined)).toEqual([]);
		expect(drugClasses({ generic_name: 'not an array' })).toEqual([]);
	});
});

describe('compareLabels', () => {
	it('reports a named mention in the interactions section', () => {
		const result = compareLabels('warfarin', lookup(warfarinLabel), 'ibuprofen', lookup(ibuprofenRxLabel));
		expect(result.level).toBe('name');
		expect(result.findings).toContainEqual(
			expect.objectContaining({ label: 'a', section: 'interactions', kind: 'name', matchedTerm: 'ibuprofen' }),
		);
		// The ibuprofen label says "warfarin", not "warfarin sodium".
		expect(result.findings).toContainEqual(
			expect.objectContaining({ label: 'b', section: 'interactions', kind: 'name', matchedTerm: 'warfarin' }),
		);
		expect(result.a).toMatchObject({ displayName: 'Warfarin Sodium', classes: ['coumarin anticoagulants'] });
		expect(result.disclaimer).toBe(INTERACTION_DISCLAIMER);
	});

	// The case the old name-only scan missed: neither label names the other drug.
	it('reports a class mention when only the class is named', () => {
		const result = compareLabels('warfarin', lookup(warfarinLabel), 'simvastatin', lookup(simvastatinLabel));
		expect(result.level).toBe('class');
		expect(result.findings).toEqual([
			expect.objectContaining({
				label: 'b',
				section: 'interactions',
				kind: 'class',
				matchedTerm: 'coumarin anticoagulant',
				className: 'coumarin anticoagulants',
			}),
		]);
		expect(result.findings[0]?.snippet).toContain('Coumarin Anticoagulants');
	});

	it('scans the OTC Drug Facts warnings too', () => {
		const result = compareLabels('ibuprofen', lookup(ibuprofenOtcLabel), 'warfarin', lookup(warfarinLabel));
		expect(result.findings).toContainEqual(
			expect.objectContaining({ label: 'a', section: 'warnings', kind: 'class', matchedTerm: 'anticoagulant' }),
		);
		expect(result.level).toBe('name');
		expect(result.a.hasInteractionsText).toBe(false);
	});

	it('finds class words written as a phrase', () => {
		const result = compareLabels('lisinopril', lookup(lisinoprilLabel), 'ibuprofen', lookup(ibuprofenOtcLabel));
		expect(result.findings).toContainEqual(
			expect.objectContaining({ label: 'a', kind: 'class', className: 'NSAIDs' }),
		);
	});

	it('reports nothing when neither label mentions the other', () => {
		const result = compareLabels('simvastatin', lookup(simvastatinLabel), 'lisinopril', lookup(lisinoprilLabel));
		expect(result.level).toBe('none');
		expect(result.findings).toEqual([]);
	});

	it('falls back to the search term when a label has no names', () => {
		const bare = { ...ibuprofenRxLabel, openfda: {} };
		const result = compareLabels('warfarin', lookup(warfarinLabel), 'ibuprofen', lookup(bare));
		expect(result.b.displayName).toBe('ibuprofen');
		expect(result.findings[0]).toMatchObject({ kind: 'name', matchedTerm: 'ibuprofen' });
	});
});
