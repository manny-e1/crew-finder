import { count as countFn, eq, type SQL } from 'drizzle-orm';
import type { PgTable } from 'drizzle-orm/pg-core';
import { db } from '../../src/db/index.js';

export { db };
export * as tables from '../../src/db/schema.js';

export async function count(table: PgTable, where?: SQL) {
  const [row] = await db.select({ value: countFn() }).from(table).where(where);
  return Number(row.value);
}

export async function findById<T extends PgTable & { _id: any }>(table: T, id: string) {
  const [row] = await db.select().from(table as PgTable).where(eq(table._id, id)).limit(1);
  return (row ?? null) as T['$inferSelect'] | null;
}
