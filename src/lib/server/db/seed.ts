import type { LibSQLDatabase } from 'drizzle-orm/libsql';
import { count, eq } from 'drizzle-orm';
import { ingredients, recipes, recipeTags, steps, tags } from './schema';

type Database = LibSQLDatabase<typeof import('./schema')>;

export const starterRecipes = [
	{
		slug: 'silky-vodka-pasta',
		title: 'Silky vodka pasta',
		description: 'A glossy tomato cream sauce with just enough heat for a slow weeknight dinner.',
		type: 'food' as const,
		category: 'Pasta',
		prepMinutes: 10,
		cookMinutes: 25,
		servings: '4 servings',
		notes: 'Reserve more pasta water than you think you need; it is what makes the sauce silky.',
		tags: ['weeknight', 'comfort food', 'vegetarian'],
		ingredients: [
			['320', 'g', 'rigatoni', null],
			['2', 'tbsp', 'olive oil', null],
			['1', '', 'small onion', 'finely diced'],
			['3', 'tbsp', 'tomato paste', null],
			['60', 'ml', 'vodka', null],
			['150', 'ml', 'double cream', null],
			['40', 'g', 'parmesan', 'finely grated']
		],
		steps: [
			'Cook the rigatoni in well-salted water until just shy of al dente. Reserve 250 ml of pasta water.',
			'Soften the onion in olive oil, then fry the tomato paste until it darkens and starts to stick.',
			'Add the vodka and let it bubble for a minute. Lower the heat and stir in the cream.',
			'Toss in the pasta with parmesan and enough pasta water to make the sauce glossy.'
		]
	},
	{
		slug: 'lemony-traybake-chicken',
		title: 'Lemony traybake chicken',
		description: 'Crisp-edged chicken, soft garlic and lemony potatoes from one dependable tray.',
		type: 'food' as const,
		category: 'Dinner',
		prepMinutes: 15,
		cookMinutes: 50,
		servings: '4 servings',
		notes: null,
		tags: ['one pan', 'make again', 'weekend'],
		ingredients: [
			['800', 'g', 'chicken thighs', 'bone-in, skin-on'],
			['700', 'g', 'baby potatoes', 'halved'],
			['1', '', 'lemon', 'zest and juice'],
			['1', 'head', 'garlic', 'cloves separated'],
			['2', 'tsp', 'dried oregano', null],
			['3', 'tbsp', 'olive oil', null]
		],
		steps: [
			'Heat the oven to 210°C. Toss the potatoes and garlic with half the oil, oregano and a good pinch of salt.',
			'Rub the chicken with the remaining oil and lemon zest, then nestle it skin-side up among the potatoes.',
			'Roast for 45–50 minutes until the chicken is golden and the potatoes are tender.',
			'Squeeze over the lemon juice and spoon the tray juices over everything before serving.'
		]
	},
	{
		slug: 'house-negroni',
		title: 'House negroni',
		description: 'Our slightly softer house ratio: bitter, bright and made for a big cube of ice.',
		type: 'drink' as const,
		category: 'Cocktail',
		prepMinutes: 5,
		cookMinutes: 0,
		servings: '1 glass',
		notes: 'For a classic equal-parts version, use 30 ml of each spirit.',
		tags: ['aperitivo', 'bitter', 'house favourite'],
		ingredients: [
			['30', 'ml', 'gin', null],
			['25', 'ml', 'Campari', null],
			['25', 'ml', 'sweet vermouth', null],
			['1', '', 'orange peel', null]
		],
		steps: [
			'Add the gin, Campari and vermouth to a mixing glass filled with ice.',
			'Stir until well chilled, then strain over a large cube in a rocks glass.',
			'Express the orange peel over the glass and drop it in.'
		]
	}
];

export async function seedDatabase(db: Database) {
	const [{ value }] = await db.select({ value: count() }).from(recipes).all();
	if (value > 0) return;

	await db.transaction(async (tx) => {
		for (const recipe of starterRecipes) {
			const now = new Date().toISOString();
			const created = await tx
				.insert(recipes)
				.values({
					slug: recipe.slug,
					title: recipe.title,
					description: recipe.description,
					type: recipe.type,
					category: recipe.category,
					prepMinutes: recipe.prepMinutes,
					cookMinutes: recipe.cookMinutes,
					servings: recipe.servings,
					notes: recipe.notes,
					createdAt: now,
					updatedAt: now
				})
				.returning({ id: recipes.id })
				.get();

			await tx
				.insert(ingredients)
				.values(
					recipe.ingredients.map(([quantity, unit, item, note], index) => ({
						recipeId: created.id,
						quantity: quantity ?? '',
						unit: unit ?? '',
						item: item ?? '',
						note,
						sortOrder: index
					}))
				)
				.run();

			await tx
				.insert(steps)
				.values(
					recipe.steps.map((instruction, index) => ({
						recipeId: created.id,
						instruction,
						sortOrder: index
					}))
				)
				.run();

			for (const tagName of recipe.tags) {
				await tx.insert(tags).values({ name: tagName }).onConflictDoNothing().run();
				const tag = await tx.select({ id: tags.id }).from(tags).where(eq(tags.name, tagName)).get();
				if (tag) await tx.insert(recipeTags).values({ recipeId: created.id, tagId: tag.id }).run();
			}
		}
	});
}
