// Labels often warn about a whole group of drugs ("NSAIDs", "coumarin anticoagulants")
// instead of naming each one, so a scan that only looks for the other drug's name
// misses some well-known interactions. This maps a drug to the words its class goes by.
//
// openFDA has an established pharmacologic class (EPC) for some labels, but many
// common generics come back without one, so a short list of generics fills the gap.

export interface DrugClass {
	/** How the UI names the class, e.g. "NSAIDs". */
	name: string;
	/** Words a label might use for it, most specific first. Matched with an optional plural "s". */
	terms: string[];
}

const CLASSES = {
	nsaid: { name: 'NSAIDs', terms: ['nonsteroidal anti-inflammatory', 'non-steroidal anti-inflammatory', 'nsaid'] },
	statin: { name: 'statins', terms: ['hmg-coa reductase inhibitor', 'statin'] },
	vka: {
		name: 'coumarin anticoagulants',
		terms: ['coumarin anticoagulant', 'vitamin k antagonist', 'coumarin', 'anticoagulant', 'blood thinner']
	},
	doac: { name: 'anticoagulants', terms: ['anticoagulant', 'blood thinner'] },
	antiplatelet: { name: 'antiplatelet drugs', terms: ['antiplatelet', 'platelet aggregation inhibitor'] },
	ace: {
		name: 'ACE inhibitors',
		terms: ['angiotensin converting enzyme inhibitor', 'angiotensin-converting enzyme inhibitor', 'ace inhibitor']
	},
	arb: { name: 'angiotensin receptor blockers', terms: ['angiotensin ii receptor blocker', 'angiotensin receptor blocker', 'arb'] },
	betaBlocker: { name: 'beta blockers', terms: ['beta-adrenergic blocking agent', 'beta-blocker', 'beta blocker'] },
	thiazide: { name: 'thiazide diuretics', terms: ['thiazide diuretic', 'thiazide'] },
	ssri: { name: 'SSRIs', terms: ['selective serotonin reuptake inhibitor', 'ssri'] },
	opioid: { name: 'opioids', terms: ['opioid analgesic', 'opioid'] },
	benzodiazepine: { name: 'benzodiazepines', terms: ['benzodiazepine'] },
	penicillin: { name: 'penicillins', terms: ['penicillin'] },
	ppi: { name: 'proton pump inhibitors', terms: ['proton pump inhibitor', 'ppi'] }
} satisfies Record<string, DrugClass>;

type ClassKey = keyof typeof CLASSES;

const EPC_TO_CLASS: Record<string, ClassKey> = {
	'nonsteroidal anti-inflammatory drug': 'nsaid',
	'hmg-coa reductase inhibitor': 'statin',
	'vitamin k antagonist': 'vka',
	'factor xa inhibitor': 'doac',
	'direct thrombin inhibitor': 'doac',
	'p2y12 platelet inhibitor': 'antiplatelet',
	'platelet aggregation inhibitor': 'antiplatelet',
	'angiotensin converting enzyme inhibitor': 'ace',
	'angiotensin 2 receptor blocker': 'arb',
	'beta-adrenergic blocker': 'betaBlocker',
	'thiazide diuretic': 'thiazide',
	'thiazide-like diuretic': 'thiazide',
	'serotonin reuptake inhibitor': 'ssri',
	'opioid agonist': 'opioid',
	benzodiazepine: 'benzodiazepine',
	'penicillin-class antibacterial': 'penicillin',
	'proton pump inhibitor': 'ppi'
};

const GENERIC_TO_CLASS: Record<string, ClassKey[]> = {
	warfarin: ['vka'],
	apixaban: ['doac'],
	rivaroxaban: ['doac'],
	dabigatran: ['doac'],
	edoxaban: ['doac'],
	clopidogrel: ['antiplatelet'],
	aspirin: ['nsaid', 'antiplatelet'],
	ibuprofen: ['nsaid'],
	naproxen: ['nsaid'],
	diclofenac: ['nsaid'],
	meloxicam: ['nsaid'],
	celecoxib: ['nsaid'],
	ketorolac: ['nsaid'],
	simvastatin: ['statin'],
	atorvastatin: ['statin'],
	rosuvastatin: ['statin'],
	pravastatin: ['statin'],
	lovastatin: ['statin'],
	lisinopril: ['ace'],
	enalapril: ['ace'],
	ramipril: ['ace'],
	benazepril: ['ace'],
	captopril: ['ace'],
	losartan: ['arb'],
	valsartan: ['arb'],
	irbesartan: ['arb'],
	candesartan: ['arb'],
	olmesartan: ['arb'],
	metoprolol: ['betaBlocker'],
	atenolol: ['betaBlocker'],
	propranolol: ['betaBlocker'],
	carvedilol: ['betaBlocker'],
	hydrochlorothiazide: ['thiazide'],
	chlorthalidone: ['thiazide'],
	sertraline: ['ssri'],
	fluoxetine: ['ssri'],
	citalopram: ['ssri'],
	escitalopram: ['ssri'],
	paroxetine: ['ssri'],
	tramadol: ['opioid'],
	oxycodone: ['opioid'],
	hydrocodone: ['opioid'],
	morphine: ['opioid'],
	codeine: ['opioid'],
	alprazolam: ['benzodiazepine'],
	lorazepam: ['benzodiazepine'],
	diazepam: ['benzodiazepine'],
	clonazepam: ['benzodiazepine'],
	amoxicillin: ['penicillin'],
	ampicillin: ['penicillin'],
	penicillin: ['penicillin'],
	omeprazole: ['ppi'],
	esomeprazole: ['ppi'],
	pantoprazole: ['ppi'],
	lansoprazole: ['ppi']
};

function strings(value: unknown): string[] {
	return Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : [];
}

/** The classes a label's drug belongs to, from openFDA's EPC data and its generic names. */
export function drugClasses(openfda: Record<string, unknown> | null | undefined): DrugClass[] {
	const keys = new Set<ClassKey>();

	for (const epc of strings(openfda?.pharm_class_epc)) {
		const key = EPC_TO_CLASS[epc.replace(/\s*\[epc\]\s*$/i, '').trim().toLowerCase()];
		if (key) keys.add(key);
	}

	for (const generic of strings(openfda?.generic_name)) {
		for (const word of generic.toLowerCase().split(/[^a-z]+/)) {
			for (const key of GENERIC_TO_CLASS[word] ?? []) keys.add(key);
		}
	}

	return [...keys].map((key) => CLASSES[key]);
}
