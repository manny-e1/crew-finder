import { createHash } from 'node:crypto';
import AuditionPostModel from '../models/auditionPost.mongoose.js';
import PostFlagModel from '../models/postFlag.mongoose.js';
import { on } from '../events.js';
import { ErrorResponse } from '../utils/errorResponse.js';
import { scanPost } from './scamSignals.js';
import { deleteAuditionPost } from './auditionpost.services.js';

function hashContent(title: string, text: string) {
  return createHash('sha256').update(`${title}\n${text}`).digest('hex');
}

export async function syncPostFlag(auditionPostId: string) {
  const post = await AuditionPostModel.findById(auditionPostId);
  if (!post) {
    await PostFlagModel.deleteOne({ auditionPost: auditionPostId });
    return null;
  }
  const signals = scanPost({ title: post.title, text: post.text });
  const existing = await PostFlagModel.findOne({ auditionPost: post._id });
  if (!signals.length) {
    if (existing?.status === 'open') await existing.deleteOne();
    return null;
  }
  const contentHash = hashContent(post.title, post.text);
  if (!existing) {
    try {
      return await PostFlagModel.create({
        auditionPost: post._id,
        author: post.author,
        signals,
        contentHash,
      });
    } catch (error) {
      if ((error as { code?: number }).code === 11000) return null;
      throw error;
    }
  }
  if (existing.status === 'open') {
    existing.signals = signals as typeof existing.signals;
    existing.contentHash = contentHash;
    return existing.save();
  }
  if (existing.status === 'dismissed' && existing.contentHash !== contentHash) {
    existing.signals = signals as typeof existing.signals;
    existing.contentHash = contentHash;
    existing.status = 'open';
    existing.action = 'none';
    existing.set({ adminNote: undefined, reviewedBy: undefined, reviewedAt: undefined });
    return existing.save();
  }
  return existing;
}

on('auditionPost.created', ({ auditionPostId }) => syncPostFlag(auditionPostId).then(() => {}));
on('auditionPost.updated', ({ auditionPostId }) => syncPostFlag(auditionPostId).then(() => {}));
on('auditionPost.deleted', async ({ auditionPostId }) => {
  await PostFlagModel.deleteOne({
    auditionPost: auditionPostId,
    action: { $ne: 'delete_post' },
  });
});

export async function getFlags(status?: unknown) {
  const filter = status === undefined ? 'open' : status;
  if (typeof filter !== 'string' || !['open', 'dismissed', 'actioned'].includes(filter)) {
    throw new ErrorResponse('Invalid status filter', 400);
  }
  const flags = await PostFlagModel.find({ status: filter } as Record<string, unknown>)
    .sort({ createdAt: -1 })
    .populate('auditionPost', 'title text')
    .populate('author', 'fullName verification');
  return flags.filter((flag) => flag.auditionPost || flag.action === 'delete_post');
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

  const flag = await PostFlagModel.findById(id);
  if (!flag) throw new ErrorResponse('Flag not found', 404);
  if (flag.status !== 'open') throw new ErrorResponse('This flag has already been reviewed', 409);

  const reviewed = await PostFlagModel.findOneAndUpdate(
    { _id: id, status: 'open' },
    { $set: { status: decision, action, adminNote, reviewedBy: adminId, reviewedAt: new Date() } },
    { returnDocument: 'after' }
  );
  if (!reviewed) throw new ErrorResponse('This flag has already been reviewed', 409);

  if (action === 'close_post') {
    await AuditionPostModel.updateOne(
      { _id: flag.auditionPost },
      { $set: { isAcceptingApplication: false } }
    );
  } else if (action === 'delete_post') {
    await deleteAuditionPost(flag.auditionPost);
  }
  return reviewed;
}

export async function rescanPosts() {
  let scanned = 0;
  let flagged = 0;
  for await (const post of AuditionPostModel.find().select('_id').cursor()) {
    scanned += 1;
    if (await syncPostFlag(post._id.toString())) flagged += 1;
  }
  return { scanned, flagged };
}
