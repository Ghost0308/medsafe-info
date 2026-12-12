/** openFDA dates are YYYYMMDD strings. Shows them as "17 Jun 2025", or null if malformed. */
export function formatLabelDate(value: string | null | undefined): string | null {
	if (!value || !/^\d{8}$/.test(value)) return null;
	const iso = `${value.slice(0, 4)}-${value.slice(4, 6)}-${value.slice(6, 8)}`;
	const date = new Date(`${iso}T00:00:00Z`);
	// Rejects dates like 20250231 that Date would roll over into March.
	if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== iso) return null;
	return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
}
