import type { ApplicationDto, ApplicationStatus, PipelineColumns } from '@crew-finder/contracts';
import { Status } from '../../enums/enums';

export const COLUMN_ORDER: ApplicationStatus[] = [
  Status.APPLIED,
  Status.SHORTLISTED,
  Status.CALLBACK,
  Status.OFFERED,
  Status.BOOKED,
  Status.REJECTED,
];

const ACTIVE_STAGES: ApplicationStatus[] = [
  Status.APPLIED,
  Status.SHORTLISTED,
  Status.CALLBACK,
  Status.OFFERED,
];

export const STATUS_LABELS: Record<ApplicationStatus, string> = {
  [Status.APPLIED]: 'Applied',
  [Status.SHORTLISTED]: 'Shortlisted',
  [Status.CALLBACK]: 'Callback',
  [Status.OFFERED]: 'Offered',
  [Status.BOOKED]: 'Booked',
  [Status.REJECTED]: 'Rejected',
};

export const STATUS_COLORS: Record<ApplicationStatus, string> = {
  [Status.APPLIED]: 'bg-yellow-100 text-yellow-800',
  [Status.SHORTLISTED]: 'bg-indigo-100 text-indigo-800',
  [Status.CALLBACK]: 'bg-sky-100 text-sky-800',
  [Status.OFFERED]: 'bg-purple-100 text-purple-800',
  [Status.BOOKED]: 'bg-green-100 text-green-800',
  [Status.REJECTED]: 'bg-red-100 text-red-800',
};

export function canTransition(from: ApplicationStatus, to: ApplicationStatus) {
  if (from === to) return true;
  if (ACTIVE_STAGES.includes(from)) {
    return ACTIVE_STAGES.includes(to) || to === Status.REJECTED || (from === Status.OFFERED && to === Status.BOOKED);
  }
  if (from === Status.BOOKED) return to === Status.OFFERED;
  if (from === Status.REJECTED) return ACTIVE_STAGES.includes(to);
  return false;
}

export function allowedTargets(from: ApplicationStatus) {
  return COLUMN_ORDER.filter((to) => to !== from && canTransition(from, to));
}

export function statusLabel(status?: string) {
  return STATUS_LABELS[status as ApplicationStatus] ?? status ?? '';
}

export function groupByStatus(applications: ApplicationDto[] = []): PipelineColumns {
  const columns = Object.fromEntries(COLUMN_ORDER.map((status) => [status, []])) as unknown as PipelineColumns;
  for (const application of applications) {
    columns[application.applicationStatus]?.push(application);
  }
  return columns;
}
