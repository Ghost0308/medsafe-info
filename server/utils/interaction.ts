import type { DrugSummary, Finding, InteractionResult, LabelSection } from '../../shared/types/medsafe';
import { drugClasses } from './classes';
import { extractNames, flattenText, scanForMention, warningsText, type LabelLookup } from './openfda';

export const INTERACTION_DISCLAIMER =
	'Heuristic text scan of FDA label interaction and warning sections. Not a clinical interaction checker. No match does not mean the combination is safe, and a match is not a clinical judgement. Confirm with a pharmacist.';

function sections(lookup: LabelLookup): Record<LabelSection, string> {
	const { hit } = lookup;
	return {
		interactions: flattenText(hit.drug_interactions),
		warnings: [
			warningsText(hit),
			hit.contraindications,
			hit.boxed_warning,
			hit.do_not_use,
			hit.ask_doctor,
			hit.ask_doctor_or_pharmacist
		]
			.map(flattenText)
			.filter(Boolean)
			.join('\n\n')
	};
}

function summary(query: string, lookup: LabelLookup): DrugSummary {
	const { openfda } = lookup;
	return {
		query,
		displayName: openfda.brand_name?.[0] ?? openfda.generic_name?.[0] ?? query,
		genericNames: Array.isArray(openfda.generic_name) ? openfda.generic_name : [],
		classes: drugClasses(openfda).map((c) => c.name),
		hasInteractionsText: flattenText(lookup.hit.drug_interactions).length > 0
	};
}

/** Looks through one label's text for the other drug, by name first and then by class. */
function scanLabel(
	label: 'a' | 'b',
	source: LabelLookup,
	other: LabelLookup,
	otherQuery: string
): Finding[] {
	// Longest names first, so "warfarin sodium" is reported over plain "warfarin".
	const nameTerms = [...new Set([...extractNames(other.openfda), otherQuery.toLowerCase()])].sort(
		(x, y) => y.length - x.length
	);
	const classes = drugClasses(other.openfda);
	const text = sections(source);
	const findings: Finding[] = [];

	for (const section of ['interactions', 'warnings'] as const) {
		const named = scanForMention(text[section], nameTerms);
		if (named) {
			findings.push({ label, section, kind: 'name', className: null, ...named });
			continue;
		}
		for (const drugClass of classes) {
			const byClass = scanForMention(text[section], drugClass.terms);
			if (byClass) {
				findings.push({ label, section, kind: 'class', className: drugClass.name, ...byClass });
				break;
			}
		}
	}
	return findings;
}

export function compareLabels(
	queryA: string,
	A: LabelLookup,
	queryB: string,
	B: LabelLookup
): InteractionResult {
	const findings = [...scanLabel('a', A, B, queryB), ...scanLabel('b', B, A, queryA)];
	const level = findings.some((f) => f.kind === 'name')
		? 'name'
		: findings.length > 0
			? 'class'
			: 'none';
	return {
		a: summary(queryA, A),
		b: summary(queryB, B),
		level,
		findings,
		disclaimer: INTERACTION_DISCLAIMER
	};
}
