import ApplicationModel from '../models/application.mongoose.js';
import AuditionPostModel from '../models/auditionPost.mongoose.js';
import mongoose from 'mongoose';
import { ROLE, STATUS } from '../constants/enums.constants.js';
import { ErrorResponse } from '../utils/errorResponse.js';

const ACTIVE_STAGES: string[] = [STATUS.APPLIED, STATUS.SHORTLISTED, STATUS.CALLBACK, STATUS.OFFERED];

function canTransition(from: string, to: string) {
  if (from === to) return true;
  if (ACTIVE_STAGES.includes(from)) {
    return ACTIVE_STAGES.includes(to) || to === STATUS.REJECTED || (from === STATUS.OFFERED && to === STATUS.BOOKED);
  }
  if (from === STATUS.BOOKED) return to === STATUS.OFFERED;
  if (from === STATUS.REJECTED) return ACTIVE_STAGES.includes(to);
  return false;
}

function isApplicationStatus(value: unknown): value is string {
  return typeof value === 'string' && (Object.values(STATUS) as string[]).includes(value);
}

async function createApplication(body, applicantId) {
  const newApplication = await ApplicationModel.create({
    ...body,
    applicantId,
    applicationStatus: STATUS.APPLIED,
    statusHistory: [{ status: STATUS.APPLIED, changedBy: applicantId }],
  });
  await AuditionPostModel.updateOne(
    { _id: body.auditionPostId },
    { $inc: { applicationCount: 1 } }
  );
  return newApplication;
}

async function getApplications(user) {
  const filter =
    user.role === ROLE.ADMIN
      ? {}
      : {
          $or: [
            { applicantId: user._id },
            {
              auditionPostId: {
                $in: await AuditionPostModel.find({ author: user._id }).distinct('_id'),
              },
            },
          ],
        };
  return ApplicationModel.find(filter)
    .populate({ path: 'auditionPostId', populate: { path: 'author' } })
    .populate('applicantId', 'id fullName email role talent')
    .populate('statusHistory.changedBy', 'id fullName role');
}

async function getAuditionPostApplications(auditionPostId, status?: string) {
  const filter: Record<string, unknown> = { auditionPostId };
  if (status) filter.applicationStatus = status;
  return ApplicationModel.find(filter)
    .populate({
      path: 'auditionPostId',
      select: 'id',
      populate: {
        path: 'author',
        select: 'id fullName email talent username ',
      },
    })
    .populate('applicantId', 'id fullName email role talent username avatar verification')
    .populate('statusHistory.changedBy', 'id fullName role');
}

async function getApplication(filter) {
  return ApplicationModel.findOne(filter).populate(
    'applicantId',
    'id fullName email talent role avatar verification'
  ).populate('statusHistory.changedBy', 'id fullName role');
}

async function updateApplication(id, body, changedBy, currentStatus, note?: string) {
  const update: mongoose.UpdateQuery<unknown> = { $set: body };
  const filter = {
    _id: id,
    ...(body.applicationStatus && body.applicationStatus !== currentStatus
      ? { applicationStatus: currentStatus }
      : {}),
  };

  if (body.applicationStatus && body.applicationStatus !== currentStatus) {
    update.$push = {
      statusHistory: { status: body.applicationStatus, changedBy, ...(note ? { note } : {}) },
    };
  }

  const result = await ApplicationModel.updateOne(filter, update, { runValidators: true });
  if (result.matchedCount === 0) {
    throw new ErrorResponse('Application status changed before this update', 409);
  }
  return result;
}

async function deleteApplication(id) {
  const deleted = await ApplicationModel.findByIdAndDelete(id);
  if (deleted) {
    await AuditionPostModel.updateOne(
      { _id: deleted.auditionPostId },
      { $inc: { applicationCount: -1 } }
    );
  }
  return deleted;
}

async function deleteApplications() {
  return ApplicationModel.deleteMany();
}

export {
  ACTIVE_STAGES,
  canTransition,
  isApplicationStatus,
  createApplication,
  getApplications,
  getAuditionPostApplications,
  getApplication,
  updateApplication,
  deleteApplication,
  deleteApplications,
};
