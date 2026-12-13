import { describe, expect, it } from 'vitest';
import {
	boxedHeadline,
	chunk,
	cleanSection,
	countMatches,
	findPattern,
	headlineCase,
	segmentText,
	splitSentences,
	stripHeading
} from '../app/utils/labelText';
import { SECTIONS } from '../app/utils/sections';

function heading(key: string): RegExp {
	const def = SECTIONS.find((s) => s.key === key);
	if (!def) throw new Error(key);
	return def.heading;
}

describe('headlineCase', () => {
	it('turns capitals into sentence case', () => {
		expect(headlineCase('BLEEDING RISK')).toBe('Bleeding risk');
	});

	it('keeps acronyms', () => {
		expect(headlineCase('RISK OF SERIOUS EVENTS WITH NSAIDS')).toBe('Risk of serious events with NSAIDS');
	});
});

describe('boxedHeadline', () => {
	it('pulls the title out of a boxed warning', () => {
		expect(boxedHeadline('WARNING: BLEEDING RISK Warfarin sodium can cause major or fatal bleeding.')).toEqual({
			headline: 'Bleeding risk',
			caps: 'BLEEDING RISK',
			rest: 'Warfarin sodium can cause major or fatal bleeding.'
		});
	});

	it('drops a full stop after the title', () => {
		expect(boxedHeadline('WARNING: FETAL TOXICITY. When pregnancy is detected, stop.').headline).toBe('Fetal toxicity');
	});

	it('leaves text without a WARNING: title alone', () => {
		expect(boxedHeadline('Serious bleeding can happen.')).toEqual({
			headline: null,
			caps: null,
			rest: 'Serious bleeding can happen.'
		});
	});

	it('gives up when nothing after WARNING: is in capitals', () => {
		expect(boxedHeadline('Warning: may cause bleeding.').headline).toBeNull();
	});

	it('gives up on labels that are in capitals throughout', () => {
		const shouting = 'WARNING: THIS DRUG CAN CAUSE SERIOUS BLEEDING THAT MAY LEAD TO DEATH IN SOME PATIENTS WHO TAKE IT';
		expect(boxedHeadline(shouting).headline).toBeNull();
	});
});

describe('stripHeading', () => {
	it('removes a numbered heading and returns the number', () => {
		expect(stripHeading('5 WARNINGS AND PRECAUTIONS 5.1 Hemorrhage', heading('warnings'))).toEqual({
			rest: '5.1 Hemorrhage',
			number: '5'
		});
	});

	it('removes a sub-section number with its heading', () => {
		expect(stripHeading('8.1 Pregnancy Risk Summary Discontinue it.', heading('pregnancy'))).toEqual({
			rest: 'Risk Summary Discontinue it.',
			number: '8.1'
		});
	});

	it('removes Drug Facts headings and capitalises what follows', () => {
		expect(stripHeading('Do not use if you have ever had an allergic reaction', heading('doNotUse')).rest).toBe(
			'If you have ever had an allergic reaction'
		);
		expect(stripHeading('Directions do not take more than directed', heading('dosageAndAdministration')).rest).toBe(
			'Do not take more than directed'
		);
		expect(stripHeading('Uses temporarily relieves minor aches', heading('indicationsAndUsage')).rest).toBe(
			'Temporarily relieves minor aches'
		);
	});

	it('leaves text that starts some other way', () => {
		const text = 'If pregnant or breast-feeding, ask a health professional before use.';
		expect(stripHeading(text, heading('pregnancy'))).toEqual({ rest: text, number: null });
	});

	it('keeps a section that is nothing but its heading', () => {
		expect(stripHeading('OVERDOSAGE', heading('overdosage'))).toEqual({ rest: 'OVERDOSAGE', number: null });
	});

	it("doesn't take part of a longer word for the heading", () => {
		const text = 'Usesomething odd';
		expect(stripHeading(text, heading('indicationsAndUsage')).rest).toBe(text);
	});
});

describe('splitSentences', () => {
	it('splits at full stops', () => {
		expect(splitSentences('Take it daily. Do not double up! Ask why?')).toEqual([
			'Take it daily.',
			'Do not double up!',
			'Ask why?'
		]);
	});

	it("doesn't split after abbreviations or initials", () => {
		expect(splitSentences('Bleeding (e.g. Nosebleeds) is common. Some U.S. Data show more.')).toEqual([
			'Bleeding (e.g. Nosebleeds) is common.',
			'Some U.S. Data show more.'
		]);
		expect(splitSentences('Vitamin K. Antagonists differ.')).toEqual(['Vitamin K. Antagonists differ.']);
	});

	it('keeps a reference with the sentence it follows', () => {
		expect(splitSentences('Monitor INR. ( 5.5 ) Heparin can cause it. (2.1, 2.2) Next one.')).toEqual([
			'Monitor INR. ( 5.5 )',
			'Heparin can cause it. (2.1, 2.2)',
			'Next one.'
		]);
	});

	it('returns nothing for empty text', () => {
		expect(splitSentences('')).toEqual([]);
	});
});

describe('chunk', () => {
	it('leaves short text whole', () => {
		expect(chunk('One. Two.')).toEqual(['One. Two.']);
	});

	it('groups sentences up to the limit', () => {
		const text = 'Alpha beta gamma. Delta epsilon zeta. Eta theta iota. Kappa lambda mu.';
		expect(chunk(text, 40)).toEqual(['Alpha beta gamma. Delta epsilon zeta.', 'Eta theta iota. Kappa lambda mu.']);
	});

	it('keeps a sentence longer than the limit in one piece', () => {
		expect(chunk('A very long sentence without a break in it. Short.', 10)).toEqual([
			'A very long sentence without a break in it.',
			'Short.'
		]);
	});
});

describe('cleanSection', () => {
	it('splits numbered sub-sections and marks their numbers', () => {
		const clean = cleanSection(
			'5 WARNINGS AND PRECAUTIONS 5.1 Hemorrhage Warfarin can cause bleeding. 5.2 Tissue Necrosis Necrosis can occur.',
			heading('warnings')
		);
		expect(clean.headline).toBeNull();
		expect(clean.paragraphs).toEqual([
			{ lead: '5.1', text: 'Hemorrhage Warfarin can cause bleeding.' },
			{ lead: '5.2', text: 'Tissue Necrosis Necrosis can occur.' }
		]);
	});

	it('keeps text that comes before the first sub-section', () => {
		const clean = cleanSection('10 OVERDOSAGE Call for help. 10.1 Signs Bleeding.', heading('overdosage'));
		expect(clean.paragraphs).toEqual([
			{ lead: null, text: 'Call for help.' },
			{ lead: '10.1', text: 'Signs Bleeding.' }
		]);
	});

	it("doesn't treat other numbers as sub-sections", () => {
		const clean = cleanSection('2 DOSAGE AND ADMINISTRATION Aim for an INR of 2.0 to 3.0 Daily.', heading('dosageAndAdministration'));
		expect(clean.paragraphs).toEqual([{ lead: null, text: 'Aim for an INR of 2.0 to 3.0 Daily.' }]);
	});

	it('only splits sub-sections under a top-level number', () => {
		const clean = cleanSection('8.1 Pregnancy Risk Summary 8.1.2 Data More.', heading('pregnancy'));
		expect(clean.paragraphs).toHaveLength(1);
	});

	it('starts a paragraph at each Drug Facts alert', () => {
		const clean = cleanSection(
			'Warnings Allergy alert: Ibuprofen may cause a reaction. Stomach bleeding warning: The chance is higher. Heart attack and stroke warning: NSAIDs raise the risk.',
			heading('warnings')
		);
		expect(clean.paragraphs).toEqual([
			{ lead: 'Allergy alert', text: 'Ibuprofen may cause a reaction.' },
			{ lead: 'Stomach bleeding warning', text: 'The chance is higher.' },
			{ lead: 'Heart attack and stroke warning', text: 'NSAIDs raise the risk.' }
		]);
	});

	it('keeps an alert with nothing after it', () => {
		const clean = cleanSection('Take care. Liver warning:', heading('warnings'));
		expect(clean.paragraphs).toEqual([
			{ lead: null, text: 'Take care.' },
			{ lead: 'Liver warning', text: '' }
		]);
	});

	it('keeps the paragraph breaks openFDA gives', () => {
		const clean = cleanSection('First part.\n\nSecond part.', heading('adverseReactions'));
		expect(clean.paragraphs.map((p) => p.text)).toEqual(['First part.', 'Second part.']);
	});

	it('breaks very long paragraphs between sentences', () => {
		const sentence = 'Warfarin can interact with many other medicines and foods. ';
		const clean = cleanSection(sentence.repeat(30), heading('drugInteractions'));
		expect(clean.paragraphs.length).toBeGreaterThan(1);
		for (const p of clean.paragraphs) expect(p.text.length).toBeLessThanOrEqual(650);
		expect(clean.paragraphs.slice(1).every((p) => p.lead === null)).toBe(true);
	});

	it('pulls out the boxed warning title and drops its repeats', () => {
		const clean = cleanSection(
			'WARNING: BLEEDING RISK Warfarin can cause major bleeding. WARNING: BLEEDING RISK See full prescribing information for complete boxed warning. Warfarin can cause bleeding.',
			heading('boxedWarning'),
			{ boxed: true }
		);
		expect(clean.headline).toBe('Bleeding risk');
		expect(clean.paragraphs).toEqual([{ lead: null, text: 'Warfarin can cause major bleeding.' }]);
	});

	it('keeps a highlights-only boxed warning', () => {
		const clean = cleanSection(
			'WARNING: BLEEDING RISK See full prescribing information for complete boxed warning. Warfarin can cause bleeding.',
			heading('boxedWarning'),
			{ boxed: true }
		);
		expect(clean.paragraphs).toHaveLength(1);
		expect(clean.paragraphs[0]?.text).toMatch(/^See full prescribing/);
	});

	it('keeps a boxed warning without a title as it is', () => {
		const clean = cleanSection('Serious bleeding can happen.', heading('boxedWarning'), { boxed: true });
		expect(clean).toEqual({ headline: null, paragraphs: [{ lead: null, text: 'Serious bleeding can happen.' }] });
	});
});

describe('segmentText', () => {
	it('marks cross-references', () => {
		expect(segmentText('Bleeding [see Warnings (5.1)] can occur ( 5.2 ).')).toEqual([
			{ text: 'Bleeding ', ref: false, match: false },
			{ text: '[see Warnings (5.1)]', ref: true, match: false },
			{ text: ' can occur ', ref: false, match: false },
			{ text: '( 5.2 )', ref: true, match: false },
			{ text: '.', ref: false, match: false }
		]);
	});

	it('marks find matches without case, including inside references', () => {
		expect(segmentText('Alcohol and alcoholic drinks (see Alcohol)', 'alcohol')).toEqual([
			{ text: 'Alcohol', ref: false, match: true },
			{ text: ' and ', ref: false, match: false },
			{ text: 'alcohol', ref: false, match: true },
			{ text: 'ic drinks ', ref: false, match: false },
			{ text: '(see ', ref: true, match: false },
			{ text: 'Alcohol', ref: true, match: true },
			{ text: ')', ref: true, match: false }
		]);
	});

	it('treats the find term as text, not a pattern', () => {
		expect(segmentText('a.b axb', 'a.b')).toEqual([
			{ text: 'a.b', ref: false, match: true },
			{ text: ' axb', ref: false, match: false }
		]);
	});

	it('ignores a find term shorter than two characters', () => {
		expect(segmentText('aspirin', ' a ')).toEqual([{ text: 'aspirin', ref: false, match: false }]);
	});

	it('returns nothing for empty text', () => {
		expect(segmentText('')).toEqual([]);
	});
});

describe('findPattern and countMatches', () => {
	it('needs two characters', () => {
		expect(findPattern('a')).toBeNull();
		expect(findPattern('  ')).toBeNull();
		expect(findPattern('al')).toBeInstanceOf(RegExp);
	});

	it('counts matches without case', () => {
		expect(countMatches('Grapefruit juice. Avoid grapefruit.', 'GRAPEFRUIT')).toBe(2);
		expect(countMatches('Grapefruit juice.', 'g')).toBe(0);
		expect(countMatches('Grapefruit juice.', 'alcohol')).toBe(0);
	});
});
