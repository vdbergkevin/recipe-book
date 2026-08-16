import { describe, expect, it } from 'vitest';
import { parseRecipeForm } from './recipe-form';

function validForm() {
	const form = new FormData();
	form.set('title', 'Test pasta');
	form.set('description', 'A dependable bowl of pasta.');
	form.set('type', 'food');
	form.set('category', 'Dinner');
	form.set('author', 'Kevin, Andrea, kevin');
	form.set('countryCode', 'IT');
	form.set('prepMinutes', '10');
	form.set('cookMinutes', '20');
	form.set('servings', '2 servings');
	form.set('servingsCount', '2');
	form.set('sourceUrl', '');
	form.set('notes', 'Use the good parmesan.');
	form.set('tags', 'Weeknight, Favourite, weeknight');
	form.append('ingredientQuantity', '200');
	form.append('ingredientUnit', 'g');
	form.append('ingredientItem', 'pasta');
	form.append('ingredientNote', '');
	form.append('ingredientOptional', '0');
	form.append('step', 'Cook the pasta.');
	form.append('relatedRecipeId', '42');
	return form;
}

describe('parseRecipeForm', () => {
	it('normalizes a complete recipe', () => {
		const result = parseRecipeForm(validForm());
		expect(result.success).toBe(true);
		if (!result.success) return;
		expect(result.data.tags).toEqual(['weeknight', 'favourite']);
		expect(result.data.author).toBe('Kevin, Andrea');
		expect(result.data.ingredients[0]).toEqual({
			quantity: '200',
			unit: 'g',
			item: 'pasta',
			note: null,
			optional: true
		});
		expect(result.data.prepMinutes).toBe(10);
		expect(result.data.relatedRecipeIds).toEqual([42]);
	});

	it('requires at least one ingredient and step', () => {
		const form = validForm();
		form.delete('ingredientItem');
		form.delete('step');
		const result = parseRecipeForm(form);
		expect(result.success).toBe(false);
		if (result.success) return;
		expect(result.errors.ingredients).toBeDefined();
		expect(result.errors.steps).toBeDefined();
	});

	it.each([
		['nl', 'Een paar gegevens hebben je aandacht nodig.', 'Voeg minstens één ingrediënt toe.'],
		['es', 'Algunos datos necesitan tu atención.', 'Añade al menos un ingrediente.']
	])('returns validation feedback in %s', (locale, message, ingredientMessage) => {
		const form = validForm();
		form.set('locale', locale);
		form.delete('ingredientItem');
		const result = parseRecipeForm(form);
		expect(result.success).toBe(false);
		if (result.success) return;
		expect(result.message).toBe(message);
		expect(result.errors.ingredients).toEqual([ingredientMessage]);
	});
});
