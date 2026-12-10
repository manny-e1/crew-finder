import type { Department, ProjectStatus, ProjectType } from '@crew-finder/contracts';

export const PROJECT_TYPES: ProjectType[] = ['FILM', 'SERIES', 'COMMERCIAL', 'MUSIC_VIDEO', 'THEATRE', 'OTHER'];
export const PROJECT_STATUSES: ProjectStatus[] = ['DEVELOPMENT', 'CASTING', 'IN_PRODUCTION', 'WRAPPED'];
export const DEPARTMENTS: Department[] = ['CAST', 'CREW'];

export const label = (value: string) =>
  value.charAt(0) + value.slice(1).toLowerCase().replace(/_/g, ' ');
