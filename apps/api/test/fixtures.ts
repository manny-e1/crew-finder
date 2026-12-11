import { sql } from 'drizzle-orm';
import { db } from '../src/db/index.js';
import { auditionPosts, conversations, users } from '../src/db/schema.js';
import { addressColumns, ageRangeColumns, auditionPostJson, userJson } from '../src/db/shape.js';
import { generatePasswordHash } from '../src/utils/hashpassword.js';
import { testTokenFor } from './auth.js';

export const PASSWORD = 'Test123@pass';

let seq = 0;

export async function clearDatabase() {
  const { rows } = await db.execute<{ tablename: string }>(
    sql`select tablename from pg_tables where schemaname = 'public'`
  );
  if (rows.length === 0) return;
  const tables = rows.map((row) => `"${row.tablename}"`).join(', ');
  await db.execute(sql.raw(`truncate table ${tables} restart identity cascade`));
}

export async function makeUser(overrides: Record<string, any> = {}) {
  seq += 1;
  const { address, ...rest } = overrides;
  const [row] = await db
    .insert(users)
    .values({
      fullName: `Test User ${seq}`,
      username: `testuser${seq}`,
      email: `user${seq}@test.com`,
      password: await generatePasswordHash(PASSWORD),
      isActive: true,
      role: 'APPLICANT',
      talent: 'ACTOR',
      birthdate: new Date('1995-01-01'),
      gender: 'FEMALE',
      addressCountry: 'Ethiopia',
      addressRegion: 'Addis Ababa',
      ...addressColumns(address),
      ...rest,
    })
    .returning();
  const user = { ...userJson(row), password: row.password } as any;
  return { user, id: row._id, auth: `Bearer ${testTokenFor(row._id)}` };
}

export const auditionBody = {
  title: 'Lead role in a short film',
  text: 'Looking for a lead actor for a ten minute short film.',
  talents: ['ACTOR'],
  region: 'Addis Ababa',
  gender: ['FEMALE'],
  languages: ['Amharic'],
  endorsementCount: 0,
  ageRange: { min: 18, max: 40 },
};

export async function makeAudition(authorId: string, overrides: Record<string, any> = {}) {
  const { ageRange, ...body } = { ...auditionBody, ...overrides };
  const [row] = await db
    .insert(auditionPosts)
    .values({ ...(body as any), ...ageRangeColumns(ageRange), author: authorId })
    .returning();
  return auditionPostJson(row) as any;
}

export async function makeConversation(senderId: string, receiverId: string) {
  const [row] = await db.insert(conversations).values({ senderId, receiverId }).returning();
  return row as any;
}
