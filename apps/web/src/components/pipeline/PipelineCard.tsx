import type { ApplicationStatus } from '@crew-finder/contracts';
import { VideoCameraIcon } from '@heroicons/react/24/outline';
import { DragEvent } from 'react';
import { IApplication } from '../../services/applicationService';
import { capitalizeFirstLetter } from '../../util/firstLetterCapitalizer';
import VerifiedBadge from '../trust/VerifiedBadge';
import { allowedTargets, STATUS_LABELS } from './pipeline';

function PipelineCard({
  application,
  error,
  hasSelfTape,
  isMoving,
  onOpen,
  onMove,
  onDragStart,
  onDragEnd,
}: {
  application: IApplication;
  error?: string;
  hasSelfTape: boolean;
  isMoving: boolean;
  onOpen: (application: IApplication) => void;
  onMove: (application: IApplication, status: ApplicationStatus) => void;
  onDragStart: (application: IApplication) => void;
  onDragEnd: () => void;
}) {
  const applicant = application.applicantId;
  const targets = allowedTargets(application.applicationStatus);
  const handleDragStart = (e: DragEvent<HTMLLIElement>) => {
    e.dataTransfer.setData('text/plain', application._id);
    e.dataTransfer.effectAllowed = 'move';
    onDragStart(application);
  };

  return (
    <li
      className={`card cursor-grab p-4 transition-colors hover:border-brand-200 active:cursor-grabbing ${
        isMoving ? 'opacity-60' : ''
      }`}
      draggable
      onDragStart={handleDragStart}
      onDragEnd={onDragEnd}
    >
      <button
        className="flex w-full items-center gap-3 rounded-xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-300"
        onClick={() => onOpen(application)}
        type="button"
      >
        {applicant?.avatar ? (
          <img alt="" className="h-10 w-10 shrink-0 rounded-full object-cover" src={applicant.avatar} />
        ) : (
          <span className="avatar h-10 w-10 text-sm">{applicant?.fullName?.charAt(0) ?? '?'}</span>
        )}
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1">
            <span className="truncate text-sm font-semibold text-ink">{applicant?.fullName}</span>
            <VerifiedBadge verification={applicant?.verification} />
            {hasSelfTape && (
              <VideoCameraIcon
                aria-label="Has self-tape"
                aria-hidden={false}
                className="h-4 w-4 shrink-0 text-brand-600"
                role="img"
                title="Has self-tape"
              />
            )}
          </span>
          {applicant?.talent && (
            <span className="block text-xs text-ink-muted">{capitalizeFirstLetter(applicant.talent)}</span>
          )}
        </span>
      </button>
      {application.applicationLetter && (
        <p className="mt-3 line-clamp-2 text-sm text-ink-soft">{application.applicationLetter}</p>
      )}
      <label className="mt-3 block text-xs font-medium text-ink-muted">
        Move to
        <select
          className="input mt-1 py-2 text-sm"
          disabled={isMoving}
          onChange={(e) => {
            if (e.target.value) onMove(application, e.target.value as ApplicationStatus);
          }}
          value=""
        >
          <option value="">Choose a stage</option>
          {targets.map((status) => (
            <option key={status} value={status}>
              {STATUS_LABELS[status]}
            </option>
          ))}
        </select>
      </label>
      {error && (
        <p className="mt-2 text-xs text-red-600" role="alert">
          {error}
        </p>
      )}
    </li>
  );
}

export default PipelineCard;
