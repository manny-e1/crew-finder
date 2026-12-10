import { validationResult } from 'express-validator';
import {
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
} from '../../services/project.services.js';
import { ErrorResponse } from '../../utils/errorResponse.js';

function assertValid(req) {
  const errors = validationResult(req);
  if (errors.isEmpty()) return;
  const messages = {};
  errors.array().forEach((error) => {
    messages[error.type === 'field' ? error.path : 'request'] = error.msg;
  });
  throw new ErrorResponse(JSON.stringify(messages), 400);
}

async function httpCreateProject(req, res) {
  assertValid(req);
  return res.status(201).json(await createProject(req.body, req.user._id));
}

async function httpGetProjects(req, res) {
  return res.status(200).json(await listProjects(req.user));
}

async function httpGetProject(req, res) {
  const project = await getProjectOrThrow(req.params.id);
  assertOwnerOrAdmin(project, req.user);
  return res.status(200).json(await getProjectDetail(project));
}

async function httpGetProjectSummary(req, res) {
  return res.status(200).json(await getProjectSummary(req.params.id));
}

async function httpUpdateProject(req, res) {
  assertValid(req);
  const project = await getProjectOrThrow(req.params.id);
  assertOwnerOrAdmin(project, req.user);
  return res.status(200).json(await updateProject(project, req.body));
}

async function httpDeleteProject(req, res) {
  const project = await getProjectOrThrow(req.params.id);
  assertOwnerOrAdmin(project, req.user);
  await deleteProject(project);
  return res.status(200).json({ message: 'Project deleted' });
}

async function httpAttachAuditionPost(req, res) {
  const project = await getProjectOrThrow(req.params.id);
  assertOwner(project, req.user);
  return res.status(200).json(await attachPost(project, req.params.postId, req.user));
}

async function httpDetachAuditionPost(req, res) {
  const project = await getProjectOrThrow(req.params.id);
  assertOwnerOrAdmin(project, req.user);
  return res.status(200).json(await detachPost(project, req.params.postId));
}

async function httpGetProjectRoster(req, res) {
  const project = await getProjectOrThrow(req.params.id);
  assertOwnerOrAdmin(project, req.user);
  return res.status(200).json(await getRoster(project));
}

async function httpAddProjectMember(req, res) {
  assertValid(req);
  const project = await getProjectOrThrow(req.params.id);
  assertOwner(project, req.user);
  return res.status(201).json(await addMember(project, req.body));
}

async function httpDeleteProjectMember(req, res) {
  const project = await getProjectOrThrow(req.params.id);
  assertOwner(project, req.user);
  return res.status(200).json(await removeMember(project, req.params.memberId));
}

export {
  httpAddProjectMember,
  httpAttachAuditionPost,
  httpCreateProject,
  httpDeleteProject,
  httpDeleteProjectMember,
  httpDetachAuditionPost,
  httpGetProject,
  httpGetProjectRoster,
  httpGetProjectSummary,
  httpGetProjects,
  httpUpdateProject,
};
