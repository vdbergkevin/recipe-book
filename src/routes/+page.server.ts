import type { PageServerLoad } from './$types';
import { listAuthors, listRecipes, listTags } from '$lib/server/db/repository';
import type { RecipeSort, RecipeType } from '$lib/types';

export const load: PageServerLoad = async ({ url }) => {
	const query = url.searchParams.get('q')?.trim() || undefined;
	const requestedType = url.searchParams.get('type');
	const type: RecipeType | undefined =
		requestedType === 'food' || requestedType === 'drink' ? requestedType : undefined;
	const tag = url.searchParams.get('tag')?.trim() || undefined;
	const author = url.searchParams.get('author')?.trim() || undefined;
	const requestedSort = url.searchParams.get('sort');
	const sort: RecipeSort =
		requestedSort === 'author' || requestedSort === 'title' ? requestedSort : 'updated';
	const allRecipes = await listRecipes();

	return {
		recipes: await listRecipes({ query, type, tag, author, sort }),
		tags: await listTags(),
		authors: await listAuthors(),
		filters: { query: query ?? '', type: type ?? '', tag: tag ?? '', author: author ?? '', sort },
		counts: {
			all: allRecipes.length,
			food: allRecipes.filter((recipe) => recipe.type === 'food').length,
			drink: allRecipes.filter((recipe) => recipe.type === 'drink').length
		}
	};
};
