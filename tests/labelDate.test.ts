import { describe, expect, it } from 'vitest';
import { formatLabelDate } from '../app/utils/labelDate';

describe('formatLabelDate', () => {
	it('formats openFDA dates', () => {
		expect(formatLabelDate('20250617')).toBe('17 Jun 2025');
	});

	it.each([null, undefined, '', '2025-06-17', '2025061', '20250231', '20251301'])('rejects %j', (value) => {
		expect(formatLabelDate(value)).toBeNull();
	});
});
