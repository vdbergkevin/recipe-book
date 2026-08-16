export function parseAuthors(value: string) {
	const seen = new Set<string>();
	return value
		.split(',')
		.map((author) => author.trim())
		.filter((author) => {
			const key = authorKey(author);
			if (!key || seen.has(key)) return false;
			seen.add(key);
			return true;
		});
}

export function authorKey(value: string) {
	return value.trim().normalize('NFKC').toLocaleLowerCase();
}

export function normalizeAuthors(value: string) {
	return parseAuthors(value).join(', ');
}
