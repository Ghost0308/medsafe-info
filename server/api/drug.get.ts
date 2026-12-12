import { fetchOpenFdaLabel, normalizeDrugLabel, sanitizeDrugTerm } from '../utils/openfda';

export default defineEventHandler(async (event) => {
	const query = getQuery(event);
	const term = sanitizeDrugTerm(String(query.q ?? ''));
	if (!term) {
		throw createError({ statusCode: 400, statusMessage: 'Provide a drug name in ?q=' });
	}

	const label = await fetchOpenFdaLabel(term);
	if (!label) {
		throw createError({ statusCode: 404, statusMessage: 'No label found for that drug name.' });
	}

	return normalizeDrugLabel(label.hit);
});
