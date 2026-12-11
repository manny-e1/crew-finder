import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAtom } from 'jotai';
import { useNavigate } from 'react-router-dom';
import { currentUserAtom } from '../atoms/localStorageAtoms';
import { Role } from '../enums/enums';
import ProjectCard from '../components/projects/ProjectCard';
import ProjectForm from '../components/projects/ProjectForm';
import { createProject, getProjects, projectErrorMessage } from '../services/projectService';

function ProjectsPage() {
  const [currentUser] = useAtom(currentUserAtom);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: projects, isPending, error } = useQuery({
    queryKey: ['projects'],
    queryFn: getProjects,
  });
  const create = useMutation({
    mutationFn: createProject,
    onSuccess: async (project) => {
      await queryClient.invalidateQueries({ queryKey: ['projects'] });
      navigate(`/projects/${project._id}`);
    },
  });

  return (
    <main className="page space-y-8">
      <div>
        <h1 className="page-title">Projects</h1>
        <p className="page-subtitle">Group your auditions and keep track of who is cast and crewed.</p>
      </div>
      {currentUser?.role === Role.proDirector && (
        <ProjectForm
          onSubmit={(data) => create.mutate(data)}
          isPending={create.isPending}
          error={create.error ? projectErrorMessage(create.error) : undefined}
        />
      )}
      {isPending ? (
        <p className="py-12 text-center text-sm text-ink-soft">Loading projects…</p>
      ) : error ? (
        <p className="py-12 text-center text-sm text-red-600">{projectErrorMessage(error)}</p>
      ) : projects.length === 0 ? (
        <p className="empty">No projects yet. Create one to group your auditions.</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((project) => (
            <ProjectCard key={project._id} project={project} />
          ))}
        </div>
      )}
    </main>
  );
}

export default ProjectsPage;
