import type { ApplicationStatus } from '@crew-finder/contracts';
import { Status } from '../../enums/enums';
import { statusLabel } from './pipeline';

const BADGE_CLASSES: Record<ApplicationStatus, string> = {
  [Status.APPLIED]: 'badge-neutral',
  [Status.SHORTLISTED]: 'badge-info',
  [Status.CALLBACK]: 'badge-warn',
  [Status.OFFERED]: 'badge bg-brand-50 text-brand-600 ring-1 ring-inset ring-brand-200',
  [Status.BOOKED]: 'badge-brand',
  [Status.REJECTED]: 'badge-danger',
};

function StatusBadge({
  status,
  className = '',
}: {
  status: ApplicationStatus;
  className?: string;
}) {
  return (
    <span className={`whitespace-nowrap ${BADGE_CLASSES[status] ?? 'badge-neutral'} ${className}`}>
      {statusLabel(status)}
    </span>
  );
}

export default StatusBadge;
