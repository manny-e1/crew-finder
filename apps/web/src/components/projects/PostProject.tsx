import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  attachAuditionPost,
  detachAuditionPost,
  getProjects,
  getProjectSummary,
  projectErrorMessage,
} from '../../services/projectService';

function PostProject({
  auditionPostId,
  projectId,
  isOwner,
}: {
  auditionPostId: string;
  projectId?: string;
  isOwner: boolean;
}) {
  const queryClient = useQueryClient();
  const { data: projects } = useQuery({
    queryKey: ['projects'],
    queryFn: getProjects,
    enabled: isOwner,
  });
  const { data: summary } = useQuery({
    queryKey: ['project', 'summary', projectId],
    queryFn: () => getProjectSummary(projectId!),
    enabled: !isOwner && !!projectId,
  });
  const { mutate, isPending, error } = useMutation({
    mutationFn: async (next: string) => {
      if (next) return attachAuditionPost({ projectId: next, postId: auditionPostId });
      return detachAuditionPost({ projectId: projectId!, postId: auditionPostId });
    },
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ['auditionPost'] }),
        queryClient.invalidateQueries({ queryKey: ['projects'] }),
        queryClient.invalidateQueries({ queryKey: ['project'] }),
      ]),
  });

  if (isOwner) {
    return (
      <div className="space-y-1 p-5 text-sm">
        <label className="flex flex-wrap items-center gap-3">
          <span className="text-ink-soft">Project</span>
          <select
            className="input w-auto min-w-48 py-2"
            value={projectId ?? ''}
            disabled={isPending}
            onChange={(e) => mutate(e.target.value)}
          >
            <option value="">None</option>
            {(projects ?? []).map((project) => (
              <option key={project._id} value={project._id}>
                {project.title}
              </option>
            ))}
          </select>
          {projectId && (
            <Link className="link" to={`/projects/${projectId}`}>
              Open workspace
            </Link>
          )}
        </label>
        {error && <p className="field-error">{projectErrorMessage(error)}</p>}
      </div>
    );
  }

  if (!projectId || !summary) return null;
  return (
    <div className="flex items-center gap-3 p-5 text-sm">
      <p className="text-ink-soft">Project</p>
      <p className="font-medium text-ink">{summary.title}</p>
    </div>
  );
}

export default PostProject;
