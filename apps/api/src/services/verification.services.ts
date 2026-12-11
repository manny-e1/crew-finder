import { and, desc, eq } from 'drizzle-orm';
import { VERIFICATION } from '../constants/enums.constants.js';
import { db } from '../db/index.js';
import { users, verificationRequests } from '../db/schema.js';
import { isId, isUniqueViolation, userJson } from '../db/shape.js';
import { ErrorResponse } from '../utils/errorResponse.js';
import { getUserRow, updateUserRow } from './user/user.services.js';

const statuses = ['pending', 'approved', 'rejected'] as const;
type RequestStatus = (typeof statuses)[number];

const APPLICANT_FIELDS = ['fullName', 'role', 'talent', 'verification'] as const;

function isHttpUrl(value: unknown) {
  if (typeof value !== 'string') return false;
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

export async function createVerificationRequest(body, userId) {
  const note = typeof body.note === 'string' ? body.note.trim() : '';
  const links = Array.isArray(body.links) ? body.links.map((l) => (typeof l === 'string' ? l.trim() : l)) : [];
  if (note.length < 20 || note.length > 1000) {
    throw new ErrorResponse('Explain who you are in 20 to 1000 characters', 400);
  }
  if (links.length < 1 || links.length > 5 || !links.every(isHttpUrl)) {
    throw new ErrorResponse('Add between 1 and 5 valid http or https links', 400);
  }
  const user = await getUserRow({ _id: userId });
  if (!user) throw new ErrorResponse('User not found', 404);
  if (user.verification) throw new ErrorResponse('You already have a badge', 409);
  try {
    const [request] = await db
      .insert(verificationRequests)
      .values({ user: user._id, note, links })
      .returning();
    return request;
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new ErrorResponse('You already have a pending request', 409);
    }
    throw error;
  }
}

export async function getMyVerificationRequest(userId) {
  const [request] = await db
    .select()
    .from(verificationRequests)
    .where(eq(verificationRequests.user, userId))
    .orderBy(desc(verificationRequests.createdAt))
    .limit(1);
  return request ?? null;
}

export async function getVerificationRequests(status?: unknown) {
  if (status !== undefined && (typeof status !== 'string' || !statuses.includes(status as RequestStatus))) {
    throw new ErrorResponse('Invalid status filter', 400);
  }
  const rows = await db.query.verificationRequests.findMany({
    where: status ? eq(verificationRequests.status, status as RequestStatus) : undefined,
    orderBy: desc(verificationRequests.createdAt),
    with: { userRow: true },
  });
  return rows.map(({ userRow, ...request }) => ({
    ...request,
    user: userJson(userRow, APPLICANT_FIELDS),
  }));
}

export async function reviewVerificationRequest(id, adminId, body) {
  const { decision, badge } = body;
  const adminNote = typeof body.adminNote === 'string' ? body.adminNote.trim() : '';
  if (!['approved', 'rejected'].includes(decision)) {
    throw new ErrorResponse('Choose whether to approve or reject this request', 400);
  }
  if (decision === 'approved' && ![VERIFICATION.VERIFIED, VERIFICATION.FAMOUS].includes(badge)) {
    throw new ErrorResponse('Choose the badge to grant', 400);
  }
  if (adminNote.length < 5 || adminNote.length > 1000) {
    throw new ErrorResponse('Add a review note between 5 and 1000 characters', 400);
  }
  if (!isId(id)) throw new ErrorResponse('Request not found', 404);
  const [request] = await db
    .select({ _id: verificationRequests._id, user: verificationRequests.user })
    .from(verificationRequests)
    .where(eq(verificationRequests._id, id))
    .limit(1);
  if (!request) throw new ErrorResponse('Request not found', 404);

  return db.transaction(async (tx) => {
    const [reviewed] = await tx
      .update(verificationRequests)
      .set({
        status: decision,
        adminNote,
        reviewedBy: adminId,
        reviewedAt: new Date(),
        ...(decision === 'approved' ? { badge } : {}),
      })
      .where(and(eq(verificationRequests._id, request._id), eq(verificationRequests.status, 'pending')))
      .returning();
    if (!reviewed) throw new ErrorResponse('This request has already been reviewed', 409);

    if (decision === 'approved') {
      await tx.update(users).set({ verification: badge }).where(eq(users._id, request.user));
    }
    return reviewed;
  });
}

export async function revokeBadge(userId) {
  const updated = isId(userId) ? await updateUserRow(userId, { verification: null }) : null;
  if (!updated) throw new ErrorResponse('User not found', 404);
}
