import type {
  AddProjectMemberRequest,
  CreateProjectRequest,
  ProjectDetailDto,
  ProjectDto,
  ProjectRosterDto,
  ProjectSummaryDto,
  UpdateProjectRequest,
} from '@crew-finder/contracts';
import { AxiosError } from 'axios';
import axios from '../axios';
import { getAuditionPosts, IAuditionPost } from './auditionPostService';

export const getProjects = async (): Promise<ProjectDto[]> => {
  const res = await axios.get('/projects');
  return res.data;
};

export const getProject = async (id: string): Promise<ProjectDetailDto> => {
  const res = await axios.get(`/projects/${id}`);
  return res.data;
};

export const getProjectSummary = async (id: string): Promise<ProjectSummaryDto> => {
  const res = await axios.get(`/projects/${id}/summary`);
  return res.data;
};

export const createProject = async (data: CreateProjectRequest): Promise<ProjectDto> => {
  const res = await axios.post('/projects', data);
  return res.data;
};

export const updateProject = async (
  data: { id: string } & UpdateProjectRequest
): Promise<ProjectDetailDto> => {
  const { id, ...body } = data;
  const res = await axios.put(`/projects/${id}`, body);
  return res.data;
};

export const deleteProject = async (id: string): Promise<void> => {
  await axios.delete(`/projects/${id}`);
};

export const attachAuditionPost = async (data: {
  projectId: string;
  postId: string;
}): Promise<ProjectDetailDto> => {
  const res = await axios.put(`/projects/${data.projectId}/auditionposts/${data.postId}`);
  return res.data;
};

export const detachAuditionPost = async (data: {
  projectId: string;
  postId: string;
}): Promise<ProjectDetailDto> => {
  const res = await axios.delete(`/projects/${data.projectId}/auditionposts/${data.postId}`);
  return res.data;
};

export const getRoster = async (id: string): Promise<ProjectRosterDto> => {
  const res = await axios.get(`/projects/${id}/roster`);
  return res.data;
};

export const addMember = async (
  data: { projectId: string } & AddProjectMemberRequest
): Promise<ProjectRosterDto> => {
  const { projectId, ...body } = data;
  const res = await axios.post(`/projects/${projectId}/members`, body);
  return res.data;
};

export const removeMember = async (data: {
  projectId: string;
  memberId: string;
}): Promise<ProjectRosterDto> => {
  const res = await axios.delete(`/projects/${data.projectId}/members/${data.memberId}`);
  return res.data;
};

// There is no per-author listing, so own posts are filtered out of the paged audition list.
export const getOwnAuditionPosts = async (userId: string): Promise<IAuditionPost[]> => {
  const own: IAuditionPost[] = [];
  let page = 1;
  let pageCount = 1;
  while (page <= pageCount && page <= 10) {
    const result = await getAuditionPosts(`?page=${page}&limit=50`);
    own.push(...result.items.filter((post) => post.author?._id === userId));
    pageCount = result.pageCount;
    page += 1;
  }
  return own;
};

export function projectErrorMessage(error: unknown): string {
  const message = (error as AxiosError<{ message: unknown }>)?.response?.data?.message;
  if (typeof message === 'string') return message;
  if (message && typeof message === 'object') return Object.values(message).join(', ');
  return (error as Error)?.message ?? 'Something went wrong';
}
