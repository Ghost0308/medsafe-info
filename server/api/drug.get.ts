import { fetchOpenFdaLabel, normalizeDrugLabel, sanitizeDrugTerm } from '../utils/openfda';

export default defineEventHandler(async (event) => {
	const term = sanitizeDrugTerm(String(getQuery(event).q ?? ''));
	if (!term) {
		throw createError({ statusCode: 400, statusMessage: 'Provide a drug name in ?q=' });
	}

	const { openfdaApiKey } = useRuntimeConfig(event);
	const label = await fetchOpenFdaLabel(term, { apiKey: openfdaApiKey || undefined });
	if (!label) {
		throw createError({ statusCode: 404, statusMessage: 'No label found for that drug name.' });
	}

	return normalizeDrugLabel(label.hit);
});
