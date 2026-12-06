import ReportModel from '../models/report.mongoose.js';
import { ErrorResponse } from '../utils/errorResponse.js';
import { getUser } from './user/user.services.js';
import UserModel from '../models/user.mongoose.js';
import { ROLE } from '../constants/enums.constants.js';

export async function reportUser(body, reporterId) {
  const reason = typeof body.reason === 'string' ? body.reason.trim() : '';
  if (!body.reportedUser || reason.length < 10 || reason.length > 1000) {
    throw new ErrorResponse('Choose a user and provide a reason between 10 and 1000 characters', 400);
  }
  if (body.reportedUser.toString() === reporterId.toString()) {
    throw new ErrorResponse('You cannot report your own account', 400);
  }
  const user = await getUser({ _id: body.reportedUser });
  if (!user)
    throw new ErrorResponse('The user you tried to report does not exist', 404);

  const alreadyReported = await ReportModel.findOne({
    $and: [
      {
        reporter: reporterId,
      },
      {
        reportedUser: body.reportedUser,
      },
    ],
  });
  if (alreadyReported)
    throw new ErrorResponse("You've already reported this user.", 409);
  return ReportModel.create({ reportedUser: body.reportedUser, reason, reporter: reporterId });
}

export async function getReports() {
  return ReportModel.find()
    .sort({ createdAt: -1 })
    .populate('reporter', 'id fullName email phoneNumber role talent')
    .populate('reportedUser', 'id fullName email phoneNumber role talent isActive')
    .populate('reviewedBy', 'id fullName role');
}

export async function getReportById(id) {
  return ReportModel.findById(id);
}

export async function deleteReport(id) {
  return ReportModel.findByIdAndDelete(id);
}

export async function reviewReport(id, adminId, body) {
  const decision = body.decision;
  const action = body.action;
  const adminNote = typeof body.adminNote === 'string' ? body.adminNote.trim() : '';
  if (!['dismissed', 'actioned'].includes(decision)) {
    throw new ErrorResponse('Choose whether to dismiss or action this report', 400);
  }
  if ((decision === 'actioned' && action !== 'deactivate') || (decision === 'dismissed' && action !== 'none')) {
    throw new ErrorResponse('Choose an action that matches the report decision', 400);
  }
  if (adminNote.length < 5 || adminNote.length > 1000) {
    throw new ErrorResponse('Add a review note between 5 and 1000 characters', 400);
  }

  const report = await ReportModel.findById(id);
  if (!report) throw new ErrorResponse('Report not found', 404);
  if (report.decision && report.decision !== 'pending') {
    throw new ErrorResponse('This report has already been reviewed', 409);
  }

  let reportedUser;
  if (action === 'deactivate') {
    reportedUser = await UserModel.findById(report.reportedUser);
    if (!reportedUser) throw new ErrorResponse('Reported user not found', 404);
    if (reportedUser.role === ROLE.ADMIN) {
      throw new ErrorResponse('Admin accounts cannot be deactivated through a report', 400);
    }
  }

  const reviewedAt = new Date();
  const reviewedReport = await ReportModel.findOneAndUpdate(
    {
      _id: id,
      $or: [{ decision: 'pending' }, { decision: { $exists: false } }],
    },
    {
      $set: {
        decision,
        action,
        adminNote,
        reviewedBy: adminId,
        reviewedAt,
      },
    },
    { new: true }
  );
  if (!reviewedReport) {
    throw new ErrorResponse('This report has already been reviewed', 409);
  }

  if (reportedUser) {
    reportedUser.isActive = false;
    reportedUser.deactivatedAt = reviewedAt;
    await reportedUser.save();
  }
  return reviewedReport;
}
