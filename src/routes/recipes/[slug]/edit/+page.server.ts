import { error, fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { deleteRecipe, getRecipe, listRecipes, updateRecipe } from '$lib/server/db/repository';
import { removeRecipeImage, saveRecipeImage, validateRecipeImage } from '$lib/server/recipe-image';
import { parseRecipeForm } from '$lib/server/recipe-form';

export const load: PageServerLoad = async ({ params }) => {
	const recipe = await getRecipe(params.slug);
	if (!recipe) error(404, 'That recipe is not in the collection.');
	return {
		recipe,
		availableRecipes: (await listRecipes()).filter((candidate) => candidate.id !== recipe.id)
	};
};

export const actions: Actions = {
	default: async ({ params, request }) => {
		const recipe = await getRecipe(params.slug);
		if (!recipe) error(404, 'That recipe is not in the collection.');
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

		const uploadedImage = imageResult.image ? await saveRecipeImage(imageResult.image) : null;
		const removeImage = form.get('removeImage') === 'true';
		const imagePath = uploadedImage ?? (removeImage ? null : recipe.imagePath);
		try {
			await updateRecipe(recipe.id, result.data, imagePath);
		} catch (cause) {
			await removeRecipeImage(uploadedImage);
			throw cause;
		}
		if (recipe.imagePath !== imagePath) await removeRecipeImage(recipe.imagePath);
		redirect(303, `/recipes/${recipe.slug}`);
	},
	delete: async ({ params }) => {
		const recipe = await getRecipe(params.slug);
		if (!recipe) error(404, 'That recipe is not in the collection.');
		await deleteRecipe(recipe.id);
		await removeRecipeImage(recipe.imagePath);
		redirect(303, '/');
	}
};
