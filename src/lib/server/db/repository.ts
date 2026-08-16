import { and, asc, desc, eq, inArray, like, or } from 'drizzle-orm';
import { authorKey, parseAuthors } from '$lib/authors';
import type { Recipe, RecipeInput, RecipeSort, RecipeSummary, RecipeType } from '$lib/types';
import { getDatabaseDialect } from './database-engine';
import { getDatabase } from './index';
import * as postgres from './postgres-repository';
import {
	authors,
	ingredients,
	recipeAuthors,
	recipeLinks,
	recipes,
	recipeTags,
	steps,
	tags
} from './schema';

type Filters = {
	query?: string;
	type?: RecipeType;
	tag?: string;
	author?: string;
	sort?: RecipeSort;
};
type RecipeTransaction = Parameters<
	Parameters<Awaited<ReturnType<typeof getDatabase>>['transaction']>[0]
>[0];

function slugify(value: string) {
	return value
		.toLowerCase()
		.normalize('NFKD')
		.replace(/[\u0300-\u036f]/g, '')
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-|-$/g, '')
		.slice(0, 64);
}

function recipeRecord(input: RecipeInput, imagePath: string | null) {
	return {
		title: input.title,
		description: input.description,
		type: input.type,
		category: input.category,
		countryCode: input.countryCode,
		prepMinutes: input.prepMinutes,
		cookMinutes: input.cookMinutes,
		servings: input.servings,
		servingsCount: input.servingsCount,
		imagePath,
		sourceUrl: input.sourceUrl,
		notes: input.notes
	};
}

async function authorsByRecipe() {
	const db = await getDatabase();
	const rows = await db
		.select({ recipeId: recipeAuthors.recipeId, name: authors.name })
		.from(recipeAuthors)
		.innerJoin(authors, eq(recipeAuthors.authorId, authors.id))
		.orderBy(asc(recipeAuthors.recipeId), asc(recipeAuthors.sortOrder))
		.all();
	return rows.reduce<Record<number, string[]>>((grouped, row) => {
		(grouped[row.recipeId] ??= []).push(row.name);
		return grouped;
	}, {});
}

async function tagsByRecipe() {
	const db = await getDatabase();
	const rows = await db
		.select({ recipeId: recipeTags.recipeId, name: tags.name })
		.from(recipeTags)
		.innerJoin(tags, eq(recipeTags.tagId, tags.id))
		.orderBy(asc(tags.name))
		.all();
	return rows.reduce<Record<number, string[]>>((grouped, row) => {
		(grouped[row.recipeId] ??= []).push(row.name);
		return grouped;
	}, {});
}

export async function listRecipes(filters: Filters = {}): Promise<RecipeSummary[]> {
	if (getDatabaseDialect() === 'postgres') return postgres.listRecipes(filters);
	const db = await getDatabase();
	const groupedAuthors = await authorsByRecipe();
	const clauses = [];
	if (filters.query) {
		const needle = `%${filters.query}%`;
		const ingredientMatches = await db
			.selectDistinct({ recipeId: ingredients.recipeId })
			.from(ingredients)
			.where(like(ingredients.item, needle))
			.all();
		const textMatches = [
			like(recipes.title, needle),
			like(recipes.description, needle),
			like(recipes.category, needle)
		];
		const authorMatches = Object.entries(groupedAuthors)
			.filter(([, names]) =>
				names.some((name) => authorKey(name).includes(authorKey(filters.query!)))
			)
			.map(([recipeId]) => Number(recipeId));
		if (ingredientMatches.length)
			textMatches.push(
				inArray(
					recipes.id,
					ingredientMatches.map(({ recipeId }) => recipeId)
				)
			);
		if (authorMatches.length) textMatches.push(inArray(recipes.id, authorMatches));
		clauses.push(or(...textMatches)!);
	}
	if (filters.type) clauses.push(eq(recipes.type, filters.type));

	const rows = await db
		.select()
		.from(recipes)
		.where(clauses.length ? and(...clauses) : undefined)
		.orderBy(
			filters.sort === 'title' ? asc(recipes.title) : desc(recipes.updatedAt),
			asc(recipes.title)
		)
		.all();
	const groupedTags = await tagsByRecipe();
	let summaries = rows.map((recipe) => ({
		...recipe,
		author: groupedAuthors[recipe.id]?.join(', ') ?? '',
		tags: groupedTags[recipe.id] ?? []
	}));
	if (filters.tag) summaries = summaries.filter((recipe) => recipe.tags.includes(filters.tag!));
	if (filters.author)
		summaries = summaries.filter((recipe) =>
			(groupedAuthors[recipe.id] ?? []).some(
				(author) => authorKey(author) === authorKey(filters.author!)
			)
		);
	if (filters.sort === 'author')
		summaries.sort((a, b) => a.author.localeCompare(b.author) || a.title.localeCompare(b.title));

	return summaries;
}

export async function listTags() {
	if (getDatabaseDialect() === 'postgres') return postgres.listTags();
	const db = await getDatabase();
	return db
		.select({ name: tags.name })
		.from(tags)
		.orderBy(asc(tags.name))
		.all()
		.then((rows) => rows.map(({ name }) => name));
}

export async function listAuthors() {
	if (getDatabaseDialect() === 'postgres') return postgres.listAuthors();
	const db = await getDatabase();
	return db
		.selectDistinct({ name: authors.name })
		.from(authors)
		.innerJoin(recipeAuthors, eq(authors.id, recipeAuthors.authorId))
		.orderBy(asc(authors.name))
		.all()
		.then((rows) => rows.map(({ name }) => name));
}

export async function getRecipe(slug: string): Promise<Recipe | null> {
	if (getDatabaseDialect() === 'postgres') return postgres.getRecipe(slug);
	const db = await getDatabase();
	const recipe = await db.select().from(recipes).where(eq(recipes.slug, slug)).get();
	if (!recipe) return null;

	const [groupedTags, groupedAuthors, recipeIngredients, recipeSteps, links] = await Promise.all([
		tagsByRecipe(),
		authorsByRecipe(),
		db
			.select()
			.from(ingredients)
			.where(eq(ingredients.recipeId, recipe.id))
			.orderBy(asc(ingredients.sortOrder))
			.all(),
		db
			.select()
			.from(steps)
			.where(eq(steps.recipeId, recipe.id))
			.orderBy(asc(steps.sortOrder))
			.all(),
		db
			.select()
			.from(recipeLinks)
			.where(or(eq(recipeLinks.recipeId, recipe.id), eq(recipeLinks.relatedRecipeId, recipe.id)))
			.all()
	]);
	const relatedRecipeIds = links.map((link) =>
		link.recipeId === recipe.id ? link.relatedRecipeId : link.recipeId
	);
	const relatedRecipes = relatedRecipeIds.length
		? await db.select().from(recipes).where(inArray(recipes.id, relatedRecipeIds)).all()
		: [];

	return {
		...recipe,
		author: groupedAuthors[recipe.id]?.join(', ') ?? '',
		tags: groupedTags[recipe.id] ?? [],
		ingredients: recipeIngredients,
		steps: recipeSteps,
		relatedRecipeIds,
		relatedRecipes: relatedRecipes.map((related) => ({
			...related,
			author: groupedAuthors[related.id]?.join(', ') ?? '',
			tags: groupedTags[related.id] ?? []
		}))
	};
}

async function replaceChildren(db: RecipeTransaction, recipeId: number, input: RecipeInput) {
	await db.delete(ingredients).where(eq(ingredients.recipeId, recipeId)).run();
	await db.delete(steps).where(eq(steps.recipeId, recipeId)).run();
	await db.delete(recipeTags).where(eq(recipeTags.recipeId, recipeId)).run();
	await db.delete(recipeAuthors).where(eq(recipeAuthors.recipeId, recipeId)).run();
	await db
		.delete(recipeLinks)
		.where(or(eq(recipeLinks.recipeId, recipeId), eq(recipeLinks.relatedRecipeId, recipeId)))
		.run();

	if (input.ingredients.length) {
		await db
			.insert(ingredients)
			.values(
				input.ingredients.map((ingredient, sortOrder) => ({ ...ingredient, recipeId, sortOrder }))
			)
			.run();
	}
	if (input.steps.length) {
		await db
			.insert(steps)
			.values(input.steps.map((step, sortOrder) => ({ ...step, recipeId, sortOrder })))
			.run();
	}
	for (const [sortOrder, name] of parseAuthors(input.author).entries()) {
		const normalizedName = authorKey(name);
		await db.insert(authors).values({ name, normalizedName }).onConflictDoNothing().run();
		const authorRecord = await db
			.select({ id: authors.id })
			.from(authors)
			.where(eq(authors.normalizedName, normalizedName))
			.get();
		if (authorRecord)
			await db
				.insert(recipeAuthors)
				.values({ recipeId, authorId: authorRecord.id, sortOrder })
				.onConflictDoNothing()
				.run();
	}
	for (const name of input.tags) {
		await db.insert(tags).values({ name }).onConflictDoNothing().run();
		const tag = await db.select({ id: tags.id }).from(tags).where(eq(tags.name, name)).get();
		if (tag)
			await db.insert(recipeTags).values({ recipeId, tagId: tag.id }).onConflictDoNothing().run();
	}
	for (const relatedRecipeId of new Set(input.relatedRecipeIds)) {
		if (relatedRecipeId === recipeId) continue;
		await db
			.insert(recipeLinks)
			.values({
				recipeId: Math.min(recipeId, relatedRecipeId),
				relatedRecipeId: Math.max(recipeId, relatedRecipeId)
			})
			.onConflictDoNothing()
			.run();
	}
}

export async function createRecipe(input: RecipeInput, imagePath: string | null = null) {
	if (getDatabaseDialect() === 'postgres') return postgres.createRecipe(input, imagePath);
	const db = await getDatabase();
	const baseSlug = slugify(input.title) || 'recipe';
	let slug = baseSlug;
	let suffix = 2;
	while (await db.select({ id: recipes.id }).from(recipes).where(eq(recipes.slug, slug)).get())
		slug = `${baseSlug}-${suffix++}`;

	await db.transaction(async (tx) => {
		const now = new Date().toISOString();
		const recipe = await tx
			.insert(recipes)
			.values({ ...recipeRecord(input, imagePath), slug, createdAt: now, updatedAt: now })
			.returning({ id: recipes.id })
			.get();
		await replaceChildren(tx, recipe.id, input);
	});
	return slug;
}

export async function updateRecipe(id: number, input: RecipeInput, imagePath: string | null) {
	if (getDatabaseDialect() === 'postgres') return postgres.updateRecipe(id, input, imagePath);
	const db = await getDatabase();
	await db.transaction(async (tx) => {
		await tx
			.update(recipes)
			.set({ ...recipeRecord(input, imagePath), updatedAt: new Date().toISOString() })
			.where(eq(recipes.id, id))
			.run();
		await replaceChildren(tx, id, input);
	});
}

export async function deleteRecipe(id: number) {
	if (getDatabaseDialect() === 'postgres') return postgres.deleteRecipe(id);
	const db = await getDatabase();
	await db.delete(recipes).where(eq(recipes.id, id)).run();
}
