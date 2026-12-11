import { and, desc, eq } from 'drizzle-orm';
import { db } from '../db/index.js';
import { reports, users } from '../db/schema.js';
import { isId, userJson } from '../db/shape.js';
import { ErrorResponse } from '../utils/errorResponse.js';
import { getUser } from './user/user.services.js';
import { ROLE } from '../constants/enums.constants.js';

const REPORTER_FIELDS = ['fullName', 'email', 'phoneNumber', 'role', 'talent'] as const;
const REPORTED_FIELDS = [...REPORTER_FIELDS, 'isActive'] as const;
const REVIEWER_FIELDS = ['fullName', 'role'] as const;

export async function reportUser(body, reporterId) {
  const reason = typeof body.reason === 'string' ? body.reason.trim() : '';
  if (!body.reportedUser || reason.length < 10 || reason.length > 1000) {
    throw new ErrorResponse('Choose a user and provide a reason between 10 and 1000 characters', 400);
  }
  if (String(body.reportedUser) === String(reporterId)) {
    throw new ErrorResponse('You cannot report your own account', 400);
  }
  const user = await getUser({ _id: body.reportedUser });
  if (!user)
    throw new ErrorResponse('The user you tried to report does not exist', 404);

  const [alreadyReported] = await db
    .select({ _id: reports._id })
    .from(reports)
    .where(and(eq(reports.reporter, reporterId), eq(reports.reportedUser, user._id)))
    .limit(1);
  if (alreadyReported)
    throw new ErrorResponse("You've already reported this user.", 409);
  const [report] = await db
    .insert(reports)
    .values({ reportedUser: user._id, reason, reporter: reporterId })
    .returning();
  return report;
}

export async function getReports() {
  const rows = await db.query.reports.findMany({
    orderBy: desc(reports.createdAt),
    with: { reporterUser: true, reported: true, reviewer: true },
  });
  return rows.map(({ reporterUser, reported, reviewer, ...report }) => ({
    ...report,
    reporter: userJson(reporterUser, REPORTER_FIELDS),
    reportedUser: userJson(reported, REPORTED_FIELDS),
    reviewedBy: userJson(reviewer, REVIEWER_FIELDS),
  }));
}

export async function getReportById(id) {
  if (!isId(id)) return null;
  const [report] = await db.select().from(reports).where(eq(reports._id, id)).limit(1);
  return report ?? null;
}

export async function deleteReport(id) {
  if (!isId(id)) return null;
  const [report] = await db.delete(reports).where(eq(reports._id, id)).returning();
  return report ?? null;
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

  const report = await getReportById(id);
  if (!report) throw new ErrorResponse('Report not found', 404);
  if (report.decision !== 'pending') {
    throw new ErrorResponse('This report has already been reviewed', 409);
  }

  return db.transaction(async (tx) => {
    let reportedUserId: string | undefined;
    if (action === 'deactivate') {
      const [reportedUser] = await tx
        .select({ _id: users._id, role: users.role })
        .from(users)
        .where(eq(users._id, report.reportedUser))
        .limit(1);
      if (!reportedUser) throw new ErrorResponse('Reported user not found', 404);
      if (reportedUser.role === ROLE.ADMIN) {
        throw new ErrorResponse('Admin accounts cannot be deactivated through a report', 400);
      }
      reportedUserId = reportedUser._id;
    }

    const reviewedAt = new Date();
    const [reviewedReport] = await tx
      .update(reports)
      .set({ decision, action, adminNote, reviewedBy: adminId, reviewedAt })
      .where(and(eq(reports._id, report._id), eq(reports.decision, 'pending')))
      .returning();
    if (!reviewedReport) {
      throw new ErrorResponse('This report has already been reviewed', 409);
    }

    if (reportedUserId) {
      await tx
        .update(users)
        .set({ isActive: false, deactivatedAt: reviewedAt })
        .where(eq(users._id, reportedUserId));
    }
    return reviewedReport;
  });
}
