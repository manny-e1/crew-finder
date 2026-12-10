import mongoose from 'mongoose';
import type { MediaAssetDto, UserMediaDto } from '@crew-finder/contracts';
import MediaAssetModel, { MEDIA_KIND } from '../models/mediaAsset.mongoose.js';
import ApplicationModel from '../models/application.mongoose.js';
import AuditionPostModel from '../models/auditionPost.mongoose.js';
import { ROLE } from '../constants/enums.constants.js';
import { ErrorResponse } from '../utils/errorResponse.js';
import {
  getMediaStore,
  isMediaConfigured,
  type ReceivedMedia,
} from '../utils/uploadMedia.js';

const MAX_PER_KIND = 3;
const MAX_TITLE = 80;

type Actor = { _id: mongoose.Types.ObjectId; role: string };

function assertId(id: string, label: string) {
  if (!mongoose.isValidObjectId(id)) throw new ErrorResponse(`Invalid ${label}`, 400);
}

function toDto(doc: any): MediaAssetDto {
  return {
    _id: doc._id.toString(),
    owner: doc.owner.toString(),
    kind: doc.kind,
    title: doc.title,
    url: doc.url,
    thumbnailUrl: doc.thumbnailUrl,
    durationSec: doc.durationSec,
    format: doc.format,
    createdAt: doc.createdAt.toISOString(),
  };
}

async function destroyQuietly(publicId?: string) {
  if (!publicId || !isMediaConfigured()) return;
  try {
    await getMediaStore().destroy(publicId);
  } catch {
    return;
  }
}

function cleanTitle(title: unknown) {
  if (typeof title !== 'string') return undefined;
  const trimmed = title.trim();
  if (trimmed.length > MAX_TITLE) {
    throw new ErrorResponse(`Title must be at most ${MAX_TITLE} characters`, 400);
  }
  return trimmed || undefined;
}

export async function getUserMedia(userId: string): Promise<UserMediaDto> {
  assertId(userId, 'user id');
  const assets = await MediaAssetModel.find({
    owner: userId,
    kind: { $in: [MEDIA_KIND.REEL, MEDIA_KIND.VOICE] },
  }).sort({ createdAt: -1 });
  return {
    reels: assets.filter((a) => a.kind === MEDIA_KIND.REEL).map(toDto),
    voiceSamples: assets.filter((a) => a.kind === MEDIA_KIND.VOICE).map(toDto),
  };
}

export async function addUserMedia(
  userId: mongoose.Types.ObjectId,
  kind: 'REEL' | 'VOICE',
  media: ReceivedMedia,
  rawTitle: unknown
) {
  try {
    const title = cleanTitle(rawTitle);
    const count = await MediaAssetModel.countDocuments({ owner: userId, kind });
    if (count >= MAX_PER_KIND) {
      throw new ErrorResponse(
        `You can have at most ${MAX_PER_KIND} ${kind === 'REEL' ? 'reels' : 'voice samples'}`,
        409
      );
    }
    const doc = await MediaAssetModel.create({ ...media, owner: userId, kind, title });
    return toDto(doc);
  } catch (error) {
    await destroyQuietly(media.publicId);
    throw error;
  }
}

export async function deleteMedia(id: string, actor: Actor) {
  assertId(id, 'media id');
  const asset = await MediaAssetModel.findById(id);
  if (!asset) throw new ErrorResponse('Media not found', 404);
  if (asset.owner.toString() !== actor._id.toString() && actor.role !== ROLE.ADMIN) {
    throw new ErrorResponse('Not authorized to perform this action', 403);
  }
  await asset.deleteOne();
  await destroyQuietly(asset.publicId);
}

async function loadApplication(applicationId: string) {
  assertId(applicationId, 'application id');
  const application = await ApplicationModel.findById(applicationId);
  if (!application) throw new ErrorResponse('Application not found', 404);
  return application;
}

export async function assertCanUploadSelfTape(applicationId: string, actor: Actor) {
  const application = await loadApplication(applicationId);
  if (application.applicantId.toString() !== actor._id.toString()) {
    throw new ErrorResponse('Only the applicant can upload a self-tape', 403);
  }
}

export async function getSelfTape(applicationId: string, actor: Actor) {
  const application = await loadApplication(applicationId);
  const isApplicant = application.applicantId.toString() === actor._id.toString();
  let allowed = isApplicant || actor.role === ROLE.ADMIN;
  if (!allowed) {
    const post = await AuditionPostModel.findById(application.auditionPostId, {
      author: 1,
    });
    allowed = post?.author.toString() === actor._id.toString();
  }
  if (!allowed) throw new ErrorResponse('Not authorized to view this self-tape', 403);
  const tape = await MediaAssetModel.findOne({
    application: application._id,
    kind: MEDIA_KIND.SELF_TAPE,
  });
  if (!tape) throw new ErrorResponse('Self-tape not found', 404);
  return toDto(tape);
}

export async function getSelfTapeApplicationIds(auditionPostId: string, actor: Actor) {
  assertId(auditionPostId, 'audition post id');
  const post = await AuditionPostModel.findById(auditionPostId, { author: 1 });
  if (!post) throw new ErrorResponse('Audition post not found', 404);
  if (post.author.toString() !== actor._id.toString() && actor.role !== ROLE.ADMIN) {
    throw new ErrorResponse('Not authorized to view these self-tapes', 403);
  }
  const applications = await ApplicationModel.find({ auditionPostId: post._id }, { _id: 1 });
  const tapes = await MediaAssetModel.find(
    {
      kind: MEDIA_KIND.SELF_TAPE,
      application: { $in: applications.map((application) => application._id) },
    },
    { application: 1 }
  );
  return { applicationIds: tapes.map((tape) => tape.application!.toString()) };
}

export async function putSelfTape(
  applicationId: string,
  actor: Actor,
  media: ReceivedMedia,
  rawTitle: unknown
) {
  try {
    await assertCanUploadSelfTape(applicationId, actor);
    const title = cleanTitle(rawTitle);
    const existing = await MediaAssetModel.findOne({
      application: applicationId,
      kind: MEDIA_KIND.SELF_TAPE,
    });
    if (existing) {
      const oldPublicId = existing.publicId;
      existing.set({ ...media, title });
      await existing.save();
      await destroyQuietly(oldPublicId);
      return toDto(existing);
    }
    const doc = await MediaAssetModel.create({
      ...media,
      owner: actor._id,
      kind: MEDIA_KIND.SELF_TAPE,
      application: applicationId,
      title,
    });
    return toDto(doc);
  } catch (error) {
    await destroyQuietly(media.publicId);
    throw error;
  }
}

export async function deleteSelfTape(applicationId: string, actor: Actor) {
  const application = await loadApplication(applicationId);
  if (
    application.applicantId.toString() !== actor._id.toString() &&
    actor.role !== ROLE.ADMIN
  ) {
    throw new ErrorResponse('Not authorized to perform this action', 403);
  }
  const tape = await MediaAssetModel.findOneAndDelete({
    application: application._id,
    kind: MEDIA_KIND.SELF_TAPE,
  });
  if (!tape) throw new ErrorResponse('Self-tape not found', 404);
  await destroyQuietly(tape.publicId);
}
