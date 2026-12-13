import type { Finding, InteractionResult } from '../../shared/types/medsafe';
import { displayName, type Tone } from './sections';

export interface Verdict {
	tone: Tone;
	/** Short text for the coloured tag. */
	tag: string;
	headline: string;
	detail: string;
}

const SECTION_NAMES: Record<Finding['section'], string> = {
	interactions: 'drug interactions',
	warnings: 'warnings'
};

function names(res: InteractionResult): { a: string; b: string } {
	return { a: displayName(res.a.displayName), b: displayName(res.b.displayName) };
}

/** The one-line answer at the top of an interaction check. */
export function verdict(res: InteractionResult): Verdict {
	const { a, b } = names(res);
	if (res.level === 'name') {
		const aNamesB = res.findings.some((f) => f.label === 'a' && f.kind === 'name');
		const bNamesA = res.findings.some((f) => f.label === 'b' && f.kind === 'name');
		return {
			tone: 'serious',
			tag: 'Named on the label',
			headline:
				aNamesB && bNamesA
					? `Each label names the other medicine`
					: aNamesB
						? `The ${a} label names ${b}`
						: `The ${b} label names ${a}`,
			detail: 'Read what the label says below, and ask a pharmacist or doctor before taking them together.'
		};
	}
	if (res.level === 'class') {
		const first = res.findings[0];
		const [own, other] = first?.label === 'b' ? [b, a] : [a, b];
		return {
			tone: 'caution',
			tag: 'Drug class mentioned',
			headline: `The ${own} label warns about ${first?.className ?? 'a drug class'}, and ${other} is one of them`,
			detail: "Neither label names the other medicine. Read the excerpt to see whether the warning applies, and check with a pharmacist."
		};
	}
	return {
		tone: 'info',
		tag: 'No mention found',
		headline: 'Neither label mentions the other',
		detail:
			"That only means the label text doesn't mention it. It doesn't mean they're safe together, so still ask a pharmacist."
	};
}

/** Where a finding came from and why it counts, in a sentence. */
export function findingSentence(finding: Finding, res: InteractionResult): string {
	const { a, b } = names(res);
	const [own, other] = finding.label === 'a' ? [a, b] : [b, a];
	const where = `The ${own} label's ${SECTION_NAMES[finding.section]} section`;
	return finding.kind === 'name'
		? `${where} names ${finding.matchedTerm}.`
		: `${where} mentions ${finding.matchedTerm}, and ${other} is one of the ${finding.className ?? 'drugs it covers'}.`;
}
