import assert from 'node:assert/strict';
import type { RecipeInput } from '../src/lib/types';
import { closePostgresDatabase } from '../src/lib/server/db/postgres-index';
import {
	createRecipe,
	deleteRecipe,
	getRecipe,
	listAuthors,
	listRecipes,
	updateRecipe
} from '../src/lib/server/db/postgres-repository';

const marker = `postgres-smoke-${Date.now()}`;
const input: RecipeInput = {
	title: marker,
	description: 'Temporary recipe used to verify the PostgreSQL backend.',
	type: 'food',
	category: 'Test kitchen',
	author: 'Kevin, Andrea',
	countryCode: 'CO',
	prepMinutes: 5,
	cookMinutes: 10,
	servings: '2 servings',
	servingsCount: 2,
	sourceUrl: null,
	notes: 'Created by the PostgreSQL smoke test.',
	tags: ['postgres-smoke', 'temporary'],
	ingredients: [
		{ quantity: '1', unit: 'tbsp', item: 'test ingredient', note: null, optional: false },
		{ quantity: '1', unit: 'pinch', item: 'optional ingredient', note: null, optional: true }
	],
	steps: [{ instruction: 'Create, read, update, and delete this temporary recipe.' }],
	relatedRecipeIds: []
};

let createdId: number | undefined;

try {
	const slug = await createRecipe(input);
	const created = await getRecipe(slug);
	assert(created, 'The inserted recipe could not be read back.');
	createdId = created.id;
	assert.equal(created.author, 'Kevin, Andrea');
	assert.equal(created.ingredients.length, 2);
	assert.equal(created.ingredients[1]?.optional, true);

	const searchResults = await listRecipes({ query: marker, author: 'Andrea' });
	assert.equal(searchResults.length, 1);
	assert.equal(searchResults[0]?.id, created.id);

	await updateRecipe(
		created.id,
		{ ...input, description: 'Updated successfully through PostgreSQL.', servingsCount: 4 },
		null
	);
	const updated = await getRecipe(slug);
	assert.equal(updated?.description, 'Updated successfully through PostgreSQL.');
	assert.equal(updated?.servingsCount, 4);
	assert((await listAuthors()).includes('Andrea'));

	await deleteRecipe(created.id);
	createdId = undefined;
	assert.equal(await getRecipe(slug), null);

	console.log('PostgreSQL smoke test passed: migrate, seed, search, create, update, and delete.');
} finally {
	if (createdId) await deleteRecipe(createdId).catch(() => undefined);
	await closePostgresDatabase();
}
