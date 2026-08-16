import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { createRecipe, listRecipes } from '$lib/server/db/repository';
import { removeRecipeImage, saveRecipeImage, validateRecipeImage } from '$lib/server/recipe-image';
import { parseRecipeForm } from '$lib/server/recipe-form';

export const load: PageServerLoad = async () => ({ availableRecipes: await listRecipes() });

export const actions: Actions = {
	default: async ({ request }) => {
		const form = await request.formData();
		const result = parseRecipeForm(form);
		const imageResult = await validateRecipeImage(form);
		if (!result.success || !imageResult.success) {
			const message = !result.success
				? result.message
				: !imageResult.success
					? imageResult.message
					: '';
			return fail(400, {
				message,
				errors: {
					...(!result.success ? result.errors : {}),
					...(!imageResult.success ? imageResult.errors : {})
				}
			});
		}

		const imagePath = imageResult.image ? await saveRecipeImage(imageResult.image) : null;
		let slug: string;
		try {
			slug = await createRecipe(result.data, imagePath);
		} catch (cause) {
			await removeRecipeImage(imagePath);
			throw cause;
		}
		redirect(303, `/recipes/${slug}`);
	}
};
