import { z } from 'zod';
import { normalizeAuthors, parseAuthors } from '$lib/authors';
import type { RecipeInput } from '$lib/types';

type FormLocale = 'en' | 'nl' | 'es';

const validationMessages = {
	en: {
		attention: 'A few details need your attention.',
		title: 'Give the recipe a name.',
		description: 'Add a short description.',
		category: 'Add a category.',
		author: 'Add the chef or recipe creator.',
		servings: 'Add a yield, such as “4 servings”.',
		url: 'Use a complete web address.',
		ingredients: 'Add at least one ingredient.',
		steps: 'Add at least one step.'
	},
	nl: {
		attention: 'Een paar gegevens hebben je aandacht nodig.',
		title: 'Geef het recept een naam.',
		description: 'Voeg een korte beschrijving toe.',
		category: 'Voeg een categorie toe.',
		author: 'Voeg de chef of maker van het recept toe.',
		servings: 'Voeg een hoeveelheid toe, zoals ‘4 porties’.',
		url: 'Gebruik een volledig webadres.',
		ingredients: 'Voeg minstens één ingrediënt toe.',
		steps: 'Voeg minstens één stap toe.'
	},
	es: {
		attention: 'Algunos datos necesitan tu atención.',
		title: 'Ponle un nombre a la receta.',
		description: 'Añade una descripción breve.',
		category: 'Añade una categoría.',
		author: 'Añade el chef o creador de la receta.',
		servings: 'Añade una cantidad, como «4 raciones».',
		url: 'Usa una dirección web completa.',
		ingredients: 'Añade al menos un ingrediente.',
		steps: 'Añade al menos un paso.'
	}
} as const;

function formLocale(value: FormDataEntryValue | null): FormLocale {
	return value === 'nl' || value === 'es' ? value : 'en';
}

function baseSchema(messages: (typeof validationMessages)[FormLocale]) {
	return z.object({
		title: z.string().trim().min(2, messages.title),
		description: z.string().trim().min(8, messages.description),
		type: z.enum(['food', 'drink']),
		category: z.string().trim().min(2, messages.category),
		author: z
			.string()
			.trim()
			.refine((value) => parseAuthors(value).length > 0, messages.author),
		countryCode: z
			.string()
			.trim()
			.regex(/^$|^[A-Z]{2}$/),
		prepMinutes: z.coerce.number().int().min(0).max(1440),
		cookMinutes: z.coerce.number().int().min(0).max(2880),
		servings: z.string().trim().min(1, messages.servings),
		servingsCount: z.coerce.number().int().min(1).max(1000),
		sourceUrl: z.string().trim(),
		notes: z.string().trim(),
		tags: z.string().trim()
	});
}

export type RecipeFormResult =
	| { success: true; data: RecipeInput }
	| { success: false; message: string; errors: Record<string, string[]> };

export function parseRecipeForm(form: FormData): RecipeFormResult {
	const messages = validationMessages[formLocale(form.get('locale'))];
	const result = baseSchema(messages).safeParse(Object.fromEntries(form));
	if (!result.success) {
		return {
			success: false,
			message: messages.attention,
			errors: z.flattenError(result.error).fieldErrors
		};
	}

	if (result.data.sourceUrl) {
		try {
			new URL(result.data.sourceUrl);
		} catch {
			return {
				success: false,
				message: messages.attention,
				errors: { sourceUrl: [messages.url] }
			};
		}
	}

	const quantities = form.getAll('ingredientQuantity').map(String);
	const units = form.getAll('ingredientUnit').map(String);
	const items = form.getAll('ingredientItem').map(String);
	const notes = form.getAll('ingredientNote').map(String);
	const optionalIngredients = new Set(form.getAll('ingredientOptional').map(Number));
	const recipeIngredients = items
		.map((item, index) => ({
			quantity: quantities[index]?.trim() ?? '',
			unit: units[index]?.trim() ?? '',
			item: item.trim(),
			note: notes[index]?.trim() || null,
			optional: optionalIngredients.has(index)
		}))
		.filter(({ item }) => item);
	const recipeSteps = form
		.getAll('step')
		.map(String)
		.map((instruction) => ({ instruction: instruction.trim() }))
		.filter(({ instruction }) => instruction);

	const errors: Record<string, string[]> = {};
	if (!recipeIngredients.length) errors.ingredients = [messages.ingredients];
	if (!recipeSteps.length) errors.steps = [messages.steps];
	if (Object.keys(errors).length) return { success: false, message: messages.attention, errors };

	return {
		success: true,
		data: {
			...result.data,
			author: normalizeAuthors(result.data.author),
			sourceUrl: result.data.sourceUrl || null,
			notes: result.data.notes || null,
			tags: [
				...new Set(
					result.data.tags
						.split(',')
						.map((tag) => tag.trim().toLowerCase())
						.filter(Boolean)
				)
			],
			ingredients: recipeIngredients,
			steps: recipeSteps,
			relatedRecipeIds: [
				...new Set(
					form
						.getAll('relatedRecipeId')
						.map(Number)
						.filter((id) => Number.isInteger(id) && id > 0)
				)
			]
		}
	};
}
