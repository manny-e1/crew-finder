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
      className={`flex w-64 shrink-0 flex-col rounded-xl border-2 bg-gray-50 p-3 transition-colors ${
        isOver ? (canDrop ? 'border-indigo-400 bg-indigo-50' : 'border-red-300 bg-red-50') : 'border-transparent'
      }`}
      onDragLeave={() => setIsOver(false)}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
    >
      <header className="mb-3 flex items-center justify-between">
        <StatusBadge status={status} />
        <span className="text-sm text-gray-500">{applications.length}</span>
      </header>
      <ul className="flex min-h-24 flex-1 flex-col space-y-3">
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
