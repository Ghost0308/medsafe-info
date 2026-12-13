import type { LabelSectionKey } from '../../shared/types/medsafe';

/** How serious a section is. It sets the colour of the section's tag. */
export type Tone = 'serious' | 'caution' | 'info';

export interface SectionDef {
	key: LabelSectionKey;
	title: string;
	/** One plain sentence on what the section is for, for people who don't read labels for a living. */
	explain: string;
	tone: Tone;
	/** The heading the label text itself starts with, so it isn't shown twice. */
	heading: RegExp;
	/** Open when a label first loads. */
	open: boolean;
}

// Most serious first. Over-the-counter labels use the "Drug Facts" headings
// (Do not use, Ask a doctor...) where prescription labels have contraindications
// and warnings, so a label only ever has some of these.
export const SECTIONS: SectionDef[] = [
	{
		key: 'boxedWarning',
		title: 'Boxed warning',
		explain: "The FDA's most serious warning, printed in a black box on the label.",
		tone: 'serious',
		heading: /boxed warning/,
		open: true
	},
	{
		key: 'contraindications',
		title: 'Contraindications',
		explain: "When this medicine shouldn't be used at all.",
		tone: 'serious',
		heading: /contraindications/,
		open: true
	},
	{
		key: 'doNotUse',
		title: 'Do not use',
		explain: "When this medicine shouldn't be used at all.",
		tone: 'serious',
		heading: /do not use/,
		open: true
	},
	{
		key: 'warnings',
		title: 'Warnings and precautions',
		explain: 'Risks to know about and watch for while taking it.',
		tone: 'caution',
		heading: /warnings and precautions|warnings and cautions|warnings/,
		open: false
	},
	{
		key: 'drugInteractions',
		title: 'Drug interactions',
		explain: 'Other medicines, supplements and foods that change how it works.',
		tone: 'caution',
		heading: /drug interactions/,
		open: true
	},
	{
		key: 'askDoctor',
		title: 'Ask a doctor before use if',
		explain: 'Conditions that need a doctor to check first.',
		tone: 'caution',
		heading: /ask a doctor before use(?: if)?/,
		open: true
	},
	{
		key: 'askDoctorOrPharmacist',
		title: 'Ask a doctor or pharmacist before use if',
		explain: 'Other medicines or situations that need checking first.',
		tone: 'caution',
		heading: /ask a doctor or pharmacist before use(?: if)?/,
		open: true
	},
	{
		key: 'stopUse',
		title: 'Stop use and ask a doctor if',
		explain: 'Signs that something is wrong.',
		tone: 'caution',
		heading: /stop use and ask a doctor(?: if)?/,
		open: true
	},
	{
		key: 'whenUsing',
		title: 'When using this product',
		explain: 'What to expect and what to avoid while taking it.',
		tone: 'info',
		heading: /when using this product/,
		open: false
	},
	{
		key: 'adverseReactions',
		title: 'Side effects',
		explain: 'Adverse reactions seen in studies and reported after approval.',
		tone: 'info',
		heading: /adverse reactions/,
		open: false
	},
	{
		key: 'indicationsAndUsage',
		title: "What it's for",
		explain: 'The conditions it is approved to treat.',
		tone: 'info',
		heading: /indications and usage|indications & usage|uses/,
		open: false
	},
	{
		key: 'dosageAndAdministration',
		title: 'How to take it',
		explain: 'Doses and directions. Follow what your prescriber or pharmacist told you.',
		tone: 'info',
		heading: /dosage and administration|dosage & administration|directions/,
		open: false
	},
	{
		key: 'pregnancy',
		title: 'Pregnancy',
		explain: 'What is known about taking it while pregnant.',
		tone: 'info',
		heading: /pregnancy/,
		open: false
	},
	{
		key: 'pediatricUse',
		title: 'Use in children',
		explain: 'What is known about giving it to children.',
		tone: 'info',
		heading: /pediatric use/,
		open: false
	},
	{
		key: 'overdosage',
		title: 'Overdose',
		explain: 'Signs of taking too much and what to do. In an emergency, call your local emergency number.',
		tone: 'info',
		heading: /overdosage/,
		open: false
	}
];

export const TONE_TAG: Record<Tone, string> = {
	serious: 'Serious',
	caution: 'Caution',
	info: 'Reference'
};

const PRODUCT_TYPES: Record<string, string> = {
	'HUMAN PRESCRIPTION DRUG': 'Prescription medicine',
	'HUMAN OTC DRUG': 'Over the counter'
};

/** "HUMAN OTC DRUG" reads as "Over the counter". Unknown types are shown in sentence case. */
export function productTypeLabel(type: string | null): string | null {
	if (!type) return null;
	return PRODUCT_TYPES[type] ?? sentenceCase(type);
}

const ROUTES: Record<string, string> = {
	ORAL: 'by mouth',
	SUBLINGUAL: 'under the tongue',
	BUCCAL: 'inside the cheek',
	TOPICAL: 'on the skin',
	TRANSDERMAL: 'as a skin patch',
	CUTANEOUS: 'on the skin',
	INTRAVENOUS: 'into a vein',
	INTRAMUSCULAR: 'into a muscle',
	SUBCUTANEOUS: 'under the skin',
	OPHTHALMIC: 'in the eye',
	OTIC: 'in the ear',
	NASAL: 'in the nose',
	'RESPIRATORY (INHALATION)': 'breathed in',
	INHALATION: 'breathed in',
	RECTAL: 'rectally',
	VAGINAL: 'vaginally'
};

/** ["ORAL"] reads as "Taken by mouth". */
export function routeLabel(routes: string[]): string | null {
	const words = [...new Set(routes.map((r) => ROUTES[r.toUpperCase()] ?? r.toLowerCase()))];
	if (words.length === 0) return null;
	const list = words.length === 1 ? words[0] : `${words.slice(0, -1).join(', ')} or ${words.at(-1)}`;
	return `Taken ${list}`;
}

/** Labels shout. "WARFARIN SODIUM" reads as "Warfarin Sodium"; mixed-case names are left alone. */
export function displayName(name: string): string {
	if (name !== name.toUpperCase()) return name;
	return name.toLowerCase().replace(/(^|[\s/(-])([a-z])/g, (_, before: string, letter: string) => before + letter.toUpperCase());
}

export function sentenceCase(text: string): string {
	const lower = text.toLowerCase();
	return lower.charAt(0).toUpperCase() + lower.slice(1);
}
