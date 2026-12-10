import type { ApplicationDto, ApplicationStatus } from './index.js';

export interface MoveApplicationRequest {
  status: ApplicationStatus;
  note?: string;
}

export type PipelineColumns = Record<ApplicationStatus, ApplicationDto[]>;
