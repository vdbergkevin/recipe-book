import { error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { imageContentType, loadRecipeImage } from '$lib/server/recipe-image';

export const GET: RequestHandler = async ({ params }) => {
	const image = await loadRecipeImage(params.filename);
	if (!image) error(404, 'Image not found.');

	return new Response(new Uint8Array(image).buffer, {
		headers: {
			'cache-control': 'public, max-age=31536000, immutable',
			'content-type': imageContentType(params.filename),
			'x-content-type-options': 'nosniff'
		}
	});
};
