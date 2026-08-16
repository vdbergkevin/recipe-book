import { defineConfig } from 'drizzle-kit';
import { getPostgresUrl } from './src/lib/server/db/database-engine';

export default defineConfig({
	dialect: 'postgresql',
	schema: './src/lib/server/db/postgres-schema.ts',
	out: './drizzle-postgres',
	dbCredentials: { url: getPostgresUrl() },
	strict: true,
	verbose: true
});
