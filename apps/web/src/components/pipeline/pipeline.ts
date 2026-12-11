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
