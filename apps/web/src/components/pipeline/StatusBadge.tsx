import type { ApplicationStatus } from '@crew-finder/contracts';
import { STATUS_COLORS, statusLabel } from './pipeline';

function StatusBadge({
  status,
  className = '',
}: {
  status: ApplicationStatus;
  className?: string;
}) {
  return (
    <span
      className={`inline-block whitespace-nowrap rounded-full px-3 py-0.5 text-sm font-medium ${
        STATUS_COLORS[status] ?? 'bg-gray-100 text-gray-700'
      } ${className}`}
    >
      {statusLabel(status)}
    </span>
  );
}

export default StatusBadge;
