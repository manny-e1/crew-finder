require('dotenv').config();

const path = require('node:path');
const { Pool } = require('pg');
const { drizzle } = require('drizzle-orm/node-postgres');
const { migrate } = require('drizzle-orm/node-postgres/migrator');

function sameDatabase(left, right) {
  if (!left || !right) return false;
  const a = new URL(left);
  const b = new URL(right);
  return a.hostname === b.hostname && a.port === b.port && a.pathname === b.pathname;
}

module.exports = async function globalSetup() {
  const testUrl = process.env.DATABASE_URL_TEST;
  if (!testUrl) throw new Error('DATABASE_URL_TEST must point to a dedicated test database');
  const databaseName = new URL(testUrl).pathname.slice(1);
  if (!/_test$/i.test(databaseName)) {
    throw new Error('The DATABASE_URL_TEST database name must end in _test');
  }
  if (sameDatabase(testUrl, process.env.DATABASE_URL) || sameDatabase(testUrl, process.env.DATABASE_URL_PRODUCTION)) {
    throw new Error('DATABASE_URL_TEST must not point to a shared application database');
  }
  const pool = new Pool({ connectionString: testUrl });
  try {
    await migrate(drizzle(pool), { migrationsFolder: path.resolve(__dirname, '../drizzle') });
  } finally {
    await pool.end();
  }
};
