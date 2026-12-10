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
    <main className="mx-auto mt-8 max-w-5xl space-y-6 px-4">
      <h1 className="text-2xl font-semibold">Projects</h1>
      {currentUser?.role === Role.proDirector && (
        <ProjectForm
          onSubmit={(data) => create.mutate(data)}
          isPending={create.isPending}
          error={create.error ? projectErrorMessage(create.error) : undefined}
        />
      )}
      {isPending ? (
        <p className="text-center">Loading projects…</p>
      ) : error ? (
        <p className="text-center text-red-600">{projectErrorMessage(error)}</p>
      ) : projects.length === 0 ? (
        <p className="text-center text-gray-600">No projects yet. Create one to group your auditions.</p>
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
