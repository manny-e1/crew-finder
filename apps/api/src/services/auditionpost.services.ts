import {
  and,
  arrayContains,
  arrayOverlaps,
  asc,
  count,
  desc,
  eq,
  gte,
  ilike,
  lte,
  ne,
  or,
  sql,
  type SQL,
} from 'drizzle-orm';
import { db, type Tx } from '../db/index.js';
import { auditionPosts, postFlags, users, type AuditionPostRow, type UserRow } from '../db/schema.js';
import { ageRangeColumns, auditionPostJson, escapeLike, isId, userJson } from '../db/shape.js';

type Pagination = {
  page?: number;
  limit?: number;
  sort?: 'newest' | 'oldest' | 'applications';
};

type AuditionPostFilter = {
  talents?: string[];
  genders?: string[];
  applicationCount?: { gte?: number; lte?: number };
  region?: string;
};

type AuditionPostBody = {
  title?: string;
  text?: string;
  talents?: string[];
  ageRange?: { min?: number; max?: number };
  languages?: string[];
  gender?: string[];
  region?: string;
  endorsementCount?: number;
  isAcceptingApplication?: boolean;
};

const AUTHOR_FIELDS = ['fullName', 'role', 'verification', 'address'];
const WRITABLE_FIELDS = [
  'title',
  'text',
  'talents',
  'languages',
  'gender',
  'region',
  'endorsementCount',
  'isAcceptingApplication',
] as const;

function postColumns(body: AuditionPostBody) {
  const values: Record<string, unknown> = {};
  for (const key of WRITABLE_FIELDS) if (body[key] !== undefined) values[key] = body[key];
  return { ...values, ...ageRangeColumns(body.ageRange) } as Partial<typeof auditionPosts.$inferInsert>;
}

function sortOrder(sort: Pagination['sort']) {
  if (sort === 'oldest') return [asc(auditionPosts.createdAt)];
  if (sort === 'applications') return [desc(auditionPosts.applicationCount), desc(auditionPosts.createdAt)];
  return [desc(auditionPosts.createdAt)];
}

type PostAuthor = { _id: string } & Record<string, unknown>;

function withAuthor({ post, author }: { post: AuditionPostRow; author: UserRow }) {
  return { ...auditionPostJson(post), author: userJson(author, AUTHOR_FIELDS) as PostAuthor };
}

function selectWithAuthor() {
  return db
    .select({ post: auditionPosts, author: users })
    .from(auditionPosts)
    .innerJoin(users, eq(users._id, auditionPosts.author));
}

async function pagedPosts(where: SQL | undefined, pagination: Pagination) {
  const { page = 1, limit = 20, sort = 'newest' } = pagination;
  const [rows, [{ total }]] = await Promise.all([
    selectWithAuthor()
      .where(where)
      .orderBy(...sortOrder(sort))
      .limit(limit)
      .offset((page - 1) * limit),
    db.select({ total: count() }).from(auditionPosts).where(where),
  ]);
  return { items: rows.map(withAuthor), total, page, limit, pageCount: Math.ceil(total / limit) };
}

async function createAuditionPost(body: AuditionPostBody, author: string) {
  const [row] = await db
    .insert(auditionPosts)
    .values({ ...postColumns(body), author } as typeof auditionPosts.$inferInsert)
    .returning();
  return auditionPostJson(row);
}

async function getAuditionPosts(filter: AuditionPostFilter = {}, pagination: Pagination = {}) {
  const conditions: SQL[] = [];
  if (filter.talents) conditions.push(arrayOverlaps(auditionPosts.talents, filter.talents as never));
  if (filter.genders) conditions.push(arrayOverlaps(auditionPosts.gender, filter.genders as never));
  if (filter.applicationCount?.gte !== undefined) {
    conditions.push(gte(auditionPosts.applicationCount, filter.applicationCount.gte));
  }
  if (filter.applicationCount?.lte !== undefined) {
    conditions.push(lte(auditionPosts.applicationCount, filter.applicationCount.lte));
  }
  if (filter.region !== undefined) {
    conditions.push(ilike(auditionPosts.region, `%${escapeLike(filter.region)}%`));
  }
  return pagedPosts(and(...conditions), pagination);
}

function arrayElementLike(column: typeof auditionPosts.talents | typeof auditionPosts.languages, pattern: string) {
  return sql`exists (select 1 from unnest(${column}) as element where element::text ilike ${pattern})`;
}

async function getMatchedAuditionPosts(query: string, pagination: Pagination = {}) {
  const pattern = `%${escapeLike(query)}%`;
  const where = or(
    ilike(auditionPosts.title, pattern),
    ilike(auditionPosts.region, pattern),
    ilike(auditionPosts.text, pattern),
    arrayElementLike(auditionPosts.talents, pattern),
    arrayElementLike(auditionPosts.languages, pattern)
  );
  return pagedPosts(where, pagination);
}

async function getPersonalizedAuditionPosts(userData) {
  const talents = [...(userData.otherTalents ?? []), userData.talent].filter(Boolean);
  const region = userData.address?.region ?? '';
  const rows = await selectWithAuthor()
    .where(
      and(
        arrayContains(auditionPosts.gender, [userData.gender]),
        ilike(auditionPosts.region, `%${escapeLike(region)}%`),
        arrayOverlaps(auditionPosts.talents, talents)
      )
    )
    .orderBy(asc(auditionPosts.createdAt));
  return rows.map(withAuthor);
}

async function getAuditionPost(id: unknown) {
  if (!isId(id)) return null;
  const [row] = await selectWithAuthor().where(eq(auditionPosts._id, id)).limit(1);
  return row ? withAuthor(row) : null;
}

async function updateAuditionPost(id: string, body: AuditionPostBody) {
  const values = postColumns(body);
  const hasChanges = Object.keys(values).length > 0;
  let matched = 0;
  if (isId(id)) {
    matched = hasChanges
      ? (await db.update(auditionPosts).set(values).where(eq(auditionPosts._id, id))).rowCount ?? 0
      : await db.$count(auditionPosts, eq(auditionPosts._id, id));
  }
  return {
    acknowledged: true,
    modifiedCount: hasChanges ? matched : 0,
    upsertedId: null,
    upsertedCount: 0,
    matchedCount: matched,
  };
}

async function deleteAuditionPost(id: unknown, tx?: Tx) {
  if (!isId(id)) return null;
  const run = async (t: Tx) => {
    await t
      .delete(postFlags)
      .where(and(eq(postFlags.auditionPost, id), ne(postFlags.action, 'delete_post')));
    const [deleted] = await t.delete(auditionPosts).where(eq(auditionPosts._id, id)).returning();
    return deleted ? auditionPostJson(deleted) : null;
  };
  return tx ? run(tx) : db.transaction(run);
}

async function deleteAuditionPosts() {
  const result = await db.delete(auditionPosts);
  return { acknowledged: true, deletedCount: result.rowCount ?? 0 };
}

async function getApplicationCount(id: unknown) {
  if (!isId(id)) return 0;
  const [row] = await db
    .select({ applicationCount: auditionPosts.applicationCount })
    .from(auditionPosts)
    .where(eq(auditionPosts._id, id));
  return row?.applicationCount ?? 0;
}

export {
  createAuditionPost,
  getAuditionPosts,
  getAuditionPost,
  updateAuditionPost,
  deleteAuditionPost,
  deleteAuditionPosts,
  getApplicationCount,
  getPersonalizedAuditionPosts,
  getMatchedAuditionPosts,
};
