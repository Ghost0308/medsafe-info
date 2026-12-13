// What the two API routes return. The server builds these and the pages read them.

export interface NormalizedDrugLabel {
	brandNames: string[];
	genericNames: string[];
	manufacturer: string | null;
	productType: string | null;
	route: string[];
	substanceNames: string[];
	effectiveDate: string | null;
	applicationNumber: string | null;
	/** Links to the full label on DailyMed, when the label has a valid set id. */
	dailyMedUrl: string | null;
	boxedWarning: string | null;
	warnings: string | null;
	contraindications: string | null;
	drugInteractions: string | null;
	adverseReactions: string | null;
	dosageAndAdministration: string | null;
	indicationsAndUsage: string | null;
	pregnancy: string | null;
	pediatricUse: string | null;
	overdosage: string | null;
	// Over-the-counter "Drug Facts" labels split their warnings into these.
	doNotUse: string | null;
	askDoctor: string | null;
	askDoctorOrPharmacist: string | null;
	whenUsing: string | null;
	stopUse: string | null;
}

/** The label text fields, as opposed to the names and dates around them. */
export type LabelSectionKey = Exclude<
	keyof NormalizedDrugLabel,
	| 'brandNames'
	| 'genericNames'
	| 'manufacturer'
	| 'productType'
	| 'route'
	| 'substanceNames'
	| 'effectiveDate'
	| 'applicationNumber'
	| 'dailyMedUrl'
>;

export type FindingKind = 'name' | 'class';
export type LabelSection = 'interactions' | 'warnings';

export interface Finding {
	/** Whose label the text comes from. */
	label: 'a' | 'b';
	section: LabelSection;
	/** "name" when the label names the other drug, "class" when it names the other drug's class. */
	kind: FindingKind;
	matchedTerm: string;
	/** For class matches, the class in plain words, e.g. "NSAIDs". */
	className: string | null;
	snippet: string;
}

export interface DrugSummary {
	query: string;
	displayName: string;
	genericNames: string[];
	classes: string[];
	hasInteractionsText: boolean;
}

export interface InteractionResult {
	a: DrugSummary;
	b: DrugSummary;
	/** The strongest kind of finding: a named mention beats a class mention. */
	level: 'name' | 'class' | 'none';
	findings: Finding[];
	disclaimer: string;
}
