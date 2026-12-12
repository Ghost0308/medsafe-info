import { compareLabels } from '../utils/interaction';
import { fetchOpenFdaLabel, sanitizeDrugTerm } from '../utils/openfda';

export default defineEventHandler(async (event) => {
	const query = getQuery(event);
	const a = sanitizeDrugTerm(String(query.a ?? ''));
	const b = sanitizeDrugTerm(String(query.b ?? ''));
	if (!a || !b) {
		throw createError({ statusCode: 400, statusMessage: 'Provide two drug names in ?a= and ?b=' });
	}

	const { openfdaApiKey } = useRuntimeConfig(event);
	const deps = { apiKey: openfdaApiKey || undefined };
	const [A, B] = await Promise.all([fetchOpenFdaLabel(a, deps), fetchOpenFdaLabel(b, deps)]);
	if (!A) throw createError({ statusCode: 404, statusMessage: `No label found for "${a}".` });
	if (!B) throw createError({ statusCode: 404, statusMessage: `No label found for "${b}".` });

	return compareLabels(a, A, b, B);
});
