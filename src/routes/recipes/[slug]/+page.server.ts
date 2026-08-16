import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { getRecipe } from '$lib/server/db/repository';

export const load: PageServerLoad = async ({ params }) => {
	const recipe = await getRecipe(params.slug);
	if (!recipe) error(404, 'That recipe is not in the collection.');
	return { recipe };
};
