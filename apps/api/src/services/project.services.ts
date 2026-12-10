import type {
  ProjectDetailDto,
  ProjectDto,
  ProjectPostSummaryDto,
  ProjectRosterDto,
  ProjectSummaryDto,
  RosterMemberDto,
} from '@crew-finder/contracts';
import mongoose from 'mongoose';
import { ROLE, STATUS, TALENT } from '../constants/enums.constants.js';
import ApplicationModel from '../models/application.mongoose.js';
import AuditionPostModel from '../models/auditionPost.mongoose.js';
import ProjectModel, { DEPARTMENT } from '../models/project.mongoose.js';
import UserModel from '../models/user.mongoose.js';
import { ErrorResponse } from '../utils/errorResponse.js';

const USER_FIELDS = '_id fullName avatar talent verification';

function toObjectId(id: unknown, message = 'Project not found') {
  if (typeof id !== 'string' || !mongoose.isValidObjectId(id)) {
    throw new ErrorResponse(message, 404);
  }
  return new mongoose.Types.ObjectId(id);
}

async function getProjectOrThrow(id: string) {
  const project = await ProjectModel.findById(toObjectId(id));
  if (!project) throw new ErrorResponse('Project not found', 404);
  return project;
}

function isOwner(project, user) {
  return project.owner.toString() === user._id.toString();
}

function assertOwnerOrAdmin(project, user) {
  if (user.role !== ROLE.ADMIN && !isOwner(project, user)) {
    throw new ErrorResponse('Not authorized to perform this action', 403);
  }
}

function assertOwner(project, user) {
  if (!isOwner(project, user)) {
    throw new ErrorResponse('Not authorized to perform this action', 403);
  }
}

async function statusCountsByPost(postIds) {
  const counts = new Map<string, Record<string, number>>();
  if (postIds.length === 0) return counts;
  const rows = await ApplicationModel.aggregate([
    { $match: { auditionPostId: { $in: postIds } } },
    {
      $group: {
        _id: { post: '$auditionPostId', status: '$applicationStatus' },
        count: { $sum: 1 },
      },
    },
  ]);
  for (const row of rows) {
    const key = row._id.post.toString();
    counts.set(key, { ...counts.get(key), [row._id.status]: row.count });
  }
  return counts;
}

function toPostSummary(post, counts: Map<string, Record<string, number>>): ProjectPostSummaryDto {
  const statusCounts = counts.get(post._id.toString()) ?? {};
  return {
    _id: post._id.toString(),
    title: post.title,
    talents: post.talents,
    isAcceptingApplication: post.isAcceptingApplication,
    applicationCount: Object.values(statusCounts).reduce((sum, n) => sum + n, 0),
    statusCounts,
  };
}

async function postSummaries(projectIds) {
  const posts = await AuditionPostModel.find({ project: { $in: projectIds } })
    .sort({ createdAt: 1 })
    .lean();
  const counts = await statusCountsByPost(posts.map((post) => post._id));
  const byProject = new Map<string, ProjectPostSummaryDto[]>();
  for (const post of posts) {
    const key = post.project!.toString();
    byProject.set(key, [...(byProject.get(key) ?? []), toPostSummary(post, counts)]);
  }
  return byProject;
}

function toProjectDto(project, posts: ProjectPostSummaryDto[]): ProjectDto {
  return {
    _id: project._id.toString(),
    owner: project.owner.toString(),
    title: project.title,
    description: project.description,
    type: project.type,
    status: project.status,
    region: project.region,
    startDate: project.startDate?.toISOString(),
    postCount: posts.length,
    bookedCount: posts.reduce((sum, post) => sum + (post.statusCounts[STATUS.BOOKED] ?? 0), 0),
    createdAt: project.createdAt.toISOString(),
  };
}

async function getProjectDetail(project): Promise<ProjectDetailDto> {
  const posts = (await postSummaries([project._id])).get(project._id.toString()) ?? [];
  return { ...toProjectDto(project, posts), posts };
}

async function createProject(body, ownerId) {
  const project = await ProjectModel.create({
    title: body.title,
    description: body.description,
    type: body.type,
    region: body.region,
    startDate: body.startDate,
    owner: ownerId,
  });
  return toProjectDto(project, []);
}

async function listProjects(user): Promise<ProjectDto[]> {
  const filter = user.role === ROLE.ADMIN ? {} : { owner: user._id };
  const projects = await ProjectModel.find(filter).sort({ createdAt: -1 });
  const byProject = await postSummaries(projects.map((project) => project._id));
  return projects.map((project) => toProjectDto(project, byProject.get(project._id.toString()) ?? []));
}

async function getProjectSummary(id: string): Promise<ProjectSummaryDto> {
  const project = await ProjectModel.findById(toObjectId(id), 'title type').lean();
  if (!project) throw new ErrorResponse('Project not found', 404);
  return { _id: project._id.toString(), title: project.title, type: project.type };
}

async function updateProject(project, body) {
  for (const field of ['title', 'description', 'type', 'status', 'region', 'startDate']) {
    if (body[field] !== undefined) project.set(field, body[field]);
  }
  await project.save();
  return getProjectDetail(project);
}

async function deleteProject(project) {
  await AuditionPostModel.updateMany({ project: project._id }, { $unset: { project: '' } });
  await project.deleteOne();
}

async function attachPost(project, postId: string, user) {
  const post = await AuditionPostModel.findById(toObjectId(postId, 'Audition does not exist'));
  if (!post) throw new ErrorResponse('Audition does not exist', 404);
  if (post.author.toString() !== user._id.toString()) {
    throw new ErrorResponse('Not authorized to perform this action', 403);
  }
  post.set('project', project._id);
  await post.save();
  return getProjectDetail(project);
}

async function detachPost(project, postId: string) {
  const post = await AuditionPostModel.findOne({
    _id: toObjectId(postId, 'Audition does not exist'),
    project: project._id,
  });
  if (!post) throw new ErrorResponse('Audition is not part of this project', 404);
  post.set('project', undefined);
  await post.save();
  return getProjectDetail(project);
}

function latestBookedAt(application) {
  const booked = (application.statusHistory ?? []).filter((entry) => entry.status === STATUS.BOOKED);
  const latest = booked[booked.length - 1];
  return (latest?.changedAt ?? application.updatedAt).toISOString();
}

// Roster is derived: booked applications on the project's posts, plus manual members.
async function getRoster(project): Promise<ProjectRosterDto> {
  const posts = await AuditionPostModel.find({ project: project._id }).sort({ createdAt: 1 }).lean();
  const postIds = posts.map((post) => post._id);
  const [counts, applications, manualUsers] = await Promise.all([
    statusCountsByPost(postIds),
    ApplicationModel.find({ auditionPostId: { $in: postIds }, applicationStatus: STATUS.BOOKED })
      .populate('applicantId', USER_FIELDS)
      .lean(),
    UserModel.find({ _id: { $in: project.manualMembers.map((member) => member.user).filter(Boolean) } }, USER_FIELDS).lean(),
  ]);
  const postById = new Map(posts.map((post) => [post._id.toString(), post]));
  const userById = new Map(manualUsers.map((user) => [user._id.toString(), user]));

  const booked: RosterMemberDto[] = applications.map((application) => {
    const post = postById.get(application.auditionPostId.toString())!;
    const applicant = application.applicantId as any;
    return {
      _id: application._id.toString(),
      source: 'booked',
      department: post.talents.includes(TALENT.ACTOR) ? DEPARTMENT.CAST : DEPARTMENT.CREW,
      roleTitle: post.title,
      name: applicant?.fullName ?? 'Unknown',
      user: applicant ? toRosterUser(applicant) : undefined,
      auditionPostId: post._id.toString(),
      applicationId: application._id.toString(),
      bookedAt: latestBookedAt(application),
    };
  });
  booked.sort((a, b) => a.bookedAt!.localeCompare(b.bookedAt!));

  const manual: RosterMemberDto[] = project.manualMembers.map((member) => {
    const user = member.user ? userById.get(member.user.toString()) : undefined;
    return {
      _id: member._id.toString(),
      source: 'manual',
      department: member.department,
      roleTitle: member.roleTitle,
      name: member.name,
      user: user ? toRosterUser(user) : undefined,
    };
  });

  const members = [...booked, ...manual];
  const bookedPostIds = new Set(applications.map((application) => application.auditionPostId.toString()));
  return {
    cast: members.filter((member) => member.department === DEPARTMENT.CAST),
    crew: members.filter((member) => member.department === DEPARTMENT.CREW),
    openRoles: posts
      .filter((post) => !bookedPostIds.has(post._id.toString()))
      .map((post) => toPostSummary(post, counts)),
  };
}

function toRosterUser(user) {
  return {
    _id: user._id.toString(),
    fullName: user.fullName,
    avatar: user.avatar,
    talent: user.talent,
    verification: user.verification,
  };
}

async function addMember(project, body) {
  let userId;
  if (body.userId !== undefined) {
    const user = mongoose.isValidObjectId(body.userId)
      ? await UserModel.findById(body.userId, '_id').lean()
      : null;
    if (!user) throw new ErrorResponse('User not found', 404);
    userId = user._id;
  }
  project.manualMembers.push({
    name: body.name,
    roleTitle: body.roleTitle,
    department: body.department,
    user: userId,
  });
  await project.save();
  return getRoster(project);
}

async function removeMember(project, memberId: string) {
  const member = mongoose.isValidObjectId(memberId) ? project.manualMembers.id(memberId) : null;
  if (!member) throw new ErrorResponse('Member not found', 404);
  member.deleteOne();
  await project.save();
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
