import { count, eq } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { ingredients, recipes, recipeTags, steps, tags } from './postgres-schema';
import { starterRecipes } from './seed';

type Database = NodePgDatabase<typeof import('./postgres-schema')>;

export async function seedPostgresDatabase(db: Database) {
	const [{ value }] = await db.select({ value: count() }).from(recipes);
	if (value > 0) return;

	await db.transaction(async (tx) => {
		for (const recipe of starterRecipes) {
			const now = new Date().toISOString();
			const [created] = await tx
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
				.returning({ id: recipes.id });

			await tx.insert(ingredients).values(
				recipe.ingredients.map(([quantity, unit, item, note], index) => ({
					recipeId: created.id,
					quantity: quantity ?? '',
					unit: unit ?? '',
					item: item ?? '',
					note,
					sortOrder: index
				}))
			);

			await tx.insert(steps).values(
				recipe.steps.map((instruction, index) => ({
					recipeId: created.id,
					instruction,
					sortOrder: index
				}))
			);

			for (const tagName of recipe.tags) {
				await tx.insert(tags).values({ name: tagName }).onConflictDoNothing();
				const [tag] = await tx
					.select({ id: tags.id })
					.from(tags)
					.where(eq(tags.name, tagName))
					.limit(1);
				if (tag) await tx.insert(recipeTags).values({ recipeId: created.id, tagId: tag.id });
			}
		}
	});
}
