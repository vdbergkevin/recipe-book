import {
	boolean,
	index,
	integer,
	pgTable,
	primaryKey,
	serial,
	text,
	uniqueIndex
} from 'drizzle-orm/pg-core';

export const recipes = pgTable(
	'recipes',
	{
		id: serial('id').primaryKey(),
		slug: text('slug').notNull(),
		title: text('title').notNull(),
		description: text('description').notNull(),
		type: text('type', { enum: ['food', 'drink'] }).notNull(),
		category: text('category').notNull(),
		countryCode: text('country_code').notNull().default(''),
		prepMinutes: integer('prep_minutes').notNull().default(0),
		cookMinutes: integer('cook_minutes').notNull().default(0),
		servings: text('servings').notNull(),
		servingsCount: integer('servings_count').notNull().default(1),
		imagePath: text('image_path'),
		sourceUrl: text('source_url'),
		notes: text('notes'),
		createdAt: text('created_at').notNull(),
		updatedAt: text('updated_at').notNull()
	},
	(table) => [
		uniqueIndex('recipes_slug_unique').on(table.slug),
		index('recipes_type_idx').on(table.type),
		index('recipes_updated_at_idx').on(table.updatedAt)
	]
);

export const authors = pgTable(
	'authors',
	{
		id: serial('id').primaryKey(),
		name: text('name').notNull(),
		normalizedName: text('normalized_name').notNull()
	},
	(table) => [uniqueIndex('authors_normalized_name_unique').on(table.normalizedName)]
);

export const recipeAuthors = pgTable(
	'recipe_authors',
	{
		recipeId: integer('recipe_id')
			.notNull()
			.references(() => recipes.id, { onDelete: 'cascade' }),
		authorId: integer('author_id')
			.notNull()
			.references(() => authors.id, { onDelete: 'cascade' }),
		sortOrder: integer('sort_order').notNull()
	},
	(table) => [
		primaryKey({ columns: [table.recipeId, table.authorId] }),
		index('recipe_authors_author_id_idx').on(table.authorId),
		index('recipe_authors_recipe_order_idx').on(table.recipeId, table.sortOrder)
	]
);

export const ingredients = pgTable(
	'ingredients',
	{
		id: serial('id').primaryKey(),
		recipeId: integer('recipe_id')
			.notNull()
			.references(() => recipes.id, { onDelete: 'cascade' }),
		quantity: text('quantity').notNull().default(''),
		unit: text('unit').notNull().default(''),
		item: text('item').notNull(),
		note: text('note'),
		optional: boolean('optional').notNull().default(false),
		sortOrder: integer('sort_order').notNull()
	},
	(table) => [index('ingredients_recipe_id_idx').on(table.recipeId)]
);

export const steps = pgTable(
	'steps',
	{
		id: serial('id').primaryKey(),
		recipeId: integer('recipe_id')
			.notNull()
			.references(() => recipes.id, { onDelete: 'cascade' }),
		instruction: text('instruction').notNull(),
		sortOrder: integer('sort_order').notNull()
	},
	(table) => [index('steps_recipe_id_idx').on(table.recipeId)]
);

export const tags = pgTable(
	'tags',
	{
		id: serial('id').primaryKey(),
		name: text('name').notNull()
	},
	(table) => [uniqueIndex('tags_name_unique').on(table.name)]
);

export const recipeTags = pgTable(
	'recipe_tags',
	{
		recipeId: integer('recipe_id')
			.notNull()
			.references(() => recipes.id, { onDelete: 'cascade' }),
		tagId: integer('tag_id')
			.notNull()
			.references(() => tags.id, { onDelete: 'cascade' })
	},
	(table) => [
		primaryKey({ columns: [table.recipeId, table.tagId] }),
		index('recipe_tags_tag_id_idx').on(table.tagId)
	]
);

export const recipeLinks = pgTable(
	'recipe_links',
	{
		recipeId: integer('recipe_id')
			.notNull()
			.references(() => recipes.id, { onDelete: 'cascade' }),
		relatedRecipeId: integer('related_recipe_id')
			.notNull()
			.references(() => recipes.id, { onDelete: 'cascade' })
	},
	(table) => [
		primaryKey({ columns: [table.recipeId, table.relatedRecipeId] }),
		index('recipe_links_related_recipe_id_idx').on(table.relatedRecipeId)
	]
);
