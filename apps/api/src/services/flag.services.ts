import { createHash } from 'node:crypto';
import { and, asc, desc, eq } from 'drizzle-orm';
import { db } from '../db/index.js';
import { auditionPosts, postFlags, users } from '../db/schema.js';
import { isId, isUniqueViolation } from '../db/shape.js';
import { on } from '../events.js';
import { ErrorResponse } from '../utils/errorResponse.js';
import { scanPost } from './scamSignals.js';
import { deleteAuditionPost } from './auditionpost.services.js';

const FLAG_STATUSES = ['open', 'dismissed', 'actioned'] as const;
type FlagStatus = (typeof FLAG_STATUSES)[number];

function hashContent(title: string, text: string) {
  return createHash('sha256').update(`${title}\n${text}`).digest('hex');
}

export async function syncPostFlag(auditionPostId: string) {
  if (!isId(auditionPostId)) return null;
  const [post] = await db.select().from(auditionPosts).where(eq(auditionPosts._id, auditionPostId));
  if (!post) {
    await db.delete(postFlags).where(eq(postFlags.auditionPost, auditionPostId));
    return null;
  }
  const signals = scanPost({ title: post.title, text: post.text });
  const [existing] = await db.select().from(postFlags).where(eq(postFlags.auditionPost, post._id));
  if (!signals.length) {
    if (existing?.status === 'open') await db.delete(postFlags).where(eq(postFlags._id, existing._id));
    return null;
  }
  const contentHash = hashContent(post.title, post.text);
  if (!existing) {
    try {
      const [created] = await db
        .insert(postFlags)
        .values({ auditionPost: post._id, author: post.author, signals, contentHash })
        .returning();
      return created;
    } catch (error) {
      if (isUniqueViolation(error)) return null;
      throw error;
    }
  }
  if (existing.status === 'open') {
    const [updated] = await db
      .update(postFlags)
      .set({ signals, contentHash })
      .where(eq(postFlags._id, existing._id))
      .returning();
    return updated;
  }
  if (existing.status === 'dismissed' && existing.contentHash !== contentHash) {
    const [reopened] = await db
      .update(postFlags)
      .set({
        signals,
        contentHash,
        status: 'open',
        action: 'none',
        adminNote: null,
        reviewedBy: null,
        reviewedAt: null,
      })
      .where(eq(postFlags._id, existing._id))
      .returning();
    return reopened;
  }
  return existing;
}

on('auditionPost.created', ({ auditionPostId }) => syncPostFlag(auditionPostId).then(() => {}));
on('auditionPost.updated', ({ auditionPostId }) => syncPostFlag(auditionPostId).then(() => {}));

export async function getFlags(status?: unknown) {
  const filter = status === undefined ? 'open' : status;
  if (typeof filter !== 'string' || !FLAG_STATUSES.includes(filter as FlagStatus)) {
    throw new ErrorResponse('Invalid status filter', 400);
  }
  const rows = await db
    .select({
      flag: postFlags,
      post: { _id: auditionPosts._id, title: auditionPosts.title, text: auditionPosts.text },
      author: { _id: users._id, fullName: users.fullName, verification: users.verification },
    })
    .from(postFlags)
    .leftJoin(auditionPosts, eq(auditionPosts._id, postFlags.auditionPost))
    .leftJoin(users, eq(users._id, postFlags.author))
    .where(eq(postFlags.status, filter as FlagStatus))
    .orderBy(desc(postFlags.createdAt));
  return rows
    .filter(({ flag, post }) => post || flag.action === 'delete_post')
    .map(({ flag, post, author }) => ({ ...flag, auditionPost: post, author }));
}

export async function reviewFlag(id: string, adminId: string, body) {
  const { decision, action } = body;
  const adminNote = typeof body.adminNote === 'string' ? body.adminNote.trim() : '';
  if (!['dismissed', 'actioned'].includes(decision)) {
    throw new ErrorResponse('Choose whether to dismiss or action this flag', 400);
  }
  const validAction =
    decision === 'dismissed' ? action === 'none' : ['close_post', 'delete_post'].includes(action);
  if (!validAction) {
    throw new ErrorResponse('Choose an action that matches the flag decision', 400);
  }
  if (adminNote.length < 5 || adminNote.length > 1000) {
    throw new ErrorResponse('Add a review note between 5 and 1000 characters', 400);
  }

  if (!isId(id)) throw new ErrorResponse('Flag not found', 404);
  const [flag] = await db.select().from(postFlags).where(eq(postFlags._id, id));
  if (!flag) throw new ErrorResponse('Flag not found', 404);
  if (flag.status !== 'open') throw new ErrorResponse('This flag has already been reviewed', 409);

  return db.transaction(async (tx) => {
    const [reviewed] = await tx
      .update(postFlags)
      .set({ status: decision, action, adminNote, reviewedBy: adminId, reviewedAt: new Date() })
      .where(and(eq(postFlags._id, id), eq(postFlags.status, 'open')))
      .returning();
    if (!reviewed) throw new ErrorResponse('This flag has already been reviewed', 409);

    if (flag.auditionPost && action === 'close_post') {
      await tx
        .update(auditionPosts)
        .set({ isAcceptingApplication: false })
        .where(eq(auditionPosts._id, flag.auditionPost));
    } else if (flag.auditionPost && action === 'delete_post') {
      await deleteAuditionPost(flag.auditionPost, tx);
    }
    return reviewed;
  });
}

export async function rescanPosts() {
  let scanned = 0;
  let flagged = 0;
  const posts = await db
    .select({ _id: auditionPosts._id })
    .from(auditionPosts)
    .orderBy(asc(auditionPosts.createdAt));
  for (const post of posts) {
    scanned += 1;
    if (await syncPostFlag(post._id)) flagged += 1;
  }
  return { scanned, flagged };
}
