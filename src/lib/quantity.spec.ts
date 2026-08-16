import { describe, expect, it } from 'vitest';
import { scaleQuantity } from './quantity';

describe('scaleQuantity', () => {
	it('scales numbers and common fractions', () => {
		expect(scaleQuantity('320', 0.5, 'en')).toBe('160');
		expect(scaleQuantity('1/2', 0.5, 'en')).toBe('¼');
		expect(scaleQuantity('1½', 2, 'en')).toBe('3');
	});

	it('leaves descriptive quantities unchanged', () => {
		expect(scaleQuantity('to taste', 2, 'en')).toBe('to taste');
		expect(scaleQuantity('2-3', 2, 'en')).toBe('2-3');
	});
});
