import type { ApplicationStatus } from '@crew-finder/contracts';
import { DragEvent } from 'react';
import { IApplication } from '../../services/applicationService';
import { capitalizeFirstLetter } from '../../util/firstLetterCapitalizer';
import VerifiedBadge from '../trust/VerifiedBadge';
import { allowedTargets, STATUS_LABELS } from './pipeline';

function PipelineCard({
  application,
  error,
  isMoving,
  onOpen,
  onMove,
  onDragStart,
  onDragEnd,
}: {
  application: IApplication;
  error?: string;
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
      className={`cursor-grab rounded-lg border bg-white p-3 shadow-sm active:cursor-grabbing ${
        isMoving ? 'opacity-60' : ''
      }`}
      draggable
      onDragStart={handleDragStart}
      onDragEnd={onDragEnd}
    >
      <button
        className="flex w-full items-center space-x-2 text-left"
        onClick={() => onOpen(application)}
        type="button"
      >
        {applicant?.avatar ? (
          <img alt="" className="h-9 w-9 shrink-0 rounded-full object-cover" src={applicant.avatar} />
        ) : (
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-sm font-medium text-indigo-700">
            {applicant?.fullName?.charAt(0) ?? '?'}
          </span>
        )}
        <span className="min-w-0">
          <span className="flex items-center space-x-1">
            <span className="truncate font-medium text-gray-900">{applicant?.fullName}</span>
            <VerifiedBadge verification={applicant?.verification} />
          </span>
          {applicant?.talent && (
            <span className="block text-xs text-gray-500">{capitalizeFirstLetter(applicant.talent)}</span>
          )}
        </span>
      </button>
      <p className="mt-2 text-sm font-light text-gray-700 line-clamp-2">{application.applicationLetter}</p>
      <label className="mt-2 block text-xs text-gray-500">
        Move to
        <select
          className="mt-1 block w-full rounded border-gray-300 py-1 text-sm"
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
