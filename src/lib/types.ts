export type RecipeType = 'food' | 'drink';
export type RecipeSort = 'updated' | 'author' | 'title';

export type Ingredient = {
	id: number;
	quantity: string;
	unit: string;
	item: string;
	note: string | null;
	optional: boolean;
	sortOrder: number;
};

export type RecipeStep = {
	id: number;
	instruction: string;
	sortOrder: number;
};

export type RecipeSummary = {
	id: number;
	slug: string;
	title: string;
	description: string;
	type: RecipeType;
	category: string;
	author: string;
	countryCode: string;
	prepMinutes: number;
	cookMinutes: number;
	servings: string;
	servingsCount: number;
	imagePath: string | null;
	tags: string[];
	updatedAt: string;
};

export type Recipe = RecipeSummary & {
	sourceUrl: string | null;
	notes: string | null;
	ingredients: Ingredient[];
	steps: RecipeStep[];
	relatedRecipes: RecipeSummary[];
	relatedRecipeIds: number[];
	createdAt: string;
};

export type RecipeInput = {
	title: string;
	description: string;
	type: RecipeType;
	category: string;
	author: string;
	countryCode: string;
	prepMinutes: number;
	cookMinutes: number;
	servings: string;
	servingsCount: number;
	sourceUrl: string | null;
	notes: string | null;
	tags: string[];
	ingredients: Array<Omit<Ingredient, 'id' | 'sortOrder'>>;
	steps: Array<Pick<RecipeStep, 'instruction'>>;
	relatedRecipeIds: number[];
};
