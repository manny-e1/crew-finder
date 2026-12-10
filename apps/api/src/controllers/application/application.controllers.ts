import type {
  CreateApplicationRequest,
  UpdateApplicationRequest,
} from '@crew-finder/contracts';
import type { Request, Response } from 'express';
import {
  createApplication,
  deleteApplication,
  deleteApplications,
  getApplication,
  getApplications,
  getAuditionPostApplications,
  updateApplication,
} from '../../services/application.services.js';
import { ErrorResponse } from '../../utils/errorResponse.js';
import { validationResult } from 'express-validator';
import { ROLE, STATUS } from '../../constants/enums.constants.js';
import { getAuditionPost } from '../../services/auditionpost.services.js';

async function canManageApplication(application, user) {
  if (user.role === ROLE.ADMIN) return true;
  if (
    application.applicantId?._id?.toString() === user._id.toString()
  ) return true;
  const auditionPost = await getAuditionPost(application.auditionPostId);
  return auditionPost?.author?._id.toString() === user._id.toString();
}

function canChangeStatus(currentStatus, nextStatus) {
  if (currentStatus === nextStatus) return true;
  if (currentStatus === STATUS.PENDING) {
    return [STATUS.APPROVED, STATUS.REJECTED].includes(nextStatus);
  }
  return nextStatus === STATUS.PENDING;
}

async function httpCreateApplication(
  req: Request<Record<string, string>, unknown, CreateApplicationRequest>,
  res: Response
) {
  let errorMessages = {};
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    errors.array().forEach((error) => {
      errorMessages[error.type === 'field' ? error.path : 'request'] = error.msg;
    });
    throw new ErrorResponse(JSON.stringify(errorMessages), 400);
  }

  const auditionPost = await getAuditionPost(req.body.auditionPostId);
  if (!auditionPost || !auditionPost.isAcceptingApplication) {
    throw new ErrorResponse('This audition is not accepting applications', 400);
  }

  const alreadyApplied = await getApplication({
    auditionPostId: req.body.auditionPostId,
    applicantId: req.user._id,
  });
  if (alreadyApplied) throw new ErrorResponse('you have already applied', 400);

  return res.status(201).json(
    await createApplication(
      {
        auditionPostId: req.body.auditionPostId,
        applicationLetter: req.body.applicationLetter,
      },
      req.user._id
    )
  );
}

async function httpGetApplications(req, res) {
  return res.status(200).json(await getApplications(req.user));
}

async function httpGetAuditionPostApplications(req, res) {
  const auditionPost = await getAuditionPost(req.params.auditionPostId);
  if (!auditionPost) throw new ErrorResponse('Audition does not exist', 404);
  if (
    req.user.role !== ROLE.ADMIN &&
    auditionPost.author._id.toString() !== req.user._id.toString()
  ) {
    throw new ErrorResponse("You're not authorized to view these applications", 403);
  }
  return res
    .status(200)
    .json(await getAuditionPostApplications(req.params.auditionPostId));
}

async function httpGetApplication(req, res) {
  const application = await getApplication({ _id: req.params.id });
  if (!application) {
    throw new ErrorResponse('Application does not exist', 404);
  }
  if (!(await canManageApplication(application, req.user))) {
    throw new ErrorResponse("You're not authorized to view this application", 403);
  }
  return res.status(200).json(application);
}

async function httpUpdateApplication(
  req: Request<Record<string, string>, unknown, UpdateApplicationRequest>,
  res: Response
) {
  const application = await getApplication({ _id: req.params.id });
  if (!application) {
    throw new ErrorResponse('Application does not exist', 404);
  }
  const auditionPost = await getAuditionPost(application.auditionPostId);
  const isAdmin = req.user.role === ROLE.ADMIN;
  const isApplicant = application.applicantId?._id?.toString() === req.user._id.toString();
  const isPostOwner = auditionPost?.author?._id.toString() === req.user._id.toString();
  if (!isAdmin && !isApplicant && !isPostOwner) {
    throw new ErrorResponse("You're not authorized to update this application", 403);
  }
  const allowedFields = isAdmin || isPostOwner ? ['applicationLetter', 'applicationStatus'] : ['applicationLetter'];
  const updates = Object.fromEntries(
    Object.entries(req.body).filter(([key]) => allowedFields.includes(key))
  );
  if (Object.keys(updates).length === 0) {
    throw new ErrorResponse('No editable application fields were provided', 400);
  }
  if (
    updates.applicationStatus &&
    !canChangeStatus(application.applicationStatus, updates.applicationStatus)
  ) {
    throw new ErrorResponse('Reopen a decided application before changing its decision', 409);
  }
  return res
    .status(200)
    .json(
      await updateApplication(
        application.id,
        updates,
        req.user._id,
        application.applicationStatus
      )
    );
}

async function httpDeleteApplication(req, res) {
  const application = await getApplication({ _id: req.params.id });
  if (!application) {
    throw new ErrorResponse('Application does not exist', 404);
  }
  if (!(await canManageApplication(application, req.user))) {
    throw new ErrorResponse("You're not authorized to delete this application", 403);
  }
  if (
    application.applicantId?._id?.toString() === req.user._id.toString() &&
    application.applicationStatus !== STATUS.PENDING
  ) {
    throw new ErrorResponse('Only pending applications can be withdrawn', 409);
  }
  return res.status(200).json(await deleteApplication(req.params.id));
}

async function httpDeleteApplications(req, res) {
  const applicationsExist = await getApplications(req.user);
  if (applicationsExist.length === 0) {
    throw new ErrorResponse('There is no application', 404);
  }
  return res.status(200).json(await deleteApplications());
}

export {
  httpCreateApplication,
  httpUpdateApplication,
  httpGetApplications,
  httpGetAuditionPostApplications,
  httpGetApplication,
  httpDeleteApplication,
  httpDeleteApplications,
};
