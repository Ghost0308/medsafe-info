// Proxy openFDA drug-label API. Server-side so the browser never sees upstream errors
// and we can normalize the response into a small, safe shape.
function flatten(arr: any): string | null {
	if (arr == null) return null;
	if (Array.isArray(arr)) return arr.map((x) => (typeof x === 'string' ? x : String(x))).join('\n\n');
	return typeof arr === 'string' ? arr : String(arr);
}
function first(arr: any): any {
	return Array.isArray(arr) ? (arr[0] ?? null) : null;
}

export default defineEventHandler(async (event) => {
	const query = getQuery(event);
	const term = String(query.q ?? '').trim();
	if (!term) {
		throw createError({ statusCode: 400, statusMessage: 'Provide a drug name in ?q=' });
	}

	const search = `openfda.brand_name:"${term}" OR openfda.generic_name:"${term}"`;
	const url = `https://api.fda.gov/drug/label.json?search=${encodeURIComponent(search)}&limit=1`;

	try {
		const res = await $fetch(url, { timeout: 12000 });
		const hit = (res as any)?.results?.[0];
		if (!hit) {
			throw createError({ statusCode: 404, statusMessage: 'No label found for that drug name.' });
		}

		const openfda = hit.openfda ?? {};

		return {
			brandNames: openfda.brand_name ?? [],
			genericNames: openfda.generic_name ?? [],
			manufacturer: first(openfda.manufacturer_name),
			productType: first(openfda.product_type),
			route: openfda.route ?? [],
			substanceNames: openfda.substance_name ?? [],
			effectiveDate: hit.effective_time ?? null,
			applicationNumber: first(openfda.application_number),
			boxedWarning: flatten(hit.boxed_warning),
			warnings: flatten(hit.warnings ?? hit.warnings_and_precautions),
			contraindications: flatten(hit.contraindications),
			drugInteractions: flatten(hit.drug_interactions),
			adverseReactions: flatten(hit.adverse_reactions),
			dosageAndAdministration: flatten(hit.dosage_and_administration),
			indicationsAndUsage: flatten(hit.indications_and_usage),
			pregnancy: flatten(hit.pregnancy) ?? flatten(hit.pregnancy_or_breast_feeding),
			pediatricUse: flatten(hit.pediatric_use),
			overdosage: flatten(hit.overdosage),
		};
	} catch (err: any) {
		if (err?.statusCode) throw err;
		if (err?.status === 404 || err?.response?.status === 404) {
			throw createError({ statusCode: 404, statusMessage: 'No label found for that drug name.' });
		}
		throw createError({ statusCode: 502, statusMessage: 'Could not reach the FDA drug-label source. Try again.' });
	}
});
