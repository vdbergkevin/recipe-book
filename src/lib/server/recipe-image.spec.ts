import { describe, expect, it } from 'vitest';
import { validateRecipeImage } from './recipe-image';

describe('validateRecipeImage', () => {
	it('detects a supported image from its bytes', async () => {
		const form = new FormData();
		form.set(
			'image',
			new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])], 'photo.png', {
				type: 'application/octet-stream'
			})
		);
		const result = await validateRecipeImage(form);
		expect(result.success).toBe(true);
		if (!result.success || !result.image) return;
		expect(result.image.extension).toBe('png');
	});

	it('rejects unsupported files in the selected language', async () => {
		const form = new FormData();
		form.set('locale', 'es');
		form.set('image', new File(['not an image'], 'notes.txt', { type: 'text/plain' }));
		const result = await validateRecipeImage(form);
		expect(result.success).toBe(false);
		if (result.success) return;
		expect(result.errors.image[0]).toBe('Usa una imagen JPEG, PNG, WebP, AVIF o GIF.');
	});
});
