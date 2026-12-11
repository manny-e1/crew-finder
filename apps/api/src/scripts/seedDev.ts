import 'dotenv/config';
import { sql } from 'drizzle-orm';
import { db, pool } from '../db/index.js';
import { runMigrations } from '../db/migrate.js';
import { applications, applicationStatusHistory, auditionPosts, users } from '../db/schema.js';
import { generatePasswordHash } from '../utils/hashpassword.js';

const DEV_PASSWORD = 'Crew-dev-123!';

async function seed() {
  const url = process.env.DATABASE_URL;
  if (!url || !/_dev$/.test(new URL(url).pathname)) {
    throw new Error('DATABASE_URL must point to a database ending in _dev');
  }

  await runMigrations();
  const { rows } = await db.execute<{ tablename: string }>(
    sql`select tablename from pg_tables where schemaname = 'public'`
  );
  await db.execute(
    sql.raw(`truncate table ${rows.map((row) => `"${row.tablename}"`).join(', ')} restart identity cascade`)
  );

  const password = await generatePasswordHash(DEV_PASSWORD);
  const base = {
    password,
    isActive: true,
    birthdate: new Date('1994-05-10'),
    addressCountry: 'ET',
    addressRegion: 'Addis Ababa',
  };
  const [admin, director, actor, gaffer] = await db
    .insert(users)
    .values([
      { ...base, fullName: 'Dev Admin', username: 'devadmin', email: 'admin@crewfinder.test', role: 'ADMIN', gender: 'MALE' },
      { ...base, fullName: 'Selam Director', username: 'selamdir', email: 'director@crewfinder.test', role: 'PRO_DIRECTOR', talent: 'DIRECTOR', gender: 'FEMALE' },
      { ...base, fullName: 'Hanna Actor', username: 'hannaact', email: 'actor@crewfinder.test', role: 'APPLICANT', talent: 'ACTOR', gender: 'FEMALE', bio: 'Stage and screen actor from Addis.' },
      { ...base, fullName: 'Dawit Gaffer', username: 'dawitgaf', email: 'gaffer@crewfinder.test', role: 'APPLICANT', talent: 'GAFFER', gender: 'MALE' },
    ] as const)
    .returning();

  const post = {
    author: director._id,
    languages: ['Amharic'],
    region: 'Addis Ababa',
    endorsementCount: 0,
    ageMin: 18,
    ageMax: 45,
    applicationCount: 1,
  };
  const [lead, crew] = await db
    .insert(auditionPosts)
    .values([
      { ...post, title: 'Lead actress for a short film', text: 'Ten minute drama shooting in Addis next month. Paid role.', talents: ['ACTOR'], gender: ['FEMALE'] },
      { ...post, title: 'Gaffer for a music video', text: 'Two day shoot, lighting kit provided.', talents: ['GAFFER'], gender: ['MALE', 'FEMALE'] },
    ])
    .returning();

  const letter = 'I would love to be part of this project and am available on all shoot days.';
  const created = await db
    .insert(applications)
    .values([
      { applicantId: actor._id, auditionPostId: lead._id, applicationLetter: letter },
      { applicantId: gaffer._id, auditionPostId: crew._id, applicationLetter: letter },
    ])
    .returning();
  await db
    .insert(applicationStatusHistory)
    .values(created.map((app) => ({ applicationId: app._id, status: 'APPLIED' as const, changedBy: app.applicantId })));

  console.log(`seeded ${[admin, director, actor, gaffer].map((u) => u.email).join(', ')}`);
}

seed()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
