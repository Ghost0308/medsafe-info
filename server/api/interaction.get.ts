import {
	extractNames,
	fetchOpenFdaLabel,
	flattenText,
	sanitizeDrugTerm,
	scanForMention,
} from '../utils/openfda';

export default defineEventHandler(async (event) => {
	const query = getQuery(event);
	const a = sanitizeDrugTerm(String(query.a ?? ''));
	const b = sanitizeDrugTerm(String(query.b ?? ''));
	if (!a || !b) {
		throw createError({ statusCode: 400, statusMessage: 'Provide two drug names in ?a= and ?b=' });
	}

	const [A, B] = await Promise.all([fetchOpenFdaLabel(a), fetchOpenFdaLabel(b)]);
	if (!A) throw createError({ statusCode: 404, statusMessage: `No label found for "${a}".` });
	if (!B) throw createError({ statusCode: 404, statusMessage: `No label found for "${b}".` });

	const aNames = extractNames(A.openfda);
	const bNames = extractNames(B.openfda);

	const aTargets = aNames.length ? aNames : [a.toLowerCase()];
	const bTargets = bNames.length ? bNames : [b.toLowerCase()];

	const aInteractions = flattenText(A.hit.drug_interactions);
	const aWarnings =
		flattenText(A.hit.warnings ?? A.hit.warnings_and_precautions) +
		'\n' +
		flattenText(A.hit.contraindications);
	const bInteractions = flattenText(B.hit.drug_interactions);
	const bWarnings =
		flattenText(B.hit.warnings ?? B.hit.warnings_and_precautions) +
		'\n' +
		flattenText(B.hit.contraindications);

	const aInInt = scanForMention(aInteractions, bTargets);
	const aInWarn = scanForMention(aWarnings, bTargets);
	const bInInt = scanForMention(bInteractions, aTargets);
	const bInWarn = scanForMention(bWarnings, aTargets);

	const mentioned = Boolean(aInInt || aInWarn || bInInt || bInWarn);

	return {
		a: {
			query: a,
			names: A.openfda.brand_name?.[0] ?? A.openfda.generic_name?.[0] ?? a,
			genericNames: A.openfda.generic_name ?? [],
			hasInteractionsText: aInteractions.length > 0,
		},
		b: {
			query: b,
			names: B.openfda.brand_name?.[0] ?? B.openfda.generic_name?.[0] ?? b,
			genericNames: B.openfda.generic_name ?? [],
			hasInteractionsText: bInteractions.length > 0,
		},
		matches: {
			aMentionsB_inInteractions: aInInt?.matchedTerm ?? null,
			aMentionsB_inWarnings: aInWarn?.matchedTerm ?? null,
			bMentionsA_inInteractions: bInInt?.matchedTerm ?? null,
			bMentionsA_inWarnings: bInWarn?.matchedTerm ?? null,
		},
		mentioned,
		evidence: {
			aSnippet: aInInt?.snippet ?? aInWarn?.snippet ?? null,
			bSnippet: bInInt?.snippet ?? bInWarn?.snippet ?? null,
			aInteractionsExcerpt: aInteractions.slice(0, 1500),
			bInteractionsExcerpt: bInteractions.slice(0, 1500),
		},
		disclaimer:
			'Heuristic text scan of FDA label interaction/warning sections. Not a clinical interaction checker. Absence of a match does not mean safe; presence is not a clinical contraindication. Confirm with a pharmacist.',
	};
});
