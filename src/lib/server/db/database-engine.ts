export type DatabaseDialect = 'sqlite' | 'postgres';

export function getDatabaseDialect(): DatabaseDialect {
	const configured = process.env.DATABASE_DIALECT?.trim().toLowerCase();
	if (configured === 'postgres' || configured === 'postgresql') return 'postgres';
	if (configured === 'sqlite') return 'sqlite';

	const url = process.env.DATABASE_URL?.trim().toLowerCase() ?? '';
	return url.startsWith('postgres://') || url.startsWith('postgresql://') ? 'postgres' : 'sqlite';
}

export function getPostgresUrl() {
	const directUrl = process.env.POSTGRES_URL?.trim();
	if (directUrl) return directUrl;

	const databaseUrl = process.env.DATABASE_URL?.trim();
	if (databaseUrl?.startsWith('postgres://') || databaseUrl?.startsWith('postgresql://'))
		return databaseUrl;

	const host = process.env.POSTGRES_HOST?.trim() || '127.0.0.1';
	const port = process.env.POSTGRES_PORT?.trim() || '5432';
	const database = process.env.POSTGRES_DB?.trim() || 'antojo';
	const user = process.env.POSTGRES_USER?.trim() || 'antojo';
	const password = process.env.POSTGRES_PASSWORD ?? 'antojo';
	const sslMode = process.env.POSTGRES_SSLMODE?.trim() || 'disable';

	return `postgresql://${encodeURIComponent(user)}:${encodeURIComponent(password)}@${host}:${port}/${encodeURIComponent(database)}?sslmode=${encodeURIComponent(sslMode)}`;
}
