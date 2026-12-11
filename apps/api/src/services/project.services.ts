import type {
  ProjectDetailDto,
  ProjectDto,
  ProjectPostSummaryDto,
  ProjectRosterDto,
  ProjectSummaryDto,
  RosterMemberDto,
} from '@crew-finder/contracts';
import { and, asc, count, desc, eq, inArray, max } from 'drizzle-orm';
import { ROLE, STATUS, TALENT } from '../constants/enums.constants.js';
import { DEPARTMENT } from '../constants/project.constants.js';
import { db } from '../db/index.js';
import {
  applications,
  applicationStatusHistory,
  auditionPosts,
  projectMembers,
  projects,
  users,
  type ProjectRow,
} from '../db/schema.js';
import { isId } from '../db/shape.js';
import { ErrorResponse } from '../utils/errorResponse.js';

const ROSTER_USER_COLUMNS = {
  _id: users._id,
  fullName: users.fullName,
  avatar: users.avatar,
  talent: users.talent,
  verification: users.verification,
};

const POST_SUMMARY_COLUMNS = {
  _id: auditionPosts._id,
  title: auditionPosts.title,
  talents: auditionPosts.talents,
  isAcceptingApplication: auditionPosts.isAcceptingApplication,
  project: auditionPosts.project,
};

type PostSummaryRow = {
  _id: string;
  title: string;
  talents: string[];
  isAcceptingApplication: boolean;
  project: string | null;
};

type RosterUserRow = {
  _id: string | null;
  fullName: string | null;
  avatar: string | null;
  talent: string | null;
  verification: string | null;
};

async function getProjectOrThrow(id: string) {
  if (!isId(id)) throw new ErrorResponse('Project not found', 404);
  const [project] = await db.select().from(projects).where(eq(projects._id, id)).limit(1);
  if (!project) throw new ErrorResponse('Project not found', 404);
  return project;
}

function isOwner(project: ProjectRow, user) {
  return project.owner === String(user._id);
}

function assertOwnerOrAdmin(project: ProjectRow, user) {
  if (user.role !== ROLE.ADMIN && !isOwner(project, user)) {
    throw new ErrorResponse('Not authorized to perform this action', 403);
  }
}

function assertOwner(project: ProjectRow, user) {
  if (!isOwner(project, user)) {
    throw new ErrorResponse('Not authorized to perform this action', 403);
  }
}

async function statusCountsByPost(postIds: string[]) {
  const counts = new Map<string, Record<string, number>>();
  if (postIds.length === 0) return counts;
  const rows = await db
    .select({
      post: applications.auditionPostId,
      status: applications.applicationStatus,
      count: count(),
    })
    .from(applications)
    .where(inArray(applications.auditionPostId, postIds))
    .groupBy(applications.auditionPostId, applications.applicationStatus);
  for (const row of rows) {
    counts.set(row.post, { ...counts.get(row.post), [row.status]: Number(row.count) });
  }
  return counts;
}

function toPostSummary(
  post: PostSummaryRow,
  counts: Map<string, Record<string, number>>
): ProjectPostSummaryDto {
  const statusCounts = counts.get(post._id) ?? {};
  return {
    _id: post._id,
    title: post.title,
    talents: post.talents as ProjectPostSummaryDto['talents'],
    isAcceptingApplication: post.isAcceptingApplication,
    applicationCount: Object.values(statusCounts).reduce((sum, n) => sum + n, 0),
    statusCounts,
  };
}

function projectPosts(projectIds: string[]) {
  return db
    .select(POST_SUMMARY_COLUMNS)
    .from(auditionPosts)
    .where(inArray(auditionPosts.project, projectIds))
    .orderBy(asc(auditionPosts.createdAt));
}

async function postSummaries(projectIds: string[]) {
  const byProject = new Map<string, ProjectPostSummaryDto[]>();
  if (projectIds.length === 0) return byProject;
  const posts = await projectPosts(projectIds);
  const counts = await statusCountsByPost(posts.map((post) => post._id));
  for (const post of posts) {
    const key = post.project!;
    byProject.set(key, [...(byProject.get(key) ?? []), toPostSummary(post, counts)]);
  }
  return byProject;
}

function toProjectDto(project: ProjectRow, posts: ProjectPostSummaryDto[]): ProjectDto {
  return {
    _id: project._id,
    owner: project.owner,
    title: project.title,
    description: project.description ?? undefined,
    type: project.type,
    status: project.status,
    region: project.region ?? undefined,
    startDate: project.startDate?.toISOString(),
    postCount: posts.length,
    bookedCount: posts.reduce((sum, post) => sum + (post.statusCounts[STATUS.BOOKED] ?? 0), 0),
    createdAt: project.createdAt.toISOString(),
  };
}

async function getProjectDetail(project: ProjectRow): Promise<ProjectDetailDto> {
  const posts = (await postSummaries([project._id])).get(project._id) ?? [];
  return { ...toProjectDto(project, posts), posts };
}

function toDate(value: unknown) {
  return value === undefined || value === null ? value : new Date(value as string);
}

async function createProject(body, ownerId: string) {
  const [project] = await db
    .insert(projects)
    .values({
      title: body.title,
      description: body.description,
      type: body.type,
      region: body.region,
      startDate: toDate(body.startDate) as Date | undefined,
      owner: ownerId,
    })
    .returning();
  return toProjectDto(project, []);
}

async function listProjects(user): Promise<ProjectDto[]> {
  const rows = await db
    .select()
    .from(projects)
    .where(user.role === ROLE.ADMIN ? undefined : eq(projects.owner, String(user._id)))
    .orderBy(desc(projects.createdAt));
  const byProject = await postSummaries(rows.map((project) => project._id));
  return rows.map((project) => toProjectDto(project, byProject.get(project._id) ?? []));
}

async function getProjectSummary(id: string): Promise<ProjectSummaryDto> {
  if (!isId(id)) throw new ErrorResponse('Project not found', 404);
  const [project] = await db
    .select({ _id: projects._id, title: projects.title, type: projects.type })
    .from(projects)
    .where(eq(projects._id, id))
    .limit(1);
  if (!project) throw new ErrorResponse('Project not found', 404);
  return project;
}

async function updateProject(project: ProjectRow, body) {
  const changes: Partial<typeof projects.$inferInsert> = {};
  for (const field of ['title', 'description', 'type', 'status', 'region'] as const) {
    if (body[field] !== undefined) changes[field] = body[field];
  }
  if (body.startDate !== undefined) changes.startDate = toDate(body.startDate) as Date | null;
  if (Object.keys(changes).length === 0) return getProjectDetail(project);
  const [updated] = await db
    .update(projects)
    .set(changes)
    .where(eq(projects._id, project._id))
    .returning();
  return getProjectDetail(updated ?? project);
}

async function deleteProject(project: ProjectRow) {
  await db.transaction(async (tx) => {
    await tx
      .update(auditionPosts)
      .set({ project: null })
      .where(eq(auditionPosts.project, project._id));
    await tx.delete(projects).where(eq(projects._id, project._id));
  });
}

async function attachPost(project: ProjectRow, postId: string, user) {
  if (!isId(postId)) throw new ErrorResponse('Audition does not exist', 404);
  const [post] = await db
    .select({ author: auditionPosts.author })
    .from(auditionPosts)
    .where(eq(auditionPosts._id, postId))
    .limit(1);
  if (!post) throw new ErrorResponse('Audition does not exist', 404);
  if (post.author !== String(user._id)) {
    throw new ErrorResponse('Not authorized to perform this action', 403);
  }
  await db.update(auditionPosts).set({ project: project._id }).where(eq(auditionPosts._id, postId));
  return getProjectDetail(project);
}

async function detachPost(project: ProjectRow, postId: string) {
  if (!isId(postId)) throw new ErrorResponse('Audition does not exist', 404);
  const detached = await db
    .update(auditionPosts)
    .set({ project: null })
    .where(and(eq(auditionPosts._id, postId), eq(auditionPosts.project, project._id)))
    .returning({ _id: auditionPosts._id });
  if (detached.length === 0) throw new ErrorResponse('Audition is not part of this project', 404);
  return getProjectDetail(project);
}

function toRosterUser(user: RosterUserRow) {
  return {
    _id: user._id!,
    fullName: user.fullName!,
    avatar: user.avatar ?? undefined,
    talent: (user.talent ?? undefined) as any,
    verification: (user.verification ?? undefined) as any,
  };
}

async function bookedAtByApplication(applicationIds: string[]) {
  if (applicationIds.length === 0) return new Map<string, Date>();
  const rows = await db
    .select({ id: applicationStatusHistory.applicationId, at: max(applicationStatusHistory.changedAt) })
    .from(applicationStatusHistory)
    .where(
      and(
        inArray(applicationStatusHistory.applicationId, applicationIds),
        eq(applicationStatusHistory.status, STATUS.BOOKED)
      )
    )
    .groupBy(applicationStatusHistory.applicationId);
  return new Map(rows.filter((row) => row.at).map((row) => [row.id, row.at as Date]));
}

async function bookedApplications(postIds: string[]) {
  if (postIds.length === 0) return [];
  return db
    .select({
      _id: applications._id,
      auditionPostId: applications.auditionPostId,
      updatedAt: applications.updatedAt,
      user: ROSTER_USER_COLUMNS,
    })
    .from(applications)
    .leftJoin(users, eq(users._id, applications.applicantId))
    .where(
      and(
        inArray(applications.auditionPostId, postIds),
        eq(applications.applicationStatus, STATUS.BOOKED)
      )
    );
}

// Roster is derived: booked applications on the project's posts, plus manual members.
async function getRoster(project: ProjectRow): Promise<ProjectRosterDto> {
  const posts = await projectPosts([project._id]);
  const postIds = posts.map((post) => post._id);
  const [counts, booked, manual] = await Promise.all([
    statusCountsByPost(postIds),
    bookedApplications(postIds),
    db
      .select({
        _id: projectMembers._id,
        name: projectMembers.name,
        roleTitle: projectMembers.roleTitle,
        department: projectMembers.department,
        user: ROSTER_USER_COLUMNS,
      })
      .from(projectMembers)
      .leftJoin(users, eq(users._id, projectMembers.user))
      .where(eq(projectMembers.projectId, project._id))
      .orderBy(asc(projectMembers.createdAt)),
  ]);
  const bookedAt = await bookedAtByApplication(booked.map((application) => application._id));
  const postById = new Map(posts.map((post) => [post._id, post]));

  const bookedMembers: RosterMemberDto[] = booked.map((application) => {
    const post = postById.get(application.auditionPostId)!;
    const applicant = application.user?._id ? application.user : null;
    return {
      _id: application._id,
      source: 'booked',
      department: post.talents.includes(TALENT.ACTOR) ? DEPARTMENT.CAST : DEPARTMENT.CREW,
      roleTitle: post.title,
      name: applicant?.fullName ?? 'Unknown',
      user: applicant ? toRosterUser(applicant) : undefined,
      auditionPostId: post._id,
      applicationId: application._id,
      bookedAt: (bookedAt.get(application._id) ?? application.updatedAt).toISOString(),
    };
  });
  bookedMembers.sort((a, b) => a.bookedAt!.localeCompare(b.bookedAt!));

  const manualMembers: RosterMemberDto[] = manual.map((member) => ({
    _id: member._id,
    source: 'manual',
    department: member.department,
    roleTitle: member.roleTitle,
    name: member.name,
    user: member.user?._id ? toRosterUser(member.user) : undefined,
  }));

  const members = [...bookedMembers, ...manualMembers];
  const bookedPostIds = new Set(booked.map((application) => application.auditionPostId));
  return {
    cast: members.filter((member) => member.department === DEPARTMENT.CAST),
    crew: members.filter((member) => member.department === DEPARTMENT.CREW),
    openRoles: posts
      .filter((post) => !bookedPostIds.has(post._id))
      .map((post) => toPostSummary(post, counts)),
  };
}

async function addMember(project: ProjectRow, body) {
  let userId: string | undefined;
  if (body.userId !== undefined) {
    const [user] = isId(body.userId)
      ? await db.select({ _id: users._id }).from(users).where(eq(users._id, body.userId)).limit(1)
      : [];
    if (!user) throw new ErrorResponse('User not found', 404);
    userId = user._id;
  }
  await db.insert(projectMembers).values({
    projectId: project._id,
    name: body.name,
    roleTitle: body.roleTitle,
    department: body.department,
    user: userId,
  });
  return getRoster(project);
}

async function removeMember(project: ProjectRow, memberId: string) {
  const removed = isId(memberId)
    ? await db
        .delete(projectMembers)
        .where(and(eq(projectMembers._id, memberId), eq(projectMembers.projectId, project._id)))
        .returning({ _id: projectMembers._id })
    : [];
  if (removed.length === 0) throw new ErrorResponse('Member not found', 404);
  return getRoster(project);
}

export {
  addMember,
  assertOwner,
  assertOwnerOrAdmin,
  attachPost,
  createProject,
  deleteProject,
  detachPost,
  getProjectDetail,
  getProjectOrThrow,
  getProjectSummary,
  getRoster,
  listProjects,
  removeMember,
  updateProject,
};
