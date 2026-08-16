import { afterEach, describe, expect, it } from 'vitest';
import { getDatabaseDialect, getPostgresUrl } from './database-engine';

const keys = [
	'DATABASE_DIALECT',
	'DATABASE_URL',
	'POSTGRES_URL',
	'POSTGRES_HOST',
	'POSTGRES_PORT',
	'POSTGRES_DB',
	'POSTGRES_USER',
	'POSTGRES_PASSWORD',
	'POSTGRES_SSLMODE'
] as const;
const originalValues = Object.fromEntries(keys.map((key) => [key, process.env[key]]));

afterEach(() => {
	for (const key of keys) {
		const original = originalValues[key];
		if (original === undefined) delete process.env[key];
		else process.env[key] = original;
	}
});

describe('database environment configuration', () => {
	it('keeps SQLite as the default for a file database', () => {
		delete process.env.DATABASE_DIALECT;
		process.env.DATABASE_URL = './data/recipes.db';
		expect(getDatabaseDialect()).toBe('sqlite');
	});

	it('selects PostgreSQL explicitly and builds a safe connection URL', () => {
		process.env.DATABASE_DIALECT = 'postgres';
		delete process.env.DATABASE_URL;
		delete process.env.POSTGRES_URL;
		process.env.POSTGRES_HOST = 'database.internal';
		process.env.POSTGRES_PORT = '5433';
		process.env.POSTGRES_DB = 'family recipes';
		process.env.POSTGRES_USER = 'kevin@example.com';
		process.env.POSTGRES_PASSWORD = 'salsa/verde';
		process.env.POSTGRES_SSLMODE = 'require';

		expect(getDatabaseDialect()).toBe('postgres');
		expect(getPostgresUrl()).toBe(
			'postgresql://kevin%40example.com:salsa%2Fverde@database.internal:5433/family%20recipes?sslmode=require'
		);
	});

	it('infers PostgreSQL from DATABASE_URL', () => {
		delete process.env.DATABASE_DIALECT;
		process.env.DATABASE_URL = 'postgresql://antojo:secret@localhost:5432/antojo';
		expect(getDatabaseDialect()).toBe('postgres');
		expect(getPostgresUrl()).toBe(process.env.DATABASE_URL);
	});
});
