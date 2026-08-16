import { env } from '$env/dynamic/private';
import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';

export const MAX_IMAGE_BYTES = 8 * 1024 * 1024;

type FormLocale = 'en' | 'nl' | 'es';
type ImageExtension = 'jpg' | 'png' | 'webp' | 'avif' | 'gif';

const messages = {
	en: {
		attention: 'A few details need your attention.',
		tooLarge: 'Choose an image smaller than 8 MB.',
		unsupported: 'Use a JPEG, PNG, WebP, AVIF, or GIF image.'
	},
	nl: {
		attention: 'Een paar gegevens hebben je aandacht nodig.',
		tooLarge: 'Kies een afbeelding kleiner dan 8 MB.',
		unsupported: 'Gebruik een JPEG-, PNG-, WebP-, AVIF- of GIF-afbeelding.'
	},
	es: {
		attention: 'Algunos datos necesitan tu atención.',
		tooLarge: 'Elige una imagen de menos de 8 MB.',
		unsupported: 'Usa una imagen JPEG, PNG, WebP, AVIF o GIF.'
	}
} as const;

const contentTypes: Record<ImageExtension, string> = {
	jpg: 'image/jpeg',
	png: 'image/png',
	webp: 'image/webp',
	avif: 'image/avif',
	gif: 'image/gif'
};

export type ValidatedImage = { bytes: Uint8Array; extension: ImageExtension };
export type ImageValidationResult =
	| { success: true; image: ValidatedImage | null }
	| { success: false; message: string; errors: { image: string[] } };

function formLocale(value: FormDataEntryValue | null): FormLocale {
	return value === 'nl' || value === 'es' ? value : 'en';
}

function ascii(bytes: Uint8Array, start: number, length: number) {
	return String.fromCharCode(...bytes.slice(start, start + length));
}

function detectImageExtension(bytes: Uint8Array): ImageExtension | null {
	if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff)
		return 'jpg';
	if (
		bytes.length >= 8 &&
		bytes[0] === 0x89 &&
		ascii(bytes, 1, 3) === 'PNG' &&
		bytes[4] === 0x0d &&
		bytes[5] === 0x0a &&
		bytes[6] === 0x1a &&
		bytes[7] === 0x0a
	)
		return 'png';
	if (bytes.length >= 12 && ascii(bytes, 0, 4) === 'RIFF' && ascii(bytes, 8, 4) === 'WEBP')
		return 'webp';
	if (
		bytes.length >= 12 &&
		ascii(bytes, 4, 4) === 'ftyp' &&
		['avif', 'avis'].includes(ascii(bytes, 8, 4))
	)
		return 'avif';
	if (bytes.length >= 6 && ['GIF87a', 'GIF89a'].includes(ascii(bytes, 0, 6))) return 'gif';
	return null;
}

export async function validateRecipeImage(form: FormData): Promise<ImageValidationResult> {
	const locale = formLocale(form.get('locale'));
	const image = form.get('image');
	if (!(image instanceof File) || image.size === 0) return { success: true, image: null };
	if (image.size > MAX_IMAGE_BYTES) {
		return {
			success: false,
			message: messages[locale].attention,
			errors: { image: [messages[locale].tooLarge] }
		};
	}

	const bytes = new Uint8Array(await image.arrayBuffer());
	const extension = detectImageExtension(bytes);
	if (!extension) {
		return {
			success: false,
			message: messages[locale].attention,
			errors: { image: [messages[locale].unsupported] }
		};
	}
	return { success: true, image: { bytes, extension } };
}

export function getImageStorageDirectory() {
	return resolve(env.UPLOAD_DIR || './data/uploads');
}

export function isStoredImageName(value: string) {
	return /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.(jpg|png|webp|avif|gif)$/.test(
		value
	);
}

export function imageContentType(filename: string) {
	const extension = filename.slice(filename.lastIndexOf('.') + 1) as ImageExtension;
	return contentTypes[extension];
}

export async function saveRecipeImage(image: ValidatedImage) {
	const directory = getImageStorageDirectory();
	await mkdir(directory, { recursive: true });
	const filename = `${crypto.randomUUID()}.${image.extension}`;
	await writeFile(join(directory, filename), image.bytes);
	return filename;
}

export async function loadRecipeImage(filename: string) {
	if (!isStoredImageName(filename)) return null;
	try {
		return await readFile(join(getImageStorageDirectory(), filename));
	} catch (cause) {
		if ((cause as NodeJS.ErrnoException).code === 'ENOENT') return null;
		throw cause;
	}
}

export async function removeRecipeImage(filename: string | null) {
	if (!filename || !isStoredImageName(filename)) return;
	try {
		await unlink(join(getImageStorageDirectory(), filename));
	} catch (cause) {
		if ((cause as NodeJS.ErrnoException).code !== 'ENOENT') throw cause;
	}
}
