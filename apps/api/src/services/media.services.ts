import { and, count, desc, eq, inArray } from 'drizzle-orm';
import type { MediaAssetDto, UserMediaDto } from '@crew-finder/contracts';
import { MEDIA_KIND } from '../constants/media.constants.js';
import { ROLE } from '../constants/enums.constants.js';
import { db } from '../db/index.js';
import { applications, auditionPosts, mediaAssets } from '../db/schema.js';
import { isId, isUniqueViolation } from '../db/shape.js';
import { ErrorResponse } from '../utils/errorResponse.js';
import {
  getMediaStore,
  isMediaConfigured,
  type ReceivedMedia,
} from '../utils/uploadMedia.js';

const MAX_PER_KIND = 3;
const MAX_TITLE = 80;

type Actor = { _id: string; role: string };
type MediaAssetRow = typeof mediaAssets.$inferSelect;

function assertId(id: string, label: string) {
  if (!isId(id)) throw new ErrorResponse(`Invalid ${label}`, 400);
}

function toDto(row: MediaAssetRow): MediaAssetDto {
  return {
    _id: row._id,
    owner: row.owner,
    kind: row.kind,
    title: row.title ?? undefined,
    url: row.url,
    thumbnailUrl: row.thumbnailUrl ?? undefined,
    durationSec: row.durationSec ?? undefined,
    format: row.format ?? undefined,
    createdAt: row.createdAt.toISOString(),
  };
}

function mediaColumns(media: ReceivedMedia, title: string | undefined) {
  return {
    url: media.url,
    publicId: media.publicId,
    thumbnailUrl: media.thumbnailUrl ?? null,
    durationSec: media.durationSec ?? null,
    bytes: media.bytes ?? null,
    format: media.format ?? null,
    title: title ?? null,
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
  const assets = await db
    .select()
    .from(mediaAssets)
    .where(
      and(
        eq(mediaAssets.owner, userId),
        inArray(mediaAssets.kind, [MEDIA_KIND.REEL, MEDIA_KIND.VOICE])
      )
    )
    .orderBy(desc(mediaAssets.createdAt));
  return {
    reels: assets.filter((a) => a.kind === MEDIA_KIND.REEL).map(toDto),
    voiceSamples: assets.filter((a) => a.kind === MEDIA_KIND.VOICE).map(toDto),
  };
}

export async function addUserMedia(
  userId: string,
  kind: 'REEL' | 'VOICE',
  media: ReceivedMedia,
  rawTitle: unknown
) {
  try {
    const title = cleanTitle(rawTitle);
    const [{ value }] = await db
      .select({ value: count() })
      .from(mediaAssets)
      .where(and(eq(mediaAssets.owner, userId), eq(mediaAssets.kind, kind)));
    if (Number(value) >= MAX_PER_KIND) {
      throw new ErrorResponse(
        `You can have at most ${MAX_PER_KIND} ${kind === 'REEL' ? 'reels' : 'voice samples'}`,
        409
      );
    }
    const [row] = await db
      .insert(mediaAssets)
      .values({ ...mediaColumns(media, title), owner: userId, kind })
      .returning();
    return toDto(row);
  } catch (error) {
    await destroyQuietly(media.publicId);
    throw error;
  }
}

export async function deleteMedia(id: string, actor: Actor) {
  assertId(id, 'media id');
  const [asset] = await db.select().from(mediaAssets).where(eq(mediaAssets._id, id)).limit(1);
  if (!asset) throw new ErrorResponse('Media not found', 404);
  if (asset.owner !== String(actor._id) && actor.role !== ROLE.ADMIN) {
    throw new ErrorResponse('Not authorized to perform this action', 403);
  }
  await db.delete(mediaAssets).where(eq(mediaAssets._id, asset._id));
  await destroyQuietly(asset.publicId);
}

async function loadApplication(applicationId: string) {
  assertId(applicationId, 'application id');
  const [application] = await db
    .select({
      _id: applications._id,
      applicantId: applications.applicantId,
      auditionPostId: applications.auditionPostId,
    })
    .from(applications)
    .where(eq(applications._id, applicationId))
    .limit(1);
  if (!application) throw new ErrorResponse('Application not found', 404);
  return application;
}

function selfTapeOf(applicationId: string) {
  return and(eq(mediaAssets.application, applicationId), eq(mediaAssets.kind, MEDIA_KIND.SELF_TAPE));
}

export async function assertCanUploadSelfTape(applicationId: string, actor: Actor) {
  const application = await loadApplication(applicationId);
  if (application.applicantId !== String(actor._id)) {
    throw new ErrorResponse('Only the applicant can upload a self-tape', 403);
  }
}

export async function getSelfTape(applicationId: string, actor: Actor) {
  const application = await loadApplication(applicationId);
  const isApplicant = application.applicantId === String(actor._id);
  let allowed = isApplicant || actor.role === ROLE.ADMIN;
  if (!allowed) {
    const [post] = await db
      .select({ author: auditionPosts.author })
      .from(auditionPosts)
      .where(eq(auditionPosts._id, application.auditionPostId))
      .limit(1);
    allowed = post?.author === String(actor._id);
  }
  if (!allowed) throw new ErrorResponse('Not authorized to view this self-tape', 403);
  const [tape] = await db.select().from(mediaAssets).where(selfTapeOf(application._id)).limit(1);
  if (!tape) throw new ErrorResponse('Self-tape not found', 404);
  return toDto(tape);
}

export async function getSelfTapeApplicationIds(auditionPostId: string, actor: Actor) {
  assertId(auditionPostId, 'audition post id');
  const [post] = await db
    .select({ _id: auditionPosts._id, author: auditionPosts.author })
    .from(auditionPosts)
    .where(eq(auditionPosts._id, auditionPostId))
    .limit(1);
  if (!post) throw new ErrorResponse('Audition post not found', 404);
  if (post.author !== String(actor._id) && actor.role !== ROLE.ADMIN) {
    throw new ErrorResponse('Not authorized to view these self-tapes', 403);
  }
  const tapes = await db
    .select({ application: mediaAssets.application })
    .from(mediaAssets)
    .innerJoin(applications, eq(applications._id, mediaAssets.application))
    .where(
      and(eq(mediaAssets.kind, MEDIA_KIND.SELF_TAPE), eq(applications.auditionPostId, post._id))
    );
  return { applicationIds: tapes.map((tape) => tape.application!) };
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
    const [existing] = await db
      .select({ _id: mediaAssets._id, publicId: mediaAssets.publicId })
      .from(mediaAssets)
      .where(selfTapeOf(applicationId))
      .limit(1);
    if (existing) {
      const [updated] = await db
        .update(mediaAssets)
        .set(mediaColumns(media, title))
        .where(eq(mediaAssets._id, existing._id))
        .returning();
      await destroyQuietly(existing.publicId);
      return toDto(updated);
    }
    const [row] = await db
      .insert(mediaAssets)
      .values({
        ...mediaColumns(media, title),
        owner: String(actor._id),
        kind: MEDIA_KIND.SELF_TAPE,
        application: applicationId,
      })
      .returning();
    return toDto(row);
  } catch (error) {
    await destroyQuietly(media.publicId);
    if (isUniqueViolation(error)) {
      throw new ErrorResponse('A record with these details already exists', 409);
    }
    throw error;
  }
}

export async function deleteSelfTape(applicationId: string, actor: Actor) {
  const application = await loadApplication(applicationId);
  if (application.applicantId !== String(actor._id) && actor.role !== ROLE.ADMIN) {
    throw new ErrorResponse('Not authorized to perform this action', 403);
  }
  const [tape] = await db
    .delete(mediaAssets)
    .where(selfTapeOf(application._id))
    .returning({ publicId: mediaAssets.publicId });
  if (!tape) throw new ErrorResponse('Self-tape not found', 404);
  await destroyQuietly(tape.publicId);
}
