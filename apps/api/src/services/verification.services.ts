import { VERIFICATION } from '../constants/enums.constants.js';
import UserModel from '../models/user.mongoose.js';
import VerificationRequestModel from '../models/verificationRequest.mongoose.js';
import { ErrorResponse } from '../utils/errorResponse.js';

const statuses = ['pending', 'approved', 'rejected'];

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
  const user = await UserModel.findById(userId);
  if (!user) throw new ErrorResponse('User not found', 404);
  if (user.verification) throw new ErrorResponse('You already have a badge', 409);
  try {
    return await VerificationRequestModel.create({ user: userId, note, links });
  } catch (error) {
    if ((error as { code?: number }).code === 11000) {
      throw new ErrorResponse('You already have a pending request', 409);
    }
    throw error;
  }
}

export async function getMyVerificationRequest(userId) {
  return VerificationRequestModel.findOne({ user: userId }).sort({ createdAt: -1 });
}

export async function getVerificationRequests(status?: unknown) {
  if (status !== undefined && (typeof status !== 'string' || !statuses.includes(status))) {
    throw new ErrorResponse('Invalid status filter', 400);
  }
  return VerificationRequestModel.find((status ? { status } : {}) as Record<string, unknown>)
    .sort({ createdAt: -1 })
    .populate('user', 'fullName role talent verification');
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
  const request = await VerificationRequestModel.findById(id);
  if (!request) throw new ErrorResponse('Request not found', 404);

  const update: Record<string, unknown> = {
    status: decision,
    adminNote,
    reviewedBy: adminId,
    reviewedAt: new Date(),
  };
  if (decision === 'approved') update.badge = badge;
  const reviewed = await VerificationRequestModel.findOneAndUpdate(
    { _id: id, status: 'pending' },
    { $set: update },
    { returnDocument: 'after' }
  );
  if (!reviewed) throw new ErrorResponse('This request has already been reviewed', 409);

  if (decision === 'approved') {
    await UserModel.updateOne({ _id: request.user }, { $set: { verification: badge } });
  }
  return reviewed;
}

export async function revokeBadge(userId) {
  const result = await UserModel.updateOne({ _id: userId }, { $unset: { verification: 1 } });
  if (!result.matchedCount) throw new ErrorResponse('User not found', 404);
}
