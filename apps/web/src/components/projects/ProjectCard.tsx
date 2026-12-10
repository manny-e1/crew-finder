import type { ProjectDto } from '@crew-finder/contracts';
import { Link } from 'react-router-dom';
import { label } from './projects';

function ProjectCard({ project }: { project: ProjectDto }) {
  return (
    <Link
      to={`/projects/${project._id}`}
      className="block space-y-1 rounded-md bg-white p-4 shadow hover:shadow-md"
    >
      <div className="flex items-start justify-between gap-2">
        <h3 className="font-medium">{project.title}</h3>
        <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-xs text-indigo-800">
          {label(project.status)}
        </span>
      </div>
      <p className="text-sm text-gray-600">
        {label(project.type)}
        {project.region ? ` · ${project.region}` : ''}
      </p>
      <p className="text-sm text-gray-600">
        {project.postCount} {project.postCount === 1 ? 'audition' : 'auditions'} · {project.bookedCount} booked
      </p>
    </Link>
  );
}

export default ProjectCard;
