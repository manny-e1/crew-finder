import type { ApplicationStatus, Talent, UserDto } from './index.js';

export type ProjectType = 'FILM' | 'SERIES' | 'COMMERCIAL' | 'MUSIC_VIDEO' | 'THEATRE' | 'OTHER';
export type ProjectStatus = 'DEVELOPMENT' | 'CASTING' | 'IN_PRODUCTION' | 'WRAPPED';
export type Department = 'CAST' | 'CREW';

export interface CreateProjectRequest {
  title: string;
  description?: string;
  type: ProjectType;
  region?: string;
  startDate?: string;
}

export interface UpdateProjectRequest extends Partial<CreateProjectRequest> {
  status?: ProjectStatus;
}

export interface ProjectDto {
  _id: string;
  owner: string;
  title: string;
  description?: string;
  type: ProjectType;
  status: ProjectStatus;
  region?: string;
  startDate?: string;
  postCount: number;
  bookedCount: number;
  createdAt: string;
}

export interface ProjectPostSummaryDto {
  _id: string;
  title: string;
  talents: Talent[];
  isAcceptingApplication: boolean;
  applicationCount: number;
  statusCounts: Partial<Record<ApplicationStatus, number>>;
}

export interface ProjectDetailDto extends ProjectDto {
  posts: ProjectPostSummaryDto[];
}

export interface ProjectSummaryDto {
  _id: string;
  title: string;
  type: ProjectType;
}

export interface AddProjectMemberRequest {
  name: string;
  roleTitle: string;
  department: Department;
  userId?: string;
}

export interface RosterMemberDto {
  _id: string;
  source: 'booked' | 'manual';
  department: Department;
  roleTitle: string;
  name: string;
  user?: Pick<UserDto, '_id' | 'fullName' | 'avatar' | 'talent' | 'verification'>;
  auditionPostId?: string;
  applicationId?: string;
  bookedAt?: string;
}

export interface ProjectRosterDto {
  cast: RosterMemberDto[];
  crew: RosterMemberDto[];
  openRoles: ProjectPostSummaryDto[];
}
