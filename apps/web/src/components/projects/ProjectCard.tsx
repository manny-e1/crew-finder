import type { ProjectDto } from '@crew-finder/contracts';
import { FilmIcon, MapPinIcon } from '@heroicons/react/24/outline';
import { Link } from 'react-router-dom';
import { label } from './projects';

const STATUS_BADGES: Record<string, string> = {
  DEVELOPMENT: 'badge-neutral',
  CASTING: 'badge-info',
  IN_PRODUCTION: 'badge-warn',
  WRAPPED: 'badge-brand',
};

function ProjectCard({ project }: { project: ProjectDto }) {
  return (
    <Link
      to={`/projects/${project._id}`}
      className="card-pad group flex flex-col gap-4 transition-colors hover:border-brand-300"
    >
      <div className="flex items-start justify-between gap-3">
        <h3 className="font-semibold text-ink group-hover:text-brand-700">{project.title}</h3>
        <span className={`shrink-0 ${STATUS_BADGES[project.status] ?? 'badge-neutral'}`}>{label(project.status)}</span>
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-soft">
        <span className="inline-flex items-center gap-1.5">
          <FilmIcon className="h-4 w-4 text-ink-muted" />
          {label(project.type)}
        </span>
        {project.region && (
          <span className="inline-flex items-center gap-1.5">
            <MapPinIcon className="h-4 w-4 text-ink-muted" />
            {project.region}
          </span>
        )}
      </div>
      <p className="mt-auto border-t border-line-soft pt-3 text-sm text-ink-soft">
        <span className="font-medium text-ink">{project.postCount}</span>{' '}
        {project.postCount === 1 ? 'audition' : 'auditions'} ·{' '}
        <span className="font-medium text-ink">{project.bookedCount}</span> booked
      </p>
    </Link>
  );
}

export default ProjectCard;
