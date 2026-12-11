import { and, asc, eq, inArray, or, sql, type SQL } from 'drizzle-orm';
import { ROLE, STATUS } from '../constants/enums.constants.js';
import { db } from '../db/index.js';
import {
  applications,
  applicationStatusHistory,
  auditionPosts,
  type ApplicationRow,
  type AuditionPostRow,
  type UserRow,
} from '../db/schema.js';
import { auditionPostJson, isId, userJson } from '../db/shape.js';
import { ErrorResponse } from '../utils/errorResponse.js';

type ApplicationStatus = ApplicationRow['applicationStatus'];
type HistoryRow = typeof applicationStatusHistory.$inferSelect & { changedByUser?: UserRow | null };
type PopulatedUser = { _id: string } & Record<string, unknown>;
type ApplicationFilter ={ _id?: unknown; auditionPostId?: unknown; applicantId?: unknown };

const ACTIVE_STAGES: string[] = [STATUS.APPLIED, STATUS.SHORTLISTED, STATUS.CALLBACK, STATUS.OFFERED];
const CHANGED_BY_FIELDS = ['fullName', 'role'];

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

function historyJson({ applicationId, changedByUser, note, ...entry }: HistoryRow, populate: boolean) {
  return {
    ...entry,
    changedBy: populate ? userJson(changedByUser, CHANGED_BY_FIELDS) : entry.changedBy,
    ...(note != null ? { note } : {}),
  };
}

function applicationJson(row: ApplicationRow, history: HistoryRow[]) {
  return {
    ...row,
    statusHistory: history.map((entry) => historyJson(entry, 'changedByUser' in entry)),
  };
}

function populatedUser(row: UserRow | null | undefined, fields?: string[]) {
  return userJson(row, fields) as PopulatedUser | null;
}

function postWithAuthor(post: (AuditionPostRow & { authorUser: UserRow | null }) | null) {
  if (!post) return null;
  const { authorUser, ...row } = post;
  return { ...auditionPostJson(row), author: populatedUser(authorUser) };
}

function findApplications(where: SQL | undefined) {
  return db.query.applications.findMany({
    where,
    orderBy: [asc(applications.createdAt)],
    with: {
      auditionPost: { with: { authorUser: true } },
      applicant: true,
      history: {
        orderBy: [asc(applicationStatusHistory.changedAt)],
        with: { changedByUser: true },
      },
    },
  });
}

async function createApplication(
  body: { auditionPostId: string; applicationLetter: string },
  applicantId: string
) {
  return db.transaction(async (tx) => {
    const [row] = await tx
      .insert(applications)
      .values({
        auditionPostId: body.auditionPostId,
        applicationLetter: body.applicationLetter,
        applicantId,
        applicationStatus: STATUS.APPLIED,
      })
      .returning();
    const history = await tx
      .insert(applicationStatusHistory)
      .values({ applicationId: row._id, status: STATUS.APPLIED, changedBy: applicantId })
      .returning();
    await tx
      .update(auditionPosts)
      .set({ applicationCount: sql`${auditionPosts.applicationCount} + 1` })
      .where(eq(auditionPosts._id, body.auditionPostId));
    return applicationJson(row, history);
  });
}

async function getApplications(user) {
  const where =
    user.role === ROLE.ADMIN
      ? undefined
      : or(
          eq(applications.applicantId, user._id),
          inArray(
            applications.auditionPostId,
            db.select({ _id: auditionPosts._id }).from(auditionPosts).where(eq(auditionPosts.author, user._id))
          )
        );
  const rows = await findApplications(where);
  return rows.map(({ auditionPost, applicant, history, ...row }) => ({
    ...applicationJson(row, history),
    auditionPostId: postWithAuthor(auditionPost),
    applicantId: populatedUser(applicant, ['fullName', 'email', 'role', 'talent']),
  }));
}

async function getAuditionPostApplications(auditionPostId: string, status?: string) {
  if (!isId(auditionPostId)) return [];
  const rows = await findApplications(
    and(
      eq(applications.auditionPostId, auditionPostId),
      status ? eq(applications.applicationStatus, status as ApplicationStatus) : undefined
    )
  );
  return rows.map(({ auditionPost, applicant, history, ...row }) => ({
    ...applicationJson(row, history),
    auditionPostId: auditionPost && {
      _id: auditionPost._id,
      author: populatedUser(auditionPost.authorUser, ['fullName', 'email', 'talent', 'username']),
    },
    applicantId: populatedUser(applicant, [
      'fullName',
      'email',
      'role',
      'talent',
      'username',
      'avatar',
      'verification',
    ]),
  }));
}

async function getApplication(filter: ApplicationFilter) {
  const conditions: SQL[] = [];
  for (const key of ['_id', 'auditionPostId', 'applicantId'] as const) {
    if (filter[key] === undefined) continue;
    const value = String(filter[key]);
    if (!isId(value)) return null;
    conditions.push(eq(applications[key], value));
  }
  if (conditions.length === 0) return null;
  const row = await db.query.applications.findFirst({
    where: and(...conditions),
    with: {
      applicant: true,
      history: {
        orderBy: [asc(applicationStatusHistory.changedAt)],
        with: { changedByUser: true },
      },
    },
  });
  if (!row) return null;
  const { applicant, history, ...application } = row;
  return {
    ...applicationJson(application, history),
    applicantId: populatedUser(applicant, ['fullName', 'email', 'talent', 'role', 'avatar', 'verification']),
  };
}

async function updateApplication(
  id: string,
  body: { applicationLetter?: string; applicationStatus?: string },
  changedBy: string,
  currentStatus: string,
  note?: string
) {
  const nextStatus = body.applicationStatus as ApplicationStatus | undefined;
  const statusChanges = nextStatus !== undefined && nextStatus !== currentStatus;
  const values = {
    ...(body.applicationLetter !== undefined ? { applicationLetter: body.applicationLetter } : {}),
    ...(nextStatus !== undefined ? { applicationStatus: nextStatus } : {}),
  };
  if (!isId(id)) throw new ErrorResponse('Application status changed before this update', 409);

  return db.transaction(async (tx) => {
    const updated = await tx
      .update(applications)
      .set(values)
      .where(
        and(
          eq(applications._id, id),
          statusChanges ? eq(applications.applicationStatus, currentStatus as ApplicationStatus) : undefined
        )
      )
      .returning({ _id: applications._id });
    if (updated.length === 0) {
      throw new ErrorResponse('Application status changed before this update', 409);
    }
    if (statusChanges) {
      await tx
        .insert(applicationStatusHistory)
        .values({ applicationId: id, status: nextStatus, changedBy, note: note ?? null });
    }
    return { acknowledged: true, modifiedCount: 1, upsertedId: null, upsertedCount: 0, matchedCount: 1 };
  });
}

async function deleteApplication(id: unknown) {
  if (!isId(id)) return null;
  return db.transaction(async (tx) => {
    const history = await tx
      .select()
      .from(applicationStatusHistory)
      .where(eq(applicationStatusHistory.applicationId, id))
      .orderBy(asc(applicationStatusHistory.changedAt));
    const [deleted] = await tx.delete(applications).where(eq(applications._id, id)).returning();
    if (!deleted) return null;
    await tx
      .update(auditionPosts)
      .set({ applicationCount: sql`${auditionPosts.applicationCount} - 1` })
      .where(eq(auditionPosts._id, deleted.auditionPostId));
    return applicationJson(deleted, history);
  });
}

async function deleteApplications() {
  const result = await db.delete(applications);
  return { acknowledged: true, deletedCount: result.rowCount ?? 0 };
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
