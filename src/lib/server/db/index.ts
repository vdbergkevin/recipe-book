import { createClient } from '@libsql/client';
import { env } from '$env/dynamic/private';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { drizzle, type LibSQLDatabase } from 'drizzle-orm/libsql';
import { migrate } from 'drizzle-orm/libsql/migrator';
import * as schema from './schema';
import { seedDatabase } from './seed';

let databasePromise: Promise<LibSQLDatabase<typeof schema>> | undefined;

async function initializeDatabase() {
	const configuredPath = env.DATABASE_URL || './data/recipes.db';
	const isRemote =
		configuredPath.startsWith('http:') ||
		configuredPath.startsWith('https:') ||
		configuredPath.startsWith('libsql:');
	const filePath = configuredPath.replace(/^file:/, '');
	if (!isRemote && filePath !== ':memory:')
		mkdirSync(dirname(resolve(filePath)), { recursive: true });

	const client = createClient({
		url: isRemote || configuredPath.startsWith('file:') ? configuredPath : `file:${configuredPath}`
	});
	if (!isRemote) {
		await client.execute('PRAGMA journal_mode = WAL;');
		await client.execute('PRAGMA foreign_keys = ON;');
		await client.execute('PRAGMA busy_timeout = 5000;');
	}

	const database = drizzle(client, { schema });
	await migrate(database, { migrationsFolder: resolve('drizzle') });
	await seedDatabase(database);
	return database;
}

export function getDatabase() {
	databasePromise ??= initializeDatabase();
	return databasePromise;
}
