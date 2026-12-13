import { describe, expect, it } from 'vitest';
import type { Finding, InteractionResult } from '../shared/types/medsafe';
import { findingSentence, verdict } from '../app/utils/interactionText';

function drug(query: string, displayName: string) {
	return { query, displayName, genericNames: [], classes: [], hasInteractionsText: true };
}

function finding(overrides: Partial<Finding>): Finding {
	return {
		label: 'a',
		section: 'interactions',
		kind: 'name',
		matchedTerm: 'ibuprofen',
		className: null,
		snippet: '...ibuprofen...',
		...overrides
	};
}

function result(level: InteractionResult['level'], findings: Finding[]): InteractionResult {
	return {
		a: drug('warfarin', 'WARFARIN SODIUM'),
		b: drug('ibuprofen', 'Advil'),
		level,
		findings,
		disclaimer: 'Ask a pharmacist.'
	};
}

describe('verdict', () => {
	it('says when each label names the other', () => {
		const v = verdict(result('name', [finding({}), finding({ label: 'b', matchedTerm: 'warfarin' })]));
		expect(v).toMatchObject({ tone: 'serious', tag: 'Named on the label', headline: 'Each label names the other medicine' });
	});

	it('says which label names the other', () => {
		expect(verdict(result('name', [finding({})])).headline).toBe('The Warfarin Sodium label names Advil');
		expect(verdict(result('name', [finding({ label: 'b', matchedTerm: 'warfarin' })])).headline).toBe(
			'The Advil label names Warfarin Sodium'
		);
	});

	it('explains a class match from either label', () => {
		const fromB = verdict(
			result('class', [finding({ label: 'b', kind: 'class', matchedTerm: 'anticoagulant', className: 'coumarin anticoagulants' })])
		);
		expect(fromB).toMatchObject({
			tone: 'caution',
			headline: 'The Advil label warns about coumarin anticoagulants, and Warfarin Sodium is one of them'
		});
		const fromA = verdict(result('class', [finding({ kind: 'class', matchedTerm: 'nsaid', className: 'NSAIDs' })]));
		expect(fromA.headline).toBe('The Warfarin Sodium label warns about NSAIDs, and Advil is one of them');
	});

	it('copes with a class match that has no class name', () => {
		expect(verdict(result('class', [finding({ kind: 'class' })])).headline).toContain('a drug class');
		expect(verdict(result('class', [])).headline).toContain('a drug class');
	});

	it("says no mention isn't the same as safe", () => {
		const v = verdict(result('none', []));
		expect(v).toMatchObject({ tone: 'info', headline: 'Neither label mentions the other' });
		expect(v.detail).toContain("doesn't mean they're safe");
	});
});

describe('findingSentence', () => {
	it('describes a name match', () => {
		expect(findingSentence(finding({}), result('name', []))).toBe(
			"The Warfarin Sodium label's drug interactions section names ibuprofen."
		);
	});

	it('describes a class match from the other label', () => {
		const f = finding({ label: 'b', section: 'warnings', kind: 'class', matchedTerm: 'anticoagulant', className: 'coumarin anticoagulants' });
		expect(findingSentence(f, result('class', []))).toBe(
			"The Advil label's warnings section mentions anticoagulant, and Warfarin Sodium is one of the coumarin anticoagulants."
		);
	});

	it('copes with a class match that has no class name', () => {
		expect(findingSentence(finding({ kind: 'class' }), result('class', []))).toContain('one of the drugs it covers');
	});
});
