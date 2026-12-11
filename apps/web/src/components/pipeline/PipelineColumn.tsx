import type { ApplicationStatus } from '@crew-finder/contracts';
import { DragEvent, useState } from 'react';
import { IApplication } from '../../services/applicationService';
import PipelineCard from './PipelineCard';
import StatusBadge from './StatusBadge';

function PipelineColumn({
  status,
  applications,
  canDrop,
  errors,
  tapeIds,
  movingId,
  onDrop,
  onOpen,
  onMove,
  onDragStart,
  onDragEnd,
}: {
  status: ApplicationStatus;
  applications: IApplication[];
  canDrop: boolean;
  errors: Record<string, string>;
  tapeIds: Set<string>;
  movingId?: string;
  onDrop: (applicationId: string, status: ApplicationStatus) => void;
  onOpen: (application: IApplication) => void;
  onMove: (application: IApplication, status: ApplicationStatus) => void;
  onDragStart: (application: IApplication) => void;
  onDragEnd: () => void;
}) {
  const [isOver, setIsOver] = useState(false);

  const handleDragOver = (e: DragEvent<HTMLElement>) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = canDrop ? 'move' : 'none';
    setIsOver(true);
  };
  const handleDrop = (e: DragEvent<HTMLElement>) => {
    e.preventDefault();
    setIsOver(false);
    const applicationId = e.dataTransfer.getData('text/plain');
    if (applicationId) onDrop(applicationId, status);
  };

  return (
    <section
      aria-label={`${status} column`}
      className={`flex w-72 shrink-0 flex-col rounded-card border-2 border-dashed p-3 transition-colors ${
        isOver
          ? canDrop
            ? 'border-brand-500 bg-brand-50'
            : 'border-red-300 bg-red-50'
          : 'border-transparent bg-line-soft/70'
      }`}
      onDragLeave={() => setIsOver(false)}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
    >
      <header className="mb-3 flex items-center justify-between px-1">
        <StatusBadge status={status} />
        <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-white px-2 text-xs font-medium text-ink-soft ring-1 ring-inset ring-line">
          {applications.length}
        </span>
      </header>
      <ul className="flex min-h-24 flex-1 flex-col gap-3">
        {applications.map((application) => (
          <PipelineCard
            application={application}
            error={errors[application._id]}
            hasSelfTape={tapeIds.has(application._id)}
            isMoving={movingId === application._id}
            key={application._id}
            onDragEnd={onDragEnd}
            onDragStart={onDragStart}
            onMove={onMove}
            onOpen={onOpen}
          />
        ))}
      </ul>
    </section>
  );
}

export default PipelineColumn;
