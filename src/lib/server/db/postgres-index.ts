import { resolve } from 'node:path';
import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { Pool } from 'pg';
import { getPostgresUrl } from './database-engine';
import * as schema from './postgres-schema';
import { seedPostgresDatabase } from './postgres-seed';

let databasePromise: Promise<NodePgDatabase<typeof schema>> | undefined;
let client: Pool | undefined;

async function initializePostgresDatabase() {
	client = new Pool({ connectionString: getPostgresUrl() });
	const database = drizzle({ client, schema });
	await migrate(database, { migrationsFolder: resolve('drizzle-postgres') });
	await seedPostgresDatabase(database);
	return database;
}

export function getPostgresDatabase() {
	databasePromise ??= initializePostgresDatabase();
	return databasePromise;
}

export async function closePostgresDatabase() {
	await client?.end();
	client = undefined;
	databasePromise = undefined;
}
